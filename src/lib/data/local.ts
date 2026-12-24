import type { ModoAutomatico } from './envio'
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

export const tableNames = [
  'profiles', 'destinations', 'trips', 'expenses', 'settlements', 'goals',
  'goal_contributions', 'price_watches', 'price_logs', 'checklist_items', 'itinerary_items',
  'budgets', 'budget_items', 'budget_custom_options', 'notifications', 'memories', 'memory_photos',
] as const
export type TableName = (typeof tableNames)[number]

export type QueueOp =
  | { op: 'upsert'; table: TableName; row: { id: string } & Record<string, unknown>; modo?: ModoAutomatico }
  | { op: 'delete'; table: TableName; id: string }
  | { op: 'upload'; path: string }

interface Schema extends DBSchema {
  rows: { key: [string, string]; value: { table: string; id: string; row: unknown }; indexes: { porTabela: string } }
  queue: { key: number; value: QueueOp }
  blobs: { key: string; value: Blob }
  meta: { key: string; value: unknown }
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null
export const db = () =>
  (dbp ??= openDB<Schema>('flyer', 1, {
    upgrade(d) {
      d.createObjectStore('rows', { keyPath: ['table', 'id'] }).createIndex('porTabela', 'table')
      d.createObjectStore('queue', { autoIncrement: true })
      d.createObjectStore('blobs')
      d.createObjectStore('meta')
    },
  }))
