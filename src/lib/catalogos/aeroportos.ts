import { haversineKm, type Ponto } from '../roteiro'

/** `codigo` pode juntar aeroportos da mesma cidade ("GRU,CGH"): a busca compara todos eles. */
export type Aeroporto = { codigo: string; cidade: string; nome?: string; pais: string } & Ponto
const a = (codigo: string, cidade: string, pais: string, lat: number, lng: number, nome?: string): Aeroporto => ({ codigo, cidade, pais, lat, lng, nome })

/** De onde vocês costumam sair, na ordem de preferência. */
export const ORIGENS: Aeroporto[] = [
  a('MGF', 'Maringá', 'BR', -23.48, -52.01),
  a('GRU,CGH', 'São Paulo', 'BR', -23.53, -46.56, 'qualquer aeroporto'),
  a('GRU', 'São Paulo', 'BR', -23.43, -46.47, 'Guarulhos'),
  a('CGH', 'São Paulo', 'BR', -23.63, -46.66, 'Congonhas'),
  a('LDB', 'Londrina', 'BR', -23.33, -51.13),
  a('CWB', 'Curitiba', 'BR', -25.53, -49.17),
  a('IGU', 'Foz do Iguaçu', 'BR', -25.6, -54.49),
]

export const AEROPORTOS: Aeroporto[] = [
  ...ORIGENS,
  a('VCP', 'Campinas', 'BR', -23.01, -47.13), a('GIG', 'Rio de Janeiro', 'BR', -22.81, -43.25, 'Galeão'), a('SDU', 'Rio de Janeiro', 'BR', -22.91, -43.16, 'Santos Dumont'),
  a('CNF', 'Belo Horizonte', 'BR', -19.63, -43.97), a('VIX', 'Vitória', 'BR', -20.26, -40.29), a('BSB', 'Brasília', 'BR', -15.87, -47.92), a('GYN', 'Goiânia', 'BR', -16.63, -49.22),
  a('CGB', 'Cuiabá', 'BR', -15.65, -56.12), a('CGR', 'Campo Grande', 'BR', -20.47, -54.67), a('BYO', 'Bonito', 'BR', -21.25, -56.45),
  a('FLN', 'Florianópolis', 'BR', -27.67, -48.55), a('NVT', 'Navegantes', 'BR', -26.88, -48.65), a('JOI', 'Joinville', 'BR', -26.22, -48.8), a('POA', 'Porto Alegre', 'BR', -29.99, -51.17), a('CXJ', 'Caxias do Sul', 'BR', -29.2, -51.19),
  a('SSA', 'Salvador', 'BR', -12.91, -38.33), a('BPS', 'Porto Seguro', 'BR', -16.44, -39.08), a('IOS', 'Ilhéus', 'BR', -14.82, -39.03), a('AJU', 'Aracaju', 'BR', -10.98, -37.07), a('MCZ', 'Maceió', 'BR', -9.51, -35.79),
  a('REC', 'Recife', 'BR', -8.13, -34.92), a('FEN', 'Fernando de Noronha', 'BR', -3.85, -32.42), a('JPA', 'João Pessoa', 'BR', -7.15, -34.95), a('NAT', 'Natal', 'BR', -5.77, -35.37), a('FOR', 'Fortaleza', 'BR', -3.78, -38.53), a('JJD', 'Jericoacoara', 'BR', -2.91, -40.36),
  a('THE', 'Teresina', 'BR', -5.06, -42.82), a('SLZ', 'São Luís', 'BR', -2.59, -44.23), a('BEL', 'Belém', 'BR', -1.38, -48.48), a('STM', 'Santarém', 'BR', -2.42, -54.79), a('MAO', 'Manaus', 'BR', -3.04, -60.05), a('PMW', 'Palmas', 'BR', -10.29, -48.36),
  a('SCL', 'Santiago', 'CL', -33.39, -70.79), a('CJC', 'Calama (Atacama)', 'CL', -22.5, -68.9), a('PMC', 'Puerto Montt', 'CL', -41.44, -73.09), a('PUQ', 'Punta Arenas', 'CL', -53.0, -70.85),
  a('EZE,AEP', 'Buenos Aires', 'AR', -34.69, -58.48, 'qualquer aeroporto'), a('BRC', 'Bariloche', 'AR', -41.15, -71.16), a('MDZ', 'Mendoza', 'AR', -32.83, -68.79), a('USH', 'Ushuaia', 'AR', -54.84, -68.3), a('FTE', 'El Calafate', 'AR', -50.28, -72.05), a('COR', 'Córdoba', 'AR', -31.32, -64.21), a('SLA', 'Salta', 'AR', -24.86, -65.49),
  a('MVD', 'Montevidéu', 'UY', -34.84, -56.03), a('PDP', 'Punta del Este', 'UY', -34.86, -55.09), a('ASU', 'Assunção', 'PY', -25.24, -57.52), a('LIM', 'Lima', 'PE', -12.02, -77.11), a('CUZ', 'Cusco', 'PE', -13.54, -71.94),
  a('BOG', 'Bogotá', 'CO', 4.7, -74.15), a('CTG', 'Cartagena', 'CO', 10.44, -75.51), a('ADZ', 'San Andrés', 'CO', 12.58, -81.71), a('UIO', 'Quito', 'EC', -0.13, -78.36), a('LPB', 'La Paz', 'BO', -16.51, -68.19), a('VVI', 'Santa Cruz de la Sierra', 'BO', -17.64, -63.14),
  a('CUN', 'Cancún', 'MX', 21.04, -86.87), a('MEX', 'Cidade do México', 'MX', 19.44, -99.07), a('PUJ', 'Punta Cana', 'DO', 18.57, -68.36), a('AUA', 'Aruba', 'AW', 12.5, -70.02), a('CUR', 'Curaçao', 'CW', 12.19, -68.96),
  a('MIA', 'Miami', 'US', 25.8, -80.29), a('MCO', 'Orlando', 'US', 28.43, -81.31), a('JFK,EWR', 'Nova York', 'US', 40.67, -73.97, 'qualquer aeroporto'), a('LAX', 'Los Angeles', 'US', 33.94, -118.41), a('LAS', 'Las Vegas', 'US', 36.08, -115.15),
  a('LIS', 'Lisboa', 'PT', 38.77, -9.13), a('OPO', 'Porto', 'PT', 41.24, -8.68), a('MAD', 'Madri', 'ES', 40.47, -3.56), a('BCN', 'Barcelona', 'ES', 41.3, 2.08), a('CDG', 'Paris', 'FR', 49.01, 2.55), a('FCO', 'Roma', 'IT', 41.8, 12.24), a('MXP', 'Milão', 'IT', 45.63, 8.72), a('LHR', 'Londres', 'GB', 51.47, -0.45), a('AMS', 'Amsterdã', 'NL', 52.31, 4.76), a('ZRH', 'Zurique', 'CH', 47.46, 8.55), a('ATH', 'Atenas', 'GR', 37.94, 23.94),
  a('DXB', 'Dubai', 'AE', 25.25, 55.36), a('NRT,HND', 'Tóquio', 'JP', 35.66, 140.08, 'qualquer aeroporto'), a('CPT', 'Cidade do Cabo', 'ZA', -33.97, 18.6),
]

export const rotuloAeroporto = (x: Aeroporto) => `${x.cidade}${x.nome ? `, ${x.nome}` : ''} (${x.codigo.replace(',', ' e ')})`
/** "MGF" → "Maringá (MGF)". Código fora da lista (alertas antigos) aparece como está. */
export const nomeDoAeroporto = (codigo: string) => { const x = AEROPORTOS.find((y) => y.codigo === codigo); return x ? rotuloAeroporto(x) : codigo }

/** Aeroportos do mais perto ao mais longe do destino. */
export const aeroportosPerto = (p: Ponto | null) => (p ? [...AEROPORTOS].sort((x, y) => haversineKm(p, x) - haversineKm(p, y)) : AEROPORTOS)

/** Do interior quase não há voo direto: avisa antes de criar um alerta que nunca acharia nada. */
const PRINCIPAIS = ['GRU,CGH', 'GRU', 'CGH', 'VCP', 'CWB']
export const costumaTerEscala = (origem: string, destino: string) => ['MGF', 'LDB'].includes(origem) && !PRINCIPAIS.includes(destino)
