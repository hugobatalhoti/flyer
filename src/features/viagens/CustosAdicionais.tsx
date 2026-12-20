import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { lerNumero, numeroValido } from '@/components/Money'
import { TextoCombobox } from '@/components/TextoCombobox'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { adicionaisProntos } from '@/lib/catalogos/orcamento'
import { formatarMoeda } from '@/lib/finance'
import type { BudgetCategory, CustoAdicional, Currency } from '@/lib/types'

/** Lista de custos extras do orçamento: nome (Combobox), valor, base (casal ou por pessoa) e botão de adicionar. */
export function CustosAdicionais({ extras, aoMudar, categoria, moeda }: { extras: CustoAdicional[]; aoMudar: (e: CustoAdicional[]) => void; categoria: BudgetCategory; moeda: Currency }) {
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState('')
  const [porPessoa, setPorPessoa] = useState(false)
  const pode = nome.trim() !== '' && numeroValido(valor) && lerNumero(valor) > 0
  const fmt = (n: number) => (moeda === 'BRL' ? formatarMoeda(n) : `${n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} ${moeda}`)
  function adicionar() {
    if (!pode) return
    aoMudar([...extras, { id: crypto.randomUUID(), name: nome.trim(), amount: lerNumero(valor), per_person: porPessoa }])
    setNome(''); setValor(''); setPorPessoa(false)
  }
  return (
    <div className="grid gap-3">
      {extras.length > 0 && (
        <ul className="grid gap-1.5" aria-label="Custos adicionais">
          {extras.map((e) => (
            <li key={e.id} className="flex min-w-0 items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate" title={e.name}>{e.name}</span>
              <span className="shrink-0 text-muted-foreground">{e.per_person ? 'por pessoa' : 'casal'}</span>
              <span className="shrink-0 font-medium">{fmt(e.amount)}</span>
              <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`Remover ${e.name}`} onClick={() => aoMudar(extras.filter((x) => x.id !== e.id))}><Trash2 aria-hidden /></Button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 rounded-md border border-dashed p-3">
        <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 gap-1.5"><Label htmlFor="extra-nome">Nome</Label><TextoCombobox id="extra-nome" valor={nome} aoMudar={setNome} opcoes={adicionaisProntos[categoria]} placeholder="Escolha ou digite" /></div>
          <div className="grid min-w-0 gap-1.5"><Label htmlFor="extra-valor">Valor ({moeda})</Label><Input id="extra-valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar() } }} /></div>
        </div>
        <RadioGroup value={porPessoa ? 'pessoa' : 'casal'} onValueChange={(v) => setPorPessoa(v === 'pessoa')} aria-label="Base do valor adicional" className="grid grid-cols-2 gap-2">
          <Label htmlFor="extra-casal" className="flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 font-normal"><RadioGroupItem id="extra-casal" value="casal" className="shrink-0" /><span className="truncate">Casal</span></Label>
          <Label htmlFor="extra-pessoa" className="flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 font-normal"><RadioGroupItem id="extra-pessoa" value="pessoa" className="shrink-0" /><span className="truncate">Por pessoa</span></Label>
        </RadioGroup>
        <Button type="button" variant="outline" onClick={adicionar} disabled={!pode} className="justify-self-start"><Plus aria-hidden />Adicionar custo</Button>
      </div>
    </div>
  )
}
