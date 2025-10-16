// src/modules/audit.ts

import { getDB } from '../db'  // hypothetical DB access
import type { RowData } from '../models/row'

export interface AuditEntry {
  id: string
  tableName: string
  rowId: string
  timestamp: Date
  userId?: string
  before: Record<string, any> | null
  after: Record<string, any> | null
}

// Call this on update
export async function logUpdate(
  tableName: string,
  rowId: string,
  before: Record<string, any>,
  after: Record<string, any>,
  userId?: string
) {
  if (JSON.stringify(before) === JSON.stringify(after)) {
    // no change
    return
  }
  const db = getDB()
  await db('audit_logs').insert({
    table_name: tableName,
    row_id: rowId,
    changed_at: new Date(),
    user_id: userId || null,
    before_data: JSON.stringify(before),
    after_data: JSON.stringify(after),
  })
}

// Example wrapper around update
export async function updateRow(
  tableName: string,
  rowId: string,
  updates: Record<string, any>,
  userId?: string
): Promise<RowData> {
  const db = getDB()
  const before = await db(tableName).where({ id: rowId }).first()
  const result = await db(tableName).where({ id: rowId }).update(updates).returning('*')
  const after = result[0]
  // log audit
  await logUpdate(tableName, rowId, before, after, userId)
  return after
}
