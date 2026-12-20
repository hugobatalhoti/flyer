import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn(), updateUser: vi.fn() }))
vi.mock('@/lib/data/supabase', () => ({ supabase: { auth }, supabaseConfigurado: true }))
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ email: 'hugo@exemplo.com', modoLocal: false }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
import { AcessoCard } from './AcessoCard'

const campo = (nome: RegExp | string) => screen.getByLabelText(nome)
const digitar = (nome: RegExp | string, valor: string) => fireEvent.change(campo(nome), { target: { value: valor } })
const salvar = () => fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))

beforeEach(() => { auth.signInWithPassword.mockReset().mockResolvedValue({ error: null }); auth.updateUser.mockReset().mockResolvedValue({ error: null }) })
afterEach(cleanup)

describe('AcessoCard (troca de e-mail e senha)', () => {
  it('sem nenhuma alteração, avisa e não chama o servidor', async () => {
    render(<AcessoCard />); salvar()
    expect(await screen.findByText(/Nada para salvar/)).toBeTruthy()
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })
  it('exige a senha atual, 8+ caracteres e confirmação igual', async () => {
    render(<AcessoCard />)
    digitar('Nova senha', 'curta'); digitar('Confirmar nova senha', 'outra'); salvar()
    expect(await screen.findByText('Digite a senha atual para confirmar.')).toBeTruthy()
    expect(screen.getByText(/pelo menos 8 caracteres/)).toBeTruthy()
    expect(screen.getByText('A confirmação não é igual à nova senha.')).toBeTruthy()
    expect(auth.updateUser).not.toHaveBeenCalled()
  })
  it('rejeita e-mail inválido e nova senha igual à atual', async () => {
    render(<AcessoCard />)
    digitar('E-mail de login', 'sem-arroba'); digitar('Senha atual', 'senhaatual1'); digitar('Nova senha', 'senhaatual1'); digitar('Confirmar nova senha', 'senhaatual1'); salvar()
    expect(await screen.findByText('Digite um e-mail válido.')).toBeTruthy()
    expect(screen.getByText('A nova senha precisa ser diferente da atual.')).toBeTruthy()
  })
  it('senha atual errada: mostra o erro e não troca nada', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    render(<AcessoCard />)
    digitar('Senha atual', 'errada123'); digitar('Nova senha', 'nova-senha-1'); digitar('Confirmar nova senha', 'nova-senha-1'); salvar()
    expect(await screen.findByText('A senha atual está incorreta.')).toBeTruthy()
    expect(auth.updateUser).not.toHaveBeenCalled()
  })
  it('troca a senha: confere a atual e depois atualiza', async () => {
    render(<AcessoCard />)
    digitar('Senha atual', 'senhaatual1'); digitar('Nova senha', 'nova-senha-1'); digitar('Confirmar nova senha', 'nova-senha-1'); salvar()
    expect(await screen.findByText('Senha alterada.')).toBeTruthy()
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'hugo@exemplo.com', password: 'senhaatual1' })
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nova-senha-1' })
  })
  it('troca o e-mail: pede confirmação nos dois endereços', async () => {
    render(<AcessoCard />)
    digitar('E-mail de login', 'novo@exemplo.com'); digitar('Senha atual', 'senhaatual1'); salvar()
    await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({ email: 'novo@exemplo.com' }))
    expect(await screen.findByText(/link de confirmação/)).toBeTruthy()
  })
})
