import { semCapaIntocada } from '../capa'
import { useSyncExternalStore } from 'react'
import { acharLugar } from '@/data/popularPlaces'
import type {
  Budget, BudgetCustomOption, Memory, MemoryPhoto, LegacyBudgetItem, ChecklistItem, Destination, Notification, Person, Expense, Goal, GoalContribution, ItineraryItem, PriceLog, PriceWatch, Profile, Row, Settlement, Trip,
} from '../types'
import { enviarSemTrocar, type ModoAutomatico } from './envio'
import { db, tableNames, type QueueOp, type TableName } from './local'
import { supabase, supabaseConfigurado } from './supabase'
import type { Aviso } from '../avisos'
import { migrarOrcamentoAntigo, previstoDaViagem } from '../budgets'
import { destinosIniciais } from './seed'
import { planejarVinculos } from '../vinculos'

// ---------- Estado de sincronização (indicador de pendências, carregamento e erro) ----------
export type Status = { carregado: boolean; pendentes: number; sincronizando: boolean; online: boolean; erro: string | null }
let status: Status = { carregado: false, pendentes: 0, sincronizando: false, online: navigator.onLine, erro: null }
const ouvStatus = new Set<() => void>()
const setStatus = (p: Partial<Status>) => {
  status = { ...status, ...p }
  ouvStatus.forEach((f) => f())
}
export function useStatus() {
  return useSyncExternalStore((f) => (ouvStatus.add(f), () => ouvStatus.delete(f)), () => status)
}

// ---------- Tabelas em memória, espelhadas no IndexedDB ----------
function criarTabela<T extends Row>(nome: TableName) {
  let rows: T[] = []
  const ouv = new Set<() => void>()
  const avisar = () => ouv.forEach((f) => f())
  const persistir = (r: T) => db().then((d) => d.put('rows', { table: nome, id: r.id, row: r }))
  return {
    nome,
    useRows: function useRows() {
      return useSyncExternalStore((f) => (ouv.add(f), () => ouv.delete(f)), () => rows)
    },
    all: () => rows,
    /** Carrega tudo (início do app ou depois de baixar do servidor). */
    _definir(novas: T[]) {
      rows = novas
      avisar()
    },
    /** `em`: data do lançamento, para cadastros de coisas que já aconteceram (padrão: agora). */
    insert(dados: Omit<T, keyof Row>, em?: string): T {
      const agora = em ?? new Date().toISOString()
      const r = { ...dados, id: crypto.randomUUID(), created_at: agora, updated_at: agora } as T
      rows = [...rows, r]
      avisar()
      void persistir(r)
      void enfileirar({ op: 'upsert', table: nome, row: r as never })
      return r
    },
    /** Como `insert`, mas com id escolhido: dois aparelhos que criam o mesmo registro geram a MESMA linha. Se ela já existe no servidor, vale a de lá. */
    inserirComId(id: string, dados: Omit<T, keyof Row>): T {
      const agora = new Date().toISOString()
      const r = { ...dados, id, created_at: agora, updated_at: agora } as T
      rows = [...rows.filter((x) => x.id !== id), r]
      avisar()
      void persistir(r)
      void enfileirar({ op: 'upsert', table: nome, row: r as never, modo: 'criar' })
      return r
    },
    /** `modo`: só para o que o app grava sozinho (nunca troca o que já está no servidor). */
    update(id: string, patch: Partial<Omit<T, keyof Row>>, modo?: ModoAutomatico) {
      let novo: T | undefined
      rows = rows.map((r) => (r.id === id ? (novo = { ...r, ...patch, updated_at: new Date().toISOString() }) : r))
      if (!novo) return
      avisar()
      void persistir(novo)
      void enfileirar({ op: 'upsert', table: nome, row: semCapaIntocada(nome, novo, patch) as never, ...(modo && { modo }) })
    },
    remove(id: string) {
      rows = rows.filter((r) => r.id !== id)
      avisar()
      void db().then((d) => d.delete('rows', [nome, id]))
      void enfileirar({ op: 'delete', table: nome, id })
    },
    /** Remove sem enfileirar: o servidor apaga em cascata (ex.: gastos de uma viagem apagada). */
    _removerLocal(pred: (r: T) => boolean) {
      const sai = rows.filter(pred)
      rows = rows.filter((r) => !pred(r))
      avisar()
      void db().then((d) => Promise.all(sai.map((r) => d.delete('rows', [nome, r.id]))))
    },
  }
}

