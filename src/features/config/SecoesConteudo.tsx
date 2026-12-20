import { Camera, Crop, DatabaseBackup, Download, FileSpreadsheet, Monitor, Moon, RefreshCw, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Segmentado } from '@/components/Segmentado'
import { AvisosPush } from '@/components/layout/AvisosPush'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useMeuPerfil } from '@/hooks/use-meu-perfil'
import { usePeople } from '@/hooks/use-people'
import { setDefaultCurrency, useDefaultCurrency } from '@/hooks/use-settings'
import { useAuth } from '@/lib/auth'
import { buscarOriginal, salvarFotoDePerfil } from '@/lib/avatar'
import { baixarCsv, destinosParaCsv, gastosParaCsv, viagensParaCsv } from '@/lib/csv'
import { atualizarTudo } from '@/lib/data/atualizar'
import { baixarBackup } from '@/lib/data/backup'
import { exportarPlanilha } from '@/lib/data/exportarDados'
import { destinations, expenses, profiles, trips, useStatus } from '@/lib/data/store'
import { definirDiscreto, useDiscreto } from '@/lib/privacidade'
import { currencies, type Currency, type Profile } from '@/lib/types'
import { AcessoCard } from './AcessoCard'
import { EditorDeFoto } from './EditorDeFoto'

function Preferencia({ id, titulo, texto, valor, aoMudar }: { id: string; titulo: string; texto: string; valor: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div><Label htmlFor={id}>{titulo}</Label><p className="text-sm text-muted-foreground">{texto}</p></div>
      <Switch id={id} checked={valor} onCheckedChange={aoMudar} />
    </div>
  )
}

