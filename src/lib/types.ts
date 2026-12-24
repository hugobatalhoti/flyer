// Tipos = linhas das tabelas do Supabase (supabase/migrations). O app usa exatamente estes nomes.
export type Person = 'hugo' | 'cecilia'
export type Currency = 'BRL' | 'USD' | 'EUR' | 'CLP' | 'ARS'
export const currencies: Currency[] = ['BRL', 'USD', 'EUR', 'CLP', 'ARS']

export type DestinationStatus = 'sonho' | 'planejando' | 'reservado' | 'visitado'
export type TripStatus = 'planejando' | 'reservada' | 'concluida'
export type Category = 'locomocao' | 'hospedagem' | 'alimentacao' | 'passeios' | 'compras' | 'outros'
export type GoalKind = 'financeira_viagem' | 'financeira_geral' | 'quantidade'
export type GoalStatus = 'ativa' | 'concluida' | 'arquivada'

export type Row = { id: string; created_at: string; updated_at: string }

export type Profile = Row & {
  person: Person; name: string; email: string | null
  avatar_url: string | null
  hide_values: boolean // modo discreto: borra valores em R$
  notify_expenses: boolean; notify_goals: boolean; notify_trips: boolean; notify_reminders: boolean; notify_flights: boolean
  color_key: Person // chave da cor da pessoa (tokens --person-hugo e --person-cecilia)
}
/** coords_ok: false enquanto as coordenadas são provisórias (centro do país) ou ainda não foram buscadas. */
export type Place = { place: string; country_code: string; latitude: number | null; longitude: number | null; coords_ok: boolean }
/** De onde veio a foto de capa. "nenhuma" marca que a busca automática já foi tentada sem sucesso (evita repetir). */
export type CoverSource = 'wikipedia' | 'upload' | 'link' | 'nenhuma'
export type Destination = Row & Place & {
  /** Estado (UF), só para destinos do Brasil: "Paraty, RJ". */
  state_code: string | null
  ideal_season: string
  estimated_budget: number | null
  notes: string
  status: DestinationStatus
  /** Status antes da automação (sonho → planejando → visitado); permite voltar se a viagem for excluída. */
  status_anterior: DestinationStatus | null
  cover_url: string | null
  cover_source: CoverSource | null
  cover_attribution: string | null
}
export type Trip = Row & Place & {
  name: string
  destination_id: string | null
  start_date: string
  end_date: string
  budget: number
  currency: Currency
  status: TripStatus
  approx_total: number | null // só para viagens passadas cadastradas sem gastos detalhados
  /** O checklist já foi gerado a partir do catálogo (acontece uma única vez, na primeira abertura). */
  checklist_seeded: boolean
  /** Hospedagem: ponto de partida do roteiro (opcional). Sem nome, vale o orçamento de hospedagem escolhido. */
  lodging_name: string | null; lodging_address: string | null; lodging_lat: number | null; lodging_lng: number | null
}
export type Expense = Row & {
  trip_id: string
  amount: number
  currency: Currency
  exchange_rate: number // 1 unidade da moeda = X reais
  category: Category
  spent_on: string
  description: string
  paid_by: Person
  share_hugo: number // % do Hugo (0 a 100); padrão 100 para quem pagou
  receipt_path: string | null
}
export type Settlement = Row & { trip_id: string | null; from_person: Person; to_person: Person; amount: number; paid_on: string }
export type Goal = Row & {
  kind: GoalKind
  title: string
  target_amount: number | null
  target_quantity: number | null
  deadline: string | null
  year: number | null
  trip_id: string | null
  destination_id: string | null
  status: GoalStatus
  sort_order?: number | null // ordem escolhida pelo casal ao arrastar; vazio = no fim, pela criação
  scope: 'casal' // a meta é sempre do casal: o valor-alvo é o total para os dois
  base_amount: number | null // "antes da viagem": parte do valor-alvo vinda do orçamento escolhido
  planned_costs: CustosPrevistos // estimativas na viagem (valores do casal; alimentação e transporte são por dia)
  monthly_checks?: import('./planoMensal').Respostas // resposta de cada pessoa em cada mês: "Guardei" / "Não guardei"
}
export type CustosPrevistos = { alimentacao?: number; transporte?: number; passeios?: number; compras?: number; outros?: number }
export type GoalContribution = Row & { goal_id: string; amount: number; contributed_on: string; person: Person; note: string }
export type PriceWatch = Row & {
  destination_id: string
  label: string
  origin: string
  destination_code: string
  window_start: string
  window_end: string
  target_price: number // por pessoa; 0 = sem valor, avisa só pelo histórico da rota
  max_stops?: number | null // null = tanto faz
}
/** `departure_on`/`return_on`: só quando o preço é de dias próximos aos do alerta. Preço por pessoa. */
export type PriceLog = Row & { watch_id: string; observed_on: string; price: number; airline: string; departure_on?: string | null; return_on?: string | null }
export type ChecklistCategory = 'documentos' | 'roupas' | 'higiene' | 'eletronicos' | 'conforto' | 'antes' | 'reservas' | 'mala' | 'outros'
export type ChecklistItem = Row & {
  trip_id: string; text: string; done: boolean
  owner: Person // de quem é o checklist
  created_by: Person
  checked_by: Person | null
  checked_at: string | null
  category: ChecklistCategory | null
  /** Chave do item no catálogo (único por viagem e pessoa); null nos itens digitados à mão. */
  catalog_key: string | null
}
export type CustoDoItem = { valor: number; refeicao?: boolean; transporteIncluso?: boolean }
export type ItineraryItem = Row & {
  trip_id: string; day: string | null // sem dia = "Ideia"
  title: string; time: string | null; place: string; notes: string
  place_name: string | null; place_lat: number | null; place_lng: number | null // coordenadas vêm do geocoding automático
  opening_hours: string; open_time: string | null; close_time: string | null; open_24h: boolean
  duration_min: number | null
  sort_order: number | null // ordem entre itens sem horário (ordenação por proximidade)
  seed_key: string | null // item criado automaticamente (único por viagem)
  /** Custo estimado por pessoa. `refeicao`: sai da verba de comida; `transporteIncluso`: o preço já conta o transporte. */
  cost_info?: CustoDoItem | null
}

