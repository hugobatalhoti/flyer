import { Bell, Camera, Database, DatabaseBackup, Download, Eye, FileSpreadsheet, Monitor, Moon, Palette, Sun, UserRound, WifiOff } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Carregavel } from '@/components/States'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { AcessoCard } from './AcessoCard'
import { baixarBackup } from '@/lib/data/backup'
import { exportarPlanilha } from '@/lib/data/exportarDados'
import { usePeople } from '@/hooks/use-people'
import { useMeuPerfil } from '@/hooks/use-meu-perfil'
import { setDefaultCurrency, useDefaultCurrency } from '@/hooks/use-settings'
import { useAuth } from '@/lib/auth'
import { salvarFotoDePerfil } from '@/lib/avatar'
import { baixarCsv, destinosParaCsv, gastosParaCsv, viagensParaCsv } from '@/lib/csv'
import { destinations, expenses, profiles, trips } from '@/lib/data/store'
import { supabaseConfigurado } from '@/lib/data/supabase'
import { definirDiscreto, useDiscreto } from '@/lib/privacidade'
import { currencies, type Currency, type Profile } from '@/lib/types'

function Preferencia({ id, titulo, texto, valor, aoMudar }: { id: string; titulo: string; texto: string; valor: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div><Label htmlFor={id}>{titulo}</Label><p className="text-sm text-muted-foreground">{texto}</p></div>
      <Switch id={id} checked={valor} onCheckedChange={aoMudar} />
    </div>
  )
}

