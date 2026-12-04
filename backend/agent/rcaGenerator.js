import { GoogleGenAI, Type } from "@google/genai";

function fallbackRca(ticket) {
  const timeline = (ticket.auditLog || []).map((entry) => ({ time: entry.time, step: entry.step, status: entry.status }));
  const rootCause = ticket.analysis?.rootCauseSummary || "The root cause is still under investigation.";
  const prevention = ticket.runbook?.solution
    ? `Keep runbook ${ticket.runbook.id} current, alert on its symptoms, and verify the recovery after each execution.`
    : "Document the confirmed fix as a runbook and add monitoring for the observed symptoms.";
  const markdown = `# Incident ${ticket.id} RCA\n\n- **Status:** ${ticket.status}\n- **Module:** ${ticket.relatedModule}\n- **Error:** ${ticket.errorCode || "Not supplied"}\n\n## Root cause\n${rootCause}\n\n## Prevention\n${prevention}`;
  return { markdown, timeline, rootCause, prevention };
}

export async function generateRca(ticket) {
  const fallback = fallbackRca(ticket);
  if (!process.env.GEMINI_API_KEY) return fallback;
  const controller = new AbortController();
  let timeout;
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const request = ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      contents: `Write a concise incident RCA based only on this ticket. Return rootCause, prevention, and markdown. Ticket: ${JSON.stringify(ticket)}`,
      config: {
        abortSignal: controller.signal,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rootCause: { type: Type.STRING }, prevention: { type: Type.STRING }, markdown: { type: Type.STRING }
          },
          required: ["rootCause", "prevention", "markdown"]
        }
      }
    });
    const response = await Promise.race([
      request,
      new Promise((_, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error("Gemini RCA timed out after 5 seconds"));
        }, 5000);
      })
    ]);
    const result = JSON.parse(response.text || "{}");
    return { ...fallback, ...result, timeline: fallback.timeline };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}
