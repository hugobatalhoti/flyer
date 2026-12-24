import { expect, it, vi } from 'vitest'
import { enviarSemTrocar } from './envio'

function falso() {
  const chamadas: unknown[][] = []
  const q: Record<string, unknown> = { then: (ok: (r: unknown) => void) => ok({ error: null }) }
  for (const m of ['upsert', 'update', 'eq', 'is']) q[m] = vi.fn((...a: unknown[]) => { chamadas.push([m, ...a]); return q })
  return { cli: { from: () => q } as never, chamadas }
}
const linha = { id: 'd1', place: 'Curitiba', cover_url: 'https://wiki/x.jpg', cover_source: 'wikipedia', cover_attribution: 'x' }

it('destino criado sozinho nunca regrava um que já existe', async () => {
  const { cli, chamadas } = falso()
  await enviarSemTrocar(cli, 'destinations', linha, 'criar')
  expect(chamadas).toEqual([['upsert', linha, { ignoreDuplicates: true }]])
})
it('foto automática só entra onde não há foto nem escolha', async () => {
  const { cli, chamadas } = falso()
  await enviarSemTrocar(cli, 'destinations', linha, 'completarCapa')
  expect(chamadas).toEqual([['update', { cover_url: linha.cover_url, cover_source: 'wikipedia', cover_attribution: 'x' }], ['eq', 'id', 'd1'], ['is', 'cover_url', null], ['is', 'cover_source', null]])
})
