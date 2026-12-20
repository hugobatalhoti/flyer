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
import { bloquearZoom, instalarVisualViewport } from '@/lib/viewport'
import '@fontsource/playfair-display/latin-600.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/dancing-script/latin-600.css'
import '@fontsource/caveat/latin-600.css'
import './index.css'

instalarTransicaoDoNavegador()
instalarVisualViewport()
bloquearZoom()
void iniciar().then(() => completarCoordenadas())
// App instalado fica aberto por dias: ao voltar para ele, procura versão nova (o service worker novo assume na hora)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => undefined) })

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
