import { Eye, EyeOff } from 'lucide-react'
import { IconButton } from '@/components/IconButton'
import { useMeuPerfil } from '@/hooks/use-meu-perfil'
import { profiles } from '@/lib/data/store'
import { definirDiscreto, useDiscreto } from '@/lib/privacidade'

/** Liga e desliga o modo discreto (valores em R$ viram pontinhos). O estado fica no aparelho e no perfil. */
export function useAlternarDiscreto() {
  const perfil = useMeuPerfil()
  return (v: boolean) => { definirDiscreto(v); if (perfil) profiles.update(perfil.id, { hide_values: v }) }
}

export function BotaoDiscreto() {
  const discreto = useDiscreto()
  const alternar = useAlternarDiscreto()
  return (
    <IconButton label={discreto ? 'Mostrar valores (modo discreto ligado)' : 'Esconder valores (modo discreto)'} aria-pressed={discreto} onClick={() => alternar(!discreto)}>
      {discreto ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
    </IconButton>
  )
}
