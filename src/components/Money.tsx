import { Input } from '@/components/ui/input'
import type { ComponentProps } from 'react'

/** Campo numérico (aceita vírgula). */
export const NumberInput = (props: ComponentProps<typeof Input>) => <Input inputMode="decimal" {...props} />
export const lerNumero = (v: string) => Number(String(v).replace(',', '.'))
export const numeroValido = (v: string) => v.trim() !== '' && Number.isFinite(lerNumero(v))
