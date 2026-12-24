import { lembretesDeContagem, lembretesDoMes } from '../notificacoes'
import { hojeISO } from '../finance'
import { contributions, goals, notifications, profiles, sincronizar, trips } from './store'
import { supabase, supabaseConfigurado } from './supabase'

let rodando = false
/**
 * Gera os lembretes de contagem regressiva (30, 15, 7 e 1 dia) para os dois.
 * Com Supabase, a função do Postgres `gerar_lembretes` faz isso (idempotente, chave única viagem + marco + pessoa);
 * chamar ao abrir o app é o reforço do agendamento diário. No modo local, gera aqui mesmo.
 */
export async function garantirLembretes() {
  if (rodando) return
  rodando = true
  try {
    if (supabaseConfigurado && supabase) {
      const { data } = await supabase.auth.getSession()
      if (!data.session || !navigator.onLine) return
      const { error } = await supabase.rpc('gerar_lembretes')
      if (!error) await sincronizar()
      return
    }
    const quer = (p: 'hugo' | 'cecilia') => profiles.all().find((x) => x.person === p)?.notify_reminders !== false
    const querem = { hugo: quer('hugo'), cecilia: quer('cecilia') }
    for (const n of lembretesDeContagem(trips.all(), hojeISO(), notifications.all(), querem)) notifications.insert(n)
    for (const n of lembretesDoMes(goals.all(), contributions.all(), trips.all(), hojeISO(), notifications.all(), querem)) notifications.insert(n)
  } finally { rodando = false }
}
