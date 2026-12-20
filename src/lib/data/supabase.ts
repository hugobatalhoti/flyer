import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Sem as duas variáveis, o app roda em "modo local": dados só neste aparelho, sem login. */
export const supabaseConfigurado = Boolean(url && key)
export const supabase = supabaseConfigurado ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } }) : null
