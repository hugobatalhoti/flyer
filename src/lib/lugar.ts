/** Tira o que vem entre parênteses ("São Luís (Maranhão)" vira "São Luís") e arruma os espaços. */
export const limparNomeDoLugar = (nome: string) => nome.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim()

/** Formato único do lugar em todo o app: "Cidade, UF" (só o nome quando não há estado, como fora do Brasil). */
export function formatPlace(nome: string, stateCode?: string | null): string {
  const n = limparNomeDoLugar(nome)
  const uf = stateCode?.trim().toUpperCase()
  return uf ? `${n}, ${uf}` : n
}

/** Primeira letra maiúscula, o resto como está ("junho" vira "Junho"). */
export const capitalizar = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t)
