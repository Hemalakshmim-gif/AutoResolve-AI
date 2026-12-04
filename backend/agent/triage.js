import { GoogleGenAI, Type } from "@google/genai";
import { findMatchingRunbook } from "./runbooks.js";
import { correlateDeployment } from "../data/seedDeploys.js";
import { deployments, ensureBlastRadius, runbooks, tickets } from "../data/store.js";

const owners = { product: "Hem", cats: "Stalin", sales: "Mukesh", purchase: "Kavi", infrastructure: "On-Call SRE" };
const textOf = (ticket) => [ticket.errorCode, ticket.title, ticket.message, ticket.description, ticket.additionalDetails, ticket.process, ticket.logs].filter(Boolean).join(" ").toLowerCase();
const ownerForModule = (moduleName) => owners[String(moduleName || "infrastructure").trim().toLowerCase()] || "On-Call SRE";
const shadowStopWords = new Set(["the", "and", "for", "with", "from", "that", "this", "into", "when", "were", "was", "are", "has", "have", "not", "after", "before", "issue", "error", "failed", "failure", "unknown", "module", "service", "process"]);
const keywords = (value) => new Set((String(value || "").toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [])
  .filter((word) => word.length > 2 && !shadowStopWords.has(word)));

function shadowSimilarity(ticket, candidate) {
  const ticketKeywords = keywords([ticket.errorCode, ticket.title, ticket.message, ticket.description, ticket.additionalDetails, ticket.process, ticket.logs].filter(Boolean).join(" "));
  const candidateKeywords = keywords([
    candidate.errorCode, candidate.error, candidate.title, candidate.message, candidate.description,
    candidate.additionalDetails, candidate.process, candidate.logs, candidate.solution,
    candidate.ticketReply, candidate.resolution?.solution, candidate.analysis?.rootCauseSummary,
    ...(candidate.symptoms || [])
  ].filter(Boolean).join(" "));
  const overlap = [...ticketKeywords].filter((word) => candidateKeywords.has(word));
  const diceScore = ticketKeywords.size + candidateKeywords.size
    ? (2 * overlap.length) / (ticketKeywords.size + candidateKeywords.size)
    : 0;
  const ticketModule = String(ticket.relatedModule || "").trim().toLowerCase();
  const candidateModule = String(candidate.relatedModule || candidate.module || "").trim().toLowerCase();
  const moduleScore = ticketModule && candidateModule && ticketModule === candidateModule ? 25 : 0;
  const ticketProcess = keywords(ticket.process);
  const candidateProcess = keywords(candidate.process);
  const processScore = [...ticketProcess].some((word) => candidateProcess.has(word)) ? 15 : 0;
  return Math.min(100, Math.round(diceScore * 60 + moduleScore + processScore));
}

function findShadowMatch(ticket) {
  const candidates = [
    ...runbooks.map((book) => ({
      id: book.id,
      title: book.title || book.error || book.description || book.id,
      relatedModule: book.relatedModule,
      process: book.process,
      error: book.error,
      description: book.description,
      symptoms: book.symptoms,
      solution: book.solution,
      kind: "runbook"
    })),
    ...tickets.filter((pastTicket) => pastTicket.id !== ticket.id).map((pastTicket) => ({
      ...pastTicket,
      title: pastTicket.title || pastTicket.message || pastTicket.errorCode || pastTicket.id,
      kind: "ticket"
    }))
  ];

  const best = candidates
    .map((candidate) => ({ candidate, similarityPercent: shadowSimilarity(ticket, candidate) }))
    .filter((match) => match.similarityPercent >= 25)
    .sort((a, b) => b.similarityPercent - a.similarityPercent)[0];
  if (!best) return null;

  const { candidate, similarityPercent } = best;
  const isRunbook = candidate.kind === "runbook";
  return {
    matchedId: candidate.id,
    title: candidate.title,
    similarityPercent,
    hint: isRunbook
      ? `Review ${candidate.id}'s symptoms and verification steps with the requester; this is a partial match, not an exact runbook match.`
      : `Compare this issue with ${candidate.id} and review its recorded resolution before choosing a fix.`
  };
}

const crossModuleStopWords = new Set(["a", "an", "the", "and", "or", "of", "to", "in", "on", "at", "by", "is", "was", "are", "were", "be", "been", "this", "that", "with", "from", "into", "when", "after", "before", "during", "could", "cannot", "not", "issue", "problem", "request", "requests", "incoming", "current", "new", "other", "error", "failed", "failure", "delayed", "stalled", "timeout", "timed", "slow", "unknown", "module", "service", "process", "deployment", "release", "change", "changed", "configuration"]);
const correlationTokens = (value) => new Set((String(value || "").toLowerCase().match(/[a-z][a-z0-9-]{2,}|\d{3,}/g) || [])
  .map((word) => word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word)
  .filter((word) => !crossModuleStopWords.has(word) && word !== "err"));

