import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { aoEntrar, definirEu, pessoaLocal, profiles } from './data/store'
import { supabase, supabaseConfigurado } from './data/supabase'
import type { Person } from './types'

type Auth = { pronto: boolean; modoLocal: boolean; logado: boolean; email: string | null; nome: string; pessoa: Person | null; entrar(email: string, senha: string): Promise<string | null>; sair(): Promise<void> }
const Ctx = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [pronto, setPronto] = useState(!supabaseConfigurado)
  const perfis = profiles.useRows()

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => (setSessao(data.session), setPronto(true)))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSessao(s)
      if (s) void aoEntrar()
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const valor = useMemo<Auth>(() => {
    const meu = perfis.find((p) => p.id === sessao?.user.id)
    definirEu(meu?.person ?? (supabaseConfigurado ? null : pessoaLocal()))
    return {
      pronto,
      modoLocal: !supabaseConfigurado,
      logado: !supabaseConfigurado || !!sessao,
      email: sessao?.user.email ?? null,
      nome: meu?.name ?? (supabaseConfigurado ? (sessao?.user.email?.split('@')[0] ?? '') : (perfis.find((p) => p.person === pessoaLocal())?.name ?? 'Hugo')),
      pessoa: meu?.person ?? (supabaseConfigurado ? null : pessoaLocal()),
      async entrar(email, senha) {
        const { error } = await supabase!.auth.signInWithPassword({ email, password: senha })
        return error ? (error.message.includes('Invalid login') ? 'E-mail ou senha incorretos.' : error.message) : null
      },
      async sair() {
        await supabase?.auth.signOut()
      },
    }
  }, [sessao, pronto, perfis])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
