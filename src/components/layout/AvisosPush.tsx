import { BellRing, Share } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ativarNotificacoes, estadoPush, marcarOfertaVista, type EstadoPush } from '@/lib/push'

/**
 * Convite para ativar os avisos no aparelho. O pedido de permissão só sai de um toque no botão
 * (regra do iOS) e, no iPhone, só funciona com o app instalado na tela inicial.
 */
export function AvisosPush({ className, aoResolver }: { className?: string; aoResolver?: () => void }) {
  const [estado, setEstado] = useState<EstadoPush>(estadoPush)
  const [ocupado, setOcupado] = useState(false)
  if (estado === 'indisponivel' || estado === 'ativo') return null
  async function ativar() {
    setOcupado(true)
    try { setEstado(await ativarNotificacoes()) } finally { setOcupado(false); aoResolver?.() }
  }
  return (
    <div className={`grid gap-3 rounded-xl ring-1 ring-border bg-card p-4 ${className ?? ''}`}>
      <div className="flex items-start gap-3">
        {estado === 'instalar' ? <Share className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden /> : <BellRing className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden />}
        <div className="min-w-0">
          <p className="text-sm font-medium">Receber avisos neste aparelho</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {estado === 'instalar' && 'No iPhone, instale o app primeiro: toque em Compartilhar e depois em Adicionar à Tela de Início. Depois, abra o Flyer pelo ícone e volte aqui.'}
            {estado === 'pedir' && 'Saiba na hora quando o outro registrar um gasto, uma viagem ou uma recordação.'}
            {estado === 'negado' && 'Os avisos estão bloqueados. Libere nas configurações do aparelho (Notificações > Flyer) e abra o app de novo.'}
          </p>
        </div>
      </div>
      {estado === 'pedir' && (
        <div className="flex gap-2">
          <Button className="h-11 flex-1" onClick={() => void ativar()} disabled={ocupado}>Ativar notificações</Button>
          <Button variant="ghost" className="h-11" onClick={() => { marcarOfertaVista(); aoResolver?.() }}>Agora não</Button>
        </div>
      )}
    </div>
  )
}
