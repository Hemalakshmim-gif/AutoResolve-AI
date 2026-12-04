# AutoResolve AI End-to-End Test Report

- Date: 2026-12-05
- Account scope: hema@gmail.com (employee)
- Saved test tickets: 18
- Saved learned test runbooks: 1
- API and frontend: Vite dev server proxying the backend REST API
- Socket.IO: Existing event names and live agent/ticket updates checked
- Test passwords and password hashes are not included in this report.

## Results

| Test case | Status | Details |
|---|---|---|
| Hema employee account exists and local test store is isolated | PASS | {"email":"hema@gmail.com","role":"employee","existingTickets":18,"runbookCount":9} |
| Frontend serves prototype and Vite proxies backend health | PASS | {"frontend":200,"demoRoute":200,"backendHealth":true} |
| Employee signup/login, session lookup, role selection, and denied engineer signup | PASS | {"signup":201,"login":200,"me":200,"wrongRole":403,"publicEngineerSignup":403,"badPassword":401} |
| Employee and engineer endpoint permissions | PASS | {"employeeRunbooks":200,"employeeTelemetry":403,"engineerTelemetry":200} |
| Existing Socket.IO connection events retain their names | PASS | {"received":["runbooks:update","telemetry:update","tickets:update"]} |
| Unknown-ticket default owner matrix for all five modules | PASS | {"Product":{"id":"INC-4604","owner":"Hem"},"CATS":{"id":"INC-4605","owner":"Stalin"},"Sales":{"id":"INC-4606","owner":"Mukesh"},"Purchase":{"id":"INC-4607","owner":"Kavi"},"Infrastructure":{"id":"INC-4608","owner":"On-Call SRE"}} |
| Existing runbook update endpoint and blast-radius metadata stay compatible | PASS | {"update":200,"restore":200,"blastRadiusPreserved":true} |
| Same-module deployment does not redirect an unmatched ticket | PASS | {"ticketId":"INC-4609","owner":"Hem","redirect":null} |
| Cross-module deployment redirect matrix into Product | PASS | [{"module":"Sales","ticketId":"INC-4610","owner":"Hem","change":"DEP-1042: Checkout v2 canary increased to 25%"},{"module":"CATS","ticketId":"INC-4611","owner":"Hem","change":"DEP-1042: Checkout v2 canary increased to 25%"},{"module":"Purchase","ticketId":"INC-4612","owner":"Hem","change":"DEP-1042: Checkout v2 canary increased to 25%"},{"module":"Infrastructure","ticketId":"INC-4613","owner":"Hem","change":"DEP-1042: Checkout v2 canary increased to 25%"}] |
| Cross-module payment configuration change redirects Sales to Infrastructure | PASS | {"ticketId":"INC-4614","owner":"On-Call SRE","change":"CFG-208: Payment database pool limit changed to 5"} |
| Low-risk runbooks execute and resolve normally | PASS | [{"ticketId":"INC-4615","runbookId":"RB-001","status":"RESOLVED"},{"ticketId":"INC-4616","runbookId":"RB-002","status":"RESOLVED"}] |
| High-risk payment runbook pauses with approval and blast-radius preview | PASS | {"ticketId":"INC-4617","status":"AWAITING_APPROVAL","driftDetected":true,"blastRadius":{"scope":"Infrastructure module — Payment Database","reversibility":"State-changing operation; rollback or recovery may require operator intervention.","verificationCheck":"Verify payment health"}} |
| Approval endpoint executes high-risk ticket and resolves it | PASS | {"approval":200,"resolvedStatus":"RESOLVED","duplicateApproval":409} |
| Runbook deployment drift pauses execution and rejection endpoint escalates | PASS | {"ticketId":"INC-4618","driftDetected":true,"rejection":200,"finalStatus":"ESCALATED (ROLLED BACK)"} |
| Explicit DRIFT signal forces approval for a matched low-risk runbook | PASS | {"ticketId":"INC-4619","runbookId":"RB-001","statusAfterGate":"AWAITING_APPROVAL","rejected":200} |
| Prior resolved cross-module ticket supplies shadow hint and root-cause redirect | PASS | {"historyFixture":"E2E-HISTORY-INVOICE-001","ticketId":"INC-4621","owner":"Stalin","shadowMatch":{"matchedId":"E2E-HISTORY-INVOICE-001","title":"Meridian invoice export stalled","similarityPercent":37,"hint":"Compare this issue with E2E-HISTORY-INVOICE-001 and review its recorded resolution before choosing a fix."},"redirect":{"originalModule":"Sales","originalOwner":"Mukesh","redirectedModule":"CATS","redirectedOwner":"Stalin","correlatedChange":"E2E-HISTORY-INVOICE-001: Meridian invoice export stalled","reason":"A previous CATS ticket has the same affected process (invoice export). Routing this ticket to the CATS owner for investigation."}} |
| Resolve-and-learn rejects empty, short, and generic solutions without mutation | PASS | {"rejected":[{"case":"empty","status":400,"error":"Describe the specific fix before resolving this ticket and learning a runbook."},{"case":"too short","status":400,"error":"The fix description must be at least 15 characters. Include the action taken and what it changed."},{"case":"generic","status":400,"error":"That fix description is too generic. Describe the specific action taken and how it resolved the issue."}],"ticketStatus":"ASSIGNED_TO_OWNER","runbookCountUnchanged":true} |
| Valid resolve-and-learn persists structured runbook and resolves ticket | PASS | {"ticketId":"INC-4607","status":"RESOLVED","learnedRunbookId":"RB-010","fields":["relatedModule","error","description","process","solution"],"blastRadius":{"scope":"Purchase module — Lumen Forecast","reversibility":"Reversible operation; confirm the affected state can be restored if needed.","verificationCheck":"Supplier forecast recovery: Rebuilt the checksum index, cleared the stale export lock, and retried the affected forecast batch."}} |
| Employee ticket list is account-scoped and engineer-only endpoints remain protected | PASS | {"hemaVisibleTickets":18,"engineerVisibleTickets":36,"allHemaScoped":true} |

