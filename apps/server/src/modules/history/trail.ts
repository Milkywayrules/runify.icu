import type { Executor } from "@runify/db";
import {
  type AUDIT_ACTIONS,
  type AUDIT_ENTITIES,
  type AUDIT_SOURCES,
  auditTrail,
} from "@runify/db/history";

type Record_ = Record<string, unknown>;
export type AuditSource = (typeof AUDIT_SOURCES)[number];
export interface AuditEntry {
  actorId: string;
  source?: AuditSource;
  action: (typeof AUDIT_ACTIONS)[number];
  entityType: (typeof AUDIT_ENTITIES)[number];
  entityId: string;
  /** The race a category, photo, notice or report belongs to. */
  parentId?: string;
  /** Stored values; leave `before` out for something new and `after` out for something removed. */
  before?: Record_;
  after?: Record_;
}

const BOOKKEEPING = new Set([
  "id",
  "createdAt",
  "updatedAt",
  "createdBy",
  "updatedBy",
  "deletedBy",
]);

export function changesBetween(before: Record_ = {}, after: Record_ = {}) {
  const changes: Record<string, { before: unknown; after: unknown }> = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (BOOKKEEPING.has(key)) continue;
    const [was, now] = [before[key] ?? null, after[key] ?? null];
    if (JSON.stringify(was) !== JSON.stringify(now)) changes[key] = { before: was, after: now };
  }
  return changes;
}

/** Call with the transaction that made the change (AD-13). An update that changed nothing is not recorded. */
export async function recordAudit(tx: Executor, entry: AuditEntry): Promise<void> {
  const { before, after, source = "app", ...rest } = entry;
  const changes = changesBetween(before, after);
  if (entry.action === "updated" && Object.keys(changes).length === 0) return;
  await tx.insert(auditTrail).values({ ...rest, source, changes });
}
