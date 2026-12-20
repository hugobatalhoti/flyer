import { CircleHelp, DatabaseBackup, LogOut, Moon, Settings, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Segmentado } from '@/components/Segmentado'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/lib/auth'
import { baixarBackup } from '@/lib/data/backup'
import { AtalhosDialog } from './AtalhosDialog'

const item = 'min-h-10 gap-3 px-3 py-2'

/** Menu do perfil (desktop): conta, aparência (claro/escuro), configurações, ajuda, cópia dos dados e sair. */
export function PerfilMenu() {
  const { nome, email, modoLocal, sair, pessoa } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const [atalhos, setAtalhos] = useState(false)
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
        <DropdownMenuContent align="end" sideOffset={8} className="w-[min(19rem,calc(100vw-1rem))] p-2">
          <DropdownMenuLabel className="flex items-center gap-3 px-3 py-3 font-normal">
            <PessoaAvatar person={pessoa ?? 'hugo'} className="size-11" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{nome}</p>
              <p className="truncate text-xs text-muted-foreground">{email ?? 'Modo local, sem login'}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="font-medium">Aparência</span>
            <Segmentado className="w-[11.5rem] shrink-0" rotulo="Aparência" valor={resolvedTheme === 'dark' ? 'dark' : 'light'} aoMudar={setTheme}
              opcoes={[{ valor: 'light', rotulo: 'Claro', icone: <Sun aria-hidden /> }, { valor: 'dark', rotulo: 'Escuro', icone: <Moon aria-hidden /> }]} />
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className={item}><Link to="/config"><Settings aria-hidden />Configurações</Link></DropdownMenuItem>
          <DropdownMenuItem className={item} onSelect={() => setAtalhos(true)}><CircleHelp aria-hidden />Ajuda e atalhos</DropdownMenuItem>
          <DropdownMenuItem className={item} onSelect={baixarBackup}><DatabaseBackup aria-hidden />Baixar cópia dos meus dados</DropdownMenuItem>
          {!modoLocal && <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" className={item} onSelect={() => void sair()}><LogOut aria-hidden />Sair da conta</DropdownMenuItem></>}
        </DropdownMenuContent>
      </DropdownMenu>
      <AtalhosDialog aberto={atalhos} aoMudar={setAtalhos} />
    </>
  )
}
