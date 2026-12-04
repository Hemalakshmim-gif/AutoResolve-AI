import { telemetry } from "../data/store.js";

export async function verifyRunbook(ticket, runbook) {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const haystack = `${ticket.errorCode} ${ticket.message} ${ticket.description} ${ticket.logs}`.toLowerCase();
  if (runbook?.id === "RB-004" && /502|canary failure|bad gateway/.test(haystack)) {
    telemetry.serviceHealthy = false;
    return { healthy: false, detail: "Canary checkout still reports HTTP 502." };
  }
  telemetry.serviceHealthy = true;
  telemetry.cpuPercent = Math.max(5, Math.min(95, telemetry.cpuPercent + (Math.random() * 4 - 2)));
  telemetry.memoryPercent = Math.max(10, Math.min(95, telemetry.memoryPercent - 1));
  return { healthy: true, detail: "Post-fix health checks passed." };
}
