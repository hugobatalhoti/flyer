import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const mac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)
const Ctrl = mac ? '⌘' : 'Ctrl'
const atalhos: [string[], string][] = [
  [[Ctrl, 'K'], 'Pesquisar e ações rápidas (registrar gasto, nova viagem, tema, exportar…)'],
  [[Ctrl, 'B'], 'Recolher ou abrir o menu lateral'],
  [['G', 'depois V'], 'Ir para Viagens (M: Metas, D: Destinos, P: Mapa, R: Recordações, I: Visão geral, C: Configurações)'],
  [['Enter'], 'Adicionar o item digitado no checklist'],
  [['Esc'], 'Fechar janelas, menus e a pesquisa'],
  [['Tab'], 'Ir ao próximo campo ou botão'],
  [['+', '−'], 'Aproximar ou afastar o mapa (com o mapa selecionado)'],
  [['←', '↑', '→', '↓'], 'Mover o mapa (com o mapa selecionado)'],
]
const dicas = [
  'Os dados ficam salvos no aparelho e sobem sozinhos quando houver internet.',
  'Na aba Orçamento, escolha uma opção em cada categoria: a soma vira o previsto da viagem.',
  'O modo discreto troca os valores em R$ por pontinhos. Ótimo para mostrar a tela em público.',
  'Arraste o dedo ou o mouse no calendário para escolher o período da viagem de uma vez.',
]

/** Janela "Atalhos e ajuda": atalhos do teclado e dicas rápidas. */
export function AtalhosDialog({ aberto, aoMudar }: { aberto: boolean; aoMudar: (a: boolean) => void }) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>Atalhos e ajuda</DialogTitle><DialogDescription>Teclas rápidas e dicas para usar o Flyer.</DialogDescription></DialogHeader>
        <dl className="grid gap-2.5 text-sm">
          {atalhos.map(([teclas, texto]) => (
            <div key={texto} className="grid grid-cols-[7rem_1fr] items-center gap-3">
              <dt className="flex flex-wrap gap-1">{teclas.map((t) => <kbd key={t} className="rounded-md border bg-muted px-1.5 py-0.5 font-mono text-xs">{t}</kbd>)}</dt>
              <dd className="text-muted-foreground">{texto}</dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Dicas</h3>
          <ul className="grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground">{dicas.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      </DialogContent>
    </Dialog>
  )
}
