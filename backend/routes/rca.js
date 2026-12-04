import { Router } from "express";
import { findTicket } from "../data/store.js";
import { generateRca } from "../agent/rcaGenerator.js";
import { allowRoles } from "../auth/service.js";

const router = Router();
router.post("/tickets/:id/rca", allowRoles("engineer"), async (req, res) => {
  const ticket = findTicket(req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found." });
  res.json(await generateRca(ticket));
});

export default router;
