import { Router } from "express";
import { findTicket, runbooks } from "../data/store.js";
import { addRunbook } from "../agent/runbooks.js";
import { executeAndVerify, addStep, emitTickets, emitTelemetry, emitRunbooks } from "../agent/orchestrator.js";
import { allowRoles } from "../auth/service.js";
import { validateRunbookSolution } from "../agent/runbookQuality.js";

const router = Router();

router.post("/tickets/:id/execute", allowRoles("engineer"), async (req, res, next) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  if (!ticket.runbook || ticket.runbook.riskLevel === "HIGH") return res.status(409).json({ error: "Ticket has no executable low-risk runbook." });
  if (!["ASSIGNED_TO_OWNER", "INGESTED", "OPEN"].includes(ticket.status)) return res.status(409).json({ error: "Ticket is not eligible for execution.", status: ticket.status });
  try {
    await executeAndVerify(ticket, ticket.runbook);
    res.json(ticket);
  } catch (error) { next(error); }
});

router.post("/tickets/:id/approve", allowRoles("engineer"), async (req, res, next) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  if (ticket.status !== "AWAITING_APPROVAL") return res.status(409).json({ error: "Ticket is not awaiting approval.", status: ticket.status });
  addStep(ticket, `Execution approved by ${req.user?.fullName || req.body?.approvedBy || "human operator"}${ticket.analysis?.driftDetected ? " after reviewing the potential runbook drift warning" : ""}.`, "success");
  try {
    await executeAndVerify(ticket, ticket.runbook);
    res.json(ticket);
  } catch (error) { next(error); }
});

router.post("/tickets/:id/reject", allowRoles("engineer"), (req, res) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  if (ticket.status !== "AWAITING_APPROVAL") return res.status(409).json({ error: "Ticket is not awaiting approval.", status: ticket.status });
  ticket.status = "ESCALATED (ROLLED BACK)";
  ticket.ticketReply = "Execution rejected by operator; escalated to human L3.";
  addStep(ticket, `Execution rejected by ${req.user?.fullName || req.body?.rejectedBy || "operator"}; human L3 escalation created.`, "warning");
  emitTickets(false);
  emitTelemetry(false);
  res.json(ticket);
});

router.post("/tickets/:id/resolve-learn", allowRoles("engineer"), (req, res) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  const { solution, solutionSteps, resolvedBy, notes } = req.body || {};
  const solutionError = validateRunbookSolution(solution) || validateRunbookSolution(solutionSteps ?? solution);
  if (solutionError) return res.status(400).json({ error: solutionError });
  if (!["ASSIGNED_TO_OWNER", "INGESTED", "OPEN"].includes(ticket.status)) return res.status(409).json({ error: "Ticket must be open or assigned to an owner to resolve and learn." });
  ticket.status = "RESOLVED";
  ticket.resolvedAt = new Date().toISOString();
  ticket.durationSec = Number(((Date.now() - Date.parse(ticket.createdAt)) / 1000).toFixed(1));
  ticket.ticketReply = solution;
  const effectiveResolver = req.user?.fullName || resolvedBy || ticket.assignedOwner || "owner";
  ticket.resolution = { solution, resolvedBy: effectiveResolver, notes: notes || "" };
  addStep(ticket, `Resolved by ${effectiveResolver}; learning a new low-risk runbook.`, "success");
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
