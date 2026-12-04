import { Router } from "express";
import { tickets, nextTicketId } from "../data/store.js";
import { processIncident, addStep } from "../agent/orchestrator.js";
import { allowRoles } from "../auth/service.js";

const router = Router();
const now = () => new Date().toISOString();

router.get("/tickets", allowRoles("employee", "engineer"), (req, res) => {
  const visibleTickets = req.user?.role === "employee"
    ? tickets.filter((ticket) => ticket.createdBy === req.user.id)
    : tickets;
  res.json(visibleTickets);
});

router.post("/incidents", allowRoles("employee", "engineer"), (req, res) => {
  const body = req.body || {};
  const title = String(body.title || body.message || "").trim();
  const relatedModule = String(body.relatedModule || "").trim();
  const processName = String(body.process || "").trim();
  const description = String(body.description || "").trim();
  const additionalDetails = String(body.additionalDetails || "").trim();
  if (!title && !description && !body.errorCode) {
    return res.status(400).json({ error: "Provide at least one of message, description, or errorCode." });
  }
  // The employee issue form sends all required fields. Keep the older minimal
  // API contract working for integrations that only send a message/error code.
  if (body.title !== undefined) {
    const missing = [!title && "title", !relatedModule && "relatedModule", !processName && "process", !description && "description"].filter(Boolean);
    if (missing.length) return res.status(400).json({ error: `Required fields are missing: ${missing.join(", ")}.` });
    if (!["Product", "CATS", "Sales", "Purchase", "Infrastructure"].includes(relatedModule)) {
      return res.status(400).json({ error: "relatedModule must be Product, CATS, Sales, Purchase, or Infrastructure." });
    }
  }
  const duplicate = body.isStorm ? tickets.find((item) => item.status !== "RESOLVED" && item.errorCode === body.errorCode && item.relatedModule === relatedModule && (req.user?.role === "engineer" || item.createdBy === req.user?.id)) : null;
  if (duplicate) {
    duplicate.dedupedCount = 5;
    addStep(duplicate, "Alert storm correlated: 4 duplicate alerts were suppressed/grouped.", "warning");
    return res.status(201).json(duplicate);
  }
  const createdAt = now();
  const ticket = {
    id: nextTicketId(), source: body.source || "Internal Portal", relatedModule: relatedModule || "Infrastructure",
    title: title || body.errorCode || "Incident reported", errorCode: body.errorCode?.trim().toUpperCase() || "ERR-UNKNOWN",
    message: title || "Incident reported", description, additionalDetails,
    ...(req.user ? { createdBy: req.user.id } : {}),
    process: processName || "Unspecified", logs: body.logs || "",
    status: "INGESTED", assignedOwner: null, ticketReply: "", createdAt,
    dedupedCount: body.isStorm ? 5 : 1, analysis: null, runbook: null, auditLog: []
  };
  tickets.push(ticket);
  addStep(ticket, `Ingested ${ticket.source} ticket [${ticket.relatedModule} | ${ticket.process}]. Searching Runbook...`, "info");
  if (body.isStorm) addStep(ticket, "Alert storm correlated: 4 duplicate alerts were suppressed/grouped.", "warning");
  res.status(201).json(ticket);
  setImmediate(() => processIncident(ticket));
});

export default router;
