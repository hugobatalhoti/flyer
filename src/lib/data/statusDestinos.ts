import { hojeISO } from '../finance'
import { statusAutomatico } from '../destinos'
import { destinations, trips } from './store'
import { supabase, supabaseConfigurado } from './supabase'

/** Aplica a automação do status dos destinos (idempotente). Chamada ao abrir o app e sempre que as viagens mudam. */
export function sincronizarStatusDestinos() {
  for (const { id, patch } of statusAutomatico(destinations.all(), trips.all(), hojeISO())) destinations.update(id, patch)
}

/** Reforço no servidor: a função do Postgres faz o mesmo cálculo (inclusive viagens que passaram da data final). */
export async function sincronizarStatusNoServidor() {
  if (!supabaseConfigurado || !supabase || !navigator.onLine) return
  await supabase.rpc('sincronizar_status_destinos')
}
