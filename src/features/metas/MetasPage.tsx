import { Plus, Target } from 'lucide-react'
import { useNovoPorUrl } from '@/hooks/use-novo'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { goals } from '@/lib/data/store'
import type { GoalStatus } from '@/lib/types'
import { GoalCard } from './GoalCard'
import { GoalFormDialog } from './GoalForm'

const abas: { valor: GoalStatus; rotulo: string }[] = [{ valor: 'ativa', rotulo: 'Ativas' }, { valor: 'concluida', rotulo: 'Concluídas' }, { valor: 'arquivada', rotulo: 'Arquivadas' }]

export function MetasPage() {
  const todas = goals.useRows()
  const [nova, setNova] = useNovoPorUrl()
  return (
    <>
      <PageHeader titulo="Metas" descricao="Quanto guardar e quantas viagens fazer, com o ritmo para chegar lá."
        acao={<Button onClick={() => setNova(true)}><Plus aria-hidden />Nova meta</Button>} />
      <Carregavel>
        {todas.length === 0 ? (
          <EmptyState icone={Target} titulo="Nenhuma meta ainda" texto="Crie uma meta financeira (de uma viagem ou geral) ou de quantidade de viagens." acao={<Button variant="outline" onClick={() => setNova(true)}>Criar a primeira meta</Button>} />
        ) : (
          <Tabs defaultValue="ativa">
            <TabsList className="mb-4 grid w-full grid-cols-3 sm:inline-flex sm:w-fit">
              {abas.map((a) => <TabsTrigger key={a.valor} value={a.valor} className="max-sm:px-2">{a.rotulo}<Badge variant="secondary" className="ml-1.5 max-sm:hidden">{todas.filter((m) => m.status === a.valor).length}</Badge></TabsTrigger>)}
            </TabsList>
            {abas.map((a) => {
              const lista = todas.filter((m) => m.status === a.valor)
              return (
                <TabsContent key={a.valor} value={a.valor}>
                  {lista.length === 0 ? <p className="py-6 text-sm text-muted-foreground">Nada por aqui.</p> : <div className="grid gap-4 md:grid-cols-2">{lista.map((m) => <GoalCard key={m.id} meta={m} />)}</div>}
                </TabsContent>
              )
            })}
          </Tabs>
        )}
      </Carregavel>
      <GoalFormDialog aberto={nova} aoMudar={setNova} />
    </>
  )
}
