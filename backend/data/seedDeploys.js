export const seedDeploys = [
  {
    id: "DEP-1042",
    service: "Checkout",
    relatedModule: "Product",
    type: "deployment",
    version: "checkout-v2.8.1",
    summary: "Checkout v2 canary increased to 25%",
    createdAt: new Date(Date.now() - 18 * 60_000).toISOString()
  },
  {
    id: "CFG-208",
    service: "Payments",
    relatedModule: "Infrastructure",
    type: "configuration",
    version: "db-pool-5",
    summary: "Payment database pool limit changed to 5",
    createdAt: new Date(Date.now() - 42 * 60_000).toISOString()
  }
];

export function correlateDeployment(ticket, windowMinutes = 120, deploymentRecords = seedDeploys) {
  const incidentText = [ticket.relatedModule, ticket.errorCode, ticket.message, ticket.description, ticket.process, ticket.logs]
    .filter(Boolean).join(" ").toLowerCase();
  const recent = deploymentRecords
    .filter((deploy) => Date.now() - Date.parse(deploy.createdAt) <= windowMinutes * 60_000)
    .filter((deploy) => {
      const service = deploy.service.toLowerCase();
      const serviceStem = service.endsWith("s") ? service.slice(0, -1) : service;
      const changeTerms = `${deploy.version} ${deploy.summary}`.toLowerCase().match(/[a-z0-9-]{4,}/g) || [];
      return incidentText.includes(service) || incidentText.includes(serviceStem) ||
        changeTerms.some((term) => incidentText.includes(term) && !["canary", "increased", "changed"].includes(term));
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  return recent ? `${recent.id}: ${recent.summary}` : "None (organic log growth or no relevant recent change found)";
}
