import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { profiles } from '@/lib/data/store'
import { corPessoa } from '@/lib/pessoas'
import type { Person } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Foto (ou iniciais) de uma das duas pessoas. Com `anel`, ganha o anel da cor da pessoa (sempre junto das iniciais ou do nome). */
export function PessoaAvatar({ person, className, anel }: { person: Person; className?: string; anel?: boolean }) {
  const p = profiles.useRows().find((x) => x.person === person)
  const nome = p?.name ?? (person === 'hugo' ? 'Hugo' : 'Cecília')
  return (
    <Avatar className={cn('size-8', anel && cn('ring-2 ring-offset-2 ring-offset-background', corPessoa[person].anel), className)}>
      {p?.avatar_url && <AvatarImage src={p.avatar_url} alt="" />}
      <AvatarFallback>{nome.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}