/** Conta: foto (com enquadramento), o PRÓPRIO nome, e-mail e senha. O nome do parceiro nunca aparece aqui. */
export function ContaSecao() {
  const { pessoa } = useAuth()
  const eu = useMeuPerfil()
  const pessoas = usePeople()
  const [nome, setNome] = useState(eu?.name ?? pessoas[pessoa ?? 'hugo'])
  const arquivo = useRef<HTMLInputElement>(null)
  const [origem, setOrigem] = useState<Blob | null>(null)

  async function reenquadrar() {
    if (!eu?.avatar_url) return
    try { setOrigem(await buscarOriginal(eu.id, eu.avatar_url)) } catch { toast.error('Não consegui abrir a foto atual.') }
  }
  async function salvarFoto(recorte: Blob, original: Blob) {
    if (!eu) return
    try { await salvarFotoDePerfil(eu.id, recorte, original); toast.success('Foto atualizada.') } catch (e) { toast.error(e instanceof Error ? e.message : 'Não consegui salvar a foto.'); throw e }
  }
  function salvarNome() {
    const n = nome.trim()
    if (!eu || !n) return
    if (n !== eu.name) profiles.update(eu.id, { name: n })
    toast.success('Nome salvo.')
  }
  return (<>
    <Card>
      <CardHeader><CardTitle>Foto e nome</CardTitle><CardDescription>Aparecem no acerto de contas, nos gastos e nas recordações.</CardDescription></CardHeader>
      <CardContent className="grid gap-5">
        <div className="flex items-center gap-4">
          <PessoaAvatar person={pessoa ?? 'hugo'} className="size-24 text-3xl" />
          <div className="grid gap-2">
            <input ref={arquivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Escolher foto de perfil" onChange={(e) => { setOrigem(e.target.files?.[0] ?? null); e.target.value = '' }} />
            <Button variant="outline" className="h-11" onClick={() => arquivo.current?.click()}><Camera aria-hidden />{eu?.avatar_url ? 'Trocar foto' : 'Escolher foto'}</Button>
            {eu?.avatar_url && <Button variant="ghost" className="h-11" onClick={() => void reenquadrar()}><Crop aria-hidden />Reenquadrar</Button>}
          </div>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="meu-nome">Seu nome</Label><Input id="meu-nome" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div><Button variant="secondary" className="h-11" disabled={!nome.trim() || nome.trim() === eu?.name} onClick={salvarNome}>Salvar nome</Button></div>
      </CardContent>
    </Card>
    <AcessoCard />
    <EditorDeFoto origem={origem} aoFechar={() => setOrigem(null)} aoSalvar={salvarFoto} />
  </>)
}

const temas = [['light', 'Claro', Sun], ['dark', 'Escuro', Moon], ['system', 'Sistema', Monitor]] as const
export function AparenciaSecao() {
  const { theme, setTheme } = useTheme()
  const moeda = useDefaultCurrency()
  return (
    <Card>
      <CardHeader><CardTitle>Aparência</CardTitle><CardDescription>A escolha fica salva neste aparelho.</CardDescription></CardHeader>
      <CardContent className="grid gap-4">
        <Segmentado rotulo="Tema" valor={(theme ?? 'light') as 'light' | 'dark' | 'system'} aoMudar={setTheme} opcoes={temas.map(([valor, rotulo, I]) => ({ valor, rotulo, icone: <I aria-hidden /> }))} />
        <div className="grid gap-1.5">
          <Label htmlFor="moeda">Moeda padrão das viagens novas</Label>
          <Select value={moeda} onValueChange={(v) => setDefaultCurrency(v as Currency)}>
            <SelectTrigger id="moeda" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{currencies.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}

export function NotificacoesSecao() {
  const eu = useMeuPerfil()
  const parceiro = profiles.useRows().find((p) => p.person !== eu?.person)
  const pref = (campo: keyof Pick<Profile, 'notify_expenses' | 'notify_goals' | 'notify_trips' | 'notify_reminders'>) => (v: boolean) => eu && profiles.update(eu.id, { [campo]: v })
  return (<>
    <AvisosPush />
    <Card>
      <CardHeader><CardTitle>Notificações</CardTitle><CardDescription>O que {parceiro?.name ?? 'o parceiro'} faz e que avisa você, e os lembretes das viagens.</CardDescription></CardHeader>
      <CardContent className="grid gap-4">
        <Preferencia id="n-gastos" titulo="Gastos" texto="Quando um gasto novo for registrado." valor={eu?.notify_expenses ?? true} aoMudar={pref('notify_expenses')} />
        <Preferencia id="n-viagens" titulo="Viagens e recordações" texto="Quando uma viagem ou um livro de recordações for criado ou alterado." valor={eu?.notify_trips ?? true} aoMudar={pref('notify_trips')} />
        <Preferencia id="n-lembretes" titulo="Contagem regressiva" texto="Lembretes faltando 30, 15, 7 e 1 dia para cada viagem." valor={eu?.notify_reminders ?? true} aoMudar={pref('notify_reminders')} />
      </CardContent>
    </Card>
  </>)
}

export function PrivacidadeSecao() {
  const eu = useMeuPerfil()
  const discreto = useDiscreto()
  return (
    <Card>
      <CardHeader><CardTitle>Privacidade</CardTitle></CardHeader>
      <CardContent>
        <Preferencia id="discreto" titulo="Modo discreto" texto="Esconde os valores em R$ nas telas (aparecem como •,••)." valor={discreto} aoMudar={(v) => { definirDiscreto(v); if (eu) profiles.update(eu.id, { hide_values: v }) }} />
      </CardContent>
    </Card>
  )
}

export function DadosSecao() {
  const pessoas = usePeople()
  const gastos = expenses.useRows(), viagens = trips.useRows(), dests = destinations.useRows()
  const { pendentes, online, sincronizando } = useStatus()
  const [girando, setGirando] = useState(false)
  async function atualizar() { setGirando(true); try { await atualizarTudo() } finally { setGirando(false) } }
  return (<>
    <Card>
      <CardHeader><CardTitle>Sincronização</CardTitle><CardDescription>{!online ? 'Sem internet: o que você fizer fica guardado e é enviado quando voltar.' : sincronizando ? 'Sincronizando…' : pendentes ? `${pendentes} alteraç${pendentes > 1 ? 'ões' : 'ão'} aguardando envio.` : 'Tudo em dia com o servidor.'}</CardDescription></CardHeader>
      <CardContent><Button variant="outline" className="h-11" disabled={girando} onClick={() => void atualizar()}><RefreshCw className={girando ? 'animate-spin' : ''} aria-hidden />Atualizar dados agora</Button></CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle>Exportar</CardTitle><CardDescription>Leve tudo para o Excel ou para o Google Planilhas.</CardDescription></CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
          <div><p className="font-medium">Planilha completa (.xlsx)</p><p className="text-sm text-muted-foreground">Uma aba para cada área: destinos, viagens, gastos, acerto de contas, orçamentos, metas, aportes, checklist e roteiro.</p></div>
          <Button className="h-11" onClick={() => void exportarPlanilha()}><FileSpreadsheet aria-hidden />Exportar planilha</Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
          <div><p className="font-medium">Backup completo (.json)</p><p className="text-sm text-muted-foreground">Cópia de segurança de tudo o que está neste aparelho. Guarde em lugar seguro.</p></div>
          <Button variant="outline" className="h-11" onClick={baixarBackup}><DatabaseBackup aria-hidden />Baixar backup</Button>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Arquivos CSV avulsos</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-11" onClick={() => baixarCsv('flyer-gastos.csv', gastosParaCsv(gastos, viagens, pessoas))}><Download aria-hidden />Gastos</Button>
            <Button variant="outline" className="h-11" onClick={() => baixarCsv('flyer-viagens.csv', viagensParaCsv(viagens, gastos))}><Download aria-hidden />Viagens</Button>
            <Button variant="outline" className="h-11" onClick={() => baixarCsv('flyer-destinos.csv', destinosParaCsv(dests))}><Download aria-hidden />Destinos</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  </>)
}
