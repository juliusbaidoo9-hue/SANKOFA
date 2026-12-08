/**
 * Administration module boundary.
 * Owns CMS editorial workflows, role/user administration, audit logging,
 * and system operational health checks.
 */
export { getSystemHealth, type HealthCheckDeps } from "./health.service";