function findCrossModuleRedirect(ticket) {
  const originalModule = String(ticket.relatedModule || "Infrastructure").trim();
  const originalOwner = ownerForModule(originalModule);
  const incomingText = [ticket.errorCode, ticket.title, ticket.message, ticket.description, ticket.additionalDetails, ticket.process, ticket.logs]
    .filter(Boolean).join(" ").toLowerCase();
  const incomingTokens = correlationTokens(incomingText);
  const incomingProcess = String(ticket.process || "").trim().toLowerCase();
  const candidates = [];
  const now = Date.now();

  for (const change of deployments) {
    const changedAt = Date.parse(change.createdAt);
    const redirectedModule = String(change.relatedModule || change.module || "").trim();
    if (!redirectedModule || redirectedModule.toLowerCase() === originalModule.toLowerCase() ||
        !Number.isFinite(changedAt) || changedAt > now || now - changedAt > 120 * 60_000) continue;
    const service = String(change.service || "").trim();
    const changeText = [service, change.summary, change.version, change.errorCode, change.process].filter(Boolean).join(" ");
    const changeTokens = correlationTokens(changeText);
    const sharedTokens = [...incomingTokens].filter((word) => changeTokens.has(word));
    const serviceTokens = correlationTokens(service);
    const serviceOverlap = [...serviceTokens].some((word) => incomingTokens.has(word));
    if (!serviceOverlap && sharedTokens.length < 2) continue;
    candidates.push({
      redirectedModule,
      correlatedChange: `${change.id}: ${change.summary || change.version || service}`,
      reason: serviceOverlap
        ? `The incoming ticket mentions service ${service}, which has a recent change in ${redirectedModule}.`
        : `The incoming ticket's error/process terms overlap a recent change in ${redirectedModule} (${sharedTokens.slice(0, 4).join(", ")}).`,
      score: (serviceOverlap ? 100 : sharedTokens.length * 10) + Math.max(0, 20 - Math.floor((now - changedAt) / 60_000) / 6)
    });
  }

  for (const pastTicket of tickets) {
    if (pastTicket.id === ticket.id) continue;
    const redirectedModule = String(pastTicket.relatedModule || pastTicket.module || "").trim();
    if (!redirectedModule || redirectedModule.toLowerCase() === originalModule.toLowerCase()) continue;
    const pastText = [pastTicket.errorCode, pastTicket.title, pastTicket.message, pastTicket.description, pastTicket.process,
      pastTicket.logs, pastTicket.resolution?.solution, pastTicket.analysis?.rootCauseSummary].filter(Boolean).join(" ");
    const pastTokens = correlationTokens(pastText);
    const sharedTokens = [...incomingTokens].filter((word) => pastTokens.has(word));
    const pastProcess = String(pastTicket.process || "").trim().toLowerCase();
    const sameProcess = incomingProcess.length > 3 && incomingProcess === pastProcess;
    if (!sameProcess && sharedTokens.length < 2) continue;
    const reference = pastTicket.title || pastTicket.message || pastTicket.errorCode || pastTicket.id;
    candidates.push({
      redirectedModule,
      correlatedChange: `${pastTicket.id}: ${reference}`,
      reason: sameProcess
        ? `A previous ${redirectedModule} ticket has the same affected process (${pastProcess}).`
        : `The incoming ticket's error/process pattern overlaps a previous ${redirectedModule} ticket (${sharedTokens.slice(0, 4).join(", ")}).`,
      score: (sameProcess ? 90 : sharedTokens.length * 10) + (pastTicket.status === "RESOLVED" ? 5 : 0)
    });
  }

  const match = candidates.sort((a, b) => b.score - a.score)[0];
  if (!match) return null;
  const redirectedOwner = ownerForModule(match.redirectedModule);
  return {
    originalModule,
    originalOwner,
    redirectedModule: match.redirectedModule,
    redirectedOwner,
    correlatedChange: match.correlatedChange,
    reason: `${match.reason} Routing this ticket to the ${match.redirectedModule} owner for investigation.`
  };
}

