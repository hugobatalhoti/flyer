import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { ReactNode, SyntheticEvent } from 'react'
import { IconButton } from '@/components/IconButton'
import { goals } from '@/lib/data/store'
import { novaOrdem } from '@/lib/goals'
import type { Goal } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * Lista de metas que se arrastam para mudar a ordem (vale para os dois e em todas as telas).
 * No computador, arraste o card; no celular, segure um instante e arraste, para não atrapalhar a rolagem; no teclado, use a alça.
 */
export function MetasArrastaveis({ metas, className, children }: { metas: Goal[]; className?: string; children: (meta: Goal, alca: ReactNode) => ReactNode }) {
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = metas.map((m) => m.id)
  function soltar({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const ordem = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    for (const x of novaOrdem(goals.all(), ordem)) goals.update(x.id, { sort_order: x.sort_order })
  }
  return (
    <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={soltar} accessibility={{ screenReaderInstructions: { draggable: 'Aperte espaço para pegar a meta, use as setas para mover e espaço para soltar.' } }}>
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <ul className={className}>{metas.map((m) => <Item key={m.id} meta={m} fixo={metas.length < 2}>{(alca) => children(m, alca)}</Item>)}</ul>
      </SortableContext>
    </DndContext>
  )
}

function Item({ meta, fixo, children }: { meta: Goal; fixo: boolean; children: (alca: ReactNode) => ReactNode }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: meta.id, disabled: fixo })
  // Só o card e a alça arrastam: os botões continuam clicando mesmo se o mouse escorregar, e as janelas abertas pelo card ficam de fora
  const soNoCard = Object.fromEntries(Object.entries(listeners ?? {}).map(([nome, fn]) => [nome, (e: SyntheticEvent) => { const alvo = e.target as Element, botao = alvo.closest('button, a, input'); if (e.currentTarget.contains(alvo) && (!botao || botao.hasAttribute('data-alca'))) fn(e) }]))
  const alca = fixo ? null : <IconButton data-alca ref={setActivatorNodeRef} {...attributes} label={`Mudar a ordem de ${meta.title}`} className="size-9 shrink-0 cursor-grab transition-opacity focus-visible:opacity-100 [@media(hover:hover)]:not-focus-visible:not-group-hover/meta:opacity-0 text-muted-foreground active:cursor-grabbing"><GripVertical className="size-5" aria-hidden /></IconButton>
  return (
    <li ref={setNodeRef} {...soNoCard} onDragStart={(e) => e.preventDefault()} data-meta={meta.id} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('min-w-0 [-webkit-touch-callout:none]', !fixo && 'max-md:select-none', isDragging && 'relative z-10 cursor-grabbing rounded-xl shadow-lg select-none')}>
      {children(alca)}
    </li>
  )
}
