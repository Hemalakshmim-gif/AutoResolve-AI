import { ensureBlastRadius, runbooks } from "../data/store.js";

const normalize = (value) => String(value ?? "").toLowerCase();
const genericTerms = new Set([
  "error", "err", "synthetic", "unique", "unknown", "condition", "case", "matching", "match",
  "runbook", "term", "incident", "application", "service", "issue", "test", "marker", "no",
  "the", "this", "that", "with", "from", "into", "after", "before", "causing", "caused",
  "queue", "symptom", "symptoms"
]);

function containsWholeTerm(text, term) {
  const textTokens = normalize(text).match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  const termTokens = normalize(term).match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  if (!termTokens.length || termTokens.length > textTokens.length) return false;
  for (let start = 0; start <= textTokens.length - termTokens.length; start += 1) {
    if (termTokens.every((token, offset) => textTokens[start + offset] === token)) return true;
  }
  return false;
}

export function findMatchingRunbook(ticket) {
  const haystack = [ticket.relatedModule, ticket.errorCode, ticket.title, ticket.message, ticket.description, ticket.additionalDetails, ticket.process, ticket.logs]
    .map(normalize).join(" ");
  let best = null;
  for (const book of runbooks) {
    const moduleName = normalize(book.relatedModule);
    const code = normalize(ticket.errorCode);
    const exactErrorMatch = Boolean(code) && code !== "err-unknown" &&
      normalize(book.error).split(/\s+\/\s+/).some((part) => part.trim() === code);
    if (exactErrorMatch) return book;

    const terms = new Set([
      ...(book.symptoms ?? []).map(normalize),
      ...normalize(book.error).split(/[^a-z0-9-]+/),
      ...normalize(book.description).split(/[^a-z0-9-]+/)
    ]);
    const specificMatches = [...terms].filter((term) =>
      term.length > 3 && !genericTerms.has(term) && term !== moduleName && containsWholeTerm(haystack, term)
    );
    if (specificMatches.length >= 2) return book;
  }
  return null;
}

export function addRunbook(input) {
  const book = {
    id: input.id || `RB-${String(1 + Math.max(0, ...runbooks.map((item) => Number(item.id.slice(3)) || 0))).padStart(3, "0")}`,
    relatedModule: input.relatedModule || "Infrastructure",
    error: input.error || input.errorCode || "Unspecified error",
    description: input.description || "Learned from a resolved incident.",
    symptoms: input.symptoms || [],
    process: input.process || "Incident response",
    solution: input.solution,
    riskLevel: input.riskLevel || "LOW",
    steps: input.steps || [input.solution],
    previewCommand: input.previewCommand || "Manual procedure; see steps.",
    blastRadius: input.blastRadius
  };
  book.blastRadius = ensureBlastRadius(book);
  runbooks.push(book);
  return book;
}
