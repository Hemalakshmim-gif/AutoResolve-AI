import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { telemetry } from "../data/store.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const sandbox = path.resolve(here, "../sandbox_env");
const flagsPath = path.join(sandbox, "feature-flags.json");

async function readFlags() {
  return JSON.parse(await fs.readFile(flagsPath, "utf8"));
}

async function writeFlags(flags) {
  await fs.writeFile(flagsPath, `${JSON.stringify(flags, null, 2)}\n`, "utf8");
  telemetry.activeConfig = flags;
}

export async function executeRunbook(ticket, runbook, emitStep) {
  emitStep(ticket, `Executing ${runbook.id}: ${runbook.solution}`, "command");
  if (runbook.id === "RB-001") {
    const logDir = path.join(sandbox, "logs");
    const files = await fs.readdir(logDir).catch(() => []);
    for (const file of files.filter((name) => name.endsWith(".gz"))) await fs.rm(path.join(logDir, file), { force: true });
    telemetry.diskUsedMB = Math.max(80, telemetry.diskUsedMB - 300);
  } else if (runbook.id === "RB-002") {
    emitStep(ticket, "Mock Redis stale-key namespace flushed.", "success");
  } else if (runbook.id === "RB-003") {
    emitStep(ticket, "Payment pool restart simulated after approval.", "success");
  } else if (runbook.id === "RB-004") {
    const flags = await readFlags();
    await writeFlags({ ...flags, canaryWeight: 0, checkoutV2Enabled: false });
    emitStep(ticket, "Checkout canary disabled and v2 feature flag turned off.", "command");
  } else {
    emitStep(ticket, "Custom runbook action simulated in sandbox.", "info");
  }
  return { success: true };
}

export async function rollbackRunbook(ticket, runbook, emitStep) {
  if (runbook?.id === "RB-004") {
    const flags = await readFlags().catch(() => ({ dbPoolMax: 5 }));
    await writeFlags({ ...flags, canaryWeight: 0, checkoutV2Enabled: false });
    emitStep(ticket, "Rollback applied: canaryWeight=0 and checkoutV2Enabled=false.", "warning");
  } else {
    emitStep(ticket, "Rollback/escalation recorded; sandbox action requires human follow-up.", "warning");
  }
}
