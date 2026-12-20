import { Eye, EyeOff } from 'lucide-react'
import { IconButton } from '@/components/IconButton'
import { useMeuPerfil } from '@/hooks/use-meu-perfil'
import { profiles } from '@/lib/data/store'
import { definirDiscreto, useDiscreto } from '@/lib/privacidade'

/** Liga e desliga "Ocultar valores" (valores em R$ viram pontinhos). O estado fica no aparelho e no perfil. */
export function useAlternarDiscreto() {
  const perfil = useMeuPerfil()
  return (v: boolean) => { definirDiscreto(v); if (perfil) profiles.update(perfil.id, { hide_values: v }) }
}

export function BotaoDiscreto() {
  const discreto = useDiscreto()
  const alternar = useAlternarDiscreto()
  return (
    <IconButton label={discreto ? 'Mostrar valores' : 'Ocultar valores'} aria-pressed={discreto} className="size-11 md:size-9 [&_svg]:size-6 md:[&_svg]:size-5" onClick={() => alternar(!discreto)}>
      {discreto ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
    </IconButton>
  )
}