export function ConfigPage() {
  const { theme, setTheme } = useTheme()
  const moeda = useDefaultCurrency()
  const pessoas = usePeople()
  const { pessoa } = useAuth()
  const eu = useMeuPerfil()
  const parceiro = profiles.useRows().find((p) => p.person !== pessoa)
  const discreto = useDiscreto()
  const [nome, setNome] = useState(eu?.name ?? pessoas[pessoa ?? 'hugo'])
  const [nomeParceiro, setNomeParceiro] = useState(parceiro?.name ?? '')
  const arquivo = useRef<HTMLInputElement>(null)
  const gastos = expenses.useRows()
  const viagens = trips.useRows()
  const dests = destinations.useRows()

  function salvarNomes() {
    if (eu && nome.trim() && nome.trim() !== eu.name) profiles.update(eu.id, { name: nome.trim() })
    if (parceiro && nomeParceiro.trim() && nomeParceiro.trim() !== parceiro.name) profiles.update(parceiro.id, { name: nomeParceiro.trim() })
    toast.success('Nomes salvos.')
  }
  async function foto(f?: File) {
    if (!f || !eu) return
    try { await salvarFotoDePerfil(eu.id, f); toast.success('Foto atualizada.') } catch (e) { toast.error(e instanceof Error ? e.message : 'Não consegui salvar a foto.') }
  }
  const pref = (campo: keyof Pick<Profile, 'notify_expenses' | 'notify_goals' | 'notify_trips' | 'notify_reminders'>) => (v: boolean) => eu && profiles.update(eu.id, { [campo]: v })

  const [params, setParams] = useSearchParams()
  const abas = ['perfil', 'aparencia', 'notificacoes', 'privacidade', 'dados']
  const aba = abas.includes(params.get('aba') ?? '') ? (params.get('aba') as string) : 'perfil'

  return (
    <>
      <PageHeader titulo="Configurações" descricao="Perfil, aparência, notificações, privacidade e dados." />
      <Carregavel>
        {!supabaseConfigurado && (
          <Alert className="mb-4">
            <WifiOff className="size-4" aria-hidden />
            <AlertTitle>Modo local</AlertTitle>
            <AlertDescription>O app ainda não está conectado ao Supabase, então os dados ficam só neste aparelho. Veja o README para conectar e compartilhar com a Cecília.</AlertDescription>
          </Alert>
        )}
        <Tabs value={aba} onValueChange={(v) => setParams({ aba: v }, { replace: true })} className="gap-4">
          <TabsList className="grid h-auto w-full grid-cols-5 select-none sm:w-fit sm:grid-cols-none sm:grid-flow-col" aria-label="Seções das configurações">
            {([['perfil', 'Perfil', UserRound], ['aparencia', 'Aparência', Palette], ['notificacoes', 'Notificações', Bell], ['privacidade', 'Privacidade', Eye], ['dados', 'Dados', Database]] as const).map(([v, r, Icone]) => (
              <TabsTrigger key={v} value={v} className="min-h-11 min-w-0 px-0 text-[10.5px] tracking-tight sm:flex-none sm:px-3 sm:text-sm sm:tracking-normal md:min-h-8"><Icone aria-hidden className="max-sm:hidden" /><span className="truncate">{r}</span></TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="perfil" className="grid max-w-2xl gap-4">
            <Card>
              <CardHeader><CardTitle>Perfil</CardTitle><CardDescription>Foto e nomes. Aparecem no acerto de contas, nos gastos e nas metas.</CardDescription></CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex items-center gap-4">
                  <PessoaAvatar person={pessoa ?? 'hugo'} anel className="size-16 text-lg" />
                  <div>
                    <input ref={arquivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Escolher foto de perfil" onChange={(e) => { void foto(e.target.files?.[0]); e.target.value = '' }} />
                    <Button variant="outline" onClick={() => arquivo.current?.click()}><Camera aria-hidden />Alterar foto</Button>
                    <p className="mt-1 text-xs text-muted-foreground">A imagem é reduzida para 256 px no seu aparelho antes de ser guardada.</p>
                  </div>
                </div>
                <div className="grid gap-1.5"><Label htmlFor="meu-nome">Seu nome</Label><Input id="meu-nome" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
                <div className="grid gap-1.5"><Label htmlFor="nome-par">Nome do parceiro(a)</Label><Input id="nome-par" value={nomeParceiro} onChange={(e) => setNomeParceiro(e.target.value)} /></div>
                <div><Button variant="secondary" onClick={salvarNomes}>Salvar nomes</Button></div>
              </CardContent>
            </Card>
            <AcessoCard />
          </TabsContent>

          <TabsContent value="aparencia" className="max-w-2xl">
            <Card>
              <CardHeader><CardTitle>Aparência</CardTitle><CardDescription>A escolha fica salva neste aparelho.</CardDescription></CardHeader>
              <CardContent className="grid gap-4">
                <RadioGroup value={theme} onValueChange={setTheme} aria-label="Tema" className="grid-cols-1 gap-2 sm:grid-cols-3">
                  {([['light', Sun, 'Claro'], ['dark', Moon, 'Escuro'], ['system', Monitor, 'Sistema']] as const).map(([v, Icone, rotulo]) => (
                    <Label key={v} htmlFor={`tema-${v}`} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 font-normal"><RadioGroupItem id={`tema-${v}`} value={v} /><Icone aria-hidden className="size-4" />{rotulo}</Label>
                  ))}
                </RadioGroup>
                <div className="grid gap-1.5">
                  <Label htmlFor="moeda">Moeda padrão das viagens novas</Label>
                  <Select value={moeda} onValueChange={(v) => setDefaultCurrency(v as Currency)}>
                    <SelectTrigger id="moeda" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>{currencies.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notificacoes" className="max-w-2xl">
            <Card>
              <CardHeader><CardTitle>Notificações</CardTitle><CardDescription>O que {parceiro?.name ?? 'o parceiro'} faz e que avisa você, e os lembretes das viagens.</CardDescription></CardHeader>
              <CardContent className="grid gap-4">
                <Preferencia id="n-gastos" titulo="Gastos" texto="Quando um gasto novo for registrado." valor={eu?.notify_expenses ?? true} aoMudar={pref('notify_expenses')} />
                <Preferencia id="n-metas" titulo="Metas" texto="Quando um valor for guardado numa meta." valor={eu?.notify_goals ?? true} aoMudar={pref('notify_goals')} />
                <Preferencia id="n-viagens" titulo="Viagens" texto="Quando uma viagem for criada ou alterada." valor={eu?.notify_trips ?? true} aoMudar={pref('notify_trips')} />
                <Preferencia id="n-lembretes" titulo="Contagem regressiva" texto="Lembretes faltando 30, 15, 7 e 1 dia para cada viagem." valor={eu?.notify_reminders ?? true} aoMudar={pref('notify_reminders')} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="privacidade" className="max-w-2xl">
            <Card>
              <CardHeader><CardTitle>Privacidade</CardTitle></CardHeader>
              <CardContent>
                <Preferencia id="discreto" titulo="Modo discreto" texto="Esconde os valores em R$ nas telas (aparecem como •,••). Também há um botão de olho no topo da tela, sempre sincronizado com esta opção." valor={discreto} aoMudar={(v) => { definirDiscreto(v); if (eu) profiles.update(eu.id, { hide_values: v }) }} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="dados" className="max-w-2xl">
            <Card>
              <CardHeader><CardTitle>Dados</CardTitle><CardDescription>Leve tudo para o Excel ou para o Google Planilhas.</CardDescription></CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
                  <div><p className="font-medium">Planilha completa (.xlsx)</p><p className="text-sm text-muted-foreground">Uma aba para cada área: destinos, viagens, gastos, acerto de contas, orçamentos, metas, aportes, checklist e roteiro.</p></div>
                  <Button onClick={() => void exportarPlanilha()}><FileSpreadsheet aria-hidden />Exportar planilha</Button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
                  <div><p className="font-medium">Backup completo (.json)</p><p className="text-sm text-muted-foreground">Cópia de segurança de tudo o que está neste aparelho. Guarde em lugar seguro.</p></div>
                  <Button variant="outline" onClick={baixarBackup}><DatabaseBackup aria-hidden />Baixar backup</Button>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Arquivos CSV avulsos</p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => baixarCsv('flyer-gastos.csv', gastosParaCsv(gastos, viagens, pessoas))}><Download aria-hidden />Gastos</Button>
                    <Button variant="outline" onClick={() => baixarCsv('flyer-viagens.csv', viagensParaCsv(viagens, gastos))}><Download aria-hidden />Viagens</Button>
                    <Button variant="outline" onClick={() => baixarCsv('flyer-destinos.csv', destinosParaCsv(dests))}><Download aria-hidden />Destinos</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </Carregavel>
    </>
  )
}