export const profiles = criarTabela<Profile>('profiles')
export const destinations = criarTabela<Destination>('destinations')
export const trips = criarTabela<Trip>('trips')
export const expenses = criarTabela<Expense>('expenses')
export const settlements = criarTabela<Settlement>('settlements')
export const goals = criarTabela<Goal>('goals')
export const contributions = criarTabela<GoalContribution>('goal_contributions')
export const watches = criarTabela<PriceWatch>('price_watches')
export const priceLogs = criarTabela<PriceLog>('price_logs')
export const checklist = criarTabela<ChecklistItem>('checklist_items')
export const itinerary = criarTabela<ItineraryItem>('itinerary_items')
export const budgets = criarTabela<Budget>('budgets')
export const budgetItems = criarTabela<LegacyBudgetItem>('budget_items')
export const budgetCustom = criarTabela<BudgetCustomOption>('budget_custom_options')
export const notifications = criarTabela<Notification>('notifications')
export const memories = criarTabela<Memory>('memories')
export const memoryPhotos = criarTabela<MemoryPhoto>('memory_photos')

const porNome = { profiles, destinations, trips, expenses, settlements, goals, goal_contributions: contributions, price_watches: watches, price_logs: priceLogs, checklist_items: checklist, itinerary_items: itinerary, budgets, budget_items: budgetItems, budget_custom_options: budgetCustom, notifications, memories, memory_photos: memoryPhotos } as const

/** Apagar uma viagem apaga, em cascata, o que depende dela (o banco faz o mesmo no servidor). */
export function removerViagem(id: string) {
  trips.remove(id)
  const bs = budgets.all().filter((b) => b.trip_id === id)
  budgets._removerLocal((b) => b.trip_id === id)
  budgetItems._removerLocal((i) => bs.some((b) => b.id === i.budget_id))
  for (const g of goals.all().filter((g) => g.trip_id === id)) { goals._removerLocal((x) => x.id === g.id); contributions._removerLocal((c) => c.goal_id === g.id) }
  expenses._removerLocal((e) => e.trip_id === id)
  settlements._removerLocal((s) => s.trip_id === id)
  checklist._removerLocal((c) => c.trip_id === id)
  itinerary._removerLocal((i) => i.trip_id === id)
}
export function removerMeta(id: string) {
  goals.remove(id)
  contributions._removerLocal((c) => c.goal_id === id)
}
export function removerDestino(id: string) {
  destinations.remove(id)
  const ws = watches.all().filter((w) => w.destination_id === id)
  watches._removerLocal((w) => w.destination_id === id)
  priceLogs._removerLocal((l) => ws.some((w) => w.id === l.watch_id))
}
export function removerRecordacao(id: string) {
  memories.remove(id)
  memoryPhotos._removerLocal((f) => f.memory_id === id)
}
export function removerAlerta(id: string) {
  watches.remove(id)
  priceLogs._removerLocal((l) => l.watch_id === id)
}

// ---------- Fila offline ----------
async function enfileirar(op: QueueOp) {
  if (!supabaseConfigurado) return // modo local: nada a sincronizar
  const d = await db()
  await d.add('queue', op)
  setStatus({ pendentes: await d.count('queue') })
  void sincronizar()
}

/** Colunas novas que só existem depois de rodar a migração no Supabase. Enquanto faltarem, o envio segue sem elas (nada trava). */
const COLUNAS_NOVAS: Record<string, string[]> = { memories: ['cover_url', 'cover_path', 'cover_font'], goals: ['monthly_checks', 'sort_order'], itinerary_items: ['cost_info'], price_watches: ['max_stops'], price_logs: ['departure_on', 'return_on'] }
/**
 * Capas dos livros (cor da fonte, foto) que ainda não puderam ir para o servidor porque a migração das colunas não foi rodada.
 * Ficam guardadas aqui para (1) não sumirem quando o app baixa os dados do servidor e (2) serem enviadas assim que as colunas existirem.
 */
