import { Router } from "express";
import { ensureBlastRadius, runbooks } from "../data/store.js";
import { addRunbook } from "../agent/runbooks.js";
import { emitRunbooks } from "../agent/orchestrator.js";
import { allowRoles } from "../auth/service.js";

const router = Router();
router.get("/runbooks", allowRoles("employee", "engineer"), (_req, res) => res.json(runbooks));
router.put("/runbooks/:id", allowRoles("engineer"), (req, res) => {
  const index = runbooks.findIndex((book) => book.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: "Runbook not found." });
  if (!req.body?.solution) return res.status(400).json({ error: "solution is required." });
  const body = req.body;
  runbooks[index] = {
    ...runbooks[index], ...body,
    relatedModule: body.relatedModule || body.module || runbooks[index].relatedModule,
    riskLevel: String(body.riskLevel || runbooks[index].riskLevel).toUpperCase(),
  };
  runbooks[index].blastRadius = ensureBlastRadius(runbooks[index]);
  emitRunbooks(runbooks);
  res.json(runbooks[index]);
});
router.post("/runbooks", allowRoles("engineer"), (req, res) => {
  const { solution } = req.body || {};
  if (!solution) return res.status(400).json({ error: "solution is required." });
  const book = addRunbook({ ...req.body, relatedModule: req.body.relatedModule || req.body.module, riskLevel: String(req.body.riskLevel || "LOW").toUpperCase() });
  emitRunbooks(runbooks);
  res.status(201).json(book);
});

export default router;
