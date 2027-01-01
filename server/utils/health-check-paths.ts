/** Kubernetes probes request these every few seconds, so they are neither logged nor traced. */
export const healthCheckPaths = new Set(["/api/health/live", "/api/health/ready"]);
