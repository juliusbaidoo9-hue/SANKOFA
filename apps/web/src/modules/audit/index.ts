/**
 * Audit module boundary.
 * Append-only log of admin and editorial changes (security rule: audit every
 * admin/editorial mutation). Entries outlive the actor's account.
 */
export { findAuditEntries, recordAudit, type AuditRecord } from "./audit.repository";
