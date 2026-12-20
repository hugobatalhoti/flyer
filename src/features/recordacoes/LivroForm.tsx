import { useState } from 'react'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { memories, removerRecordacao, trips } from '@/lib/data/store'
import { formatarData } from '@/lib/finance'
import type { Memory, SpineColor } from '@/lib/types'
import { cn } from '@/lib/utils'
import { corPadrao, cores, couro, listaCores } from './cores'
import { toast } from 'sonner'

const SEM_VIAGEM = 'sem'

export function LivroFormDialog({ aberto, aoMudar, livro, aoCriar, aoExcluir }: { aberto: boolean; aoMudar: (a: boolean) => void; livro?: Memory; aoCriar?: (m: Memory) => void; aoExcluir?: () => void }) {
  return (
    <ResponsiveDialog aberto={aberto} aoMudar={aoMudar} titulo={livro ? 'Editar livro' : 'Nova história'} descricao="Cada livro conta a história de um lugar que vocês visitaram.">
      {aberto && <Formulario livro={livro} aoFechar={() => aoMudar(false)} aoCriar={aoCriar} aoExcluir={aoExcluir} />}
    </ResponsiveDialog>
  )
}

function Formulario({ livro, aoFechar, aoCriar, aoExcluir }: { livro?: Memory; aoFechar: () => void; aoCriar?: (m: Memory) => void; aoExcluir?: () => void }) {
  const viagens = trips.useRows().slice().sort((a, b) => b.start_date.localeCompare(a.start_date))
  const [viagem, setViagem] = useState(livro?.trip_id ?? SEM_VIAGEM)
  const [titulo, setTitulo] = useState(livro?.title ?? '')
  const [subtitulo, setSubtitulo] = useState(livro?.subtitle ?? '')
  const [historia, setHistoria] = useState(livro?.story ?? '')
  const [cor, setCor] = useState<SpineColor>(livro?.color ?? corPadrao(memories.all().length))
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
    const dados = { trip_id: t?.id ?? null, destination_id: t?.destination_id ?? livro?.destination_id ?? null, title: titulo.trim(), subtitle: subtitulo.trim(), story: historia.trim(), color: cor, happened_on: t?.start_date ?? livro?.happened_on ?? null }
    if (livro) { memories.update(livro.id, dados); toast.success('Livro atualizado.') }
    else { const novo = memories.insert(dados); toast.success('Livro novo na estante.'); aoCriar?.(novo) }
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
      <div className="grid gap-1.5">
        <Label htmlFor="lv-historia">A história</Label>
        <Textarea id="lv-historia" value={historia} onChange={(e) => setHistoria(e.target.value)} rows={6} placeholder="Como foi, o que mais marcou, o que vocês comeram, o que não esquecer…" />
      </div>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Cor da capa</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cor da capa">
          {listaCores.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={cor === c} aria-label={cores[c].rotulo} onClick={() => setCor(c)}
              className={cn('h-11 w-9 cursor-pointer rounded-sm border border-foreground/20 ring-offset-2 ring-offset-background transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ring', cor === c ? 'scale-110 ring-2 ring-foreground' : 'hover:scale-105')}
              style={{ background: couro(c) }} />
          ))}
        </div>
      </fieldset>
      <RodapeForm>
        {livro && aoExcluir && (
          <ConfirmDelete titulo={`Excluir “${livro.title}”?`} descricao="O livro e todas as fotos dele saem da estante. Isso não pode ser desfeito." aoConfirmar={() => { removerRecordacao(livro.id); toast.success('Livro excluído.'); aoFechar(); aoExcluir() }}>
            <Button type="button" variant="ghost" className="mr-auto text-destructive hover:text-destructive">Excluir livro</Button>
          </ConfirmDelete>
        )}
        <Button type="button" variant="outline" onClick={aoFechar}>Cancelar</Button>
        <Button type="submit">{livro ? 'Salvar' : 'Criar livro'}</Button>
      </RodapeForm>
    </form>
  )
}