const CHAVE_CAPAS = 'flyer:capas-pendentes'
type CapaPendente = { cover_url: string | null; cover_path: string | null; cover_font: string }
const lerCapas = (): Record<string, CapaPendente> => { try { return JSON.parse(localStorage.getItem(CHAVE_CAPAS) ?? '{}') } catch { return {} } }
const gravarCapas = (m: Record<string, CapaPendente>) => { try { Object.keys(m).length ? localStorage.setItem(CHAVE_CAPAS, JSON.stringify(m)) : localStorage.removeItem(CHAVE_CAPAS) } catch { /* sem armazenamento */ } }
function guardarCapaPendente(linha: Record<string, unknown>) {
  const m = lerCapas()
  m[String(linha.id)] = { cover_url: (linha.cover_url as string | null) ?? null, cover_path: (linha.cover_path as string | null) ?? null, cover_font: String(linha.cover_font ?? 'padrao') }
  gravarCapas(m)
}
/** Junta o que veio do servidor com as capas pendentes: sem as colunas, a capa local vale; com as colunas, reenvia o que ficou para trás. */
function mesclarCapas(rows: Row[]): { rows: Row[]; reenviar: [string, CapaPendente][] } {
  const pend = lerCapas()
  if (rows.length === 0 || Object.keys(pend).length === 0) return { rows, reenviar: [] }
  const servidorTemColunas = 'cover_font' in rows[0]
  if (!servidorTemColunas) return { rows: rows.map((r) => (pend[r.id] ? { ...r, ...pend[r.id] } : r)), reenviar: [] }
  const reenviar = rows.flatMap((r) => { const c = pend[r.id]; const x = r as unknown as CapaPendente; return c && (x.cover_font !== c.cover_font || x.cover_url !== c.cover_url) ? [[r.id, c] as [string, CapaPendente]] : [] })
  gravarCapas({})
  return { rows, reenviar }
}

/** Envia sem as colunas que faltam no servidor, uma recusa por vez. */
async function enviarSem(cli: NonNullable<typeof supabase>, tabela: string, linha: Record<string, unknown>, extras: string[]) {
  for (;;) {
    const r = await cli.from(tabela).upsert(linha)
    const falta = r.error && extras.find((c) => c in linha && r.error!.message.includes(`'${c}'`))
    if (!falta) return r
    delete linha[falta]
  }
}

async function enviarLinha(cli: NonNullable<typeof supabase>, tabela: string, linha: Record<string, unknown>) {
  const r = await cli.from(tabela).upsert(linha)
  const extras = COLUNAS_NOVAS[tabela]
  if (r.error && extras && /column|schema cache/i.test(r.error.message)) {
    if (tabela === 'memories') guardarCapaPendente(linha)
    const sem = { ...linha }
    // tira só as colunas que o servidor disse não conhecer; as outras não podem se perder
    const citadas = extras.filter((c) => r.error!.message.includes(`'${c}'`))
    for (const c of citadas.length ? citadas : extras) delete sem[c]
    if (citadas.length && citadas.length < extras.length) return enviarSem(cli, tabela, sem, extras)
    return cli.from(tabela).upsert(sem)
  }
  // Aviso de um tipo que o servidor ainda não conhece (migração pendente): entra como aviso comum, em vez de travar a fila inteira
  if (r.error && tabela === 'notifications' && /check constraint|violates/i.test(r.error.message)) return cli.from(tabela).upsert({ ...linha, kind: 'sistema' })
  return r
}

/** Perfil sem a coluna nova (migração pendente): salva o resto, em vez de travar a fila. */
async function enviarPerfil(cli: NonNullable<typeof supabase>, id: string, dados: Record<string, unknown>) {
  const r = await cli.from('profiles').update(dados).eq('id', id)
  if (!r.error || !/column|schema cache/i.test(r.error.message)) return r
  const { notify_flights: _, ...resto } = dados
  return cli.from('profiles').update(resto).eq('id', id)
}

