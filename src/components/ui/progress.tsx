import * as React from "react"
import { cn } from "@/lib/utils"
import { Progress as ProgressPrimitive } from "radix-ui"

/** Barra de progresso: o preenchimento cresce de 0 ao carregar (respeita prefers-reduced-motion pelo CSS global). */
function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  const [exibido, setExibido] = React.useState(0)
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setExibido(value || 0))
    return () => cancelAnimationFrame(id)
  }, [value])
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      className={cn(
        "relative h-2.5 w-full overflow-hidden rounded-full border border-input bg-secondary",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full w-full flex-1 bg-primary shadow-[inset_0_0_0_1px_var(--primary-border)] transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${100 - exibido}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
