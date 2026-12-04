import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { users, persistStore } from "../data/store.js";

const scrypt = promisify(scryptCallback);
const HASH_COST = 32768;
const HASH_BLOCK_SIZE = 8;
const HASH_PARALLELIZATION = 1;
const HASH_LENGTH = 64;
const SESSION_COOKIE = "autoresolve_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map();

export const isDemoMode = () => process.env.NODE_ENV !== "production" && process.env.DEMO_MODE !== "false";

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function validatePassword(password) {
  const containsControlCharacter = typeof password === "string" && [...password].some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
  if (typeof password !== "string" || password.length < 12 || password.length > 128 || containsControlCharacter) {
    return "Password must be 12–128 characters and cannot contain control characters.";
  }
  return null;
}

function inputError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, HASH_LENGTH, {
    N: HASH_COST, r: HASH_BLOCK_SIZE, p: HASH_PARALLELIZATION, maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${HASH_COST}$${HASH_BLOCK_SIZE}$${HASH_PARALLELIZATION}$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

export async function verifyPassword(password, storedHash) {
  const [algorithm, n, r, p, saltText, keyText] = String(storedHash || "").split("$");
  if (algorithm !== "scrypt" || Number(n) !== HASH_COST || Number(r) !== HASH_BLOCK_SIZE || Number(p) !== HASH_PARALLELIZATION) return false;
  try {
    const salt = Buffer.from(saltText, "base64url");
    const expected = Buffer.from(keyText, "base64url");
    if (salt.length !== 16 || expected.length !== HASH_LENGTH) return false;
    const actual = await scrypt(password, salt, HASH_LENGTH, {
      N: HASH_COST, r: HASH_BLOCK_SIZE, p: HASH_PARALLELIZATION, maxmem: 64 * 1024 * 1024,
    });
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function publicUser(user) {
  return { id: user.id, fullName: user.fullName, email: user.email, role: user.role, createdAt: user.createdAt };
}

export async function createUser({ fullName, email, password, role = "employee" }) {
  const normalizedEmail = normalizeEmail(email);
  if (!String(fullName || "").trim() || String(fullName).trim().length > 120) throw inputError("Enter a valid full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) throw inputError("Enter a valid work email address.");
  const passwordError = validatePassword(password);
  if (passwordError) throw inputError(passwordError);
  if (users.some((user) => user.email === normalizedEmail)) {
    const error = new Error("An account with this email already exists.");
    error.status = 409;
    throw error;
  }

  const user = {
    id: randomUUID(), fullName: String(fullName).trim(), email: normalizedEmail,
    passwordHash: await hashPassword(password), role: role === "engineer" ? "engineer" : "employee",
    createdAt: new Date().toISOString(),
  };
  // Recheck after hashing so concurrent registrations cannot create duplicate emails.
  if (users.some((existing) => existing.email === normalizedEmail)) {
    const error = new Error("An account with this email already exists.");
    error.status = 409;
    throw error;
  }
  users.push(user);
  try { persistStore(); } catch (error) { users.pop(); throw error; }
  return user;
}

function parseCookies(cookieHeader = "") {
  return Object.fromEntries(cookieHeader.split(";").map((part) => {
    const separator = part.indexOf("=");
    if (separator < 0) return ["", ""];
    try { return [part.slice(0, separator).trim(), decodeURIComponent(part.slice(separator + 1).trim())]; }
    catch { return ["", ""]; }
  }).filter(([key]) => key));
}

export function getUserFromCookie(cookieHeader) {
  const sessionId = parseCookies(cookieHeader)[SESSION_COOKIE];
  if (!sessionId) return null;
  const session = sessions.get(sessionId);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) { sessions.delete(sessionId); return null; }
  const user = users.find((candidate) => candidate.id === session.userId);
  if (!user) { sessions.delete(sessionId); return null; }
  return user;
}

export function createSession(user, res) {
  const now = Date.now();
  for (const [id, session] of sessions) if (session.expiresAt <= now) sessions.delete(id);
  while (sessions.size >= 10000) sessions.delete(sessions.keys().next().value);
  const sessionId = randomBytes(32).toString("base64url");
  sessions.set(sessionId, { userId: user.id, expiresAt: now + SESSION_TTL_MS });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${sessionId}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000}${secure}`);
}

export function destroySession(req, res) {
  const sessionId = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (sessionId) sessions.delete(sessionId);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`);
}

export function attachUser(req, _res, next) {
  req.user = getUserFromCookie(req.headers.cookie);
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Authentication required." });
  next();
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (req.user) {
      if (!roles.includes(req.user.role)) return res.status(403).json({ error: "You do not have permission to perform this action." });
      return next();
    }
    if (isDemoMode()) { req.demoMode = true; return next(); }
    return res.status(401).json({ error: "Authentication required." });
  };
}
