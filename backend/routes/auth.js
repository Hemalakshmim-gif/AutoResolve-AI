import { Router } from "express";
import { createUser, createSession, destroySession, normalizeEmail, publicUser, requireUser, verifyPassword } from "../auth/service.js";
import { users } from "../data/store.js";

const router = Router();
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ACCOUNT_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 30;

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

function rateLimitKey(req, email) {
  return `${req.ip || req.socket.remoteAddress || "unknown"}:${email}`;
}

function blocked(key, limit) {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (entry.until <= Date.now()) { attempts.delete(key); return false; }
  return entry.count >= limit;
}

function recordFailure(key) {
  const now = Date.now();
  if (attempts.size > 5000) {
    for (const [attemptKey, entry] of attempts) if (entry.until <= now) attempts.delete(attemptKey);
    while (attempts.size > 5000) attempts.delete(attempts.keys().next().value);
  }
  const entry = attempts.get(key);
  if (!entry || entry.until <= now) attempts.set(key, { count: 1, until: now + WINDOW_MS });
  else entry.count += 1;
}

router.post("/register", async (req, res) => {
  const { fullName, email, password, confirmPassword, accountType = "employee" } = req.body || {};
  if (typeof fullName !== "string" || typeof email !== "string" || !fullName.trim() || !email.trim() || typeof password !== "string" || !password || typeof confirmPassword !== "string" || !confirmPassword) {
    return res.status(400).json({ error: "Full name, work email, password, and password confirmation are required." });
  }
  if (password !== confirmPassword) return res.status(400).json({ error: "The passwords do not match." });
  if (!["employee", "engineer"].includes(accountType)) return res.status(400).json({ error: "Choose Employee or IT Professional." });
  if (accountType === "engineer") {
    return res.status(403).json({ error: "IT Professional accounts must be created by an administrator. Please contact your administrator." });
  }
  try {
    // Public registration always creates an employee; a submitted role is ignored.
    const user = await createUser({ fullName, email, password, role: "employee" });
    createSession(user, res);
    return res.status(201).json({ message: "Account created successfully.", user: publicUser(user) });
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.status ? error.message : "Could not create account." });
  }
});

router.post("/login", async (req, res) => {
  const { email, password, accountType = "employee" } = req.body || {};
  if (!["employee", "engineer"].includes(accountType)) return res.status(400).json({ error: "Choose Employee or IT Professional." });
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || typeof password !== "string" || !password || password.length > 128) {
    return res.status(400).json({ error: "Work email and password are required." });
  }
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: "Work email and password are required." });
  }
  const ipKey = `ip:${req.ip || req.socket.remoteAddress || "unknown"}`;
  const accountKey = `account:${rateLimitKey(req, normalizedEmail)}`;
  if (blocked(ipKey, MAX_IP_ATTEMPTS) || blocked(accountKey, MAX_ACCOUNT_ATTEMPTS)) return res.status(429).json({ error: "Too many sign-in attempts. Try again in 15 minutes." });

  const user = users.find((candidate) => candidate.email === normalizedEmail);
  // Run a password hash operation even for unknown emails to reduce account enumeration by timing.
  const passwordValid = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, "scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
  if (!user || !passwordValid) {
    recordFailure(ipKey);
    recordFailure(accountKey);
    return res.status(401).json({ error: "Invalid email or password." });
  }
  if (user.role !== accountType) {
    return res.status(403).json({ error: "This account is not registered as the selected account type." });
  }
  attempts.delete(ipKey);
  attempts.delete(accountKey);
  createSession(user, res);
  return res.json({ message: "Signed in successfully.", user: publicUser(user) });
});

router.get("/me", requireUser, (req, res) => res.json({ user: publicUser(req.user) }));

router.post("/logout", (req, res) => {
  destroySession(req, res);
  return res.json({ message: "Signed out successfully." });
});

export default router;
