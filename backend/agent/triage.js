import { GoogleGenAI, Type } from "@google/genai";
import { findMatchingRunbook } from "./runbooks.js";
import { correlateDeployment } from "../data/seedDeploys.js";

const owners = { product: "Hem", cats: "Stalin", sales: "Mukesh", purchase: "Kavi", infrastructure: "On-Call SRE" };
const textOf = (ticket) => [ticket.errorCode, ticket.title, ticket.message, ticket.description, ticket.additionalDetails, ticket.process, ticket.logs].filter(Boolean).join(" ").toLowerCase();

export function deterministicTriage(ticket) {
  const runbook = findMatchingRunbook(ticket);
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
    confidenceScore: runbook ? 0.92 : 0.58,
    correlatedDeploy: correlateDeployment(ticket),
    assignedOwner: owners[String(ticket.relatedModule || "infrastructure").toLowerCase()] || "On-Call SRE"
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
