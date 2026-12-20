import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ThemeProvider } from 'next-themes'
import { App } from './App'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/lib/auth'
import { completarCoordenadas } from '@/lib/data/geocode'
import { instalarTransicaoDoNavegador } from '@/lib/transicao'
import { iniciar } from '@/lib/data/store'
import { instalarVisualViewport } from '@/lib/viewport'
import './index.css'

instalarTransicaoDoNavegador()
instalarVisualViewport()
void iniciar().then(() => completarCoordenadas())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Tema: claro, escuro ou "system" (segue o aparelho). A escolha fica salva neste navegador. */}
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem storageKey="flyer-tema" disableTransitionOnChange>
      <TooltipProvider delayDuration={200}>
        <HashRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
          <Toaster />
        </HashRouter>
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
)
