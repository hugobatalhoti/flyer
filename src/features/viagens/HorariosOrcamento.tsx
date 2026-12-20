import { Moon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { avisosDeHorario, duracaoIda, duracaoVolta, formatarDuracao, formatarTempoNoDestino, resumoDeHorarios, tempoNoDestino, type Aviso } from '@/lib/horarios'
import type { Budget, BudgetCategory, Horarios, Trip } from '@/lib/types'

type Campo = keyof Horarios

/** Aviso discreto (texto + ícone, nunca só cor) para horários desconfortáveis. */
export function AvisoHorario({ aviso }: { aviso: Pick<Aviso, 'texto'> }) {
  return <Badge variant="outline" className="gap-1"><Moon aria-hidden />{aviso.texto}</Badge>
}

/** Seção "Horários" do orçamento: todos os campos são opcionais (Input type="time", 24 h). */
export function HorariosOrcamento({ categoria, tipo, valor, aoMudar, viagem }: { categoria: BudgetCategory; tipo: string; valor: Horarios; aoMudar: (h: Horarios) => void; viagem: Pick<Trip, 'start_date' | 'end_date'> }) {
  const definir = (campo: Campo, v: string) => {
    const novo = { ...valor, [campo]: v } as Record<string, string>
    if (v === '') delete novo[campo]
    aoMudar(novo as Horarios)
  }
  const hora = (campo: Campo, rotulo: string) => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`h-${campo}`}>{rotulo}</Label>
      <Input id={`h-${campo}`} type="time" step={60} lang="pt-BR" value={(valor[campo] as string | undefined) ?? ''} onChange={(e) => definir(campo, e.target.value)} />
    </div>
  )
  const dia = (campo: 'ida_dia' | 'volta_dia') => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`h-${campo}`}>Dia da chegada</Label>
      <Select value={valor[campo] ?? '0'} onValueChange={(v) => definir(campo, v)}>
        <SelectTrigger id={`h-${campo}`} className="w-full min-w-0"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="0">Mesmo dia</SelectItem><SelectItem value="1">+1 dia</SelectItem></SelectContent>
      </Select>
    </div>
  )

  if (categoria === 'hospedagem') return <div className="grid gap-3 sm:grid-cols-2">{hora('checkin', 'Check-in a partir de')}{hora('checkout', 'Check-out até')}</div>
  if (categoria === 'pacote') return <div className="grid gap-3 sm:grid-cols-2">{hora('inicio', 'Horário de início')}{hora('fim', 'Horário de término')}</div>

  const carroProprio = tipo === 'Carro próprio'
  const avisos = avisosDeHorario(valor)
  const [ida, volta] = [duracaoIda(valor), duracaoVolta(valor)]
  const noDestino = tempoNoDestino(valor, viagem.start_date, viagem.end_date)
  return (
    <div className="grid gap-4">
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">{carroProprio ? 'Saída e chegada prevista' : 'Ida'}</legend>
        <div className={carroProprio ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-3'}>{hora('ida_saida', 'Saída')}{hora('ida_chegada', carroProprio ? 'Chegada prevista' : 'Chegada')}{dia('ida_dia')}</div>
      </fieldset>
      {!carroProprio && (
        <>
          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">Volta</legend>
            <div className="grid gap-3 sm:grid-cols-3">{hora('volta_saida', 'Saída')}{hora('volta_chegada', 'Chegada')}{dia('volta_dia')}</div>
          </fieldset>
          <div className="grid min-w-0 gap-1.5 sm:max-w-60">
            <Label htmlFor="h-conexoes">Conexões</Label>
            <Select value={valor.conexoes ?? 'nenhum'} onValueChange={(v) => definir('conexoes', v === 'nenhum' ? '' : v)}>
              <SelectTrigger id="h-conexoes" className="w-full min-w-0"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nenhum">Não informado</SelectItem>
                <SelectItem value="0">Direto</SelectItem><SelectItem value="1">1 conexão</SelectItem><SelectItem value="2">2 conexões</SelectItem><SelectItem value="3">3 ou mais</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      )}
      {(ida != null || volta != null || noDestino != null || avisos.length > 0) && (
        <div className="grid gap-2 rounded-md bg-muted px-3 py-2 text-sm" aria-live="polite">
          {ida != null && <p>Duração da {carroProprio ? 'viagem' : 'ida'}: <strong>{formatarDuracao(ida)}</strong></p>}
          {volta != null && <p>Duração da volta: <strong>{formatarDuracao(volta)}</strong></p>}
          {noDestino != null && <p>Tempo no destino: <strong>{formatarTempoNoDestino(noDestino)}</strong></p>}
          {avisos.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label="Avisos de horário">{avisos.map((a) => <li key={a.campo}><AvisoHorario aviso={a} /></li>)}</ul>}
        </div>
      )}
    </div>
  )
}

/** Leitura dos horários de um orçamento (cards e detalhes): resumo, durações e avisos. */
export function ResumoHorarios({ b, viagem }: { b: Pick<Budget, 'category' | 'kind' | 'schedule'>; viagem: Pick<Trip, 'start_date' | 'end_date'> }) {
  const h = b.schedule ?? {}
  const resumo = resumoDeHorarios(b)
  if (!resumo) return <p className="text-sm text-muted-foreground">Não informado</p>
  const passagem = b.category === 'passagem'
  const [ida, volta] = [duracaoIda(h), duracaoVolta(h)]
  const noDestino = passagem ? tempoNoDestino(h, viagem.start_date, viagem.end_date) : null
  const avisos = passagem ? avisosDeHorario(h) : []
  return (
    <div className="grid gap-1.5 text-sm">
      <p>{resumo}</p>
      {(ida != null || volta != null || noDestino != null) && (
        <p className="text-muted-foreground">
          {[ida != null && `ida ${formatarDuracao(ida)}`, volta != null && `volta ${formatarDuracao(volta)}`, noDestino != null && `${formatarTempoNoDestino(noDestino)} no destino`].filter(Boolean).join(' · ')}
        </p>
      )}
      {avisos.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label="Avisos de horário">{avisos.map((a) => <li key={a.campo}><AvisoHorario aviso={a} /></li>)}</ul>}
    </div>
  )
}
