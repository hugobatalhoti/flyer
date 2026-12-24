import { CircleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { sincronizar, useStatus } from '@/lib/data/store'

export function EmptyState({ icone: Icone, titulo, texto, acao }: { icone: LucideIcon; titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <Card className="border border-dashed ring-0">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <Icone className="size-8 text-muted-foreground" aria-hidden />
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <p className="max-w-sm text-sm text-muted-foreground">{texto}</p>
        {acao}
      </CardContent>
    </Card>
  )
}

export function ErrorState({ mensagem }: { mensagem: string }) {
  return (
    <Card role="alert">
      <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
        <CircleAlert className="size-8 text-destructive" aria-hidden />
        <h2 className="text-lg font-semibold">Algo não saiu como esperado</h2>
        <p className="max-w-md text-sm text-muted-foreground">{mensagem}</p>
        <Button variant="outline" onClick={() => void sincronizar()}>Tentar de novo</Button>
      </CardContent>
    </Card>
  )
}

export function ListSkeleton({ linhas = 3 }: { linhas?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
    </div>
  )
}

/** Envolve o conteúdo de uma tela: carregando (Skeleton), erro de sincronização ou o conteúdo. */
export function Carregavel({ children, linhas }: { children: ReactNode; linhas?: number }) {
  const { carregado, erro } = useStatus()
  if (!carregado) return <ListSkeleton linhas={linhas} />
  return (
    <>
      {erro && <div className="mb-4"><ErrorState mensagem={`Não consegui sincronizar com o servidor (${erro}). O que você lançar fica guardado e é enviado depois.`} /></div>}
      {children}
    </>
  )
}
