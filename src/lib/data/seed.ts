import type { Destination, Row } from '../types'

/** Os seis destinos iniciais (desejos futuros, sem datas). Os mesmos estão na migration SQL. */
export const destinosIniciais: Omit<Destination, keyof Row>[] = [
  { place: 'Santiago', country_code: 'CL', state_code: null, latitude: -33.45, longitude: -70.67, coords_ok: true, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null },
  { place: 'Bonito', country_code: 'BR', state_code: 'MS', latitude: -21.12, longitude: -56.48, coords_ok: true, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null },
  { place: 'Curitiba', country_code: 'BR', state_code: 'PR', latitude: -25.43, longitude: -49.27, coords_ok: true, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null },
  { place: 'Paraty', country_code: 'BR', state_code: 'RJ', latitude: -23.22, longitude: -44.71, coords_ok: true, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null },
  { place: 'Gramado', country_code: 'BR', state_code: 'RS', latitude: -29.38, longitude: -50.88, coords_ok: true, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null },
  { place: 'São Luís (Maranhão)', country_code: 'BR', state_code: 'MA', latitude: -2.53, longitude: -44.3, coords_ok: true, ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null },
]
