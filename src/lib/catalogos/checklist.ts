// Catálogo enxuto do checklist: vira a lista de cada pessoa na primeira vez que o checklist da viagem é aberto.
// Edite aqui para mudar os itens (a "key" é o que impede duplicar: não mude a key de um item já usado).
import type { ChecklistCategory } from '../types'

export type ItemCatalogo = { key: string; nome: string; categoria: ChecklistCategory; /** só aparece quando o país da viagem não é o Brasil */ internacional?: boolean }

const grupo = (categoria: ChecklistCategory, itens: (string | [nome: string, internacional: true])[]): ItemCatalogo[] =>
  itens.map((i) => {
    const [nome, internacional] = typeof i === 'string' ? [i, false] : i
    const slug = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return { key: `${categoria}:${slug}`, nome, categoria, ...(internacional ? { internacional: true } : {}) }
  })

export const catalogoChecklist: ItemCatalogo[] = [
  ...grupo('documentos', ['RG ou CNH', ['Passaporte', true], 'Passagens e reservas', 'Seguro viagem', 'Cartões e dinheiro em espécie', 'Contatos de emergência']),
  ...grupo('roupas', ['Roupas íntimas e meias', 'Camisetas', 'Calças ou bermudas', 'Casaco ou jaqueta', 'Roupa de dormir', 'Roupa de banho', 'Tênis e chinelo']),
  ...grupo('higiene', ['Escova e pasta de dente', 'Desodorante', 'Shampoo e sabonete', 'Protetor solar', 'Repelente', 'Remédios de uso contínuo e básicos', 'Kit de primeiros socorros']),
  ...grupo('eletronicos', ['Celular e carregador', 'Power bank (só na mala de mão)', 'Fone de ouvido', ['Adaptador de tomada', true], 'Câmera ou GoPro']),
  ...grupo('conforto', ['Garrafa de água e lanches', 'Mochila de passeio', 'Travesseiro de pescoço', 'Óculos de sol e boné', 'Sacola para roupa suja']),
  ...grupo('antes', ['Fazer check-in online', 'Baixar mapas offline', ['Chip ou eSIM', true], 'Combinar o cuidado de pets e plantas']),
]

/** Ordem das categorias na tela: as do catálogo e, por último, "Outros" (itens manuais). */
export const ordemCategorias: ChecklistCategory[] = ['documentos', 'roupas', 'higiene', 'eletronicos', 'conforto', 'antes', 'reservas', 'mala', 'outros']
