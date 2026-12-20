import { CircleHelp, CloudOff, Download, Eye, EyeOff, Loader2, LogOut, Monitor, Moon, RefreshCw, Settings, Sun, UserRound } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/lib/auth'
import { atualizarTudo } from '@/lib/data/atualizar'
import { exportarPlanilha } from '@/lib/data/exportarDados'
import { supabaseConfigurado } from '@/lib/data/supabase'
import { useStatus } from '@/lib/data/store'
import { useDiscreto } from '@/lib/privacidade'
import { useAlternarDiscreto } from './BotaoDiscreto'
import { cn } from '@/lib/utils'
import { AtalhosDialog } from './AtalhosDialog'

const temas = [['light', 'Claro', Sun], ['dark', 'Escuro', Moon], ['system', 'Sistema', Monitor]] as const
const item = 'min-h-11 gap-3 px-3 py-2.5 md:min-h-0'

/** Menu do perfil (só a foto no header): conta, aparência, configurações, atalhos, exportar e sair. */
export function PerfilMenu() {
  const { nome, email, modoLocal, sair, pessoa } = useAuth()
  const { theme, setTheme } = useTheme()
  const [atalhos, setAtalhos] = useState(false)
  const [girando, setGirando] = useState(false)
  const discreto = useDiscreto()
  const alternarDiscreto = useAlternarDiscreto()
  const { pendentes, online, sincronizando } = useStatus()
  async function atualizar() {
    setGirando(true)
    try { await atualizarTudo() } finally { setGirando(false) }
  }
  const sync = !supabaseConfigurado ? null : !online ? { Icone: CloudOff, texto: pendentes ? `Offline, ${pendentes} pendente${pendentes > 1 ? 's' : ''}` : 'Offline' } : sincronizando ? { Icone: Loader2, texto: 'Sincronizando' } : pendentes ? { Icone: RefreshCw, texto: `${pendentes} pendente${pendentes > 1 ? 's' : ''}` } : null

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="ml-1 rounded-full" aria-label={`${nome}, menu do perfil`}>
                <PessoaAvatar person={pessoa ?? 'hugo'} className="size-9" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>Perfil</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" sideOffset={8} className="w-[min(18rem,calc(100vw-1rem))] p-2">
          <DropdownMenuLabel className="flex items-center gap-3 px-3 py-3 font-normal">
            <PessoaAvatar person={pessoa ?? 'hugo'} className="size-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{nome}</p>
              <p className="truncate text-xs text-muted-foreground">{email ?? 'Modo local, sem login'}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className={item}><Link to="/config?aba=perfil"><UserRound aria-hidden />Perfil</Link></DropdownMenuItem>
          <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="flex items-center gap-3"><Moon className="size-4 text-muted-foreground" aria-hidden />Aparência</span>
            <div role="group" aria-label="Aparência" className="flex rounded-lg bg-muted p-0.5">
              {temas.map(([v, rotulo, Icone]) => (
                <button key={v} type="button" aria-pressed={theme === v} aria-label={rotulo} title={rotulo} onClick={() => setTheme(v)}
                  className={cn('grid size-9 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring md:size-7', theme === v ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                  <Icone className="size-4" aria-hidden /><span className="sr-only">{rotulo}</span>
                </button>
              ))}
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={discreto} onCheckedChange={alternarDiscreto} className={item}>{discreto ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}Modo discreto</DropdownMenuCheckboxItem>
          <DropdownMenuItem className={item} disabled={girando} onSelect={(e) => { e.preventDefault(); void atualizar() }}><RefreshCw className={girando ? 'animate-spin' : ''} aria-hidden />Atualizar dados</DropdownMenuItem>
          {sync && <p role="status" className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground"><sync.Icone className={`size-3.5 ${sincronizando ? 'animate-spin' : ''}`} aria-hidden />{sync.texto}</p>}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className={item}><Link to="/config"><Settings aria-hidden />Configurações</Link></DropdownMenuItem>
          <DropdownMenuItem className={item} onSelect={() => setAtalhos(true)}><CircleHelp aria-hidden />Atalhos e ajuda</DropdownMenuItem>
          <DropdownMenuItem className={item} onSelect={() => void exportarPlanilha()}><Download aria-hidden />Exportar planilha</DropdownMenuItem>
          {!modoLocal && <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" className={item} onSelect={() => void sair()}><LogOut aria-hidden />Sair</DropdownMenuItem></>}
        </DropdownMenuContent>
      </DropdownMenu>
      <AtalhosDialog aberto={atalhos} aoMudar={setAtalhos} />
    </>
  )
}