/** Cada orçamento pertence a UMA categoria; comparações nunca misturam categorias. */
export type BudgetCategory = 'hospedagem' | 'passagem' | 'pacote'
export type Budget = Row & {
  trip_id: string; name: string
  category: BudgetCategory
  kind: string // tipo (Hotel, Avião, Tour guiado…), da lista da categoria
  amount: number; currency: Currency; exchange_rate: number // 1 unidade da moeda = X reais
  per_person: boolean // true: o valor informado é por pessoa (o total do casal é o dobro)
  quality: number | null // 0 a 10, passo 0,5
  link: string
  includes: string[]; pros: string[]; cons: string[]
  notes: string
  chosen: boolean
  extras: CustoAdicional[] // custos adicionais (taxas, bagagem extra…)
  schedule: Horarios // horários opcionais, "HH:MM" em 24 h
}
export type CustoAdicional = { id: string; name: string; amount: number; per_person: boolean } // na moeda do orçamento
export type Horarios = {
  ida_saida?: string; ida_chegada?: string; ida_dia?: '0' | '1' // dia da chegada: mesmo dia ou +1
  volta_saida?: string; volta_chegada?: string; volta_dia?: '0' | '1'
  conexoes?: '0' | '1' | '2' | '3' // 3 = três ou mais
  checkin?: string; checkout?: string // hospedagem
  inicio?: string; fim?: string // pacotes
  noites?: string // hospedagem: noites pagas (a viagem pode ter noites na estrada)
}
/** Opção criada à mão (incluso, prós ou contras), salva para reutilizar; visível para os dois. */
export type BudgetField = 'includes' | 'pros' | 'cons'
export type BudgetCustomOption = Row & { category: BudgetCategory; kind: string | null; field: BudgetField; label: string }
/** Tabela do modelo antigo (orçamento com itens). Os dados foram convertidos em orçamentos por categoria; a tabela segue guardada. */
export type LegacyBudgetItem = Row & {
  budget_id: string; category: string; kind: string; description: string
  amount: number; currency: Currency; exchange_rate: number; per_person: boolean
}
/** Um "livro" da estante de Recordações: a história de um lugar visitado. */
export type SpineColor = 'branco' | 'cinza_claro' | 'cinza' | 'grafite' | 'preto' | 'aqua' | 'azul_acinzentado' | 'verde_salvia' | 'rosa_antigo' | 'lilas' | 'vinho' | 'verde' | 'azul' | 'mostarda' | 'ameixa' // as 5 últimas são antigas (só nos livros que já as têm)
export type CapaFonte = 'padrao' | 'classica' | 'elegante' | 'manuscrita' | 'caderno' | 'moderna'
export type Memory = Row & {
  trip_id: string | null; destination_id: string | null
  title: string; subtitle: string; story: string
  color: SpineColor
  cover_url: string | null // foto da capa (opcional): uma das fotos do livro ou enviada do aparelho
  cover_path: string | null // caminho no bucket quando a foto foi enviada só para a capa
  cover_font: CapaFonte
  happened_on: string | null // "YYYY-MM-DD" do começo da viagem (ordena a estante)
}
export type MemoryPhoto = Row & {
  memory_id: string
  url: string // endereço público (Supabase) ou data URL (modo local)
  storage_path: string | null
  caption: string
  sort_order: number
}

export type NotificationKind = 'gasto' | 'meta' | 'viagem' | 'lembrete' | 'sistema' | 'recordacao' | 'passagem'
export type Notification = Row & {
  from_person: Person | null // null: aviso do sistema (lembretes)
  to_person: Person; kind: NotificationKind; title: string; message: string; link: string | null; read_at: string | null
  milestone_key: string | null // viagem:marco, só nos lembretes de contagem regressiva (único por pessoa)
}

export const labels = {
  budgetCategory: { hospedagem: 'Hospedagem', passagem: 'Passagem', pacote: 'Pacotes' } as Record<BudgetCategory, string>,
  checklistCategory: { documentos: 'Documentos e dinheiro', roupas: 'Roupas e calçados', higiene: 'Higiene e saúde', eletronicos: 'Eletrônicos', conforto: 'Conforto e extras', antes: 'Antes de sair', reservas: 'Reservas', mala: 'Mala', outros: 'Outros' } as Record<ChecklistCategory, string>,
  destinationStatus: { sonho: 'Sonho', planejando: 'Planejando', reservado: 'Reservado', visitado: 'Visitado' } as Record<DestinationStatus, string>,
  tripStatus: { planejando: 'Planejando', reservada: 'Reservada', concluida: 'Concluída' } as Record<TripStatus, string>,
  category: {
    locomocao: 'Locomoção',
    hospedagem: 'Hospedagem',
    alimentacao: 'Alimentação',
    passeios: 'Passeios',
    compras: 'Compras',
    outros: 'Outros',
  } as Record<Category, string>,
  goalStatus: { ativa: 'Ativa', concluida: 'Concluída', arquivada: 'Arquivada' } as Record<GoalStatus, string>,
  goalKind: {
    financeira_viagem: 'Financeira de viagem',
    financeira_geral: 'Financeira geral',
    quantidade: 'Quantidade',
  } as Record<GoalKind, string>,
}
