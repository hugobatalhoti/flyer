import { Settings } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar } from '@/components/ui/sidebar'
import { Logo } from './Logo'
import { grupos } from './nav'

export function AppSidebar() {
  const { setOpenMobile } = useSidebar()
  const { pathname } = useLocation()
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b px-4">
        <Link to="/" aria-label="Flyer, ir para a visão geral" className="rounded-md" onClick={() => setOpenMobile(false)}><Logo /></Link>
      </SidebarHeader>
      <SidebarContent className="gap-0 pt-2">
        {grupos.map((g) => (
          <SidebarGroup key={g.rotulo}>
            <SidebarGroupLabel>{g.rotulo}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu aria-label={g.rotulo} className="gap-1">
                {g.itens.map((i) => (
                  <SidebarMenuItem key={i.to}>
                    <SidebarMenuButton asChild isActive={i.end ? pathname === i.to : pathname.startsWith(i.to)} tooltip={i.label} className="relative data-[active=true]:before:absolute data-[active=true]:before:-left-2 data-[active=true]:before:h-6 data-[active=true]:before:w-1 data-[active=true]:before:rounded-full data-[active=true]:before:bg-brand">
                      <Link to={i.to} onClick={() => setOpenMobile(false)}><i.icon className="size-5" strokeWidth={2} aria-hidden /><span>{i.label}</span></Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        {/* Só no celular: o menu do hambúrguer reúne tudo que não cabe na barra inferior */}
        <SidebarGroup className="md:hidden">
          <SidebarGroupLabel>Conta</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu aria-label="Conta" className="gap-1">
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname.startsWith('/config')}>
                  <Link to="/config" onClick={() => setOpenMobile(false)}><Settings className="size-5" strokeWidth={2} aria-hidden /><span>Configurações</span></Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
