import { toast } from 'sonner'
import { baixarArquivo } from '../exportar'
import { budgetCustom, budgetItems, budgets, checklist, contributions, destinations, expenses, goals, itinerary, notifications, priceLogs, profiles, settlements, trips, watches } from './store'

/** Backup completo em JSON (todas as tabelas, como estão no aparelho). Serve de cópia de segurança, sobretudo no modo local. */
export function baixarBackup() {
  const dados = {
    app: 'flyer', versao: 1, gerado_em: new Date().toISOString(),
    profiles: profiles.all(), destinations: destinations.all(), trips: trips.all(), expenses: expenses.all(), settlements: settlements.all(), goals: goals.all(),
    goal_contributions: contributions.all(), price_watches: watches.all(), price_logs: priceLogs.all(), checklist_items: checklist.all(), itinerary_items: itinerary.all(),
    budgets: budgets.all(), budget_items: budgetItems.all(), budget_custom_options: budgetCustom.all(), notifications: notifications.all(),
  }
  baixarArquivo(`flyer-backup-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }))
  toast.success('Backup baixado.', { description: 'Guarde o arquivo .json num lugar seguro (nuvem ou pen drive).' })
}
