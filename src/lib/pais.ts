const nomes = new Intl.DisplayNames(['pt-BR'], { type: 'region' })
export const nomePaisSimples = (code: string) => {
  try { return nomes.of(code.toUpperCase()) ?? code } catch { return code }
}
