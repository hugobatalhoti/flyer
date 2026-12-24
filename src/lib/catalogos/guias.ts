/**
 * Guias dos destinos: como chegar saindo de Maringá, diárias de referência e os dias de passeio, em ritmo tranquilo.
 * Pesquisa de 24/12/2026. Tempos e faixas de transporte: Rome2Rio (trecho de ida). Preços de passeios: guias de viagem de 2026
 * e, onde não havia fonte, estimativa. São valores para planejar, não cotação: atualizem aqui quando mudarem.
 */
export type Trecho = { min: number; de: number; ate: number; nota?: string } // só ida, R$ (por pessoa; no carro, pelo carro)
export type ItemGuia = {
  hora: string; titulo: string; lugar: string; lat: number; lng: number
  dur: number // minutos
  custo: number // R$ por pessoa
  nota?: string
  fecha?: number[] // dias da semana em que não abre (0 = domingo)
  refeicao?: boolean // almoço ou jantar: sai da verba de comida
  incluso?: boolean // o preço já conta o transporte, com saída da hospedagem
}
export type DiaGuia = {
  titulo: string
  itens: ItemGuia[]
  meses?: number[] // só faz sentido nestes meses
  melhorDia?: number // dia da semana preferido
  /** Quanto menor, mais importante: os maiores saem primeiro quando a viagem é curta. Padrão: a posição na lista. */
  prioridade?: number
}
export type Guia = {
  lugar: string; pais: string
  mesSugerido: number
  resumo: string
  aeroporto?: string; origemAerea?: string
  /** Quantas noites sugerir: decisão do casal, não o tempo para ver tudo. */
  noites?: number
  carro?: { km: number; min: number; nota?: string }
  onibus?: Trecho
  aviao?: Trecho
  diaria: { simples: number; intermediario: number; superior: number }
  comida: number // por pessoa, por dia
  /** Os dias dependem uns dos outros (traslados): não trocar a ordem. */
  ordemFixa?: boolean
  dias: DiaGuia[]
  automatico?: boolean
}

/** Passeios cujo preço já conta o transporte. */
const INCLUSOS = new Set(['Dia de neve: Farellones e Valle Nevado', 'Valparaíso: Cerro Alegre e Cerro Concepción', 'Viña del Mar: orla e Relógio de Flores', 'Cajón del Maipo e Embalse El Yeso', 'Passeio de jipe: cachoeiras, Tobogã e alambique', 'Praias de Trindade e piscina natural do Cachadaço', 'Vinícolas em Bento Gonçalves', 'Traslado de São Luís a Barreirinhas', 'Beira-rio e jantar em Barreirinhas', 'Circuito Lagoa Azul ou Lagoa Bonita', 'Lancha: Vassouras, Mandacaru e Caburé', 'Canto do Atins', 'Traslado de Barreirinhas a São Luís', 'Circuito Chico: Llao Llao e mirantes', 'Passeio a Villa La Angostura'])
/** Refeições marcadas no roteiro: o valor sai da verba de comida, não dos passeios. */
const REFEICOES = new Set(['Almoço no Mercado Central', 'Almoço e passeio em Bellavista', 'Almoço em Santa Felicidade', 'Jantar de fondue', 'Jantar de despedida no centro'])
const i = (hora: string, titulo: string, lugar: string, lat: number, lng: number, dur: number, custo = 0, nota?: string, fecha?: number[]): ItemGuia => ({ hora, titulo, lugar, lat, lng, dur, custo, nota, fecha, incluso: INCLUSOS.has(titulo), refeicao: REFEICOES.has(titulo) })

