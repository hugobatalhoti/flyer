import { Bell, Database, Eye, Palette, UserRound, type LucideIcon } from 'lucide-react'

export type SecaoConfig = { id: string; titulo: string; detalhe: string; icone: LucideIcon; grupo: 'Conta' | 'Preferências' | 'Dados' }

/** Itens da lista do Perfil (estilo WhatsApp). Cada um abre a sua subpágina em /config/<id>. */
export const secoesConfig: SecaoConfig[] = [
  { id: 'conta', titulo: 'Conta', detalhe: 'Nome, foto, e-mail e senha', icone: UserRound, grupo: 'Conta' },
  { id: 'aparencia', titulo: 'Aparência', detalhe: 'Tema claro, escuro ou do aparelho', icone: Palette, grupo: 'Preferências' },
  { id: 'notificacoes', titulo: 'Notificações', detalhe: 'O que avisa você neste aparelho', icone: Bell, grupo: 'Preferências' },
  { id: 'privacidade', titulo: 'Privacidade', detalhe: 'Ocultar valores', icone: Eye, grupo: 'Preferências' },
  { id: 'dados', titulo: 'Dados', detalhe: 'Backup, planilha e sincronização', icone: Database, grupo: 'Dados' },
]
export const tituloConfig = (id: string) => (id === 'acerto' ? 'Acerto de contas' : secoesConfig.find((s) => s.id === id)?.titulo ?? '…')
