import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/skeleton'
import { LoginPage } from '@/features/auth/LoginPage'
import { AcertoPage } from '@/features/acerto/AcertoPage'
import { ConfigPage } from '@/features/config/ConfigPage'
import { DestinosPage } from '@/features/destinos/DestinosPage'
import { GoalWatcher } from '@/features/metas/GoalWatcher'
import { RecordacoesPage } from '@/features/recordacoes/RecordacoesPage'
import { MetasPage } from '@/features/metas/MetasPage'
import { ViagensPage } from '@/features/viagens/ViagensPage'
import { VisaoGeralPage } from '@/features/visao-geral/VisaoGeralPage'
import { useAuth } from '@/lib/auth'

const DestinoPage = lazy(() => import('@/features/destinos/DestinoPage').then((m) => ({ default: m.DestinoPage })))
const MapaPage = lazy(() => import('@/features/mapa/MapaPage').then((m) => ({ default: m.MapaPage })))
const LivroPage = lazy(() => import('@/features/recordacoes/LivroPage').then((m) => ({ default: m.LivroPage })))
const ViagemPage = lazy(() => import('@/features/viagens/ViagemPage').then((m) => ({ default: m.ViagemPage })))
export function App() {
  const { pronto, logado } = useAuth()
  if (!pronto) return <div className="p-6"><Skeleton className="h-10 w-40" /></div>
  if (!logado) return <LoginPage />
  return (
    <>
    <GoalWatcher />
    <Suspense fallback={<div className="p-6"><Skeleton className="h-10 w-48" /></div>}>
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<VisaoGeralPage />} />
        <Route path="destinos" element={<DestinosPage />} />
        <Route path="destinos/:id" element={<DestinoPage />} />
        <Route path="viagens" element={<ViagensPage />} />
        <Route path="viagens/:id" element={<ViagemPage />} />
        <Route path="metas" element={<MetasPage />} />
        <Route path="mapa" element={<MapaPage />} />
        <Route path="recordacoes" element={<RecordacoesPage />} />
        <Route path="recordacoes/:id" element={<LivroPage />} />
        <Route path="acerto" element={<AcertoPage />} />
        <Route path="config" element={<ConfigPage />} />
        <Route path="config/:secao" element={<ConfigPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </Suspense>
    </>
  )
}