export const guias: Guia[] = [
  {
    lugar: 'Santiago', pais: 'CL', mesSugerido: 7, noites: 3, aeroporto: 'SCL', origemAerea: 'MGF',
    resumo: 'De junho a setembro tem neve nos Andes, a 1h30 da cidade. Fora desses meses o dia de neve sai do roteiro.',
    carro: { km: 2700, min: 2049, nota: 'Atravessa a cordilheira.' },
    onibus: { min: 2695, de: 905, ate: 1377, nota: 'Via Uruguaiana, com trocas de ônibus.' },
    aviao: { min: 583, de: 1113, ate: 3621, nota: 'Com conexão, normalmente em São Paulo.' },
    diaria: { simples: 230, intermediario: 380, superior: 650 }, comida: 150,
    dias: [
      { titulo: 'Centro histórico', itens: [
        i('09:45', 'Palácio de La Moneda', 'Palacio de La Moneda, Santiago', -33.4430, -70.6539, 60, 0, 'A troca da guarda é às 10h, em dias alternados. Confiram o calendário do mês.'),
        i('11:00', 'Plaza de Armas e Catedral', 'Plaza de Armas, Santiago', -33.4378, -70.6505, 75),
        i('12:45', 'Almoço no Mercado Central', 'Mercado Central, Santiago', -33.4341, -70.6507, 90, 0, 'A centolla custa cerca de R$ 200 a R$ 300 o prato, para dividir.'),
        i('14:45', 'Cerro Santa Lucía', 'Cerro Santa Lucía, Santiago', -33.4405, -70.6440, 75, 0, 'Entrada gratuita, com documento.'),
        i('16:30', 'Bairro Lastarria', 'Barrio Lastarria, Santiago', -33.4387, -70.6394, 120, 0, 'Cafés, feirinha e jantar.'),
      ] },
      { titulo: 'Neve em Valle Nevado e Farellones', meses: [6, 7, 8, 9], itens: [
        i('07:30', 'Dia de neve: Farellones e Valle Nevado', 'Valle Nevado, Chile', -33.3553, -70.2489, 600, 400, 'Conta transporte e aluguel de roupa. Para esquiar, somem cerca de R$ 740 do passe e R$ 650 do equipamento para o casal.'),
      ] },
      { titulo: 'Valparaíso e Viña del Mar', itens: [
        i('08:30', 'Valparaíso: Cerro Alegre e Cerro Concepción', 'Cerro Alegre, Valparaíso', -33.0410, -71.6290, 300, 60, 'Cerca de 1h30 de ônibus saindo do Terminal Alameda (R$ 80 ida e volta, para o casal).'),
        i('14:30', 'Viña del Mar: orla e Relógio de Flores', 'Reloj de Flores, Viña del Mar', -33.0277, -71.5712, 180),
      ] },
      { titulo: 'Cerro San Cristóbal e Sky Costanera', itens: [
        i('10:00', 'Cerro San Cristóbal: funicular e teleférico', 'Cerro San Cristóbal, Santiago', -33.4250, -70.6330, 180, 30),
        i('13:30', 'Almoço e passeio em Bellavista', 'Barrio Bellavista, Santiago', -33.4336, -70.6345, 120),
        i('17:00', 'Pôr do sol no Sky Costanera', 'Sky Costanera, Santiago', -33.4175, -70.6065, 120, 90, 'Cheguem uma hora antes do pôr do sol.'),
      ] },
      { titulo: 'Vinícola no Vale do Maipo', itens: [
        i('10:00', 'Concha y Toro: visita e degustação', 'Viña Concha y Toro, Pirque', -33.6355, -70.5747, 180, 150, 'Reservem o horário antes.'),
        i('15:30', 'Pueblito Los Dominicos', 'Pueblito Los Dominicos, Santiago', -33.4080, -70.5400, 90, 0, 'Artesanato, bom para lembrancinhas.'),
      ] },
      { titulo: 'Cajón del Maipo', itens: [
        i('07:30', 'Cajón del Maipo e Embalse El Yeso', 'Cajón del Maipo, Chile', -33.6420, -70.3530, 600, 250, 'O acesso ao El Yeso costuma fechar com neve ou manutenção. Confirmem com a agência antes de pagar.'),
      ] },
    ],
  },
  {
    lugar: 'Bonito', pais: 'BR', mesSugerido: 5, noites: 3, aeroporto: 'BYO', origemAerea: 'MGF',
    resumo: 'Os passeios têm vagas limitadas e são vendidos por agências da cidade: reservem com antecedência.',
    carro: { km: 686, min: 600 },
    onibus: { min: 839, de: 371, ate: 580, nota: 'Com duas trocas, por Naviraí e Dourados.' },
    aviao: { min: 378, de: 1150, ate: 6563, nota: 'Com conexão em São Paulo.' },
    diaria: { simples: 220, intermediario: 350, superior: 650 }, comida: 110,
    dias: [
      { titulo: 'Gruta e flutuação', itens: [
        i('08:00', 'Gruta do Lago Azul', 'Gruta do Lago Azul, Bonito', -21.1446, -56.5923, 150, 130, 'São cerca de 300 degraus. Os horários da manhã acabam primeiro.'),
        i('13:30', 'Flutuação no Rio Sucuri', 'Rio Sucuri, Bonito', -21.2570, -56.5570, 180, 340),
      ] },
      { titulo: 'Jardim: Rio da Prata', itens: [
        i('08:30', 'Flutuação no Rio da Prata', 'Recanto Ecológico Rio da Prata, Jardim', -21.4370, -56.4440, 270, 470, 'Trilha na mata e cerca de 2 horas descendo o rio.'),
        i('15:00', 'Buraco das Araras', 'Buraco das Araras, Jardim', -21.4930, -56.4040, 90, 130),
      ] },
      { titulo: 'Boca da Onça', itens: [i('08:00', 'Trilha e cachoeiras da Boca da Onça', 'Boca da Onça, Bodoquena', -20.7620, -56.7260, 480, 400, 'Fica a cerca de 60 km: é passeio de dia inteiro.')] },
      { titulo: 'Dia leve na cidade', itens: [
        i('10:00', 'Balneário Municipal', 'Balneário Municipal, Bonito', -21.1720, -56.4460, 240, 60),
        i('18:30', 'Praça da Liberdade e jantar no centro', 'Praça da Liberdade, Bonito', -21.1265, -56.4836, 120),
      ] },
    ],
  },
  {
    lugar: 'Curitiba', pais: 'BR', mesSugerido: 3, noites: 2, aeroporto: 'CWB', origemAerea: 'MGF',
    resumo: 'Parques e museus de graça ou baratos. A feira do Largo da Ordem só acontece aos domingos.',
    carro: { km: 426, min: 297 },
    onibus: { min: 366, de: 220, ate: 240, nota: 'Direto; os horários mais comuns levam de 8 a 9 horas.' },
    aviao: { min: 249, de: 1420, ate: 2523 },
    diaria: { simples: 180, intermediario: 280, superior: 480 }, comida: 100,
    dias: [
      { titulo: 'Jardim Botânico e Museu do Olho', itens: [
        i('09:30', 'Jardim Botânico', 'Jardim Botânico, Curitiba', -25.4420, -49.2389, 120, 0, 'A estufa abre das 9h às 17h.'),
        i('14:00', 'Museu Oscar Niemeyer', 'Museu Oscar Niemeyer, Curitiba', -25.4103, -49.2673, 150, 36, 'Gratuito às quartas.', [1]),
        i('17:00', 'Bosque do Papa', 'Bosque do Papa, Curitiba', -25.4087, -49.2690, 60),
      ] },
      { titulo: 'Parques do norte', itens: [
        i('10:00', 'Ópera de Arame', 'Ópera de Arame, Curitiba', -25.3846, -49.2763, 60, 25, undefined, [1]),
        i('11:30', 'Parque Tanguá', 'Parque Tanguá, Curitiba', -25.3787, -49.2826, 75),
        i('13:15', 'Almoço em Santa Felicidade', 'Santa Felicidade, Curitiba', -25.4017, -49.3300, 90),
        i('15:30', 'Parque Barigui e as capivaras', 'Parque Barigui, Curitiba', -25.4276, -49.3098, 120),
      ] },
      { titulo: 'Trem para Morretes', itens: [i('08:00', 'Trem da Serra do Mar e almoço em Morretes', 'Rodoferroviária de Curitiba', -25.4372, -49.2568, 600, 260, 'O bilhete mais simples sai a partir de R$ 398 para o casal. Conta também a volta de ônibus.')] },
      { titulo: 'Centro histórico', melhorDia: 0, itens: [
        i('09:30', 'Largo da Ordem', 'Largo da Ordem, Curitiba', -25.4276, -49.2725, 180, 0, 'Aos domingos tem feira, até as 14h.'),
        i('14:30', 'Rua XV e Passeio Público', 'Passeio Público, Curitiba', -25.4256, -49.2672, 120),
      ] },
    ],
  },
  {
    lugar: 'Paraty', pais: 'BR', mesSugerido: 11, noites: 3, aeroporto: 'GRU', origemAerea: 'MGF',
    resumo: 'Em novembro já faz calor e a chuva aumenta: deixem o passeio de barco para o dia mais firme.',
    carro: { km: 887, min: 674 },
    onibus: { min: 831, de: 400, ate: 641, nota: 'Com duas trocas, passando por Taubaté.' },
    aviao: { min: 618, de: 713, ate: 2354, nota: 'Voo até Guarulhos e ônibus até Paraty (cerca de 4h35).' },
    diaria: { simples: 260, intermediario: 450, superior: 800 }, comida: 120,
    dias: [
      { titulo: 'Centro histórico', itens: [
        i('09:30', 'Centro histórico a pé', 'Centro Histórico, Paraty', -23.2198, -44.7133, 180),
        i('16:00', 'Fim de tarde na Praia do Jabaquara', 'Praia do Jabaquara, Paraty', -23.2060, -44.7150, 120),
      ] },
      { titulo: 'Ilhas de escuna', itens: [i('10:30', 'Passeio de escuna pela baía', 'Cais de Paraty', -23.2200, -44.7098, 330, 130, 'Varia de R$ 160 a R$ 600 para o casal, conforme o roteiro.')] },
      { titulo: 'Cachoeiras e alambiques', itens: [i('10:00', 'Passeio de jipe: cachoeiras, Tobogã e alambique', 'Cachoeira do Tobogã, Paraty', -23.2110, -44.7920, 360, 150)] },
      { titulo: 'Trindade', itens: [i('09:00', 'Praias de Trindade e piscina natural do Cachadaço', 'Trindade, Paraty', -23.3500, -44.7220, 480, 60, 'Cerca de 40 minutos de ônibus ou carro.')] },
    ],
  },
  {
    lugar: 'Gramado', pais: 'BR', mesSugerido: 8, noites: 3, aeroporto: 'CXJ', origemAerea: 'MGF',
    resumo: 'Inverno e Natal Luz custam de 30% a 50% mais. Comprar ingressos antes costuma render desconto.',
    carro: { km: 908, min: 845 },
    onibus: { min: 1500, de: 505, ate: 929, nota: 'Com troca em Porto Alegre.' },
    aviao: { min: 439, de: 1217, ate: 5820, nota: 'Voo até Caxias do Sul; falta o traslado até Gramado.' },
    diaria: { simples: 250, intermediario: 430, superior: 800 }, comida: 130,
    dias: [
      { titulo: 'Centro de Gramado', itens: [
        i('10:00', 'Rua Coberta, Igreja São Pedro e centro', 'Rua Coberta, Gramado', -29.3786, -50.8740, 150),
        i('14:00', 'Mini Mundo', 'Mini Mundo, Gramado', -29.3850, -50.8757, 120, 156),
        i('16:30', 'Lago Negro', 'Lago Negro, Gramado', -29.3953, -50.8770, 90),
      ] },
      { titulo: 'Canela', itens: [
        i('09:30', 'Parque do Caracol', 'Parque do Caracol, Canela', -29.3110, -50.8540, 150, 135),
        i('14:00', 'Catedral de Pedra', 'Catedral de Pedra, Canela', -29.3650, -50.8108, 60),
        i('15:30', 'Skyglass', 'Skyglass, Canela', -29.3930, -50.7830, 90, 100),
      ] },
      { titulo: 'Neve no Snowland', itens: [
        i('10:30', 'Snowland', 'Snowland, Gramado', -29.4060, -50.9220, 300, 250),
        i('19:30', 'Jantar de fondue', 'Avenida Borges de Medeiros, Gramado', -29.3790, -50.8737, 120),
      ] },
      { titulo: 'Vale dos Vinhedos', itens: [i('08:30', 'Vinícolas em Bento Gonçalves', 'Vale dos Vinhedos, Bento Gonçalves', -29.1900, -51.5800, 600, 250, 'Cerca de 2 horas de estrada. Melhor com passeio contratado, por causa das degustações.')] },
    ],
  },
  {
    lugar: 'São Luís', pais: 'BR', mesSugerido: 6, noites: 4, aeroporto: 'SLZ', origemAerea: 'LDB', ordemFixa: true,
    resumo: 'Inclui os Lençóis Maranhenses, com base em Barreirinhas. As lagoas ficam cheias de maio a setembro.',
    carro: { km: 2939, min: 2426 },
    onibus: { min: 3240, de: 1350, ate: 1662, nota: 'Com várias trocas.' },
    aviao: { min: 532, de: 1194, ate: 5182, nota: 'Ônibus até Londrina e voo com conexão; de Maringá costuma sair mais caro.' },
    diaria: { simples: 180, intermediario: 300, superior: 550 }, comida: 110,
    dias: [
      { titulo: 'São Luís', prioridade: 3, itens: [
        i('09:00', 'Centro histórico e Palácio dos Leões', 'Palácio dos Leões, São Luís', -2.5278, -44.3070, 180),
        i('16:30', 'Pôr do sol no Espigão', 'Espigão Costeiro, São Luís', -2.4870, -44.3010, 120),
      ] },
      { titulo: 'Ida para Barreirinhas', prioridade: 0, itens: [
        i('07:00', 'Traslado de São Luís a Barreirinhas', 'Barreirinhas, MA', -2.7470, -42.8260, 270, 132),
        i('16:00', 'Beira-rio e jantar em Barreirinhas', 'Avenida Beira Rio, Barreirinhas', -2.7470, -42.8260, 150),
      ] },
      { titulo: 'Lagoas dos Lençóis', prioridade: 1, itens: [i('14:00', 'Circuito Lagoa Azul ou Lagoa Bonita', 'Lagoa Azul, Barreirinhas', -2.6190, -42.8900, 270, 130, 'Termina com o pôr do sol nas dunas.')] },
      { titulo: 'Rio Preguiças', prioridade: 2, itens: [i('08:30', 'Lancha: Vassouras, Mandacaru e Caburé', 'Caburé, Barreirinhas', -2.5690, -42.6960, 480, 150)] },
      { titulo: 'Canto do Atins', prioridade: 4, itens: [i('08:30', 'Canto do Atins', 'Atins, Barreirinhas', -2.5730, -42.7460, 540, 229)] },
      { titulo: 'Volta para São Luís', prioridade: 0, itens: [
        i('09:00', 'Traslado de Barreirinhas a São Luís', 'São Luís, MA', -2.5300, -44.3000, 270, 132),
        i('18:00', 'Jantar de despedida no centro', 'Reviver, São Luís', -2.5290, -44.3060, 120),
      ] },
    ],
  },
  {
    lugar: 'Bariloche', pais: 'AR', mesSugerido: 7, noites: 4, aeroporto: 'BRC', origemAerea: 'MGF',
    resumo: 'A neve costuma ir de meados de junho a setembro. Julho é o mês mais cheio e mais caro.',
    carro: { km: 3150, min: 2221 },
    onibus: { min: 3000, de: 968, ate: 1706, nota: 'Com trocas, por Buenos Aires; não há ônibus direto.' },
    aviao: { min: 820, de: 2013, ate: 6529, nota: 'Com conexão.' },
    diaria: { simples: 300, intermediario: 500, superior: 900 }, comida: 195,
    dias: [
      { titulo: 'Circuito Chico e Cerro Campanario', itens: [
        i('10:00', 'Mirante do Cerro Campanario', 'Cerro Campanario, Bariloche', -41.0660, -71.4770, 120, 76, 'Subida de teleférico.'),
        i('12:30', 'Circuito Chico: Llao Llao e mirantes', 'Llao Llao, Bariloche', -41.0560, -71.5310, 240, 120, 'De passeio contratado ou ônibus de linha.'),
      ] },
      { titulo: 'Neve no Cerro Catedral', meses: [6, 7, 8, 9], itens: [
        i('09:00', 'Dia de neve no Cerro Catedral', 'Cerro Catedral, Bariloche', -41.1640, -71.4400, 420, 590, 'Conta o passe de esqui de um dia. Roupa e equipamento são à parte; sem esquiar, sai bem menos.'),
      ] },
      { titulo: 'Centro e Cerro Otto', itens: [
        i('10:00', 'Cerro Otto e confeitaria giratória', 'Cerro Otto, Bariloche', -41.1450, -71.3780, 210, 150),
        i('15:00', 'Centro Cívico e chocolaterias da Rua Mitre', 'Centro Cívico, Bariloche', -41.1335, -71.3103, 150),
      ] },
      { titulo: 'Villa La Angostura', itens: [i('09:00', 'Passeio a Villa La Angostura', 'Villa La Angostura, Neuquén', -40.7620, -71.6460, 480, 220)] },
    ],
  },
]

const limpo = (t: string) => t.replace(/\([^)]*\)/g, '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
export const guiaDoDestino = (d: { place: string; country_code: string; state_code?: string | null }): Guia | undefined =>
  guias.find((g) => g.pais === d.country_code && limpo(g.lugar) === limpo(d.place) && !(g.lugar === 'Bonito' && d.state_code && d.state_code !== 'MS'))
