import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// rounded-dentro (index.css) substitui outros rounded-*, em vez de brigar com eles
const twMerge = extendTailwindMerge({ extend: { theme: { radius: ["dentro"] } } })

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
