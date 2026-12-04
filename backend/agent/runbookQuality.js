const genericSolutions = new Set(["fixed", "done", "ok", "okay", "resolved", "restarted", "na", "n/a"]);
const genericSolutionPhrase = /^(?:(?:it|issue|the issue|this issue|problem|the problem|ticket|the ticket|system|server|service|the server|the service)\s+(?:(?:is|was|has been)\s+)?)?(?:fixed|done|ok|okay|resolved|restarted|na|n\/a)(?:\s+successfully)?$|^restarted\s+(?:the\s+)?(?:server|service|system)(?:\s+successfully)?$/;

export function validateRunbookSolution(value) {
  if (typeof value !== "string" || !value.trim()) {
    return "Describe the specific fix before resolving this ticket and learning a runbook.";
  }
  const solution = value.trim().replace(/\s+/g, " ");
  if (solution.length < 15) {
    return "The fix description must be at least 15 characters. Include the action taken and what it changed.";
  }
  const normalized = solution.toLowerCase().replace(/[.!]+$/g, "").trim();
  if (genericSolutions.has(normalized) || genericSolutionPhrase.test(normalized)) {
    return "That fix description is too generic. Describe the specific action taken and how it resolved the issue.";
  }
  return null;
}
