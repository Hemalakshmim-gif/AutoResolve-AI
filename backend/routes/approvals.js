import { Router } from "express";
import { findTicket, runbooks } from "../data/store.js";
import { addRunbook } from "../agent/runbooks.js";
import { executeAndVerify, addStep, emitTickets, emitTelemetry, emitRunbooks } from "../agent/orchestrator.js";

const router = Router();

router.post("/tickets/:id/execute", async (req, res, next) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  if (!ticket.runbook || ticket.runbook.riskLevel === "HIGH") return res.status(409).json({ error: "Ticket has no executable low-risk runbook." });
  if (!["ASSIGNED_TO_OWNER", "INGESTED", "OPEN"].includes(ticket.status)) return res.status(409).json({ error: "Ticket is not eligible for execution.", status: ticket.status });
  try {
    await executeAndVerify(ticket, ticket.runbook);
    res.json(ticket);
  } catch (error) { next(error); }
});

router.post("/tickets/:id/approve", async (req, res, next) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  if (ticket.status !== "AWAITING_APPROVAL") return res.status(409).json({ error: "Ticket is not awaiting approval.", status: ticket.status });
  addStep(ticket, `High-risk execution approved by ${req.body?.approvedBy || "human operator"}.`, "success");
  try {
    await executeAndVerify(ticket, ticket.runbook);
    res.json(ticket);
  } catch (error) { next(error); }
});

router.post("/tickets/:id/reject", (req, res) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  if (ticket.status !== "AWAITING_APPROVAL") return res.status(409).json({ error: "Ticket is not awaiting approval.", status: ticket.status });
  ticket.status = "ESCALATED (ROLLED BACK)";
  ticket.ticketReply = "Execution rejected by operator; escalated to human L3.";
  addStep(ticket, `Execution rejected by ${req.body?.rejectedBy || "operator"}; human L3 escalation created.`, "warning");
  emitTickets(false);
  emitTelemetry(false);
  res.json(ticket);
});

router.post("/tickets/:id/resolve-learn", (req, res) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  const { solution, resolvedBy, notes } = req.body || {};
  if (!solution) return res.status(400).json({ error: "solution is required." });
  if (!["ASSIGNED_TO_OWNER", "INGESTED", "OPEN"].includes(ticket.status)) return res.status(409).json({ error: "Ticket must be open or assigned to an owner to resolve and learn." });
  ticket.status = "RESOLVED";
  ticket.resolvedAt = new Date().toISOString();
  ticket.durationSec = Number(((Date.now() - Date.parse(ticket.createdAt)) / 1000).toFixed(1));
  ticket.ticketReply = solution;
  ticket.resolution = { solution, resolvedBy: resolvedBy || "Owner", notes: notes || "" };
  addStep(ticket, `Resolved by ${resolvedBy || ticket.assignedOwner || "owner"}; learning a new low-risk runbook.`, "success");
  const learnedRunbook = addRunbook({
    relatedModule: ticket.relatedModule, error: `${ticket.errorCode} / ${ticket.message}`, description: ticket.description,
    process: ticket.process, solution, riskLevel: "LOW", steps: [notes, solution].filter(Boolean)
  });
  ticket.runbook = learnedRunbook;
  emitRunbooks(runbooks);
  emitTickets(false);
  res.json({ ticket, message: "Ticket resolved and runbook learned." });
});

export default router;
