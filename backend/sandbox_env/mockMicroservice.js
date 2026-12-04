import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const flagsPath = path.join(here, "feature-flags.json");
let crashing = false;

app.get("/health", async (_req, res) => {
  if (crashing) return res.status(503).json({ healthy: false, error: "Mock service crash mode enabled" });
  res.json({ healthy: true, service: "AutoResolve mock checkout" });
});
app.get("/checkout", async (_req, res) => {
  if (crashing) return res.status(502).json({ error: "Bad Gateway: simulated canary failure" });
  let flags = {};
  try { flags = JSON.parse(await fs.readFile(flagsPath, "utf8")); } catch {}
  if (flags.canaryWeight > 0 && process.env.SIMULATE_CANARY_502 === "true") {
    return res.status(502).json({ error: "Bad Gateway: simulated canary failure" });
  }
  res.json({ ok: true, checkoutV2Enabled: Boolean(flags.checkoutV2Enabled), canaryWeight: flags.canaryWeight ?? 0 });
});
app.post("/crash", (_req, res) => { crashing = true; res.json({ crashing }); });
app.post("/recover", (_req, res) => { crashing = false; res.json({ crashing }); });

const port = Number(process.env.MOCK_SERVICE_PORT || 5050);
app.listen(port, () => console.log(`Mock microservice listening on http://localhost:${port}`));