function detectRunbookDrift(ticket, runbook) {
  if (!runbook) return { driftDetected: false, driftReason: null };
  if (/DRIFT/i.test(String(ticket.errorCode || ""))) {
    return {
      driftDetected: true,
      driftReason: `Error code ${ticket.errorCode} explicitly signals drift; the matched runbook ${runbook.id} may rely on outdated service or configuration assumptions.`
    };
  }

  const now = Date.now();
  const ticketText = textOf(ticket);
  const runbookText = [runbook.relatedModule, runbook.process, runbook.error, runbook.description, ...(runbook.symptoms || [])]
    .filter(Boolean).join(" ").toLowerCase();
  const specificTerms = (value) => (String(value || "").toLowerCase().match(/[a-z0-9-]{4,}/g) || [])
    .filter((term) => !["deployment", "configuration", "changed", "change", "recent", "service", "module"].includes(term));

  const recentChange = deployments
    .filter((change) => {
      const changedAt = Date.parse(change.createdAt);
      return Number.isFinite(changedAt) && changedAt <= now && now - changedAt <= 120 * 60_000;
    })
    .find((change) => {
      const changeText = [change.service, change.summary, change.version].filter(Boolean).join(" ").toLowerCase();
      const service = String(change.service || "").toLowerCase();
      const specificModule = String(change.relatedModule || "").toLowerCase();
      const isGenericModule = ["infrastructure", "infra", "operations"].includes(specificModule);
      const serviceOverlap = service.length > 2 && (ticketText.includes(service) || runbookText.includes(service));
      const processOrChangeOverlap = specificTerms(changeText).some((term) => ticketText.includes(term) || runbookText.includes(term));
      const moduleOverlap = !isGenericModule && specificModule &&
        (String(ticket.relatedModule || "").toLowerCase() === specificModule || String(runbook.relatedModule || "").toLowerCase() === specificModule);
      return serviceOverlap || processOrChangeOverlap || moduleOverlap;
    });

  if (!recentChange) return { driftDetected: false, driftReason: null };
  const changeType = String(recentChange.type || "deployment").toLowerCase() === "configuration" ? "configuration change" : "deployment";
  return {
    driftDetected: true,
    driftReason: `Recent ${changeType} ${recentChange.id} (${recentChange.summary}) overlaps this incident and matched runbook ${runbook.id}; it may have invalidated the runbook's assumptions.`
  };
}

export function deterministicTriage(ticket) {
  const runbook = findMatchingRunbook(ticket);
  const shadowMatch = runbook ? null : findShadowMatch(ticket);
  const crossModuleRedirect = runbook ? null : findCrossModuleRedirect(ticket);
  const drift = detectRunbookDrift(ticket, runbook);
  const source = textOf(ticket);
  const severity = /critical|outage|502|unavailable|enospc|no space/.test(source) ? "P2 - High" : "P3 - Moderate";
  const rootCauseSummary = runbook
    ? `${runbook.description} Matched ${runbook.id} using module, error, and symptom keywords.`
    : `No known runbook matched; the incident requires investigation by the ${ticket.relatedModule || "Infrastructure"} owner.`;
  return {
    severity,
    runbookMatchFound: Boolean(runbook),
    rootCauseSummary,
    matchedRunbookId: runbook?.id ?? null,
    blastRadius: runbook ? ensureBlastRadius(runbook) : null,
    confidenceScore: runbook ? 0.92 : 0.58,
    correlatedDeploy: correlateDeployment(ticket, 120, deployments),
    ...(shadowMatch ? { shadowMatch } : {}),
    crossModuleRedirect,
    ...drift,
    assignedOwner: crossModuleRedirect?.redirectedOwner || ownerForModule(ticket.relatedModule)
  };
}

export async function triageTicket(ticket) {
  const fallback = deterministicTriage(ticket);
  if (!process.env.GEMINI_API_KEY) return fallback;
  const controller = new AbortController();
  let timeout;
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const request = ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      contents: `Analyze this IT incident. Return severity, concise root cause, and confidence from 0 to 1. Do not change runbook match or owner. Incident: ${JSON.stringify(ticket)}. Deterministic data: ${JSON.stringify(fallback)}`,
      config: {
        abortSignal: controller.signal,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            severity: { type: Type.STRING },
            rootCauseSummary: { type: Type.STRING },
            confidenceScore: { type: Type.NUMBER }
          },
          required: ["severity", "rootCauseSummary", "confidenceScore"]
        }
      }
    });
    const response = await Promise.race([
      request,
      new Promise((_, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error("Gemini triage timed out after 5 seconds"));
        }, 5000);
      })
    ]);
    const parsed = JSON.parse(response.text || "{}");
    return {
      ...fallback,
      severity: typeof parsed.severity === "string" ? parsed.severity : fallback.severity,
      rootCauseSummary: typeof parsed.rootCauseSummary === "string" ? parsed.rootCauseSummary : fallback.rootCauseSummary,
      confidenceScore: Number.isFinite(parsed.confidenceScore) ? Math.max(0, Math.min(1, parsed.confidenceScore)) : fallback.confidenceScore
    };
  } catch (error) {
    console.warn(`Gemini triage unavailable; deterministic fallback used (${error.name || "error"}).`);
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}
