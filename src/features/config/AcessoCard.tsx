import { CheckCircle2, CircleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/lib/auth'
import { supabase } from '@/lib/data/supabase'

const MIN_SENHA = 8
type Erros = Partial<Record<'email' | 'atual' | 'nova' | 'confirma', string>>
const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

/** Troca de e-mail de login e de senha, pelo próprio Supabase Auth (sem custo). Exige a senha atual. */
export function AcessoCard() {
  const { email: emailAtual, modoLocal } = useAuth()
  const [email, setEmail] = useState(emailAtual ?? '')
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [confirma, setConfirma] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [salvando, setSalvando] = useState(false)

  if (modoLocal) return null

  const mudouEmail = email.trim().toLowerCase() !== (emailAtual ?? '').toLowerCase()
  const mudouSenha = nova.length > 0 || confirma.length > 0

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setAviso(null)
    const er: Erros = {}
    if (!mudouEmail && !mudouSenha) { setAviso({ tipo: 'erro', texto: 'Nada para salvar. Altere o e-mail ou preencha a nova senha.' }); return }
    if (mudouEmail && !emailValido(email.trim())) er.email = 'Digite um e-mail válido.'
    if (!atual) er.atual = 'Digite a senha atual para confirmar.'
    if (mudouSenha) {
      if (nova.length < MIN_SENHA) er.nova = `A nova senha precisa ter pelo menos ${MIN_SENHA} caracteres.`
      else if (nova === atual) er.nova = 'A nova senha precisa ser diferente da atual.'
      if (confirma !== nova) er.confirma = 'A confirmação não é igual à nova senha.'
    }
    setErros(er)
    if (Object.keys(er).length) return
    if (!supabase || !emailAtual) return

    setSalvando(true)
    try {
      // confere a senha atual antes de qualquer troca
      const { error: erroSenha } = await supabase.auth.signInWithPassword({ email: emailAtual, password: atual })
      if (erroSenha) { setErros({ atual: 'A senha atual está incorreta.' }); return }
      const partes: string[] = []
      if (mudouSenha) {
        const { error } = await supabase.auth.updateUser({ password: nova })
        if (error) throw error
        partes.push('Senha alterada.')
      }
      if (mudouEmail) {
        const { error } = await supabase.auth.updateUser({ email: email.trim() })
        if (error) throw error
        partes.push('Enviamos um link de confirmação para o e-mail antigo e para o novo. A troca vale depois de confirmar nos dois.')
      }
      setAtual(''); setNova(''); setConfirma('')
      const texto = partes.join(' ')
      setAviso({ tipo: 'ok', texto })
      toast.success(mudouSenha ? 'Senha alterada.' : 'Confirme a troca de e-mail.')
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      setAviso({ tipo: 'erro', texto: /same password/i.test(msg) ? 'A nova senha precisa ser diferente da atual.' : /already|registered/i.test(msg) ? 'Esse e-mail já está em uso.' : /rate|seconds/i.test(msg) ? 'Muitas tentativas. Espere um minuto e tente de novo.' : 'Não consegui salvar. Confira a conexão e tente de novo.' })
    } finally {
      setSalvando(false)
    }
  }

  const campo = (id: string, rotulo: string, valor: string, set: (v: string) => void, erro?: string, extra?: { type?: string; auto?: string; dica?: string }) => (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} type={extra?.type ?? 'text'} autoComplete={extra?.auto} value={valor} onChange={(e) => set(e.target.value)} aria-invalid={!!erro} aria-describedby={erro ? `${id}-erro` : undefined} />
      {extra?.dica && !erro && <p className="text-xs text-muted-foreground">{extra.dica}</p>}
      {erro && <p id={`${id}-erro`} role="alert" className="text-sm text-destructive">{erro}</p>}
    </div>
  )

  return (
    <Card>
      <CardHeader><CardTitle>Acesso</CardTitle><CardDescription>E-mail de login e senha. Para qualquer troca, confirme com a senha atual.</CardDescription></CardHeader>
      <CardContent>
        <form onSubmit={salvar} noValidate className="grid gap-4">
          {campo('acesso-email', 'E-mail de login', email, setEmail, erros.email, { type: 'email', auto: 'username' })}
          {campo('acesso-atual', 'Senha atual', atual, setAtual, erros.atual, { type: 'password', auto: 'current-password' })}
          {campo('acesso-nova', 'Nova senha', nova, setNova, erros.nova, { type: 'password', auto: 'new-password', dica: `Pelo menos ${MIN_SENHA} caracteres. Deixe em branco para manter a atual.` })}
          {campo('acesso-confirma', 'Confirmar nova senha', confirma, setConfirma, erros.confirma, { type: 'password', auto: 'new-password' })}
          {aviso && (
            <Alert variant={aviso.tipo === 'erro' ? 'destructive' : 'default'} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>
              {aviso.tipo === 'erro' ? <CircleAlert className="size-4" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
              <AlertDescription>{aviso.texto}</AlertDescription>
            </Alert>
          )}
          <div><Button type="submit" disabled={salvando} className="max-sm:w-full">{salvando ? 'Salvando…' : 'Salvar alterações'}</Button></div>
        </form>
      </CardContent>
    </Card>
  )
}
