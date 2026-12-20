// Listas prontas do formulário de orçamento. Edite aqui para mudar o que aparece nos chips.
import type { BudgetCategory, BudgetField } from '../types'

export const categoriasOrcamento: BudgetCategory[] = ['hospedagem', 'passagem', 'pacote']

export const tiposPorCategoria: Record<BudgetCategory, string[]> = {
  hospedagem: ['Hotel', 'Pousada', 'Airbnb ou apartamento', 'Casa de temporada', 'Chalé ou cabana', 'Hostel', 'Resort', 'Camping'],
  passagem: ['Avião', 'Ônibus', 'Carro próprio', 'Carro alugado', 'Trem', 'Barco ou balsa', 'Transfer ou aplicativo'],
  pacote: ['Passeio avulso', 'Tour guiado', 'Ingresso de atração', 'Combo de passeios', 'Pacote completo da viagem'],
}

/** Cada grupo tem no máximo 5 opções prontas; o resto o usuário digita em "Adicionar outro". */
export const LIMITE_CHIPS = 5

const inclusoHospedagem = ['Café da manhã', 'Wi-Fi grátis', 'Estacionamento grátis', 'Ar-condicionado', 'Cancelamento grátis']
/** Incluso da passagem depende do tipo. */
export const inclusoPassagemPorTipo: Record<string, string[]> = {
  'Avião': ['Bagagem de mão', 'Bagagem despachada', 'Marcação de assento', 'Remarcação sem taxa', 'Refeição a bordo'],
  'Ônibus': ['Bagagem no bagageiro', 'Poltrona leito', 'Ar-condicionado', 'Tomada USB', 'Wi-Fi'],
  'Carro próprio': ['Combustível', 'Pedágios', 'Estacionamento no destino', 'Seguro', 'Alimentação na estrada'],
  'Carro alugado': ['Seguro básico', 'Proteção total', 'Quilometragem livre', 'Segundo motorista', 'Retirada no aeroporto'],
  'Trem': ['Assento marcado', 'Bagagem', 'Refeição', 'Ar-condicionado', 'Cancelamento grátis'],
  'Barco ou balsa': ['Assento marcado', 'Bagagem', 'Refeição', 'Ar-condicionado', 'Cancelamento grátis'],
  'Transfer ou aplicativo': ['Ida e volta', 'Espera no aeroporto', 'Bagagem', 'Veículo privativo', 'Cancelamento grátis'],
}
const inclusoPacote = ['Transporte', 'Guia', 'Ingressos', 'Almoço', 'Seguro ou assistência']

export const prosPorCategoria: Record<BudgetCategory, string[]> = {
  hospedagem: ['Localização central', 'Boa avaliação', 'Cama confortável', 'Limpeza impecável', 'Bom custo-benefício'],
  passagem: ['Mais rápido', 'Sem conexão', 'Mais barato', 'Bagagem incluída', 'Flexível para remarcar'],
  pacote: ['Tudo organizado', 'Economiza tempo', 'Guia local', 'Preço fechado', 'Boas avaliações'],
}
export const contrasPorCategoria: Record<BudgetCategory, string[]> = {
  hospedagem: ['Taxa de limpeza alta', 'Sem café da manhã', 'Longe do centro', 'Quarto pequeno', 'Não reembolsável'],
  passagem: ['Com conexão', 'Demorado', 'Bagagem cobrada à parte', 'Horário ruim', 'Sem reembolso'],
  pacote: ['Ingressos não inclusos', 'Alimentação não inclusa', 'Horários fixos', 'Grupo grande', 'Cancelamento com multa'],
}

/** Opções prontas de um campo, para a categoria e o tipo escolhidos. */
export function opcoesProntas(campo: BudgetField, categoria: BudgetCategory, tipo: string): string[] {
  if (campo === 'pros') return prosPorCategoria[categoria]
  if (campo === 'cons') return contrasPorCategoria[categoria]
  if (categoria === 'hospedagem') return inclusoHospedagem
  if (categoria === 'pacote') return inclusoPacote
  return inclusoPassagemPorTipo[tipo] ?? []
}

/** Custos adicionais prontos (5 por categoria); o resto é texto livre no Combobox. */
export const adicionaisProntos: Record<BudgetCategory, string[]> = {
  hospedagem: ['Taxa de limpeza', 'Taxa de turismo', 'Estacionamento', 'Café da manhã à parte', 'Late check-out'],
  passagem: ['Bagagem extra', 'Marcação de assento', 'Taxa de embarque', 'Estacionamento no aeroporto', 'Transfer até o aeroporto'],
  pacote: ['Ingressos', 'Alimentação', 'Gorjeta ao guia', 'Seguro', 'Taxa de reserva'],
}
