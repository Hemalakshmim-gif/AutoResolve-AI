import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server as SocketServer } from "socket.io";
import incidentRoutes from "./routes/incidents.js";
import approvalRoutes from "./routes/approvals.js";
import runbookRoutes from "./routes/runbooks.js";
import rcaRoutes from "./routes/rca.js";
import authRoutes from "./routes/auth.js";
import { allowRoles, attachUser, getUserFromCookie, isDemoMode } from "./auth/service.js";
import { tickets, runbooks, telemetry } from "./data/store.js";
import { processIncident, setSocketServer } from "./agent/orchestrator.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const sandbox = process.env.AUTORESOLVE_SANDBOX_PATH
  ? path.resolve(process.env.AUTORESOLVE_SANDBOX_PATH)
  : path.join(here, "sandbox_env");
await fs.mkdir(path.join(sandbox, "logs"), { recursive: true });
const flagsPath = path.join(sandbox, "feature-flags.json");
try { await fs.access(flagsPath); } catch {
  await fs.writeFile(flagsPath, `${JSON.stringify({ checkoutV2Enabled: true, dbPoolMax: 5, canaryWeight: 25 }, null, 2)}\n`);
}
telemetry.activeConfig = JSON.parse(await fs.readFile(flagsPath, "utf8"));
for (const [name, contents] of [["app-old.log.gz", "Mock compressed archive for sandbox cleanup\n"], ["app.log", "Mock application log\n"]]) {
  const file = path.join(sandbox, "logs", name);
  try { await fs.access(file); } catch { await fs.writeFile(file, contents); }
}

const app = express();
if (process.env.TRUST_PROXY) app.set("trust proxy", process.env.TRUST_PROXY);
const server = http.createServer(app);
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const corsOptions = { origin: clientOrigin, credentials: true, methods: ["GET", "POST", "PUT", "OPTIONS"] };
const io = new SocketServer(server, { cors: corsOptions });
setSocketServer(io);
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(attachUser);

app.get("/health", (_req, res) => res.json({ healthy: true, service: "AutoResolve API" }));
app.use("/api/auth", authRoutes);
app.get("/api/telemetry", allowRoles("engineer"), (_req, res) => res.json(telemetry));
app.use("/api", incidentRoutes);
app.use("/api", approvalRoutes);
app.use("/api", runbookRoutes);
app.use("/api", rcaRoutes);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error." });
});

io.use((socket, next) => {
  if (isDemoMode()) return next();
  const user = getUserFromCookie(socket.request.headers.cookie);
  if (!user) return next(new Error("Authentication required."));
  if (user.role !== "engineer") return next(new Error("Engineer access required."));
  socket.data.user = { id: user.id, role: user.role };
  return next();
});

io.on("connection", (socket) => {
  socket.emit("tickets:update", tickets);
  socket.emit("runbooks:update", runbooks);
  socket.emit("telemetry:update", telemetry);
});

const port = Number(process.env.PORT || 5000);
server.listen(port, () => {
  console.log(`AutoResolve API listening on http://localhost:${port}`);
  console.log(`Demo API access: ${isDemoMode() ? "enabled (development only)" : "disabled"}`);
  const interrupted = tickets.filter((ticket) => ticket.status === "INGESTED");
  for (const ticket of interrupted) setImmediate(() => processIncident(ticket));
  if (interrupted.length) console.log(`Resuming ${interrupted.length} interrupted incident(s).`);
});