let emVoo: Promise<void> | null = null
export function sincronizar(): Promise<void> {
  if (!supabase || !navigator.onLine) return Promise.resolve()
  return (emVoo ??= repetir().finally(() => (emVoo = null)))
}

/** Roda de novo se algo entrou na fila durante a sincronização, para o servidor nunca sobrescrever o que acabou de ser lançado. */
async function repetir() {
  for (let i = 0; i < 3; i++) {
    await executar()
    if (status.erro || (await (await db()).count('queue')) === 0) break
  }
}

async function executar() {
  const cli = supabase!
  const { data: sessao } = await cli.auth.getSession()
  if (!sessao.session) return
  setStatus({ sincronizando: true, erro: null })
  try {
    const d = await db()
    // 1) envia o que está na fila, na ordem em que foi criado
    for (const chave of await d.getAllKeys('queue')) {
      const op = (await d.get('queue', chave))!
      let erro: { message: string; code?: string } | null = null
      if (op.op === 'upsert') {
        const r =
          op.table === 'profiles'
            ? await enviarPerfil(cli, op.row.id, { name: op.row.name, avatar_url: op.row.avatar_url ?? null, hide_values: !!op.row.hide_values, notify_expenses: op.row.notify_expenses !== false, notify_goals: op.row.notify_goals !== false, notify_trips: op.row.notify_trips !== false, notify_reminders: op.row.notify_reminders !== false, notify_flights: op.row.notify_flights !== false, color_key: op.row.color_key ?? op.row.person })
            : op.modo ? await enviarSemTrocar(cli, op.table, op.row, op.modo) : await enviarLinha(cli, op.table, op.row)
        erro = r.error
      } else if (op.op === 'delete') {
        erro = (await cli.from(op.table).delete().eq('id', op.id)).error
      } else {
        const blob = await d.get('blobs', op.path)
        if (blob) erro = (await cli.storage.from('receipts').upload(op.path, blob, { upsert: true })).error
      }
      // Recusa definitiva do servidor (restrição, coluna inexistente...): repetir não adianta e travaria tudo o que vem depois. Descarta só esta operação.
      if (erro && /^(23|42|PGRST)/.test(erro.code ?? '')) { console.warn('Flyer: alteração recusada pelo servidor e descartada:', erro.message, op); erro = null }
      if (erro) throw new Error(erro.message)
      await d.delete('queue', chave)
      setStatus({ pendentes: await d.count('queue') })
    }
    // Proteção: na primeira sincronização deste aparelho, o que existir só no modo local seria substituído pelo estado do servidor.
    // Antes disso, guarda uma cópia no próprio aparelho e baixa um backup .json.
    if (!(await d.get('meta', 'primeiro-sync-feito'))) {
      const locais = tableNames.filter((n) => n !== 'profiles' && n !== 'notifications').flatMap((n) => (d.getAllFromIndex('rows', 'porTabela', n) as Promise<unknown[]>).then((l) => l.length ? [n] : []))
      const comDados = (await Promise.all(locais)).flat()
      if (comDados.length > 0) {
        await d.put('meta', await d.getAll('rows'), 'copia-local-antes-do-servidor')
        try { (await import('./backup')).baixarBackup() } catch { /* o backup é um extra; a cópia no aparelho já foi guardada */ }
      }
      await d.put('meta', true, 'primeiro-sync-feito')
    }
    // 2) baixa o estado do servidor (fila vazia, então não há nada local a proteger)
    for (const nome of tableNames) {
      const { data, error } = await cli.from(nome).select('*')
      if (error) throw new Error(error.message)
      const tabela = porNome[nome] as { _definir(r: Row[]): void }
      const baixadas = nome === 'memories' ? mesclarCapas((data ?? []) as Row[]) : { rows: (data ?? []) as Row[], reenviar: [] as [string, CapaPendente][] }
      tabela._definir(baixadas.rows)
      await d.delete('rows', IDBKeyRange.bound([nome, ''], [nome, '\uffff']))
      const tx = d.transaction('rows', 'readwrite')
      for (const r of baixadas.rows) tx.store.put({ table: nome, id: r.id, row: r })
      await tx.done
      for (const [id, capa] of baixadas.reenviar) memories.update(id, capa as Partial<Memory>) // as colunas já existem: manda o que tinha ficado para trás
    }
    garantirVinculos() // com os dados do servidor em mãos: toda viagem precisa de um destino (a capa vem dele)
  } catch (e) {
    setStatus({ erro: e instanceof Error ? e.message : 'Falha ao sincronizar' })
  } finally {
    setStatus({ sincronizando: false })
  }
}

