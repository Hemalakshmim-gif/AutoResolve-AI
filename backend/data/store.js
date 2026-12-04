import { seedDeploys } from "./seedDeploys.js";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

export const tickets = [];
export const users = [];
export const deployments = [...seedDeploys];
export const runbooks = [
  {
    id: "RB-001", relatedModule: "Infrastructure", error: "ERR-DISK-97 / Disk usage critical",
    description: "Partition /var/log exceeds 90% threshold; ENOSPC during log rotation.",
    symptoms: ["disk usage", "enospc", "no space left", "log rotation", "/var/log"],
    process: "Log Rotation", solution: "Purge rotated .gz archives older than 7 days and truncate bloated debug logs.",
    riskLevel: "LOW", steps: ["Inspect log volume usage", "Remove old compressed log archives in the sandbox", "Verify available disk space"],
    previewCommand: "find /var/log -name '*.gz' -mtime +7 -delete",
    blastRadius: {
      scope: "Infrastructure module — /var/log partition and log rotation process",
      reversibility: "State-changing and not fully reversible; deleted log archives cannot be restored.",
      verificationCheck: "Confirm free disk space increased and log rotation completes successfully."
    }
  },
  {
    id: "RB-002", relatedModule: "CATS", error: "ERR-REDIS-STALE / Stale cache response",
    description: "Stale Redis cache keys cause outdated or inconsistent application data.",
    symptoms: ["redis", "cache", "stale key", "outdated data"],
    process: "Cache Refresh", solution: "Flush the affected stale cache namespace and allow the service to repopulate it.",
    riskLevel: "LOW", steps: ["Identify the affected cache namespace", "Flush stale keys in the mock service", "Verify a fresh response"],
    previewCommand: "redis-cli --scan --pattern 'app:stale:*' | xargs -r redis-cli DEL",
    blastRadius: {
      scope: "CATS module — affected Redis cache namespace",
      reversibility: "Cache state is discarded, but the namespace can repopulate from its source of truth.",
      verificationCheck: "Request fresh data and confirm the affected cache namespace repopulates successfully."
    }
  },
  {
    id: "RB-003", relatedModule: "Infrastructure", error: "ERR-PAY-POOL / Payment DB connection pool exhausted",
    description: "Payment requests time out because the primary database connection pool is exhausted.",
    symptoms: ["payment", "connection pool", "pool exhausted", "db timeout", "database connection"],
    process: "Payment Database", solution: "Restart the primary payment database connection pool and confirm connections recover.",
    riskLevel: "HIGH", steps: ["Notify the incident commander", "Drain payment workers", "Restart the primary pool", "Verify payment health"],
    previewCommand: "systemctl restart payment-db-pool",
    blastRadius: {
      scope: "Infrastructure module — payment database connection pool and payment workers",
      reversibility: "State-changing restart; active connections are interrupted and may require operator recovery.",
      verificationCheck: "Confirm payment service health and that database connections recover after restart."
    }
  },
  {
    id: "RB-004", relatedModule: "Product", error: "ERR-CHECKOUT-502 / Canary checkout failure",
    description: "Checkout canary returns HTTP 502 after a faulty microservice deployment.",
    symptoms: ["checkout", "canary", "502", "deployment", "bad gateway"],
    process: "Checkout Deployment", solution: "Roll back the checkout canary by setting canaryWeight to 0 and disabling checkout v2.",
    riskLevel: "HIGH", steps: ["Confirm elevated canary 502s", "Set canaryWeight to 0", "Disable checkout v2", "Verify /health and /checkout"],
    previewCommand: "set canaryWeight=0; set checkoutV2Enabled=false",
    blastRadius: {
      scope: "Product module — checkout service canary and checkout v2 feature configuration",
      reversibility: "Configuration is reversible by restoring the previous canary weight and checkout v2 flag.",
      verificationCheck: "Check /health and /checkout after the change and confirm checkout responds successfully."
    }
  }
];

export function ensureBlastRadius(runbook) {
  const existing = runbook?.blastRadius || {};
  const moduleName = runbook?.relatedModule || runbook?.module || "Infrastructure";
  const processName = runbook?.process || runbook?.service || "related service process";
  const verificationStep = Array.isArray(runbook?.steps)
    ? [...runbook.steps].reverse().find((step) => /verif|check|confirm|health/i.test(String(step)))
    : null;
  return {
    scope: existing.scope || `${moduleName} module — ${processName}`,
    reversibility: existing.reversibility || (String(runbook?.riskLevel || "LOW").toUpperCase() === "HIGH"
      ? "State-changing operation; rollback or recovery may require operator intervention."
      : "Reversible operation; confirm the affected state can be restored if needed."),
    verificationCheck: existing.verificationCheck || verificationStep || "Run the post-fix health check and confirm the affected service is healthy."
  };
}

export const telemetry = {
  cpuPercent: 18,
  memoryPercent: 42,
  diskUsedMB: 640,
  diskTotalMB: 2048,
  activeConfig: { checkoutV2Enabled: true, dbPoolMax: 5, canaryWeight: 25 },
  serviceHealthy: true
};

const statePath = process.env.AUTORESOLVE_STATE_PATH
  ? path.resolve(process.env.AUTORESOLVE_STATE_PATH)
  : path.join(path.dirname(fileURLToPath(import.meta.url)), "state.json");

function loadPersistedState() {
  if (!fs.existsSync(statePath)) return;
  try {
    const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
    if (Array.isArray(state.tickets)) tickets.push(...state.tickets);
    if (Array.isArray(state.users)) users.push(...state.users);
    if (Array.isArray(state.runbooks) && state.runbooks.length > 0) {
      runbooks.splice(0, runbooks.length, ...state.runbooks);
    }
    if (Array.isArray(state.deployments) && state.deployments.length > 0) {
      deployments.splice(0, deployments.length, ...state.deployments);
    }
    if (state.telemetry && typeof state.telemetry === "object") Object.assign(telemetry, state.telemetry);
  } catch (error) {
    console.error(`Could not read persisted backend state at ${statePath}: ${error.message}`);
  }
  for (const runbook of runbooks) runbook.blastRadius = ensureBlastRadius(runbook);
}

export function persistStore() {
  const temporaryPath = `${statePath}.${process.pid}.${randomUUID()}.tmp`;
  const state = {
    version: 1,
    savedAt: new Date().toISOString(),
    tickets,
    users,
    runbooks,
    deployments,
    telemetry
  };
  fs.writeFileSync(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  try {
    try {
      fs.renameSync(temporaryPath, statePath);
    } catch (error) {
      if (process.platform !== "win32" || !["EPERM", "EACCES", "EBUSY"].includes(error.code)) throw error;
      fs.copyFileSync(temporaryPath, statePath);
    }
  } finally {
    if (fs.existsSync(temporaryPath)) fs.rmSync(temporaryPath, { force: true });
  }
}

loadPersistedState();

export function findTicket(id) {
  return tickets.find((ticket) => ticket.id === id);
}

export function nextTicketId() {
  return `INC-${String(4586 + tickets.length).padStart(4, "0")}`;
}
