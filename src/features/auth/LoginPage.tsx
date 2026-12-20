import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { AvisosPush } from '@/components/layout/AvisosPush'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth'

const schema = z.object({ email: z.string().email('Digite um e-mail válido.'), senha: z.string().min(1, 'Digite a senha.') })

export function LoginPage() {
  const { entrar } = useAuth()
  const [erro, setErro] = useState<string | null>(null)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: '', senha: '' } })
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <Logo />
          <CardTitle className="pt-2">Entrar</CardTitle>
          <CardDescription>Acesso só para Hugo e Cecília.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(async (v) => setErro(await entrar(v.email, v.senha)))}>
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem><FormLabel>E-mail</FormLabel><FormControl><Input type="email" autoComplete="email" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="senha" render={({ field }) => (
                <FormItem><FormLabel>Senha</FormLabel><FormControl><Input type="password" autoComplete="current-password" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="animate-spin" aria-hidden />}Entrar
              </Button>
            </form>
          </Form>
          <AvisosPush className="mt-4" />
        </CardContent>
      </Card>
    </div>
  )
}
