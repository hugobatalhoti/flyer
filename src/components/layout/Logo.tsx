import { Plane } from 'lucide-react'

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight">
      <Plane className="size-6" aria-hidden />
      <span className="group-data-[collapsible=icon]:hidden">Flyer</span>
    </span>
  )
}