// ---------- Comprovantes (fotos) ----------
export async function salvarComprovante(tripId: string, expenseId: string, arquivo: File): Promise<string> {
  const ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${tripId}/${expenseId}.${ext}`
  const d = await db()
  await d.put('blobs', arquivo, path)
  await enfileirar({ op: 'upload', path })
  return path
}
export async function urlComprovante(path: string): Promise<string | null> {
  const blob = await (await db()).get('blobs', path)
  if (blob) return URL.createObjectURL(blob)
  if (!supabase) return null
  const { data } = await supabase.storage.from('receipts').createSignedUrl(path, 3600)
  return data?.signedUrl ?? null
}

// ---------- Início do app ----------
let iniciou = false
export async function iniciar() {
  if (iniciou) return
  iniciou = true
  const d = await db()
  for (const nome of tableNames) {
    const linhas = await d.getAllFromIndex('rows', 'porTabela', nome)
    ;(porNome[nome] as { _definir(r: Row[]): void })._definir(linhas.map((l) => l.row as Row))
  }
  await normalizarLocal(d)
  if (!supabaseConfigurado) { await prepararModoLocal(d); if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) (await import('./demo')).criarDemonstracao(); if (import.meta.env.DEV && new URLSearchParams(location.search).has('espelho')) await (await import('./demo')).carregarEspelho(); garantirVinculos() }
  setStatus({ carregado: true, pendentes: await d.count('queue') })
  addEventListener('online', () => (setStatus({ online: true }), void sincronizar()))
  addEventListener('offline', () => setStatus({ online: false }))
  addEventListener('focus', () => void sincronizar())
  // o iOS (app instalado) nem sempre dispara "focus" ao voltar para o app: visibilitychange cobre esse caso
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void sincronizar() })
  setInterval(() => void sincronizar(), 60_000)
  void sincronizar()
}

/** Completa campos novos em dados antigos (checklist do Hugo, roteiro com título, orçamento atual como 1º orçamento). */
async function normalizarLocal(d: Awaited<ReturnType<typeof db>>) {
  const ajustar = <T extends Row>(tab: ReturnType<typeof criarTabela<T>>, fn: (r: any) => any) => { // eslint-disable-line
    const antes = tab.all()
    const depois = antes.map((r) => { const n = fn({ ...r }); return JSON.stringify(n) === JSON.stringify(r) ? r : n })
    if (depois.some((r, i) => r !== antes[i])) {
      tab._definir(depois as T[])
      for (const r of depois) void d.put('rows', { table: tab.nome, id: r.id, row: r })
    }
  }
  ajustar(profiles, (r) => ({ avatar_url: null, hide_values: false, notify_expenses: true, notify_goals: true, notify_trips: true, ...r }))
  ajustar(destinations, (r) => ({ state_code: r.country_code === 'BR' ? acharLugar('BR', r.place)?.state_code ?? null : null, coords_ok: r.latitude != null, status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null, ...r }))
  ajustar(destinations, (r) => (r.cover_url?.includes('/960px-') ? { ...r, cover_url: r.cover_url.replace('/960px-', '/1280px-') } : r)) // fotos em melhor resolução (há fallback no DestinoCapa)
  ajustar(trips, (r) => ({ coords_ok: r.latitude != null, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, ...r }))
  ajustar(checklist, (r) => ({ owner: 'hugo', created_by: 'hugo', checked_by: r.done ? 'hugo' : null, checked_at: r.done ? r.updated_at : null, category: null, catalog_key: null, ...r }))
  ajustar(itinerary, (r) => { const { text, ...resto } = r; return { title: text ?? '', time: null, place: '', notes: '', place_name: null, place_lat: null, place_lng: null, opening_hours: '', open_time: null, close_time: null, open_24h: false, duration_min: null, sort_order: null, seed_key: null, ...resto } })
  ajustar(goals, (r) => ({ scope: 'casal', base_amount: r.target_amount ?? null, planned_costs: {}, ...r, monthly_checks: Object.fromEntries(Object.entries(r.monthly_checks ?? {}).filter(([, v]) => !(v as { status?: string }).status)) })) // base_amount = valor-alvo atual (nada muda de valor)
  ajustar(budgets, (r) => ({ extras: [], schedule: {}, ...r }))
  ajustar(notifications, (r) => ({ kind: 'sistema', milestone_key: null, ...r, ...(r.kind === 'manual' ? { kind: 'sistema' } : {}) })) // mensagens manuais antigas viram avisos comuns (nada é apagado)
  ajustar(profiles, (r) => ({ notify_reminders: true, notify_flights: true, color_key: r.person, ...r }))
  ajustar(memories, (r) => ({ cover_url: null, cover_path: null, cover_font: 'padrao', ...r }))
  if (!(await d.get('meta', 'mig-orcamentos-v2'))) {
    // Orçamentos antigos (com itens) viram orçamentos por categoria, preservando valores, nome e observações.
    for (const antigo of budgets.all().filter((x) => !(x as Partial<Budget>).category)) {
      const velho = antigo as unknown as { name: string; includes: string[]; pros: string; cons: string; quality: number | null; chosen: boolean; trip_id: string }
      const itens = budgetItems.all().filter((i) => i.budget_id === antigo.id)
      let novos = migrarOrcamentoAntigo(velho, itens)
      if (novos.length === 0) novos = [{ name: velho.name, category: 'pacote', kind: 'Pacote completo da viagem', amount: trips.all().find((t) => t.id === velho.trip_id)?.budget ?? 0, currency: 'BRL', exchange_rate: 1, per_person: false, quality: null, link: '', includes: [], pros: [], cons: [], notes: '', chosen: velho.chosen, extras: [], schedule: {} }]
      budgets.update(antigo.id, novos[0] as never)
      for (const n of novos.slice(1)) budgets.insert({ ...n, trip_id: velho.trip_id })
    }
    for (const t of trips.all()) {
      if (t.budget > 0 && !budgets.all().some((x) => x.trip_id === t.id)) {
        budgets.insert({ trip_id: t.id, name: 'Orçamento', category: 'pacote', kind: 'Pacote completo da viagem', amount: t.budget, currency: 'BRL', exchange_rate: 1, per_person: false, quality: null, link: '', includes: [], pros: [], cons: [], notes: '', chosen: true, extras: [], schedule: {} })
      }
    }
    await d.put('meta', true, 'mig-orcamentos-v2')
  }
}

/**
 * Toda viagem aponta para um destino, e é a capa dele que aparece em todas as telas.
 * Casa pelo nome as viagens sem vínculo, cria o destino que faltar (ex.: Ilha do Mel) e nunca apaga nem troca uma capa existente. Idempotente.
 */
export function garantirVinculos() {
  // No servidor, viagem nunca aponta para destino apagado (o vínculo vira vazio). Se aponta para um que não está aqui, a lista veio incompleta: não cria nada.
  const incompleta = supabaseConfigurado && trips.all().some((t) => t.destination_id && !destinations.all().some((d) => d.id === t.destination_id))
  const plano = incompleta ? { criar: [], ligar: [], copiarCapa: [] } : planejarVinculos(trips.all(), destinations.all())
  for (const c of plano.criar) {
    destinations.inserirComId(c.id, c.dados)
    for (const tripId of c.tripIds) trips.update(tripId, { destination_id: c.id })
  }
  for (const l of plano.ligar) trips.update(l.tripId, { destination_id: l.destinoId })
  for (const c of plano.copiarCapa) destinations.update(c.destinoId, { cover_url: c.url, cover_source: 'link', cover_attribution: null }, 'completarCapa')
  // O previsto da viagem é só a soma dos orçamentos escolhidos: valor antigo sem orçamento escolhido vira zero (estava sobrando)
  for (const t of trips.all()) { const total = previstoDaViagem(budgets.all().filter((b) => b.trip_id === t.id)); if (t.budget !== total) trips.update(t.id, { budget: total }) }
  if (plano.criar.length) void import('./fotos').then((m) => m.completarFotos()) // destino novo sem capa: tenta a foto da Wikipédia (dá para trocar em Destinos)
}

/** Quem está logado (definido pelo AuthProvider). Usado para notificar o parceiro. */
let eu: Person | null = null
export const definirEu = (p: Person | null) => { eu = p }
/** No localhost, http://localhost:5199/?como=cecilia abre o app como a Cecília (só em desenvolvimento e sem servidor). */
export const pessoaLocal = (): Person => (import.meta.env.DEV && new URLSearchParams(location.search).get('como') === 'cecilia' ? 'cecilia' : 'hugo')
export const quemSouEu = () => eu

const prefDe = { gasto: 'notify_expenses', meta: 'notify_goals', viagem: 'notify_trips', recordacao: 'notify_trips' } as const
/** Avisa o parceiro sobre uma ação (gasto, aporte, viagem). Respeita as preferências de notificação dele. */
export function notificarParceiro(tipo: keyof typeof prefDe, montar: (quem: string, para: Person) => Aviso, link: string | null = null) {
  const de = eu ?? 'hugo'
  const para: Person = de === 'hugo' ? 'cecilia' : 'hugo'
  const perfil = profiles.all().find((p) => p.person === para)
  if (perfil && perfil[prefDe[tipo]] === false) return
  const nome = profiles.all().find((p) => p.person === de)?.name.trim().split(/\s+/)[0] || (de === 'hugo' ? 'Hugo' : 'Cecília')
  const { titulo, mensagem } = montar(nome, para)
  notifications.insert({ from_person: de, to_person: para, kind: tipo, title: titulo, message: mensagem, link, read_at: null, milestone_key: null })
}

/** Modo local: cria os perfis e os seis destinos iniciais (uma única vez). */
async function prepararModoLocal(d: Awaited<ReturnType<typeof db>>) {
  if (await d.get('meta', 'semeado')) return
  const base = { email: null, avatar_url: null, hide_values: false, notify_expenses: true, notify_goals: true, notify_trips: true, notify_reminders: true, notify_flights: true }
  profiles.insert({ person: 'hugo', name: 'Hugo', color_key: 'hugo', ...base })
  profiles.insert({ person: 'cecilia', name: 'Cecília', color_key: 'cecilia', ...base })
  for (const x of destinosIniciais) destinations.insert(x)
  await d.put('meta', true, 'semeado')
}

/** Depois do login: busca os dados do servidor. */
export function aoEntrar() {
  assinarRealtime()
  return sincronizar()
}

/** Mudanças em tempo real (Supabase Realtime, plano gratuito): qualquer alteração do parceiro dispara uma sincronização. As tabelas precisam estar na publicação (migração 20261228000001); sem isso o app continua atualizando ao abrir, ao focar e a cada minuto. */
let canal = false
function assinarRealtime() {
  if (!supabase || canal) return
  canal = true
  let espera: ReturnType<typeof setTimeout> | undefined
  const logo = () => { clearTimeout(espera); espera = setTimeout(() => void sincronizar(), 400) } // junta rajadas de mudanças numa só
  // um canal por tabela: se uma ainda não estiver na publicação, só ela fica sem tempo real
  for (const t of tableNames) supabase.channel(`flyer-${t}`).on('postgres_changes', { event: '*', schema: 'public', table: t }, logo).subscribe()
}
