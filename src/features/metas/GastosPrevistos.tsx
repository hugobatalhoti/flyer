import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { lerNumero, numeroValido } from '@/components/Money'
import { formatarMoeda } from '@/lib/finance'
import { categoriasCusto, paraCasal, textoPorDia, type ChaveCusto } from '@/lib/metaCustos'
import type { CustosPrevistos } from '@/lib/types'

/** Estado de cada linha: valor pronto escolhido (ou "nenhum"/"outro") e o texto do outro valor. */
export type LinhaCustoEstado = { sel: string; outro: string }
export type CustosEstado = Record<ChaveCusto, LinhaCustoEstado>

export const custosVazios = (): CustosEstado => Object.fromEntries(categoriasCusto.map((c) => [c.chave, { sel: 'nenhum', outro: '' }])) as CustosEstado

/** Do valor salvo (casal) para o estado da tela. */
export function custosParaEstado(custos: CustosPrevistos): CustosEstado {
  const e = custosVazios()
  for (const c of categoriasCusto) {
    const v = custos[c.chave]
    if (v == null || (v === 0 && !c.opcoes.includes(0))) continue
    e[c.chave] = c.opcoes.includes(v) ? { sel: String(v), outro: '' } : { sel: 'outro', outro: String(v).replace('.', ',') }
  }
  return e
}
/** Do estado da tela para valores do casal (o que foi digitado vale por pessoa quando "por pessoa" está ligado). */
export function estadoParaCustos(e: CustosEstado, porPessoa: boolean): CustosPrevistos {
  const r: CustosPrevistos = {}
  for (const c of categoriasCusto) {
    const l = e[c.chave]
    const v = l.sel === 'nenhum' ? 0 : l.sel === 'outro' ? (numeroValido(l.outro) ? lerNumero(l.outro) : 0) : Number(l.sel)
    if (v > 0 || (l.sel !== 'nenhum' && c.opcoes.includes(0))) r[c.chave] = paraCasal(v, porPessoa)
  }
  return r
}

export function GastosPrevistos({ estado, aoMudar, porPessoa, dias }: { estado: CustosEstado; aoMudar: (e: CustosEstado) => void; porPessoa: boolean; dias: number }) {
  const mudar = (chave: ChaveCusto, l: LinhaCustoEstado) => aoMudar({ ...estado, [chave]: l })
  const casal = estadoParaCustos(estado, porPessoa)
  return (
    <ul className="grid gap-3">
      {categoriasCusto.map((c) => {
        const l = estado[c.chave]
        const id = `custo-${c.chave}`
        const valor = casal[c.chave] ?? 0
        return (
          <li key={c.chave} className="grid min-w-0 gap-1.5">
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center gap-3">
              <Label htmlFor={id} className="min-w-0 leading-snug font-normal">{c.rotulo}<span className="block text-xs text-muted-foreground">{c.porDia ? 'por dia do casal' : 'total'}{porPessoa ? ' · por pessoa' : ''}</span></Label>
              <Select value={l.sel} onValueChange={(v) => mudar(c.chave, { ...l, sel: v })}>
                <SelectTrigger id={id} className="w-full min-w-0"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Sem estimativa</SelectItem>
                  {c.opcoes.map((o) => <SelectItem key={o} value={String(o)}>{formatarMoeda(o)}</SelectItem>)}
                  <SelectItem value="outro">Outro valor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {l.sel === 'outro' && (
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center gap-3">
                <Label htmlFor={`${id}-outro`} className="text-sm font-normal text-muted-foreground">Outro valor (R$)</Label>
                <Input id={`${id}-outro`} inputMode="decimal" value={l.outro} onChange={(e) => mudar(c.chave, { ...l, outro: e.target.value })} placeholder="0,00" />
              </div>
            )}
            {c.porDia && valor > 0 && <p className="text-right text-sm text-muted-foreground" aria-live="polite">{textoPorDia(valor, dias)}</p>}
            {porPessoa && !c.porDia && valor > 0 && <p className="text-right text-sm text-muted-foreground">{formatarMoeda(valor)} para o casal</p>}
          </li>
        )
      })}
    </ul>
  )
}