## Saved test ticket IDs

- INC-4604: Orion alias export stalled (ASSIGNED_TO_OWNER)
- INC-4605: Meridian partner feed delayed (ASSIGNED_TO_OWNER)
- INC-4606: Quasar analytics snapshot delayed (ASSIGNED_TO_OWNER)
- INC-4607: Lumen forecast checksum mismatch (RESOLVED)
- INC-4608: Atlas spool delimiter invalid (ASSIGNED_TO_OWNER)
- INC-4609: Checkout authorization relay delayed (ASSIGNED_TO_OWNER)
- INC-4610: Checkout authorization relay delayed (ASSIGNED_TO_OWNER)
- INC-4611: Checkout authorization relay delayed (ASSIGNED_TO_OWNER)
- INC-4612: Checkout authorization relay delayed (ASSIGNED_TO_OWNER)
- INC-4613: Checkout authorization relay delayed (ASSIGNED_TO_OWNER)
- INC-4614: Ledger confirmation delayed (ASSIGNED_TO_OWNER)
- INC-4615: Disk usage critical (RESOLVED)
- INC-4616: Stale cache response (RESOLVED)
- INC-4617: Payment DB connection pool exhausted (RESOLVED)
- INC-4618: Canary checkout failure (ESCALATED (ROLLED BACK))
- INC-4619: Disk usage critical (ESCALATED (ROLLED BACK))
- E2E-HISTORY-INVOICE-001: Meridian invoice export stalled (RESOLVED)
- INC-4621: Meridian invoice export retry delayed (ASSIGNED_TO_OWNER)

Manual UI walkthrough and visual checks remain for Hema to perform.
