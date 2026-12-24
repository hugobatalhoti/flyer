import { useState } from 'react'
import { toast } from 'sonner'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { avisoDeLivro } from '@/lib/avisos'
import { memories, notificarParceiro, trips } from '@/lib/data/store'
import { formatarData } from '@/lib/finance'
import type { Memory } from '@/lib/types'
import { corPadrao } from './cores'

export const SEM_VIAGEM = 'sem'

/** Livro novo: só o essencial (viagem, título e subtítulo). Cor, capa, fonte, história e fotos se ajustam depois, no menu do livro. */
export function LivroFormDialog({ aberto, aoMudar, aoCriar }: { aberto: boolean; aoMudar: (a: boolean) => void; aoCriar?: (m: Memory) => void }) {
  return (
    <ResponsiveDialog aberto={aberto} aoMudar={aoMudar} titulo="Nova história" descricao="Cada livro conta a história de um lugar que vocês visitaram.">
      {aberto && <Formulario aoFechar={() => aoMudar(false)} aoCriar={aoCriar} />}
    </ResponsiveDialog>
  )
}

function Formulario({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar?: (m: Memory) => void }) {
  const viagens = trips.useRows().slice().sort((a, b) => b.start_date.localeCompare(a.start_date))
  const [viagem, setViagem] = useState(SEM_VIAGEM)
  const [titulo, setTitulo] = useState('')
  const [subtitulo, setSubtitulo] = useState('')
  const [erro, setErro] = useState('')

  function escolherViagem(v: string) {
    setViagem(v)
    const t = trips.all().find((x) => x.id === v)
    if (t) {
      if (!titulo.trim()) setTitulo(t.place || t.name)
      if (!subtitulo.trim()) setSubtitulo(`${formatarData(t.start_date)} a ${formatarData(t.end_date)}`)
    }
  }
  function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!titulo.trim()) { setErro('Dê um título ao livro.'); return }
    const t = trips.all().find((x) => x.id === viagem)
    const novo = memories.insert({ trip_id: t?.id ?? null, destination_id: t?.destination_id ?? null, title: titulo.trim(), subtitle: subtitulo.trim(), story: '', color: corPadrao(memories.all().length), cover_url: null, cover_path: null, cover_font: 'padrao', happened_on: t?.start_date ?? null })
    notificarParceiro('recordacao', (quem) => avisoDeLivro(quem, novo.title), `/recordacoes/${novo.id}`)
    toast.success('Livro novo na estante.')
    aoCriar?.(novo)
    aoFechar()
  }
  return (
    <form onSubmit={salvar} className="grid gap-4 pb-2">
      <div className="grid gap-1.5">
        <Label htmlFor="lv-viagem">Viagem (opcional)</Label>
        <Select value={viagem} onValueChange={escolherViagem}>
          <SelectTrigger id="lv-viagem" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={SEM_VIAGEM}>Sem viagem ligada</SelectItem>
            {viagens.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} · {formatarData(t.start_date)}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">Ligar a uma viagem traz as datas e o resumo dos gastos para dentro do livro.</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="lv-titulo">Título</Label>
        <Input id="lv-titulo" value={titulo} onChange={(e) => { setTitulo(e.target.value); setErro('') }} maxLength={60} aria-invalid={!!erro} aria-describedby={erro ? 'lv-erro' : undefined} />
        {erro && <p id="lv-erro" className="text-sm text-destructive" role="alert">{erro}</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="lv-sub">Subtítulo (opcional)</Label>
        <Input id="lv-sub" value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} maxLength={80} placeholder="Ex.: o fim de semana das Cataratas" />
      </div>
      <RodapeForm>
        <Button type="button" variant="outline" className="h-11" onClick={aoFechar}>Cancelar</Button>
        <Button type="submit" className="h-11">Criar livro</Button>
      </RodapeForm>
    </form>
  )
}
