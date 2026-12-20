import { useEffect, useState } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { useAuth } from '@/lib/auth'
import { estadoPush, inscreverPush, marcarOfertaVista, ofertaJaVista } from '@/lib/push'
import { AvisosPush } from './AvisosPush'

/**
 * Depois do login: se a permissão já foi dada, só garante a inscrição deste aparelho; se ainda não foi pedida,
 * oferece UMA vez (com botão, porque o iOS só aceita o pedido vindo de um toque).
 */
export function OfertaPush() {
  const { logado, modoLocal } = useAuth()
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    if (!logado || modoLocal) return
    const e = estadoPush()
    if (e === 'ativo') { void inscreverPush().catch(() => false); return }
    if ((e === 'pedir' || e === 'instalar') && !ofertaJaVista()) { const t = setTimeout(() => setAberto(true), 1500); return () => clearTimeout(t) }
  }, [logado, modoLocal])
  const fechar = () => { marcarOfertaVista(); setAberto(false) }
  return (
    <Drawer open={aberto} onOpenChange={(a) => { if (!a) fechar() }}>
      <DrawerContent>
        <DrawerHeader className="text-left"><DrawerTitle>Avisos no seu aparelho</DrawerTitle><DrawerDescription>Receba um aviso quando a outra pessoa registrar um gasto, uma viagem ou uma recordação.</DrawerDescription></DrawerHeader>
        <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"><AvisosPush className="border-0 p-0" aoResolver={fechar} /></div>
      </DrawerContent>
    </Drawer>
  )
}
