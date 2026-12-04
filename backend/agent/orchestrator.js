import { tickets, telemetry, persistStore } from "../data/store.js";
import { triageTicket } from "./triage.js";
import { findMatchingRunbook } from "./runbooks.js";
import { executeRunbook, rollbackRunbook } from "./executor.js";
import { verifyRunbook } from "./verifier.js";

let io;
export function setSocketServer(socketServer) { io = socketServer; }

function currentTime() { return new Date().toLocaleTimeString("en-GB", { hour12: false }); }
export function emitTickets(save = true) { if (save) persistStore(); io?.emit("tickets:update", tickets); }
export function emitRunbooks(runbooks, save = true) { if (save) persistStore(); io?.emit("runbooks:update", runbooks); }
export function emitTelemetry(save = true) { if (save) persistStore(); io?.emit("telemetry:update", telemetry); }

export function addStep(ticket, step, status = "info") {
  const entry = { time: currentTime(), step, status };
  ticket.auditLog.push(entry);
  io?.emit("agent:step", { ticketId: ticket.id, ...entry });
  emitTickets();
}

export async function processIncident(ticket) {
  try {
    addStep(ticket, "Analyzing incident and searching known runbooks.", "running");
    const triage = await triageTicket(ticket);
    const { assignedOwner, ...analysis } = triage;
    ticket.analysis = analysis;
    const runbook = findMatchingRunbook(ticket);
    if (!runbook) {
      ticket.status = "ASSIGNED_TO_OWNER";
      ticket.assignedOwner = assignedOwner;
      ticket.ticketReply = "We will check the issue & revert back";
      addStep(ticket, `No runbook match. Assigned to ${ticket.assignedOwner}.`, "warning");
      return;
    }
    ticket.runbook = runbook;
    ticket.ticketReply = `Resolved via Runbook ${runbook.id}: ${runbook.solution}`;
    ticket.assignedOwner = "Auto-Agent";
    if (runbook.riskLevel === "HIGH") {
      ticket.status = "AWAITING_APPROVAL";
      addStep(ticket, `Matched high-risk ${runbook.id}; awaiting human approval.`, "warning");
      return;
    }
    await executeAndVerify(ticket, runbook);
  } catch (error) {
    ticket.status = "ESCALATED (ROLLED BACK)";
    addStep(ticket, `Agent failed safely: ${error.message}. Escalating to human L3.`, "error");
  } finally {
    emitTickets(false);
    emitTelemetry(false);
  }
}

export async function executeAndVerify(ticket, runbook) {
  ticket.status = "EXECUTING";
  addStep(ticket, `Starting ${runbook.id} execution.`, "running");
  await executeRunbook(ticket, runbook, addStep);
  const result = await verifyRunbook(ticket, runbook);
  if (!result.healthy) {
    await rollbackRunbook(ticket, runbook, addStep);
    ticket.status = "ESCALATED (ROLLED BACK)";
    ticket.ticketReply = `Verification failed; rollback completed. Escalated to L3. ${result.detail}`;
    addStep(ticket, result.detail, "error");
  } else {
    ticket.status = "RESOLVED";
    ticket.resolvedAt = new Date().toISOString();
    ticket.durationSec = Number(((Date.now() - Date.parse(ticket.createdAt)) / 1000).toFixed(1));
    addStep(ticket, result.detail, "success");
  }
  emitTickets(false);
  emitTelemetry(false);
}
