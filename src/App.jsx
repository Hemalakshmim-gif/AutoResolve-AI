import React, { useState, useEffect, useMemo, useCallback, createContext, useContext } from 'react';
import logoUrl from './assets/autoresolve-ai-logo.png';
import AuthPage from './AuthPages.jsx';
import {
  ShieldCheck,
  Sparkles,
  PlusCircle,
  Ticket,
  Bell,
  User,
  LayoutDashboard,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Search,
  Filter,
  BookOpen,
  FileText,
  Activity,
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Plus,
  X,
  Check,
  Terminal,
  GitBranch,
  Cpu,
  HardDrive,
  Database,
  Server,
  Layers,
  Users,
  LogOut,
  Menu,
  Sliders,
  Zap,
  ShieldAlert,
  Info,
  HelpCircle,
  ExternalLink,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

/**
 * ============================================================================
 * AUTORESOLVE AI – FRONTEND DESIGN TOKENS & CONSTANTS
 * ============================================================================
 * Color Palette:
 * - App background:  #F4F5F2
 * - Card background: #FFFFFF
 * - Primary blue:    #3B6E8C (hover: #2F5A73)
 * - Light blue tint: #EFF6FF
 * - Borders:         #E2E8F0
 * - Primary text:    #2B303A
 * - Secondary text:  #64748B
 * - Success:         #4A7C59
 * - Warning:         #B45309
 * - Error:           #B91C1C
 */

const STORAGE_KEYS = {
  INCIDENTS: 'autoresolve_ai_incidents_v1',
  RUNBOOKS: 'autoresolve_ai_runbooks_v1',
  RCAS: 'autoresolve_ai_rcas_v1',
  NOTIFICATIONS: 'autoresolve_ai_notifications_v1',
  ROLE: 'autoresolve_ai_role_v1',
  PREFS: 'autoresolve_ai_prefs_v1',
};

const MODULE_OWNER_MAP = {
  Product: 'Hem',
  CATS: 'Stalin',
  Sales: 'Mukesh',
  Purchase: 'Kavi',
  Infrastructure: 'DevOps On-Call',
};

const WORKFLOW_STAGES = [
  'Incident Received',
  'AI Investigation',
  'Runbook Matching',
  'Resolution',
  'Verification',
  'Learning',
  'RCA Generation',
];

const EMPLOYEE_STAGES = [
  'Incident Received',
  'AI Investigating',
  'Resolution',
  'Verification',
  'Resolved',
];

/**
 * ============================================================================
 * INITIAL SEED DATA (RUNBOOKS, INCIDENTS, RCAS, DEPLOYMENTS, NOTIFICATIONS)
 * ============================================================================
 */

const INITIAL_RUNBOOKS = [
  {
    id: 'RB-101',
    module: 'Infrastructure',
    error: 'ERR-DISK-97',
    title: 'Log Partition Cleanup & Journal Vacuum',
    description: 'Root or /var/log partition utilization exceeds 95% due to unrotated container logs.',
    process: 'systemd-journald / docker-log-rotator',
    solution: 'Compress rotated archives older than 48h, vacuum systemd journal to 500MB, and trigger logrotate force cycle.',
    executionCommand: 'journalctl --vacuum-size=500M && logrotate -f /etc/logrotate.d/containers',
    riskLevel: 'Low',
    successRate: '99.4%',
    lastUpdated: '2026-11-28',
  },
  {
    id: 'RB-102',
    module: 'Product',
    error: 'ERR-REDIS-OOM',
    title: 'Redis Cache LRU Eviction & TTL Enforcement',
    description: 'Product catalog Redis cluster hits maxmemory threshold causing write rejections.',
    process: 'redis-catalog-cluster',
    solution: 'Apply volatile-lru policy, purge expired session keys, and rebalance shard memory watermarks.',
    executionCommand: 'redis-cli CONFIG SET maxmemory-policy volatile-lru && redis-cli MEMORY PURGE',
    riskLevel: 'Low',
    successRate: '98.1%',
    lastUpdated: '2026-11-30',
  },
  {
    id: 'RB-103',
    module: 'Sales',
    error: 'ERR-DB-POOL-MAX',
    title: 'Payment Checkout Connection Pool Drain & Reset',
    description: 'PostgreSQL primary connection pool saturated by idle-in-transaction checkout workers.',
    process: 'payment-gateway-service',
    solution: 'Terminate idle transactions older than 120s, drain PgBouncer pool, and smoothly recycle payment worker pods.',
    executionCommand: 'pg_terminate_backend(idle > 120s) && kubectl rollout restart deploy/payment-gateway',
    riskLevel: 'High',
    successRate: '95.8%',
    lastUpdated: '2026-12-01',
  },
  {
    id: 'RB-104',
    module: 'Product',
    error: 'ERR-GW-502',
    title: 'Canary Ingress Upstream Upstream Timeout Patch',
    description: 'Canary release v4.18.2 returning 502 Bad Gateway due to upstream keepalive mismatch.',
    process: 'product-api-canary',
    solution: 'Patch ingress proxy-read-timeout to 30s and reload Envoy upstream cluster weights.',
    executionCommand: 'kubectl annotate ingress product-canary nginx.ingress.kubernetes.io/proxy-read-timeout=30',
    riskLevel: 'Low',
    successRate: '84.0%',
    lastUpdated: '2026-12-02',
  },
  {
    id: 'RB-105',
    module: 'Purchase',
    error: 'ERR-PO-LOCK',
    title: 'Procurement Batch Deadlock Release',
    description: 'Vendor invoice reconciliation batch stalled on advisory lock contention.',
    process: 'purchase-reconcile-worker',
    solution: 'Release stale advisory lock ID 88412 and requeue batch window with backoff.',
    executionCommand: 'SELECT pg_advisory_unlock(88412); -- requeue batch job',
    riskLevel: 'Low',
    successRate: '97.2%',
    lastUpdated: '2026-11-25',
  },
];

const RECENT_DEPLOYMENTS = [
  {
    id: 'DEP-892',
    service: 'product-api-canary',
    module: 'Product',
    version: 'v4.18.2-canary',
    author: 'Hem',
    time: '18 mins ago',
    status: 'Canary Active',
  },
  {
    id: 'DEP-891',
    service: 'payment-gateway-service',
    module: 'Sales',
    version: 'v2.9.0',
    author: 'Mukesh',
    time: '1 hour ago',
    status: 'Healthy',
  },
  {
    id: 'DEP-890',
    service: 'cats-tax-sync-engine',
    module: 'CATS',
    version: 'v3.4.1',
    author: 'Stalin',
    time: '3 hours ago',
    status: 'Healthy',
  },
];

const INITIAL_INCIDENTS = [
  {
    id: 'INC-2041',
    title: 'Payment Checkout Pool Exhaustion on EU-West',
    employeeTitle: 'Checkout payment confirmation is taking too long',
    source: 'Jira',
    module: 'Sales',
    errorCode: 'ERR-DB-POOL-MAX',
    severity: 'High',
    status: 'Awaiting Approval',
    assignedOwner: 'Mukesh',
    reporter: 'Priya Nair',
    createdAt: '2026-12-04 13:18',
    updatedAt: '2026-12-04 13:21',
    process: 'payment-gateway-service',
    description: 'Checkout requests experiencing 8–12s latency. Connection pool utilization at 100% (200/200 active connections) on sales-primary-db.',
    employeeSummary: 'We identified a temporary database bottleneck slowing down payment confirmations. A safe fix is ready and awaiting engineering approval.',
    confidence: 96,
    hypothesis: 'Orphaned idle-in-transaction sessions from checkout webhook retries saturated the PgBouncer connection pool.',
    isKnownError: true,
    matchedRunbookId: 'RB-103',
    riskLevel: 'High',
    correlatedDeployment: 'DEP-891 (payment-gateway-service v2.9.0)',
    deduplicatedCount: 1,
    currentStageIndex: 3, // Resolution (awaiting approval)
    timeline: [
      {
        stage: 'Incident Received',
        time: '13:18:04',
        status: 'completed',
        message: 'Ticket ingested from Jira Alert Bridge (Module: Sales, Code: ERR-DB-POOL-MAX).',
        techLog: '[INGEST] payload_id=evt_9912a source=jira priority=P1 active_conns=200/200',
      },
      {
        stage: 'AI Investigation',
        time: '13:18:19',
        status: 'completed',
        message: 'Analyzed PgBouncer telemetry and correlated with deployment DEP-891. Confidence: 96%.',
        techLog: '[AI-AGENT] query="SELECT state, count(*) FROM pg_stat_activity" -> idle_in_transaction=164',
      },
      {
        stage: 'Runbook Matching',
        time: '13:18:24',
        status: 'completed',
        message: 'Matched existing Runbook RB-103 (Payment Checkout Connection Pool Drain & Reset). Risk classified as HIGH.',
        techLog: '[MATCHER] exact_match=RB-103 score=0.982 risk_gate=HUMAN_APPROVAL_REQUIRED',
      },
      {
        stage: 'Resolution',
        time: '13:18:26',
        status: 'pending_approval',
        message: 'Execution paused at High-Risk safety gate. Awaiting engineer approval to drain pool & recycle workers.',
        techLog: '[GATEKEEPER] awaiting_signoff owner=Mukesh command="pg_terminate_backend(idle > 120s)"',
      },
    ],
  },
  {
    id: 'INC-2040',
    title: 'Purchase Order Sync Lock Cleared Automatically',
    employeeTitle: 'Purchase order approval batch was delayed',
    source: 'Internal Portal',
    module: 'Purchase',
    errorCode: 'ERR-PO-LOCK',
    severity: 'Low',
    status: 'Resolved',
    assignedOwner: 'Kavi',
    reporter: 'Priya Nair',
    createdAt: '2026-12-04 10:05',
    updatedAt: '2026-12-04 10:08',
    process: 'purchase-reconcile-worker',
    description: 'Morning vendor invoice batch stalled for 4 minutes due to stale PostgreSQL advisory lock 88412.',
    employeeSummary: 'Your issue has been resolved. AutoResolve AI detected a stalled background sync task, safely cleared it, and confirmed all purchase orders are up to date.',
    confidence: 99,
    hypothesis: 'Previous night cron worker exited ungracefully leaving advisory lock 88412 held.',
    isKnownError: true,
    matchedRunbookId: 'RB-105',
    riskLevel: 'Low',
    correlatedDeployment: 'None',
    deduplicatedCount: 1,
    currentStageIndex: 6,
    finalResolution: 'Executed RB-105: Released stale advisory lock 88412 and re-queued morning procurement reconciliation batch. Verified 1,420 PO records processed cleanly.',
    timeline: [
      {
        stage: 'Incident Received',
        time: '10:05:10',
        status: 'completed',
        message: 'Reported via Employee Portal by Priya Nair (Module: Purchase).',
        techLog: '[INGEST] ticket=INC-2040 reporter="Priya Nair" module=Purchase',
      },
      {
        stage: 'AI Investigation',
        time: '10:05:22',
        status: 'completed',
        message: 'Identified lock contention on pg_locks relation 88412 with 99% confidence.',
        techLog: '[AI-AGENT] lock_id=88412 holder_pid=41902 state=abandoned',
      },
      {
        stage: 'Runbook Matching',
        time: '10:05:25',
        status: 'completed',
        message: 'Matched Low-Risk Runbook RB-105 (Procurement Batch Deadlock Release).',
        techLog: '[MATCHER] runbook=RB-105 risk=Low auto_execute=true',
      },
      {
        stage: 'Resolution',
        time: '10:05:31',
        status: 'completed',
        message: 'Auto-executed RB-105 safely without service interruption.',
        techLog: '[EXECUTOR] SELECT pg_advisory_unlock(88412) -> true (14ms)',
      },
      {
        stage: 'Verification',
        time: '10:06:15',
        status: 'completed',
        message: 'Verified queue throughput returned to 480 jobs/min with zero errors.',
        techLog: '[VERIFY] queue_depth=0 error_rate=0.00% status=PASS',
      },
      {
        stage: 'Learning',
        time: '10:06:20',
        status: 'completed',
        message: 'Updated RB-105 execution telemetry and confidence baseline.',
        techLog: '[LEARN] rb=RB-105 runs=43 success_rate=97.2%',
      },
      {
        stage: 'RCA Generation',
        time: '10:08:00',
        status: 'completed',
        message: 'Generated RCA-2040 report and archived timeline.',
        techLog: '[RCA] generated id=RCA-2040',
      },
    ],
  },
];

const INITIAL_RCAS = [
  {
    id: 'RCA-2040',
    incidentId: 'INC-2040',
    title: 'Purchase Order Reconciliation Advisory Lock Contention',
    module: 'Purchase',
    owner: 'Kavi',
    generatedDate: '2026-12-04 10:08',
    rootCause: 'An overnight procurement worker pod terminated during a node scale-down event without releasing PostgreSQL session advisory lock #88412, blocking the morning invoice sync batch.',
    resolutionPerformed: 'AutoResolve AI matched Runbook RB-105 (Low Risk), automatically unlocked advisory lock #88412, and triggered a clean batch requeue.',
    verificationResult: 'PASSED — Queue depth drained from 1,420 pending items to 0 within 44 seconds; 0% error rate across downstream ERP webhooks.',
    preventionRecommendations: [
      'Migrate from session-level advisory locks to transaction-scoped locks (pg_try_advisory_xact_lock).',
      'Add graceful SIGTERM preStop lifecycle hook to purchase-reconcile-worker pods.',
      'Configure automated 5-minute lock age alerting in Purchase module.',
    ],
    timelineSummary: [
      '10:05:10 — Incident reported by Priya Nair via Employee Portal.',
      '10:05:22 — AI Investigation isolated abandoned lock #88412 (99% confidence).',
      '10:05:31 — Automated execution of Runbook RB-105 completed.',
      '10:06:15 — Health checks verified normal batch processing.',
      '10:08:00 — Root Cause Analysis generated.',
    ],
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'NOTIF-1',
    title: 'Approval Required: Payment DB Pool Exhausted',
    employeeMessage: 'This fix needs your approval. Our engineering lead Mukesh is reviewing a fix for slow checkout confirmations.',
    engineerMessage: 'High-Risk Runbook RB-103 ready for INC-2041 (Sales). Human approval required before execution.',
    incidentId: 'INC-2041',
    type: 'warning',
    time: '12 mins ago',
    read: false,
  },
  {
    id: 'NOTIF-2',
    title: 'Issue Resolved: Purchase Order Sync Delay',
    employeeMessage: 'Your issue has been resolved. Purchase order approvals are running smoothly again.',
    engineerMessage: 'INC-2040 auto-resolved via RB-105 and RCA-2040 generated.',
    incidentId: 'INC-2040',
    type: 'success',
    time: '3 hours ago',
    read: true,
  },
];

/**
 * ============================================================================
 * APPLICATION CONTEXT & PERSISTENT SIMULATION ENGINE
 * ============================================================================
 */

const AppContext = createContext(null);

const apiRequest = async (path, options = {}) => {
  const response = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `API request failed (${response.status})`);
  return payload;
};

const validateRunbookSolutionText = (value) => {
  const solution = String(value || '').trim().replace(/\s+/g, ' ');
  if (!solution) return 'Describe the specific fix before resolving this ticket and learning a runbook.';
  if (solution.length < 15) return 'The fix description must be at least 15 characters. Include the action taken and what it changed.';
  const normalized = solution.toLowerCase().replace(/[.!]+$/g, '').trim();
  const genericSolutions = new Set(['fixed', 'done', 'ok', 'okay', 'resolved', 'restarted', 'na', 'n/a']);
  const genericPhrase = /^(?:(?:it|issue|the issue|this issue|problem|the problem|ticket|the ticket|system|server|service|the server|the service)\s+(?:(?:is|was|has been)\s+)?)?(?:fixed|done|ok|okay|resolved|restarted|na|n\/a)(?:\s+successfully)?$|^restarted\s+(?:the\s+)?(?:server|service|system)(?:\s+successfully)?$/;
  return genericSolutions.has(normalized) || genericPhrase.test(normalized)
    ? 'That fix description is too generic. Describe the specific action taken and how it resolved the issue.'
    : '';
};

const fromApiRunbook = (book) => ({
  ...book,
  module: book.relatedModule || book.module || 'Infrastructure',
  title: book.title || book.error,
  executionCommand: book.previewCommand || book.executionCommand || '',
  blastRadius: book.blastRadius || {
    scope: `${book.relatedModule || book.module || 'Infrastructure'} module — ${book.process || book.service || 'related service process'}`,
    reversibility: String(book.riskLevel || 'LOW').toLowerCase() === 'high'
      ? 'State-changing operation; rollback or recovery may require operator intervention.'
      : 'Reversible operation; confirm the affected state can be restored if needed.',
    verificationCheck: (book.steps || []).slice().reverse().find((step) => /verif|check|confirm|health/i.test(String(step))) ||
      'Run the post-fix health check and confirm the affected service is healthy.',
  },
  riskLevel: String(book.riskLevel || 'LOW').toLowerCase() === 'high' ? 'High' : 'Low',
});

const fromApiTicket = (ticket) => {
  const statusMap = {
    INGESTED: 'Investigating', EXECUTING: 'Investigating', AWAITING_APPROVAL: 'Awaiting Approval',
    ASSIGNED_TO_OWNER: 'Assigned', OPEN: 'Assigned', RESOLVED: 'Resolved',
    'ESCALATED (ROLLED BACK)': 'Escalated',
  };
  const audit = ticket.auditLog || [];
  const runbook = ticket.runbook;
  const analysis = ticket.analysis || {};
  const description = [ticket.description, ticket.additionalDetails && `Additional details: ${ticket.additionalDetails}`]
    .filter(Boolean).join('\n\n') || ticket.message || '';
  const status = statusMap[ticket.status] || ticket.status || 'Investigating';
  const timeline = audit.map((entry) => ({
    stage: entry.step.includes('Runbook') ? 'Runbook Matching' : entry.step.includes('execution') ? 'Resolution' : 'AI Investigation',
    time: entry.time, status: entry.status === 'success' ? 'completed' : entry.status === 'warning' ? 'warning' : 'completed',
    message: entry.step, techLog: `[${entry.status?.toUpperCase() || 'INFO'}] ${entry.step}`,
  }));
  return {
    ...ticket, title: ticket.message || ticket.errorCode || ticket.id, employeeTitle: ticket.message || ticket.errorCode,
    module: ticket.relatedModule || 'Infrastructure', errorCode: ticket.errorCode || 'ERR-UNKNOWN',
    severity: (analysis.severity || 'P3 - Moderate').includes('High') ? 'High' : 'Medium', status,
    assignedOwner: ticket.assignedOwner || analysis.assignedOwner || 'On-Call SRE', reporter: ticket.source || 'Internal Portal',
    createdAt: ticket.createdAt, updatedAt: ticket.resolvedAt || ticket.createdAt, description,
    employeeSummary: ticket.ticketReply || description, confidence: Math.round((analysis.confidenceScore || 0.58) * 100),
    hypothesis: analysis.rootCauseSummary || '', isKnownError: Boolean(runbook), matchedRunbookId: runbook?.id || analysis.matchedRunbookId,
    driftDetected: Boolean(analysis.driftDetected), driftReason: analysis.driftReason || '',
    blastRadius: ticket.blastRadius || runbook?.blastRadius || analysis.blastRadius || null,
    shadowMatch: analysis.shadowMatch || null,
    crossModuleRedirect: analysis.crossModuleRedirect || null,
    riskLevel: runbook?.riskLevel === 'HIGH' ? 'High' : 'Low', deduplicatedCount: ticket.dedupedCount || 1,
    currentStageIndex: status === 'Resolved' ? 6 : status === 'Awaiting Approval' ? 3 : 2, timeline,
    finalResolution: ticket.resolution?.solution || ticket.ticketReply,
  };
};

function AppProvider({ children }) {
  // Role: 'select' | 'employee' | 'engineer'
  const [role, setRole] = useState(() => window.location.pathname === '/demo' ? 'select' : localStorage.getItem(STORAGE_KEYS.ROLE) || 'select');
  const [authRoute, setAuthRoute] = useState(() => {
    const path = window.location.pathname;
    return path === '/demo' ? null : path === '/signup' ? '/signup' : '/login';
  });
  const [authenticatedUser, setAuthenticatedUser] = useState(null);
  const [activeRoute, setActiveRoute] = useState('/engineer/dashboard');
  const [selectedIncidentId, setSelectedIncidentId] = useState('INC-2041');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Persisted domain state
  const [incidents, setIncidents] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.INCIDENTS);
      return saved ? JSON.parse(saved) : INITIAL_INCIDENTS;
    } catch {
      return INITIAL_INCIDENTS;
    }
  });

  const [runbooks, setRunbooks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RUNBOOKS);
      return saved ? JSON.parse(saved) : INITIAL_RUNBOOKS;
    } catch {
      return INITIAL_RUNBOOKS;
    }
  });

  const [rcas, setRcas] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RCAS);
      return saved ? JSON.parse(saved) : INITIAL_RCAS;
    } catch {
      return INITIAL_RCAS;
    }
  });

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  });

  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PREFS);
      return saved
        ? JSON.parse(saved)
        : {
            emailDigest: true,
            instantAlerts: true,
            autoFocusOnInvestigate: false,
            calmAnimations: true,
          };
    } catch {
      return {
        emailDigest: true,
        instantAlerts: true,
        autoFocusOnInvestigate: false,
        calmAnimations: true,
      };
    }
  });

  useEffect(() => {
    let active = true;
    if (window.location.pathname === '/demo') return () => { active = false; };
    apiRequest('/api/auth/me')
      .then(({ user }) => {
        if (!active || !user) return;
        const destination = user.role === 'engineer' ? '/engineer/dashboard' : '/employee/dashboard';
        setAuthenticatedUser(user);
        setRole(user.role);
        setActiveRoute(destination);
        setAuthRoute(null);
        window.history.replaceState({}, '', destination);
      })
      .catch(() => {
        if (!active) return;
        setAuthenticatedUser(null);
        setRole('select');
        const path = window.location.pathname;
        setAuthRoute(path === '/signup' ? '/signup' : '/login');
      });
    return () => { active = false; };
  }, []);

  // The API is the shared source of truth; polling also recovers updates if the UI reconnects.
  useEffect(() => {
    if (!authenticatedUser && window.location.pathname !== '/demo') return undefined;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading) return;
      loading = true;
      try {
        const [tickets, books] = await Promise.all([apiRequest('/api/tickets'), apiRequest('/api/runbooks')]);
        if (!active) return;
        setIncidents(tickets.map(fromApiTicket).reverse());
        setRunbooks(books.map(fromApiRunbook));
      } catch (error) {
        if (active && !window.__autoResolveApiNotice) {
          window.__autoResolveApiNotice = true;
          console.warn(`AutoResolve API is unavailable: ${error.message}`);
        }
      } finally { loading = false; }
    };
    refresh();
    const timer = window.setInterval(refresh, 2000);
    return () => { active = false; window.clearInterval(timer); };
  }, [authenticatedUser, authRoute]);

  // Modals & Toasts
  const [toasts, setToasts] = useState([]);
  const [resolveModalIncident, setResolveModalIncident] = useState(null);
  const [rcaModalReport, setRcaModalReport] = useState(null);
  const [runbookModalState, setRunbookModalState] = useState({ open: false, runbook: null });
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INCIDENTS, JSON.stringify(incidents));
  }, [incidents]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RUNBOOKS, JSON.stringify(runbooks));
  }, [runbooks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RCAS, JSON.stringify(rcas));
  }, [rcas]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ROLE, role);
  }, [role]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(preferences));
  }, [preferences]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const pushNotification = useCallback((notif) => {
    setNotifications((prev) => [
      {
        id: `NOTIF-${Date.now()}`,
        time: 'Just now',
        read: false,
        ...notif,
      },
      ...prev,
    ]);
  }, []);

  const navigate = useCallback((route, incidentId = null) => {
    if (incidentId) {
      setSelectedIncidentId(incidentId);
    }
    setActiveRoute(route);
    setMobileMenuOpen(false);
    if (!route.includes('/incidents/')) {
      setFocusMode(false);
    }
  }, []);

  const selectRole = useCallback((newRole) => {
    if (authenticatedUser) return;
    setRole(newRole);
    setFocusMode(false);
    if (newRole === 'employee') {
      setActiveRoute('/employee/dashboard');
    } else if (newRole === 'engineer') {
      setActiveRoute('/engineer/dashboard');
    }
  }, [authenticatedUser]);

  const navigateAuth = useCallback((path) => {
    window.history.pushState({}, '', path);
    setAuthRoute(path);
  }, []);

  const enterDemo = useCallback(() => {
    window.history.pushState({}, '', '/demo');
    setAuthenticatedUser(null);
    setRole('select');
    setAuthRoute(null);
  }, []);

  const acceptAuthenticatedUser = useCallback((user, { registered = false } = {}) => {
    setAuthenticatedUser(user);
    setRole(user.role);
    const destination = user.role === 'engineer' ? '/engineer/dashboard' : '/employee/dashboard';
    setActiveRoute(destination);
    setFocusMode(false);
    setAuthRoute(null);
    window.history.replaceState({}, '', destination);
    addToast(registered ? 'Account created successfully.' : 'Signed in successfully.', 'success');
  }, [addToast]);

  const logout = useCallback(async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); }
    catch (error) { console.warn(`Sign-out request failed: ${error.message}`); }
    setAuthenticatedUser(null);
    setRole('select');
    setAuthRoute('/login');
    window.history.replaceState({}, '', '/login');
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/demo' && !authenticatedUser) {
        setRole('select');
        setAuthRoute(null);
      } else if (authenticatedUser) {
        const destination = authenticatedUser.role === 'engineer' ? '/engineer/dashboard' : '/employee/dashboard';
        if (path === '/login' || path === '/signup') window.history.replaceState({}, '', destination);
        setAuthRoute(null);
      } else {
        setRole('select');
        setAuthRoute(path === '/signup' ? '/signup' : path === '/login' ? '/login' : '/login');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [authenticatedUser]);

  const nowTime = () => {
    const d = new Date();
    return d.toTimeString().split(' ')[0];
  };

  const nowDateTime = () => {
    const d = new Date();
    return `${d.toISOString().split('T')[0]} ${d.toTimeString().slice(0, 5)}`;
  };

  /**
   * Helper: Create RCA record for a resolved incident
   */
  const createRcaForIncident = useCallback(
    (inc, resolutionText, verificationText, preventionList) => {
      const rcaId = `RCA-${inc.id.replace('INC-', '')}`;
      const newRca = {
        id: rcaId,
        incidentId: inc.id,
        title: inc.title,
        module: inc.module,
        owner: inc.assignedOwner,
        generatedDate: nowDateTime(),
        rootCause: inc.hypothesis || `Transient anomaly detected in ${inc.process} (${inc.errorCode}).`,
        resolutionPerformed: resolutionText,
        verificationResult: verificationText,
        preventionRecommendations: preventionList || [
          `Add proactive synthetic health probe for ${inc.process}.`,
          `Review alert thresholds for ${inc.errorCode} in ${inc.module} module.`,
          'Verify automated runbook regression tests in staging.',
        ],
        timelineSummary: (inc.timeline || []).map((t) => `${t.time} — ${t.stage}: ${t.message}`),
      };

      setRcas((prev) => {
        const filtered = prev.filter((r) => r.incidentId !== inc.id);
        return [newRca, ...filtered];
      });
      return newRca;
    },
    []
  );

  const approveAndExecuteIncident = useCallback(async (incidentId) => {
    try {
      await apiRequest(`/api/tickets/${incidentId}/approve`, { method: 'POST', body: JSON.stringify({ approvedBy: 'Alex Rivera' }) });
      addToast(`${incidentId} approved and executed.`, 'success');
    } catch (error) { addToast(error.message, 'error'); }
  }, [addToast]);

  const rejectAndEscalateIncident = useCallback(async (incidentId) => {
    try {
      await apiRequest(`/api/tickets/${incidentId}/reject`, { method: 'POST', body: JSON.stringify({ rejectedBy: 'Alex Rivera' }) });
      addToast(`${incidentId} rejected and escalated.`, 'warning');
    } catch (error) { addToast(error.message, 'error'); }
  }, [addToast]);
  const executeLowRiskRunbook = useCallback(async (incidentId) => {
    try {
      await apiRequest(`/api/tickets/${incidentId}/execute`, { method: 'POST' });
      addToast(`${incidentId} resolved through its runbook.`, 'success');
    } catch (error) { addToast(error.message, 'error'); }
  }, [addToast]);

  /**
   * Action: Resolve & Learn (Stage 4 -> 5 -> 6 -> 7 for Unknown Errors)
   */
  const completeResolveAndLearn = useCallback(async (incidentId, { solutionTitle, solutionSteps, ticketReply }) => {
    try {
      await apiRequest(`/api/tickets/${incidentId}/resolve-learn`, {
        method: 'POST',
        body: JSON.stringify({ solution: `${solutionTitle}: ${solutionSteps}`, solutionSteps, resolvedBy: 'Assigned owner', notes: ticketReply }),
      });
      setResolveModalIncident(null);
      addToast(`${incidentId} resolved and a runbook was learned.`, 'success');
    } catch (error) { addToast(error.message, 'error'); }
  }, [addToast]);
  const createEmployeeIssue = useCallback(
    async ({ title, module, errorCode, description, process, details }) => {
      const ticket = await apiRequest('/api/incidents', {
        method: 'POST',
        body: JSON.stringify({ title, relatedModule: module, errorCode: (errorCode || '').trim().toUpperCase(), description, additionalDetails: details, process, source: 'Internal Portal' }),
      });
      const newIncident = fromApiTicket(ticket);
      setIncidents((prev) => [newIncident, ...prev.filter((item) => item.id !== ticket.id)]);
      pushNotification({
        title: `Ticket Created: ${ticket.id}`,
        employeeMessage: 'Your issue was submitted and is being analyzed.',
        engineerMessage: `New Employee Portal ticket ${ticket.id} (${module}).`,
        incidentId: ticket.id,
        type: 'info',
      });
      addToast(`Ticket ${ticket.id} created!`, 'success');
      return newIncident;
    },
    [pushNotification, addToast]
  );

  /**
   * Action: Trigger One of the 5 Original Incident Simulator Scenarios
   */
  const runSimulatorScenario = useCallback(
    (scenarioNumber) => {
      const idNum = 2042 + incidents.length;
      const newId = `INC-${idNum}`;
      const t1 = nowTime();

      if (scenarioNumber === 1) {
        // Scenario 1: Disk Full (/var/log 97%) -> Infrastructure -> Low Risk -> Auto-Resolved
        const inc = {
          id: newId,
          title: 'Disk Full (/var/log at 97% capacity)',
          employeeTitle: 'Server log storage maintenance completed',
          source: 'Simulator',
          module: 'Infrastructure',
          errorCode: 'ERR-DISK-97',
          severity: 'Medium',
          status: 'Resolved',
          assignedOwner: 'DevOps On-Call',
          reporter: 'Prometheus Alertmanager',
          createdAt: nowDateTime(),
          updatedAt: nowDateTime(),
          process: 'systemd-journald / docker-log-rotator',
          description: 'Node prod-worker-04 /var/log partition reached 97.4% utilization (48.7GB / 50GB).',
          employeeSummary: 'Your issue has been resolved. Disk space was automatically reclaimed with zero downtime.',
          confidence: 99,
          hypothesis: 'Uncompressed debug container logs filled /var/log partition.',
          isKnownError: true,
          matchedRunbookId: 'RB-101',
          riskLevel: 'Low',
          correlatedDeployment: 'None',
          deduplicatedCount: 1,
          currentStageIndex: 6,
          finalResolution: 'Auto-executed RB-101: Vacuumed systemd journal to 500MB and compressed rotated container logs. Disk usage reduced from 97% to 41%.',
          timeline: [
            { stage: 'Incident Received', time: t1, status: 'completed', message: 'Alert received: /var/log utilization at 97% on prod-worker-04.', techLog: '[ALERT] fs=/var/log used_pct=97.4%' },
            { stage: 'AI Investigation', time: t1, status: 'completed', message: 'Identified 26GB of rotated container logs. Confidence: 99%.', techLog: '[AI] du -sh /var/log/containers -> 26.4G' },
            { stage: 'Runbook Matching', time: t1, status: 'completed', message: 'Matched Low-Risk Runbook RB-101 (Log Partition Cleanup).', techLog: '[MATCH] RB-101 risk=Low' },
            { stage: 'Resolution', time: t1, status: 'completed', message: 'Automatically executed RB-101 log cleanup & journal vacuum.', techLog: '[EXEC] journalctl --vacuum-size=500M -> freed 25.9GB' },
            { stage: 'Verification', time: t1, status: 'completed', message: 'Verified /var/log usage dropped to 41%.', techLog: '[VERIFY] df -h /var/log -> 41% PASS' },
            { stage: 'Learning', time: t1, status: 'completed', message: 'Updated RB-101 telemetry baseline.', techLog: '[LEARN] RB-101 updated' },
            { stage: 'RCA Generation', time: t1, status: 'completed', message: `Generated RCA-${idNum}.`, techLog: `[RCA] RCA-${idNum}` },
          ],
        };
        setIncidents((prev) => [inc, ...prev]);
        createRcaForIncident(inc, inc.finalResolution, 'PASSED — Disk utilization verified at 41% (59% free).');
        pushNotification({
          title: `Scenario 1 Auto-Resolved (${newId})`,
          employeeMessage: 'Your issue has been resolved automatically.',
          engineerMessage: `Disk Full (/var/log 97%) auto-resolved via RB-101.`,
          incidentId: newId,
          type: 'success',
        });
        addToast(`Scenario 1 (${newId}): Disk Full auto-resolved via RB-101!`, 'success');
        return inc;
      }

      if (scenarioNumber === 2) {
        // Scenario 2: Redis Cache Memory Spike -> Product -> Low Risk -> Auto-Resolved
        const inc = {
          id: newId,
          title: 'Redis Cache Memory Spike (96% maxmemory)',
          employeeTitle: 'Product catalog search speed restored',
          source: 'Simulator',
          module: 'Product',
          errorCode: 'ERR-REDIS-OOM',
          severity: 'Medium',
          status: 'Resolved',
          assignedOwner: 'Hem',
          reporter: 'Redis Sentinel',
          createdAt: nowDateTime(),
          updatedAt: nowDateTime(),
          process: 'redis-catalog-cluster',
          description: 'Product catalog Redis cluster memory spiked to 15.4GB / 16GB causing OOM command rejections.',
          employeeSummary: 'Your issue has been resolved. Product browsing cache was automatically optimized.',
          confidence: 97,
          hypothesis: 'Flash-sale catalog filter keys created without TTL caused cache memory saturation.',
          isKnownError: true,
          matchedRunbookId: 'RB-102',
          riskLevel: 'Low',
          correlatedDeployment: 'None',
          deduplicatedCount: 1,
          currentStageIndex: 6,
          finalResolution: 'Auto-executed RB-102: Enforced volatile-lru eviction policy and purged expired keys. Memory stabilized at 62%.',
          timeline: [
            { stage: 'Incident Received', time: t1, status: 'completed', message: 'Received ERR-REDIS-OOM on redis-catalog-cluster (Module: Product).', techLog: '[ALERT] used_memory=15.4G maxmemory=16G' },
            { stage: 'AI Investigation', time: t1, status: 'completed', message: 'Detected 1.8M stale filter cache keys without TTL. Confidence: 97%.', techLog: '[AI] keyspace_misses spike + no-ttl keys=1,840,120' },
            { stage: 'Runbook Matching', time: t1, status: 'completed', message: 'Matched Low-Risk Runbook RB-102 (Redis Cache LRU Eviction).', techLog: '[MATCH] RB-102 risk=Low' },
            { stage: 'Resolution', time: t1, status: 'completed', message: 'Auto-executed RB-102 memory purge & volatile-lru policy.', techLog: '[EXEC] CONFIG SET maxmemory-policy volatile-lru -> OK' },
            { stage: 'Verification', time: t1, status: 'completed', message: 'Verified Redis memory dropped to 62% and cache hit ratio at 94.8%.', techLog: '[VERIFY] used_memory_pct=62% PASS' },
            { stage: 'Learning', time: t1, status: 'completed', message: 'Recorded execution stats in RB-102.', techLog: '[LEARN] RB-102 updated' },
            { stage: 'RCA Generation', time: t1, status: 'completed', message: `Generated RCA-${idNum}.`, techLog: `[RCA] RCA-${idNum}` },
          ],
        };
        setIncidents((prev) => [inc, ...prev]);
        createRcaForIncident(inc, inc.finalResolution, 'PASSED — Redis memory stabilized at 62%; zero OOM errors.');
        pushNotification({
          title: `Scenario 2 Auto-Resolved (${newId})`,
          employeeMessage: 'Your issue has been resolved automatically.',
          engineerMessage: `Redis Cache Memory Spike auto-resolved via RB-102.`,
          incidentId: newId,
          type: 'success',
        });
        addToast(`Scenario 2 (${newId}): Redis Memory Spike auto-resolved via RB-102!`, 'success');
        return inc;
      }

      if (scenarioNumber === 3) {
        // Scenario 3: Payment DB Pool Exhausted -> Sales -> High Risk -> Requires Human Approval
        const inc = {
          id: newId,
          title: 'Payment DB Pool Exhausted (100% Connections)',
          employeeTitle: 'Checkout payment processing delay',
          source: 'Simulator',
          module: 'Sales',
          errorCode: 'ERR-DB-POOL-MAX',
          severity: 'High',
          status: 'Awaiting Approval',
          assignedOwner: 'Mukesh',
          reporter: 'Sales APM Monitor',
          createdAt: nowDateTime(),
          updatedAt: nowDateTime(),
          process: 'payment-gateway-service',
          description: 'Sales checkout DB connection pool exhausted (200/200). Incoming payment authorizations queuing.',
          employeeSummary: 'We found an existing solution. This fix needs your approval from our engineering team before running.',
          confidence: 96,
          hypothesis: 'Long-running checkout transactions locked all PgBouncer connections.',
          isKnownError: true,
          matchedRunbookId: 'RB-103',
          riskLevel: 'High',
          correlatedDeployment: 'DEP-891 (payment-gateway-service v2.9.0)',
          deduplicatedCount: 1,
          currentStageIndex: 3,
          timeline: [
            { stage: 'Incident Received', time: t1, status: 'completed', message: 'Received ERR-DB-POOL-MAX from Sales APM Monitor.', techLog: '[ALERT] pool_active=200/200 wait_queue=84' },
            { stage: 'AI Investigation', time: t1, status: 'completed', message: 'Isolated idle-in-transaction locks in payment-gateway-service. Confidence: 96%.', techLog: '[AI] idle_in_transaction=172' },
            { stage: 'Runbook Matching', time: t1, status: 'completed', message: 'Matched High-Risk Runbook RB-103. Human approval gate triggered.', techLog: '[MATCH] RB-103 risk=High gate=REQUIRE_APPROVAL' },
            { stage: 'Resolution', time: t1, status: 'pending_approval', message: 'Paused at Stage 4: Awaiting Engineer Approval to drain DB pool.', techLog: '[GATE] awaiting engineer sign-off' },
          ],
        };
        setIncidents((prev) => [inc, ...prev]);
        pushNotification({
          title: `Approval Needed: ${newId}`,
          employeeMessage: 'This fix needs your approval from our engineering team.',
          engineerMessage: `Scenario 3 (${newId}): Payment DB Pool Exhausted requires High-Risk approval.`,
          incidentId: newId,
          type: 'warning',
        });
        addToast(`Scenario 3 (${newId}): Paused at High-Risk Approval Gate!`, 'warning');
        return inc;
      }

      if (scenarioNumber === 4) {
        // Scenario 4: Canary 502 Bad Gateway -> Product -> Rollback Demo -> Failed Verification & Escalation
        const inc = {
          id: newId,
          title: 'Canary 502 Bad Gateway on Product API',
          employeeTitle: 'Product page intermittent loading error',
          source: 'Simulator',
          module: 'Product',
          errorCode: 'ERR-GW-502',
          severity: 'Critical',
          status: 'Escalated',
          assignedOwner: 'Hem',
          reporter: 'Ingress Controller',
          createdAt: nowDateTime(),
          updatedAt: nowDateTime(),
          process: 'product-api-canary',
          description: 'Canary deployment v4.18.2-canary emitting 18% HTTP 502 Bad Gateway responses.',
          employeeSummary: 'This issue has been assigned to your IT team (Hem). Automatic rollback completed to keep your service safe.',
          confidence: 91,
          hypothesis: 'Canary build v4.18.2 introduced a serialization panic on upstream keepalive sockets.',
          isKnownError: true,
          matchedRunbookId: 'RB-104',
          riskLevel: 'Low',
          correlatedDeployment: 'DEP-892 (product-api-canary v4.18.2-canary)',
          deduplicatedCount: 1,
          currentStageIndex: 4,
          escalationReason: 'Stage 5 Verification FAILED after RB-104 timeout patch (502 rate remained 16.4%). Simulated automatic rollback of canary v4.18.2 executed and incident escalated to Hem.',
          timeline: [
            { stage: 'Incident Received', time: t1, status: 'completed', message: 'Received ERR-GW-502 from Product Ingress Controller.', techLog: '[ALERT] ingress=product-canary status_502_rate=18.2%' },
            { stage: 'AI Investigation', time: t1, status: 'completed', message: 'Correlated 502 errors with deployment DEP-892 (v4.18.2-canary). Confidence: 91%.', techLog: '[AI] correlated_deploy=DEP-892' },
            { stage: 'Runbook Matching', time: t1, status: 'completed', message: 'Matched Runbook RB-104 (Canary Ingress Upstream Timeout Patch).', techLog: '[MATCH] RB-104' },
            { stage: 'Resolution', time: t1, status: 'completed', message: 'Simulated execution of RB-104 ingress timeout annotation.', techLog: '[EXEC] proxy-read-timeout=30 applied' },
            {
              stage: 'Verification',
              time: t1,
              status: 'failed',
              message: 'VERIFICATION FAILED: 502 error rate remained at 16.4%. Triggered automatic Canary Rollback to v4.18.1 and escalated to Hem.',
              techLog: '[VERIFY-FAIL] 502_rate=16.4% > threshold(1.0%) -> [ROLLBACK] reverted product-api-canary to v4.18.1 -> [ESCALATE] owner=Hem',
            },
          ],
        };
        setIncidents((prev) => [inc, ...prev]);
        pushNotification({
          title: `Rollback & Escalation: ${newId}`,
          employeeMessage: 'This issue has been assigned to your IT team (Hem).',
          engineerMessage: `Scenario 4 (${newId}): Verification failed! Auto-rollback executed & escalated to Hem.`,
          incidentId: newId,
          type: 'error',
        });
        addToast(`Scenario 4 (${newId}): Verification failed → Auto-Rollback & Escalated to Hem!`, 'error');
        return inc;
      }

      if (scenarioNumber === 5) {
        // Scenario 5: CATS Tax Sync Timeout -> CATS -> Unknown Error -> Route to Stalin -> Owner Resolve & Learn
        const inc = {
          id: newId,
          title: 'CATS Tax Sync Timeout on Regional Ledger',
          employeeTitle: 'Tax calculation sync is delayed',
          source: 'Simulator',
          module: 'CATS',
          errorCode: 'ERR-CATS-TIMEOUT',
          severity: 'High',
          status: 'Assigned',
          assignedOwner: 'Stalin',
          reporter: 'CATS Scheduler',
          createdAt: nowDateTime(),
          updatedAt: nowDateTime(),
          process: 'cats-tax-sync-engine',
          description: 'CATS regional tax rate synchronization timed out after 60,000ms against external tax authority gateway.',
          employeeSummary: 'This issue has been assigned to your IT team (Stalin) for specialist investigation.',
          confidence: 68,
          hypothesis: 'Unindexed tax jurisdiction payload caused gateway read timeout; no existing Runbook found.',
          isKnownError: false,
          matchedRunbookId: null,
          riskLevel: 'Medium',
          correlatedDeployment: 'DEP-890 (cats-tax-sync-engine v3.4.1)',
          deduplicatedCount: 1,
          currentStageIndex: 3,
          timeline: [
            { stage: 'Incident Received', time: t1, status: 'completed', message: 'Received ERR-CATS-TIMEOUT from CATS Scheduler.', techLog: '[ALERT] service=cats-tax-sync-engine timeout_ms=60000' },
            { stage: 'AI Investigation', time: t1, status: 'completed', message: 'Analyzed stack trace in cats-tax-sync-engine. Confidence: 68%.', techLog: '[AI] SocketTimeoutException at TaxGatewayClient.syncBatch' },
            {
              stage: 'Runbook Matching',
              time: t1,
              status: 'warning',
              message: 'Unknown Error: No matching Runbook in library. Routed via Module Matrix (CATS → Stalin).',
              techLog: '[ROUTER] match=NONE module=CATS -> assigned_owner=Stalin',
            },
            {
              stage: 'Resolution',
              time: t1,
              status: 'in_progress',
              message: 'Awaiting owner Stalin to provide resolution and teach AutoResolve AI via Resolve & Learn.',
              techLog: '[OWNER-ACTION] waiting for Stalin via ResolveAndLearnModal',
            },
          ],
        };
        setIncidents((prev) => [inc, ...prev]);
        pushNotification({
          title: `Unknown Error Assigned: ${newId}`,
          employeeMessage: 'This issue has been assigned to your IT team (Stalin).',
          engineerMessage: `Scenario 5 (${newId}): Unknown CATS error routed to Stalin. Ready for Resolve & Learn.`,
          incidentId: newId,
          type: 'info',
        });
        addToast(`Scenario 5 (${newId}): Unknown Error routed to Stalin!`, 'info');
        return inc;
      }
      return null;
    },
    [incidents.length, createRcaForIncident, pushNotification, addToast]
  );

  /**
   * Action: Trigger 5x Alert Storm (Deduplication Test)
   */
  const triggerAlertStorm = useCallback(() => {
    const idNum = 2042 + incidents.length;
    const newId = `INC-${idNum}`;
    const t1 = nowTime();

    const inc = {
      id: newId,
      title: 'Alert Storm Deduplicated: Redis Cache Memory Spike (5x Collapsed)',
      employeeTitle: 'Product cache performance stabilized',
      source: 'Simulator (5x Storm)',
      module: 'Product',
      errorCode: 'ERR-REDIS-OOM',
      severity: 'Medium',
      status: 'Resolved',
      assignedOwner: 'Hem',
      reporter: 'Alertmanager Storm Test',
      createdAt: nowDateTime(),
      updatedAt: nowDateTime(),
      process: 'redis-catalog-cluster',
      description: '5 identical ERR-REDIS-OOM alerts received within 1.4 seconds from 5 replica nodes. Deduplication engine collapsed 4 duplicate alerts into 1 canonical incident.',
      employeeSummary: 'Your issue has been resolved. Multiple duplicate alerts were automatically grouped and resolved cleanly.',
      confidence: 99,
      hypothesis: 'Cluster-wide memory threshold alert emitted simultaneously by 5 Redis nodes.',
      isKnownError: true,
      matchedRunbookId: 'RB-102',
      riskLevel: 'Low',
      correlatedDeployment: 'None',
      deduplicatedCount: 5,
      currentStageIndex: 6,
      finalResolution: 'Deduplicated 5 simultaneous alerts into 1 incident and auto-executed RB-102 once.',
      timeline: [
        {
          stage: 'Incident Received',
          time: t1,
          status: 'completed',
          message: 'Ingested 5 rapid alerts (ERR-REDIS-OOM). Deduplication suppressed 4 duplicate tickets.',
          techLog: '[DEDUP] fingerprint=sha256:redis_oom_prod window=5s total_events=5 suppressed=4 canonical=1',
        },
        { stage: 'AI Investigation', time: t1, status: 'completed', message: 'Verified single root cause across all 5 Redis shards.', techLog: '[AI] cluster_correlation=100%' },
        { stage: 'Runbook Matching', time: t1, status: 'completed', message: 'Matched Low-Risk Runbook RB-102.', techLog: '[MATCH] RB-102' },
        { stage: 'Resolution', time: t1, status: 'completed', message: 'Executed RB-102 once for entire cluster.', techLog: '[EXEC] RB-102 completed' },
        { stage: 'Verification', time: t1, status: 'completed', message: 'Verified all 5 Redis nodes healthy.', techLog: '[VERIFY] 5/5 nodes PASS' },
        { stage: 'Learning', time: t1, status: 'completed', message: 'Updated deduplication fingerprint cache.', techLog: '[LEARN] dedup_hit_count+=4' },
        { stage: 'RCA Generation', time: t1, status: 'completed', message: `Generated RCA-${idNum}.`, techLog: `[RCA] RCA-${idNum}` },
      ],
    };

    setIncidents((prev) => [inc, ...prev]);
    createRcaForIncident(inc, inc.finalResolution, 'PASSED — All 5 Redis nodes stabilized after single deduplicated remediation.');
    addToast(`5x Alert Storm: 4 duplicate alerts suppressed → 1 incident (${newId}) resolved!`, 'success');
    return inc;
  }, [incidents.length, createRcaForIncident, addToast]);

  /**
   * Runbook CRUD
   */
  const saveRunbook = useCallback(
    async (rbData) => {
      try {
        const isUpdate = Boolean(rbData.id);
        const path = isUpdate ? `/api/runbooks/${rbData.id}` : '/api/runbooks';
        const saved = await apiRequest(path, {
          method: isUpdate ? 'PUT' : 'POST',
          body: JSON.stringify({ ...rbData, relatedModule: rbData.module, riskLevel: String(rbData.riskLevel || 'Low').toUpperCase(), error: rbData.error || rbData.errorCode }),
        });
        const normalized = fromApiRunbook(saved);
        setRunbooks((previous) => isUpdate ? previous.map((book) => book.id === normalized.id ? normalized : book) : [normalized, ...previous]);
        addToast(`Runbook ${normalized.id} ${isUpdate ? 'updated' : 'added to library'}.`, 'success');
        setRunbookModalState({ open: false, runbook: null });
      } catch (error) { addToast(error.message, 'error'); }
    },
    [addToast]
  );

  /**
   * Reset Demo Data
   */
  const resetDemoData = useCallback(() => {
    setIncidents(INITIAL_INCIDENTS);
    setRunbooks(INITIAL_RUNBOOKS);
    setRcas(INITIAL_RCAS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSelectedIncidentId('INC-2041');
    addToast('Demo simulation state reset to factory defaults.', 'info');
  }, [addToast]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = {
    role,
    authenticatedUser,
    logout,
    authRoute,
    navigateAuth,
    enterDemo,
    acceptAuthenticatedUser,
    selectRole,
    activeRoute,
    navigate,
    selectedIncidentId,
    setSelectedIncidentId,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    focusMode,
    setFocusMode,
    globalSearch,
    setGlobalSearch,
    incidents,
    runbooks,
    rcas,
    notifications,
    preferences,
    setPreferences,
    toasts,
    addToast,
    resolveModalIncident,
    setResolveModalIncident,
    rcaModalReport,
    setRcaModalReport,
    runbookModalState,
    setRunbookModalState,
    confirmDialog,
    setConfirmDialog,
    approveAndExecuteIncident,
    rejectAndEscalateIncident,
    executeLowRiskRunbook,
    completeResolveAndLearn,
    createEmployeeIssue,
    runSimulatorScenario,
    triggerAlertStorm,
    saveRunbook,
    resetDemoData,
    markAllNotificationsRead,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

const useApp = () => useContext(AppContext);

/**
 * ============================================================================
 * REUSABLE SHARED UI COMPONENTS
 * ============================================================================
 */

function StatusBadge({ status, employeeFriendly = false }) {
  const styles = {
    Resolved: 'bg-[#4A7C59]/10 text-[#4A7C59] border-[#4A7C59]/25',
    'Awaiting Approval': 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25',
    Escalated: 'bg-[#B91C1C]/10 text-[#B91C1C] border-[#B91C1C]/25',
    Assigned: 'bg-[#EFF6FF] text-[#3B6E8C] border-[#3B6E8C]/25',
    Investigating: 'bg-[#EFF6FF] text-[#3B6E8C] border-[#3B6E8C]/25',
  };

  const employeeLabels = {
    Resolved: 'Resolved',
    'Awaiting Approval': 'Needs Team Approval',
    Escalated: 'Assigned to Specialist',
    Assigned: 'Assigned to IT Team',
    Investigating: 'AI Investigating',
  };

  const label = employeeFriendly ? employeeLabels[status] || status : status;
  const cls = styles[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cls}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'Resolved'
            ? 'bg-[#4A7C59]'
            : status === 'Awaiting Approval'
            ? 'bg-[#B45309]'
            : status === 'Escalated'
            ? 'bg-[#B91C1C]'
            : 'bg-[#3B6E8C]'
        }`}
      />
      {label}
    </span>
  );
}

function SeverityBadge({ severity }) {
  const map = {
    Critical: 'bg-[#B91C1C]/10 text-[#B91C1C] border-[#B91C1C]/20',
    High: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/20',
    Medium: 'bg-[#EFF6FF] text-[#3B6E8C] border-[#3B6E8C]/20',
    Low: 'bg-slate-100 text-[#64748B] border-slate-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${map[severity] || map.Low}`}>
      {severity}
    </span>
  );
}

function RiskBadge({ risk }) {
  const isHigh = risk === 'High';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        isHigh
          ? 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25'
          : 'bg-[#4A7C59]/10 text-[#4A7C59] border-[#4A7C59]/25'
      }`}
    >
      {isHigh ? <ShieldAlert className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
      {risk} Risk
    </span>
  );
}

function BentoCard({ children, className = '', onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        onClick ? 'cursor-pointer hover:border-[#3B6E8C]/40 hover:shadow-sm' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon: Icon, accent = 'blue' }) {
  const accentStyles = {
    blue: 'bg-[#EFF6FF] text-[#3B6E8C]',
    green: 'bg-[#4A7C59]/10 text-[#4A7C59]',
    amber: 'bg-[#B45309]/10 text-[#B45309]',
    red: 'bg-[#B91C1C]/10 text-[#B91C1C]',
  };

  return (
    <BentoCard className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-[#64748B]">{title}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-[#2B303A]">{value}</p>
        {subtitle && <p className="mt-1.5 text-xs text-[#64748B]">{subtitle}</p>}
      </div>
      <div className={`p-2.5 rounded-xl ${accentStyles[accent] || accentStyles.blue}`}>
        <Icon className="w-5 h-5" />
      </div>
    </BentoCard>
  );
}

function EmptyState({ title = "You're all caught up. Take a breather!", description, action }) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#3B6E8C] flex items-center justify-center mb-4">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#2B303A]">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-[#64748B] max-w-md">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function ToastContainer() {
  const { toasts } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-white border border-[#E2E8F0] shadow-lg rounded-xl px-4 py-3.5 flex items-start gap-3 animate-[slideUp_0.28s_cubic-bezier(0.22,1,0.36,1)]"
        >
          <div
            className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
              toast.type === 'success'
                ? 'bg-[#4A7C59]'
                : toast.type === 'warning'
                ? 'bg-[#B45309]'
                : toast.type === 'error'
                ? 'bg-[#B91C1C]'
                : 'bg-[#3B6E8C]'
            }`}
          />
          <p className="text-sm text-[#2B303A] font-medium leading-snug">{toast.message}</p>
        </div>
      ))}
    </div>
  );
}

function ConfirmationDialog() {
  const { confirmDialog, setConfirmDialog } = useApp();
  if (!confirmDialog) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#2B303A]/30 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-[#2B303A]">{confirmDialog.title}</h3>
        <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{confirmDialog.message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={() => setConfirmDialog(null)}
            className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B] hover:text-[#2B303A] hover:bg-slate-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              confirmDialog.onConfirm();
              setConfirmDialog(null);
            }}
            className={`px-4 py-2 rounded-xl text-sm font-medium text-white transition ${
              confirmDialog.danger
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#3B6E8C] hover:bg-[#2F5A73]'
            }`}
          >
            {confirmDialog.confirmText || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * THREE REQUIRED FUNCTIONAL MODALS
 * 1. ResolveAndLearnModal.jsx
 * 2. RcaModal.jsx
 * 3. RunbookLibraryModal.jsx
 * ============================================================================
 */

function ResolveAndLearnModal() {
  const { resolveModalIncident, setResolveModalIncident, completeResolveAndLearn } = useApp();
  const [solutionTitle, setSolutionTitle] = useState('');
  const [solutionSteps, setSolutionSteps] = useState('');
  const [riskLevel, setRiskLevel] = useState('Low');
  const [ticketReply, setTicketReply] = useState('');
  const [solutionTouched, setSolutionTouched] = useState(false);

  useEffect(() => {
    if (resolveModalIncident) {
      if (resolveModalIncident.errorCode === 'ERR-CATS-TIMEOUT') {
        setSolutionTitle('CATS Tax Gateway Batch Chunking & Retry Patch');
        setSolutionSteps(
          'Split regional tax sync payload into 250-record chunks, increase gateway read timeout to 90s, and re-trigger failed jurisdiction sync.'
        );
        setTicketReply(
          'Hi Priya, we identified a timeout with large regional tax sync batches and updated the scheduler chunking. All CATS tax records are now synced.'
        );
      } else {
        setSolutionTitle(`Standard Resolution for ${resolveModalIncident.errorCode || resolveModalIncident.module}`);
        setSolutionSteps('');
        setTicketReply('Your issue has been investigated and resolved by our engineering team.');
      }
      setRiskLevel('Low');
      setSolutionTouched(false);
    }
  }, [resolveModalIncident]);

  if (!resolveModalIncident) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSolutionTouched(true);
    if (!solutionTitle.trim() || validateRunbookSolutionText(solutionSteps)) return;
    completeResolveAndLearn(resolveModalIncident.id, {
      solutionTitle,
      solutionSteps,
      riskLevel,
      ticketReply,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B303A]/30 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-xl w-full p-6 shadow-xl my-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <span className="text-xs font-medium text-[#3B6E8C] bg-[#EFF6FF] px-2.5 py-1 rounded-full">
              Stage 4 & Stage 6 • Resolve & Learn
            </span>
            <h3 className="mt-2 text-lg font-semibold text-[#2B303A]">
              Resolve {resolveModalIncident.id} & Teach Runbook Library
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Module: <strong className="text-[#2B303A]">{resolveModalIncident.module}</strong> • Owner:{' '}
              <strong className="text-[#2B303A]">{resolveModalIncident.assignedOwner}</strong>
            </p>
          </div>
          <button
            onClick={() => setResolveModalIncident(null)}
            className="p-2 rounded-xl text-[#64748B] hover:text-[#2B303A] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
              New Runbook Title *
            </label>
            <input
              type="text"
              required
              value={solutionTitle}
              onChange={(e) => setSolutionTitle(e.target.value)}
              placeholder="e.g., CATS Tax Sync Timeout Remediation"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
              Technical Solution & Runbook Steps *
            </label>
            <textarea
              rows={3}
              value={solutionSteps}
              onChange={(e) => { setSolutionSteps(e.target.value); setSolutionTouched(true); }}
              onBlur={() => setSolutionTouched(true)}
              aria-invalid={solutionTouched && Boolean(validateRunbookSolutionText(solutionSteps))}
              placeholder="Document exact commands or remediation steps for future autonomous execution..."
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C] ${solutionTouched && validateRunbookSolutionText(solutionSteps) ? 'border-[#B45309]' : 'border-[#E2E8F0]'}`}
            />
            {solutionTouched && validateRunbookSolutionText(solutionSteps) && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#B45309]" role="alert">
                {validateRunbookSolutionText(solutionSteps)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
                Automation Risk Classification
              </label>
              <select
                value={riskLevel}
                onChange={(e) => setRiskLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white focus:outline-none focus:border-[#3B6E8C]"
              >
                <option value="Low">Low Risk (Allow Auto-Execution)</option>
                <option value="High">High Risk (Require Approval)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
                Error Signature Indexed
              </label>
              <input
                type="text"
                disabled
                value={resolveModalIncident.errorCode || 'ERR-CUSTOM'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#64748B] bg-[#F4F5F2]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
              Friendly Employee Ticket Reply *
            </label>
            <textarea
              required
              rows={2}
              value={ticketReply}
              onChange={(e) => setTicketReply(e.target.value)}
              placeholder="Plain-language update shown to the employee..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setResolveModalIncident(null)}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B] hover:text-[#2B303A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium flex items-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4" />
              Resolve, Save Runbook & Generate RCA
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function downloadRcaMarkdown(rca, addToast) {
  const mdContent = `# Root Cause Analysis Report: ${rca.id}
**Incident ID:** ${rca.incidentId}  
**Title:** ${rca.title}  
**Module:** ${rca.module}  
**Assigned Owner:** ${rca.owner}  
**Generated Date:** ${rca.generatedDate}  
**Mode:** AutoResolve AI Local Simulation Mode  

---

## 1. Root Cause Summary
${rca.rootCause}

## 2. Resolution Performed
${rca.resolutionPerformed}

## 3. Verification Result
${rca.verificationResult}

## 4. Incident Execution Timeline
${(rca.timelineSummary || []).map((item) => `- ${item}`).join('\n')}

## 5. Prevention Recommendations
${(rca.preventionRecommendations || []).map((item) => `- ${item}`).join('\n')}
`;

  const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${rca.id}_${rca.incidentId}.md`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  if (addToast) addToast(`Downloaded ${rca.id}_${rca.incidentId}.md`, 'success');
}

function RcaModal() {
  const { rcaModalReport, setRcaModalReport, addToast } = useApp();
  if (!rcaModalReport) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#2B303A]/30 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-2xl w-full p-6 shadow-xl my-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#4A7C59] bg-[#4A7C59]/10 px-2.5 py-0.5 rounded-full">
                {rcaModalReport.id}
              </span>
              <span className="text-xs text-[#64748B]">Incident {rcaModalReport.incidentId}</span>
            </div>
            <h3 className="mt-2 text-lg font-semibold text-[#2B303A]">{rcaModalReport.title}</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Generated {rcaModalReport.generatedDate} • Module: {rcaModalReport.module} • Owner: {rcaModalReport.owner}
            </p>
          </div>
          <button
            onClick={() => setRcaModalReport(null)}
            className="p-2 rounded-xl text-[#64748B] hover:text-[#2B303A] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          <div className="p-4 rounded-xl bg-[#F4F5F2] border border-[#E2E8F0]">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Root Cause</h4>
            <p className="mt-1.5 text-sm text-[#2B303A] leading-relaxed">{rcaModalReport.rootCause}</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-[#E2E8F0]">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Resolution Performed</h4>
            <p className="mt-1.5 text-sm text-[#2B303A] leading-relaxed">{rcaModalReport.resolutionPerformed}</p>
          </div>

          <div className="p-4 rounded-xl bg-[#4A7C59]/5 border border-[#4A7C59]/20">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">Verification Result</h4>
            <p className="mt-1.5 text-sm text-[#2B303A] leading-relaxed">{rcaModalReport.verificationResult}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">Incident Timeline</h4>
            <ul className="space-y-1.5 text-sm text-[#2B303A]">
              {(rcaModalReport.timelineSummary || []).map((t, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3B6E8C] mt-2 shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
              Prevention Recommendations
            </h4>
            <ul className="space-y-1.5 text-sm text-[#2B303A]">
              {(rcaModalReport.preventionRecommendations || []).map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4A7C59] mt-0.5 shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
          <button
            onClick={() => downloadRcaMarkdown(rcaModalReport, addToast)}
            className="px-4 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium flex items-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            Download RCA (.md)
          </button>
          <button
            onClick={() => setRcaModalReport(null)}
            className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B] hover:text-[#2B303A]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function RunbookLibraryModal() {
  const { runbookModalState, setRunbookModalState, saveRunbook } = useApp();
  const { open, runbook } = runbookModalState;

  const [form, setForm] = useState({
    module: 'Product',
    error: '',
    title: '',
    description: '',
    process: '',
    solution: '',
    executionCommand: '',
    riskLevel: 'Low',
  });

  useEffect(() => {
    if (runbook) {
      setForm({
        id: runbook.id,
        module: runbook.module,
        error: runbook.error,
        title: runbook.title,
        description: runbook.description,
        process: runbook.process,
        solution: runbook.solution,
        executionCommand: runbook.executionCommand || '',
        riskLevel: runbook.riskLevel,
      });
    } else {
      setForm({
        module: 'Product',
        error: '',
        title: '',
        description: '',
        process: '',
        solution: '',
        executionCommand: '',
        riskLevel: 'Low',
      });
    }
  }, [runbook, open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    saveRunbook(form);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B303A]/30 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-xl w-full p-6 shadow-xl my-8">
        <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
          <h3 className="text-lg font-semibold text-[#2B303A]">
            {runbook ? `Edit Runbook ${runbook.id}` : 'Add New Runbook'}
          </h3>
          <button
            onClick={() => setRunbookModalState({ open: false, runbook: null })}
            className="p-2 rounded-xl text-[#64748B] hover:text-[#2B303A] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1">Related Module *</label>
              <select
                value={form.module}
                onChange={(e) => setForm({ ...form, module: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
              >
                {Object.keys(MODULE_OWNER_MAP).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1">Error Code *</label>
              <input
                type="text"
                required
                value={form.error}
                onChange={(e) => setForm({ ...form, error: e.target.value.toUpperCase() })}
                placeholder="e.g., ERR-API-429"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1">Runbook Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Concise remediation name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1">Affected Process *</label>
              <input
                type="text"
                required
                value={form.process}
                onChange={(e) => setForm({ ...form, process: e.target.value })}
                placeholder="e.g., checkout-worker"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1">Risk Level *</label>
              <select
                value={form.riskLevel}
                onChange={(e) => setForm({ ...form, riskLevel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
              >
                <option value="Low">Low (Auto-Execute Eligible)</option>
                <option value="High">High (Human Approval Required)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1">Symptom Description *</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1">Resolution Steps *</label>
            <textarea
              required
              rows={3}
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1">
              Simulated Execution Script (Optional)
            </label>
            <input
              type="text"
              value={form.executionCommand}
              onChange={(e) => setForm({ ...form, executionCommand: e.target.value })}
              placeholder="kubectl rollout restart ..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-mono text-[#2B303A]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setRunbookModalState({ open: false, runbook: null })}
              className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition"
            >
              Save Runbook
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * DEMO ROLE SELECTION SCREEN
 * ============================================================================
 */

function RoleSelectionScreen() {
  const { selectRole, resetDemoData } = useApp();

  return (
    <div className="min-h-screen bg-[#F4F5F2] text-[#2B303A] flex flex-col justify-between p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="AutoResolve AI logo" className="w-20 h-11 object-contain shrink-0" />
          <div>
            <span className="font-semibold text-lg tracking-tight text-[#2B303A]">AutoResolve AI</span>
            <p className="text-xs text-[#64748B]">From IT Incident to Intelligent Resolution.</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#3B6E8C] border border-[#3B6E8C]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3B6E8C]" />
            Local Simulation Mode
          </span>
          <button
            onClick={resetDemoData}
            title="Reset Demo Data"
            className="p-2 rounded-xl bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#2B303A] transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto my-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white border border-[#E2E8F0] text-[#64748B] mb-4">
            Interactive Frontend Demonstration • No Real Auth Required
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#2B303A]">
            Choose your workspace experience
          </h1>
          <p className="mt-3 text-base text-[#64748B] leading-relaxed">
            Explore how employees effortlessly report IT issues while autonomous AI agents and SREs investigate,
            approve, learn, and generate RCA reports in real time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Employee Portal Card */}
          <BentoCard
            onClick={() => selectRole('employee')}
            className="group flex flex-col justify-between hover:border-[#3B6E8C]"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#3B6E8C] flex items-center justify-center">
                  <User className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#F4F5F2] text-[#64748B]">
                  Demo User: Priya Nair
                </span>
              </div>
              <h2 className="mt-5 text-xl font-semibold text-[#2B303A]">Employee Portal</h2>
              <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                Calm, jargon-free support portal. Report IT issues in plain language, follow clear 5-step progress
                updates, and receive friendly notifications.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-[#2B303A]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4A7C59]" /> Simple issue reporting form
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4A7C59]" /> Plain-language status timeline
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4A7C59]" /> Zero confusing logs or technical clutter
                </li>
              </ul>
            </div>
            <div className="mt-7 pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-sm font-medium text-[#3B6E8C]">
              <span>Enter Employee Portal</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </BentoCard>

          {/* IT Engineer Command Center Card */}
          <BentoCard
            onClick={() => selectRole('engineer')}
            className="group flex flex-col justify-between hover:border-[#3B6E8C]"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#3B6E8C] text-white flex items-center justify-center">
                  <Terminal className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#3B6E8C]">
                  Demo SRE: Alex Rivera
                </span>
              </div>
              <h2 className="mt-5 text-xl font-semibold text-[#2B303A]">IT Engineer Command Center</h2>
              <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                Full 7-stage autonomous incident command center. Trigger the 5 simulator scenarios, approve high-risk
                runbooks, teach new solutions, and export Markdown RCAs.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-[#2B303A]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4A7C59]" /> Interactive 5-scenario Incident Simulator
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4A7C59]" /> Human-in-the-loop approval & Focus Mode
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4A7C59]" /> Self-learning Runbook Library & RCA reports
                </li>
              </ul>
            </div>
            <div className="mt-7 pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-sm font-medium text-[#3B6E8C]">
              <span>Enter Command Center</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </BentoCard>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-[#64748B] py-2">
        AutoResolve AI • Frontend Demonstration Build • All ticket & runbook data persisted locally in browser storage.
      </footer>
    </div>
  );
}

/**
 * ============================================================================
 * LAYOUT SHELL (TOP NAV + COLLAPSIBLE SIDEBAR + FOCUS MODE)
 * ============================================================================
 */

function AppLayout({ children }) {
  const {
    role,
    authenticatedUser,
    logout,
    selectRole,
    activeRoute,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    focusMode,
    setFocusMode,
    globalSearch,
    setGlobalSearch,
    notifications,
    resetDemoData,
    setConfirmDialog,
  } = useApp();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const employeeNav = [
    { label: 'Dashboard', route: '/employee/dashboard', icon: LayoutDashboard },
    { label: 'Raise an Issue', route: '/employee/raise-issue', icon: PlusCircle },
    { label: 'My Tickets', route: '/employee/tickets', icon: Ticket },
    { label: 'Notifications', route: '/employee/notifications', icon: Bell, badge: unreadCount },
    { label: 'Profile & Settings', route: '/employee/settings', icon: User },
  ];

  const engineerNav = [
    { label: 'Command Center', route: '/engineer/dashboard', icon: LayoutDashboard },
    { label: 'Incidents', route: '/engineer/incidents', icon: AlertTriangle },
    { label: 'Runbook Library', route: '/engineer/runbooks', icon: BookOpen },
    { label: 'RCA Reports', route: '/engineer/rca', icon: FileText },
    { label: 'System Monitoring', route: '/engineer/monitoring', icon: Activity },
  ];

  const navItems = role === 'employee' ? employeeNav : engineerNav;

  const isNavActive = (itemRoute) => {
    if (activeRoute === itemRoute) return true;
    if (itemRoute === '/employee/tickets' && activeRoute.startsWith('/employee/tickets/')) return true;
    if (itemRoute === '/engineer/incidents' && activeRoute.startsWith('/engineer/incidents/')) return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-[#F4F5F2] text-[#2B303A] flex flex-col">
      {/* Slim Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {!focusMode && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-[#64748B] hover:text-[#2B303A] hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => navigate(role === 'employee' ? '/employee/dashboard' : '/engineer/dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <img src={logoUrl} alt="AutoResolve AI logo" className="w-[68px] h-9 object-contain shrink-0" />
            <div>
              <span className="font-semibold text-base tracking-tight text-[#2B303A] block leading-none">
                AutoResolve AI
              </span>
              <span className="text-[11px] text-[#64748B] hidden sm:block mt-0.5">
                {role === 'employee' ? 'Employee Support Portal' : 'IT Engineer Command Center'}
              </span>
            </div>
          </button>
        </div>

        {/* Center Global Search (Engineer Command Center) */}
        {role === 'engineer' && !focusMode && (
          <div className="hidden md:flex items-center max-w-md w-full relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (activeRoute !== '/engineer/incidents' && e.target.value.trim()) {
                  navigate('/engineer/incidents');
                }
              }}
              placeholder="Search incidents by ID, module, owner, or error code..."
              className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-[#F4F5F2] border border-[#E2E8F0] text-sm text-[#2B303A] placeholder-[#64748B] focus:bg-white focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mandatory Local Simulation Mode Indicator */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#3B6E8C] border border-[#3B6E8C]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3B6E8C]" />
            <span className="hidden sm:inline">{authenticatedUser ? 'Authenticated Session' : 'Local Simulation Mode'}</span>
            <span className="sm:hidden">{authenticatedUser ? 'Signed In' : 'Sim Mode'}</span>
          </span>

          {/* Focus Mode Toggle (Engineer) */}
          {role === 'engineer' && (
            <button
              onClick={() => setFocusMode(!focusMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                focusMode
                  ? 'bg-[#3B6E8C] text-white border-[#3B6E8C]'
                  : 'bg-white text-[#2B303A] border-[#E2E8F0] hover:bg-slate-50'
              }`}
              title="Toggle Focus Mode"
            >
              {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{focusMode ? 'Exit Focus' : 'Focus Mode'}</span>
            </button>
          )}

          {/* Workspace Switcher */}
          {!authenticatedUser && <div className="hidden sm:flex items-center bg-[#F4F5F2] p-0.5 rounded-xl border border-[#E2E8F0]">
            <button
              onClick={() => selectRole('employee')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                role === 'employee'
                  ? 'bg-white text-[#2B303A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#2B303A]'
              }`}
            >
              Employee
            </button>
            <button
              onClick={() => selectRole('engineer')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                role === 'engineer'
                  ? 'bg-white text-[#2B303A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#2B303A]'
              }`}
            >
              Engineer
            </button>
          </div>}

          {/* Notifications shortcut */}
          <button
            onClick={() =>
              navigate(role === 'employee' ? '/employee/notifications' : '/engineer/dashboard')
            }
            className="relative p-2 rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#2B303A] transition"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#3B6E8C] text-white text-[10px] font-semibold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Reset Demo Data */}
          <button
            onClick={() =>
              setConfirmDialog({
                title: 'Reset Simulation Demo Data?',
                message:
                  'This will restore the initial incidents, Runbook Library, and RCA reports in your browser LocalStorage.',
                confirmText: 'Reset Demo',
                onConfirm: resetDemoData,
              })
            }
            className="p-2 rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#2B303A] transition"
            title="Reset Demo Data"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex relative">
        {/* Desktop Collapsible Sidebar */}
        {!focusMode && (
          <aside
            className={`hidden lg:flex flex-col justify-between bg-white border-r border-[#E2E8F0] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 ${
              sidebarCollapsed ? 'w-[76px]' : 'w-64'
            }`}
          >
            <div className="p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.route);
                return (
                  <button
                    key={item.route}
                    onClick={() => navigate(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                      active
                        ? 'bg-[#EFF6FF] text-[#3B6E8C]'
                        : 'text-[#64748B] hover:text-[#2B303A] hover:bg-[#F4F5F2]/70'
                    }`}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!sidebarCollapsed && item.badge > 0 && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-[#3B6E8C] text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-3 border-t border-[#E2E8F0] space-y-2">
              {!sidebarCollapsed && (
                <div className="px-3 py-2.5 rounded-xl bg-[#F4F5F2] text-xs">
                  <p className="font-medium text-[#2B303A]">
                    {authenticatedUser?.fullName || (role === 'employee' ? 'Priya Nair' : 'Alex Rivera')}
                  </p>
                  <p className="text-[#64748B] mt-0.5">
                    {authenticatedUser ? authenticatedUser.role === 'engineer' ? 'IT Engineer' : 'Employee' : role === 'employee' ? 'Operations Analyst (Demo)' : 'Principal SRE (Demo)'}
                  </p>
                </div>
              )}
              <div className="flex items-center justify-between gap-1">
                <button
                  onClick={() => authenticatedUser ? logout() : selectRole('select')}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#64748B] hover:text-[#2B303A] hover:bg-slate-100 transition"
                  title={authenticatedUser ? 'Sign out' : 'Switch Role Screen'}
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>{authenticatedUser ? 'Sign out' : 'Role Switch'}</span>}
                </button>
                <button
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  className="p-2 rounded-xl text-[#64748B] hover:text-[#2B303A] hover:bg-slate-100 transition"
                  title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Mobile / Tablet Drawer Navigation */}
        {mobileMenuOpen && !focusMode && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#2B303A]/30"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-64 bg-white border-r border-[#E2E8F0] p-4 flex flex-col justify-between z-50">
              <div className="space-y-1">
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#E2E8F0]">
                  <span className="font-semibold text-sm text-[#2B303A]">Navigation</span>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-[#64748B]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.route);
                  return (
                    <button
                      key={item.route}
                      onClick={() => navigate(item.route)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                        active ? 'bg-[#EFF6FF] text-[#3B6E8C]' : 'text-[#64748B]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge > 0 && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-[#3B6E8C] text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                {authenticatedUser ? (
                  <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#64748B]">
                    Sign out
                  </button>
                ) : <>
                  <button
                    onClick={() => {
                      selectRole(role === 'employee' ? 'engineer' : 'employee');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#EFF6FF] text-[#3B6E8C] text-xs font-medium"
                  >
                    Switch to {role === 'employee' ? 'Engineer Command Center' : 'Employee Portal'}
                  </button>
                  <button
                    onClick={() => {
                      selectRole('select');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#64748B]"
                  >
                    Role Selection Screen
                  </button>
                </>}
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        <main
          className={`flex-1 min-w-0 p-4 sm:p-6 lg:p-8 transition-all duration-300 ${
            focusMode ? 'max-w-4xl mx-auto' : 'max-w-[1440px] mx-auto w-full'
          }`}
        >
          {focusMode && (
            <div className="mb-5 px-4 py-2.5 rounded-xl bg-[#EFF6FF] border border-[#3B6E8C]/25 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-[#3B6E8C]">
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Focus Mode Active — Non-essential widgets hidden for calm investigation.</span>
              </div>
              <button
                onClick={() => setFocusMode(false)}
                className="text-xs font-semibold text-[#3B6E8C] hover:underline"
              >
                Exit Focus Mode
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * A. EMPLOYEE PORTAL PAGES (PAGES 1 - 6)
 * ============================================================================
 * Strict design rule: NO CPU/memory/disk charts, NO terminal logs, calm language.
 */

// PAGE 1: Employee Dashboard
function EmployeeDashboard() {
  const { incidents, navigate } = useApp();

  const activeTickets = incidents.filter((i) => i.status !== 'Resolved');
  const resolvedTickets = incidents.filter((i) => i.status === 'Resolved');

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <BentoCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
        <div>
          <span className="text-xs font-medium text-[#3B6E8C] bg-[#EFF6FF] px-2.5 py-1 rounded-full">
            IT Support Assistant
          </span>
          <h1 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#2B303A]">
            Welcome back, Priya
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#64748B] max-w-xl">
            Need help with an application or workflow? Report an issue below and AutoResolve AI will investigate and
            guide it to a calm, fast resolution.
          </p>
        </div>
        <button
          onClick={() => navigate('/employee/raise-issue')}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          Raise an IT Issue
        </button>
      </BentoCard>

      {/* Simple Support Overview Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <KpiCard
          title="Active IT Requests"
          value={activeTickets.length}
          subtitle={
            activeTickets.length === 0
              ? "You're all caught up. Take a breather!"
              : 'Currently being investigated or reviewed by IT'
          }
          icon={Clock}
          accent="blue"
        />
        <KpiCard
          title="Resolved Requests"
          value={resolvedTickets.length}
          subtitle="Completed and verified working smoothly"
          icon={CheckCircle2}
          accent="green"
        />
      </div>

      {/* Recent IT Requests */}
      <BentoCard>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#2B303A]">Recent IT Requests</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Click any request to view step-by-step progress in plain language.
            </p>
          </div>
          <button
            onClick={() => navigate('/employee/tickets')}
            className="text-sm font-medium text-[#3B6E8C] hover:underline flex items-center gap-1"
          >
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {incidents.length === 0 ? (
          <EmptyState
            title="You're all caught up. Take a breather!"
            description="You have no active IT requests at the moment."
          />
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {incidents.slice(0, 5).map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => navigate(`/employee/tickets/${ticket.id}`, ticket.id)}
                className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-[#F4F5F2]/50 -mx-3 px-3 rounded-xl transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-medium text-[#64748B]">{ticket.id}</span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-[#F4F5F2] text-[#64748B]">
                      {ticket.module}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#2B303A] truncate">
                    {ticket.employeeTitle || ticket.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] line-clamp-1">{ticket.employeeSummary}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={ticket.status} employeeFriendly />
                  <ChevronRight className="w-4 h-4 text-[#64748B]" />
                </div>
              </div>
            ))}
          </div>
        )}
      </BentoCard>
    </div>
  );
}

// PAGE 2: Raise an Issue
function EmployeeRaiseIssue() {
  const { createEmployeeIssue, navigate, addToast } = useApp();
  const [title, setTitle] = useState('');
  const [module, setModule] = useState('Product');
  const [errorCode, setErrorCode] = useState('');
  const [description, setDescription] = useState('');
  const [process, setProcess] = useState('');
  const [details, setDetails] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    try {
      const created = await createEmployeeIssue({ title, module, errorCode, description, process, details });
      setSubmittedTicket(created);
    } catch (error) { addToast(error.message, 'error'); }
  };

  if (submittedTicket) {
    return (
      <div className="max-w-2xl mx-auto">
        <BentoCard className="text-center py-10">
          <div className="w-14 h-14 rounded-2xl bg-[#4A7C59]/10 text-[#4A7C59] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <span className="mt-4 inline-block px-3 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#3B6E8C]">
            Ticket ID: {submittedTicket.id}
          </span>
          <h1 className="mt-3 text-2xl font-semibold text-[#2B303A]">We've received your request</h1>
          <p className="mt-2 text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
            {submittedTicket.employeeSummary}
          </p>

          <div className="mt-6 p-4 rounded-xl bg-[#F4F5F2] border border-[#E2E8F0] max-w-md mx-auto text-left text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Issue:</span>
              <span className="font-medium text-[#2B303A]">{submittedTicket.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Area:</span>
              <span className="font-medium text-[#2B303A]">{submittedTicket.module}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Current Status:</span>
              <StatusBadge status={submittedTicket.status} employeeFriendly />
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => navigate(`/employee/tickets/${submittedTicket.id}`, submittedTicket.id)}
              className="px-5 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition"
            >
              Track Ticket Progress
            </button>
            <button
              onClick={() => {
                setSubmittedTicket(null);
                setTitle('');
                setErrorCode('');
                setDescription('');
                setProcess('');
                setDetails('');
              }}
              className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B] hover:text-[#2B303A]"
            >
              Report Another Issue
            </button>
          </div>
        </BentoCard>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">Raise an IT Issue</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Tell us what is happening in your own words. AutoResolve AI will check for an instant solution.
        </p>
      </div>

      <BentoCard>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">Issue Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unable to sync regional tax summary in CATS"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1.5">Related Module *</label>
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white focus:outline-none focus:border-[#3B6E8C]"
              >
                <option value="Product">Product</option>
                <option value="CATS">CATS</option>
                <option value="Sales">Sales</option>
                <option value="Purchase">Purchase</option>
                <option value="Infrastructure">Infrastructure / Workplace</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
                Error Code <span className="text-[#64748B] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={errorCode}
                onChange={(e) => setErrorCode(e.target.value)}
                placeholder="e.g., ERR-REDIS-OOM"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">Affected Process *</label>
            <input
              type="text"
              required
              value={process}
              onChange={(e) => setProcess(e.target.value)}
              placeholder="e.g., Monthly tax reconciliation or checkout approval"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">Description *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you were trying to do and what happened instead..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B303A] mb-1.5">
              Additional Details <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Any extra context, reference IDs, or time it started..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/employee/dashboard')}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B] hover:text-[#2B303A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition"
            >
              Submit IT Request
            </button>
          </div>
        </form>
      </BentoCard>
    </div>
  );
}

// PAGE 3: My Tickets
function EmployeeMyTickets() {
  const { incidents, navigate } = useApp();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filterOptions = ['All', 'Investigating', 'Awaiting Approval', 'Assigned', 'Resolved', 'Escalated'];

  const filtered = useMemo(() => {
    return incidents.filter((t) => {
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        (t.employeeTitle || t.title).toLowerCase().includes(q) ||
        t.module.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [incidents, statusFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">My Tickets</h1>
          <p className="mt-1 text-sm text-[#64748B]">Track the progress of all your reported IT requests.</p>
        </div>
        <button
          onClick={() => navigate('/employee/raise-issue')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition self-start"
        >
          <PlusCircle className="w-4 h-4" />
          Raise an Issue
        </button>
      </div>

      {/* Filter Pills & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((opt) => (
            <button
              key={opt}
              onClick={() => setStatusFilter(opt)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                statusFilter === opt
                  ? 'bg-[#3B6E8C] text-white border-[#3B6E8C]'
                  : 'bg-white text-[#64748B] border-[#E2E8F0] hover:text-[#2B303A]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ticket ID or title..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
          />
        </div>
      </div>

      {/* Tickets List */}
      {filtered.length === 0 ? (
        <EmptyState
          title="You're all caught up. Take a breather!"
          description="No tickets match your current filter."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((ticket) => (
            <BentoCard
              key={ticket.id}
              onClick={() => navigate(`/employee/tickets/${ticket.id}`, ticket.id)}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#3B6E8C]">{ticket.id}</span>
                  <span className="text-xs px-2 py-0.5 rounded-md bg-[#F4F5F2] text-[#64748B]">
                    {ticket.module}
                  </span>
                  <span className="text-xs text-[#64748B]">Created {ticket.createdAt}</span>
                </div>
                <h3 className="text-base font-semibold text-[#2B303A]">
                  {ticket.employeeTitle || ticket.title}
                </h3>
                <p className="text-xs text-[#64748B]">Last updated: {ticket.updatedAt}</p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <StatusBadge status={ticket.status} employeeFriendly />
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#3B6E8C]">
                  View Details <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </BentoCard>
          ))}
        </div>
      )}
    </div>
  );
}

// PAGE 4: Employee Ticket Details (5-stage stepper, plain language, NO terminal logs)
function EmployeeTicketDetails() {
  const { incidents, selectedIncidentId, navigate } = useApp();
  const ticket = incidents.find((i) => i.id === selectedIncidentId) || incidents[0];

  if (!ticket) {
    return <EmptyState title="Gathering your updates..." />;
  }

  // Map internal status to 5 employee progress steps
  const getStepCompletedIndex = () => {
    if (ticket.status === 'Resolved') return 4;
    if (ticket.status === 'Awaiting Approval' || ticket.status === 'Assigned' || ticket.status === 'Escalated')
      return 2;
    return 1;
  };

  const completedStep = getStepCompletedIndex();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        onClick={() => navigate('/employee/tickets')}
        className="text-sm font-medium text-[#64748B] hover:text-[#2B303A] inline-flex items-center gap-1"
      >
        ← Back to My Tickets
      </button>

      {/* Header Card */}
      <BentoCard>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-[#3B6E8C] bg-[#EFF6FF] px-2.5 py-1 rounded-full">
                {ticket.id}
              </span>
              <span className="text-xs text-[#64748B]">{ticket.module} Area</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold text-[#2B303A]">
              {ticket.employeeTitle || ticket.title}
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Submitted on {ticket.createdAt} • Last updated {ticket.updatedAt}
            </p>
          </div>
          <StatusBadge status={ticket.status} employeeFriendly />
        </div>

        {/* 5-Stage Employee Progress Stepper */}
        <div className="mt-8 pt-6 border-t border-[#E2E8F0]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-4">
            Resolution Progress
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {EMPLOYEE_STAGES.map((stageName, idx) => {
              const isDone = idx <= completedStep;
              const isCurrent = idx === completedStep && ticket.status !== 'Resolved';
              return (
                <div
                  key={stageName}
                  className={`p-3 rounded-xl border text-center transition ${
                    isDone
                      ? 'bg-[#EFF6FF]/60 border-[#3B6E8C]/30 text-[#2B303A]'
                      : 'bg-[#F4F5F2]/60 border-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full mx-auto flex items-center justify-center text-xs font-semibold mb-1.5 ${
                      isDone ? 'bg-[#3B6E8C] text-white' : 'bg-white border border-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {idx < completedStep || ticket.status === 'Resolved' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <p className="text-xs font-medium leading-tight">{stageName}</p>
                  {isCurrent && <span className="text-[10px] text-[#3B6E8C] block mt-0.5">In Progress</span>}
                </div>
              );
            })}
          </div>
        </div>
      </BentoCard>

      {/* Friendly AI & Support Summary */}
      <BentoCard>
        <h2 className="text-base font-semibold text-[#2B303A]">Latest Update</h2>
        <div className="mt-3 p-4 rounded-xl bg-[#EFF6FF]/70 border border-[#3B6E8C]/20 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-[#3B6E8C] shrink-0 mt-0.5" />
          <div className="text-sm text-[#2B303A] leading-relaxed">
            <p className="font-medium">{ticket.employeeSummary}</p>
            {ticket.ownerReply && (
              <p className="mt-2 text-[#64748B] border-t border-[#3B6E8C]/15 pt-2">
                Note from {ticket.assignedOwner}: “{ticket.ownerReply}”
              </p>
            )}
          </div>
        </div>

        {/* Plain-language Timeline */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-[#2B303A] mb-3">Activity Updates</h3>
          <div className="space-y-3">
            {(ticket.timeline || []).map((step, index) => (
              <div key={index} className="flex items-start gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-[#3B6E8C] mt-2 shrink-0" />
                <div>
                  <p className="text-[#2B303A]">{step.message}</p>
                  <p className="text-xs text-[#64748B]">{step.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </BentoCard>

      {/* Original Request Info */}
      <BentoCard>
        <h2 className="text-base font-semibold text-[#2B303A] mb-3">Your Request Details</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-[#64748B]">Affected Process</dt>
            <dd className="mt-0.5 font-medium text-[#2B303A]">{ticket.process}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Support Specialist</dt>
            <dd className="mt-0.5 font-medium text-[#2B303A]">{ticket.assignedOwner}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-[#64748B]">Description</dt>
            <dd className="mt-0.5 text-[#2B303A] leading-relaxed">{ticket.description}</dd>
          </div>
        </dl>
      </BentoCard>
    </div>
  );
}

// PAGE 5: Employee Notifications
function EmployeeNotifications() {
  const { notifications, markAllNotificationsRead, navigate } = useApp();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">Notifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Updates on your reported IT issues and resolutions.
          </p>
        </div>
        <button
          onClick={markAllNotificationsRead}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-medium text-[#2B303A] hover:bg-slate-50"
        >
          Mark all as read
        </button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState title="You're all caught up. Take a breather!" />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <BentoCard
              key={n.id}
              onClick={() => n.incidentId && navigate(`/employee/tickets/${n.incidentId}`, n.incidentId)}
              className={`flex items-start justify-between gap-4 ${!n.read ? 'border-[#3B6E8C]/40 bg-[#EFF6FF]/25' : ''}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                    n.type === 'success'
                      ? 'bg-[#4A7C59]'
                      : n.type === 'warning'
                      ? 'bg-[#B45309]'
                      : n.type === 'error'
                      ? 'bg-[#B91C1C]'
                      : 'bg-[#3B6E8C]'
                  }`}
                />
                <div>
                  <h3 className="text-sm font-semibold text-[#2B303A]">{n.title}</h3>
                  <p className="mt-1 text-sm text-[#64748B]">{n.employeeMessage}</p>
                  <p className="mt-1.5 text-xs text-[#64748B]">{n.time}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0 mt-1" />
            </BentoCard>
          ))}
        </div>
      )}
    </div>
  );
}

// PAGE 6: Employee Profile & Settings
function EmployeeSettings() {
  const { preferences, setPreferences, selectRole, addToast, authenticatedUser, logout } = useApp();

  const togglePref = (key) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
    addToast('Notification preference updated.', 'info');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">Profile & Settings</h1>
        <p className="mt-1 text-sm text-[#64748B]">Manage your support preferences and account details.</p>
      </div>

      <BentoCard>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#3B6E8C] flex items-center justify-center text-lg font-semibold">
            {(authenticatedUser?.fullName || 'Priya Nair').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#2B303A]">{authenticatedUser?.fullName || 'Priya Nair'}</h2>
            <p className="text-sm text-[#64748B]">{authenticatedUser?.email || 'Operations Analyst • Global Enterprise Operations'}</p>
            <span className="mt-1.5 inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F4F5F2] text-[#64748B]">
              {authenticatedUser ? 'Verified Employee Account' : 'Demo Employee Profile (Simulated Session)'}
            </span>
          </div>
        </div>
      </BentoCard>

      <BentoCard className="space-y-4">
        <h3 className="text-base font-semibold text-[#2B303A]">Notification Preferences</h3>
        <div className="flex items-center justify-between py-2 border-b border-[#E2E8F0]">
          <div>
            <p className="text-sm font-medium text-[#2B303A]">Instant Ticket Resolution Updates</p>
            <p className="text-xs text-[#64748B]">Receive immediate alerts when AutoResolve AI resolves your ticket.</p>
          </div>
          <button
            onClick={() => togglePref('instantAlerts')}
            className={`w-11 h-6 rounded-full transition p-0.5 ${
              preferences.instantAlerts ? 'bg-[#3B6E8C]' : 'bg-slate-200'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                preferences.instantAlerts ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-[#2B303A]">Daily Support Summary</p>
            <p className="text-xs text-[#64748B]">Receive a calm daily recap of completed requests.</p>
          </div>
          <button
            onClick={() => togglePref('emailDigest')}
            className={`w-11 h-6 rounded-full transition p-0.5 ${
              preferences.emailDigest ? 'bg-[#3B6E8C]' : 'bg-slate-200'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                preferences.emailDigest ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </BentoCard>

      {!authenticatedUser && <BentoCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#EFF6FF]/40">
        <div>
          <h3 className="text-sm font-semibold text-[#2B303A]">Frontend Demo Role Information</h3>
          <p className="text-xs text-[#64748B] mt-1">
            Authentication is simulated for frontend demonstration. Switch roles anytime to inspect the IT Engineer
            Command Center.
          </p>
        </div>
        <button
          onClick={() => selectRole('select')}
          className="shrink-0 px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#2B303A] hover:bg-slate-50"
        >
          Return to Role Selection
        </button>
      </BentoCard>}
      {authenticatedUser && <button onClick={logout} className="px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#2B303A] hover:bg-slate-50">Sign out</button>}
    </div>
  );
}

/**
 * ============================================================================
 * B. IT ENGINEER COMMAND CENTER PAGES (PAGES 7 - 12)
 * ============================================================================
 */

// Interactive Incident Simulator Widget (Used on Engineer Command Center)
function IncidentSimulatorPanel() {
  const { runSimulatorScenario, triggerAlertStorm, navigate } = useApp();
  const [lastTriggeredId, setLastTriggeredId] = useState(null);

  const scenarios = [
    {
      num: 1,
      title: 'Scenario 1: Disk Full (/var/log 97%)',
      meta: 'Infrastructure • ERR-DISK-97 • Low Risk → Auto-Resolve',
      badge: 'Auto-Fix',
    },
    {
      num: 2,
      title: 'Scenario 2: Redis Cache Memory Spike',
      meta: 'Product (Hem) • ERR-REDIS-OOM • Low Risk → Auto-Resolve',
      badge: 'Auto-Fix',
    },
    {
      num: 3,
      title: 'Scenario 3: Payment DB Pool Exhausted',
      meta: 'Sales (Mukesh) • ERR-DB-POOL-MAX • High Risk → Approval Gate',
      badge: 'Approval',
    },
    {
      num: 4,
      title: 'Scenario 4: Canary 502 Bad Gateway',
      meta: 'Product (Hem) • ERR-GW-502 → Failed Verify & Auto-Rollback',
      badge: 'Rollback',
    },
    {
      num: 5,
      title: 'Scenario 5: CATS Tax Sync Timeout',
      meta: 'CATS (Stalin) • ERR-CATS-TIMEOUT • Unknown → Resolve & Learn',
      badge: 'Unknown',
    },
  ];

  const handleTrigger = (num) => {
    const created = runSimulatorScenario(num);
    if (created) setLastTriggeredId(created.id);
  };

  return (
    <BentoCard className="border-[#3B6E8C]/30">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#3B6E8C] flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#2B303A]">Interactive Incident Simulator</h2>
            <p className="text-xs text-[#64748B]">
              Trigger realistic 7-stage autonomous workflows locally in your browser.
            </p>
          </div>
        </div>
        <button
          onClick={() => {
            const created = triggerAlertStorm();
            if (created) setLastTriggeredId(created.id);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#3B6E8C] text-[#3B6E8C] hover:text-white text-xs font-medium border border-[#3B6E8C]/25 transition"
        >
          <Layers className="w-3.5 h-3.5" />
          Trigger 5x Alert Storm (Deduplication Test)
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {scenarios.map((sc) => (
          <div
            key={sc.num}
            className="p-3.5 rounded-xl bg-[#F4F5F2]/70 border border-[#E2E8F0] flex flex-col justify-between gap-3 hover:border-[#3B6E8C]/40 transition"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#3B6E8C] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                  {sc.badge}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-[#2B303A]">{sc.title}</p>
              <p className="mt-0.5 text-xs text-[#64748B]">{sc.meta}</p>
            </div>
            <button
              onClick={() => handleTrigger(sc.num)}
              className="w-full py-2 px-3 rounded-lg bg-white hover:bg-[#3B6E8C] text-[#2B303A] hover:text-white border border-[#E2E8F0] text-xs font-medium flex items-center justify-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5" />
              Simulate Scenario {sc.num}
            </button>
          </div>
        ))}
      </div>

      {lastTriggeredId && (
        <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
          <span className="text-[#64748B]">
            Latest simulated incident: <strong className="text-[#2B303A]">{lastTriggeredId}</strong>
          </span>
          <button
            onClick={() => navigate(`/engineer/incidents/${lastTriggeredId}`, lastTriggeredId)}
            className="font-semibold text-[#3B6E8C] hover:underline inline-flex items-center gap-1"
          >
            Inspect {lastTriggeredId} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </BentoCard>
  );
}

// PAGE 7: IT Command Center (Engineer Dashboard)
function EngineerDashboard() {
  const { incidents, runbooks, navigate } = useApp();

  const activeIncidents = incidents.filter((i) => i.status !== 'Resolved');
  const autoResolved = incidents.filter((i) => i.status === 'Resolved');
  const pendingApprovals = incidents.filter((i) => i.status === 'Awaiting Approval');
  const escalated = incidents.filter((i) => i.status === 'Escalated');

  const attentionList = incidents.filter(
    (i) => i.status === 'Awaiting Approval' || i.status === 'Escalated' || i.status === 'Assigned'
  );

  // Latest AI Agent Activity stream derived from newest incidents
  const agentActivity = useMemo(() => {
    const events = [];
    incidents.slice(0, 4).forEach((inc) => {
      const lastStep = inc.timeline?.[inc.timeline.length - 1];
      if (lastStep) {
        events.push({
          id: `${inc.id}-${lastStep.stage}`,
          incidentId: inc.id,
          module: inc.module,
          stage: lastStep.stage,
          message: lastStep.message,
          time: lastStep.time,
          status: inc.status,
        });
      }
    });
    return events;
  }, [incidents]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#2B303A]">
            IT Engineer Command Center
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Autonomous 7-stage incident investigation, human-in-the-loop governance, and runbook learning.
          </p>
        </div>
        <button
          onClick={() => navigate('/engineer/incidents')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition self-start"
        >
          View All Incidents ({incidents.length})
        </button>
      </div>

      {/* 4 Main KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KpiCard
          title="Active Incidents"
          value={activeIncidents.length}
          subtitle="Open across all service modules"
          icon={Activity}
          accent="blue"
        />
        <KpiCard
          title="Auto-Resolved"
          value={autoResolved.length}
          subtitle="Verified & RCA generated"
          icon={CheckCircle2}
          accent="green"
        />
        <KpiCard
          title="Pending Approvals"
          value={pendingApprovals.length}
          subtitle="High-risk safety gate sign-off"
          icon={ShieldAlert}
          accent="amber"
        />
        <KpiCard
          title="Escalated Incidents"
          value={escalated.length}
          subtitle="Routed to module owners"
          icon={AlertTriangle}
          accent="red"
        />
      </div>

      {/* Interactive Incident Simulator */}
      <IncidentSimulatorPanel />

      {/* Main Bento Grid: Attention Required + AI Agent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incidents Requiring Attention */}
        <BentoCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#2B303A]">Incidents Requiring Attention</h2>
              <span className="text-xs font-medium text-[#64748B]">{attentionList.length} open</span>
            </div>

            {attentionList.length === 0 ? (
              <EmptyState
                title="You're all caught up. Take a breather!"
                description="No high-risk approvals or escalations pending right now."
              />
            ) : (
              <div className="space-y-3">
                {attentionList.map((inc) => (
                  <div
                    key={inc.id}
                    onClick={() => navigate(`/engineer/incidents/${inc.id}`, inc.id)}
                    className="p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#3B6E8C] cursor-pointer transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#3B6E8C]">{inc.id}</span>
                        <span className="text-xs text-[#64748B]">• {inc.module}</span>
                        <span className="text-xs text-[#64748B]">• Owner: {inc.assignedOwner}</span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#2B303A] truncate">{inc.title}</p>
                    </div>
                    <StatusBadge status={inc.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </BentoCard>

        {/* Current AI Agent Activity Stream */}
        <BentoCard>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3B6E8C]" />
              <h2 className="text-base font-semibold text-[#2B303A]">Current AI Agent Activity</h2>
            </div>
            <span className="text-xs text-[#64748B]">Live Simulation Stream</span>
          </div>

          <div className="space-y-3">
            {agentActivity.map((act) => (
              <div
                key={act.id}
                onClick={() => navigate(`/engineer/incidents/${act.incidentId}`, act.incidentId)}
                className="p-3.5 rounded-xl bg-[#F4F5F2]/70 border border-[#E2E8F0] cursor-pointer hover:border-[#3B6E8C]/40 transition"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#3B6E8C]">
                    {act.incidentId} • {act.stage}
                  </span>
                  <span className="text-[#64748B]">{act.time}</span>
                </div>
                <p className="mt-1 text-xs text-[#2B303A] leading-relaxed">{act.message}</p>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>

      {/* Bottom Bento Row: Module-to-Owner Routing Matrix + Quick Runbook Access + Recent Deployments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Module-to-Owner Routing Matrix */}
        <BentoCard>
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[#3B6E8C]" />
            <h2 className="text-base font-semibold text-[#2B303A]">Module-to-Owner Matrix</h2>
          </div>
          <p className="text-xs text-[#64748B] mb-4">
            Unknown errors automatically route to designated module owners.
          </p>
          <div className="space-y-2.5">
            {Object.entries(MODULE_OWNER_MAP).map(([mod, owner]) => (
              <div
                key={mod}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F4F5F2] text-sm"
              >
                <span className="font-medium text-[#2B303A]">{mod}</span>
                <span className="text-xs font-semibold text-[#3B6E8C] bg-white px-2.5 py-0.5 rounded-md border border-[#E2E8F0]">
                  {owner}
                </span>
              </div>
            ))}
          </div>
        </BentoCard>

        {/* Quick Access to Runbook Library */}
        <BentoCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#3B6E8C]" />
                <h2 className="text-base font-semibold text-[#2B303A]">Runbook Library</h2>
              </div>
              <span className="text-xs font-medium text-[#3B6E8C] bg-[#EFF6FF] px-2 py-0.5 rounded-full">
                {runbooks.length} Runbooks
              </span>
            </div>
            <div className="space-y-2.5">
              {runbooks.slice(0, 4).map((rb) => (
                <div
                  key={rb.id}
                  onClick={() => navigate('/engineer/runbooks')}
                  className="p-2.5 rounded-xl border border-[#E2E8F0] hover:border-[#3B6E8C]/40 cursor-pointer transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#2B303A] truncate">
                      {rb.id}: {rb.title}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {rb.module} • {rb.error}
                    </p>
                  </div>
                  <RiskBadge risk={rb.riskLevel} />
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => navigate('/engineer/runbooks')}
            className="mt-4 w-full py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#3B6E8C] hover:bg-[#EFF6FF] transition"
          >
            Open Full Runbook Library
          </button>
        </BentoCard>

        {/* Recent Deployments */}
        <BentoCard>
          <div className="flex items-center gap-2 mb-3">
            <GitBranch className="w-4 h-4 text-[#3B6E8C]" />
            <h2 className="text-base font-semibold text-[#2B303A]">Recent Deployments</h2>
          </div>
          <p className="text-xs text-[#64748B] mb-4">
            Correlated by AI Investigation during Stage 2 root-cause analysis.
          </p>
          <div className="space-y-3">
            {RECENT_DEPLOYMENTS.map((dep) => (
              <div key={dep.id} className="p-3 rounded-xl bg-[#F4F5F2]/80 border border-[#E2E8F0]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2B303A]">{dep.service}</span>
                  <span className="text-[11px] font-mono text-[#3B6E8C]">{dep.version}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-[#64748B]">
                  <span>
                    {dep.module} • By {dep.author}
                  </span>
                  <span>{dep.time}</span>
                </div>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>
    </div>
  );
}

// PAGE 8: Incident Management
function EngineerIncidentManagement() {
  const { incidents, globalSearch, setGlobalSearch, navigate } = useApp();
  const [moduleFilter, setModuleFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const filteredIncidents = useMemo(() => {
    const list = incidents.filter((inc) => {
      const mMod = moduleFilter === 'All' || inc.module === moduleFilter;
      const mSev = severityFilter === 'All' || inc.severity === severityFilter;
      const mStat = statusFilter === 'All' || inc.status === statusFilter;
      const q = globalSearch.toLowerCase();
      const mQuery =
        !q ||
        inc.id.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.module.toLowerCase().includes(q) ||
        inc.assignedOwner.toLowerCase().includes(q) ||
        (inc.errorCode || '').toLowerCase().includes(q);
      return mMod && mSev && mStat && mQuery;
    });

    if (sortBy === 'severity') {
      const rank = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      return [...list].sort((a, b) => (rank[b.severity] || 0) - (rank[a.severity] || 0));
    }
    return list;
  }, [incidents, moduleFilter, severityFilter, statusFilter, globalSearch, sortBy]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">Incident Management</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Filter, inspect, and manage all simulated incidents across Jira, Internal Portal, and Simulator feeds.
        </p>
      </div>

      {/* Filters Toolbar */}
      <BentoCard className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search ID, title, error code, owner..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] focus:outline-none focus:border-[#3B6E8C]"
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
          >
            <option value="All">All Modules</option>
            {Object.keys(MODULE_OWNER_MAP).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="Awaiting Approval">Awaiting Approval</option>
              <option value="Assigned">Assigned</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>

            <button
              onClick={() => setSortBy(sortBy === 'newest' ? 'severity' : 'newest')}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#2B303A]"
              title="Toggle Sort Order"
            >
              {sortBy === 'newest' ? 'Recent' : 'Severity'}
            </button>
          </div>
        </div>
      </BentoCard>

      {/* Incidents Table */}
      {filteredIncidents.length === 0 ? (
        <EmptyState
          title="You're all caught up. Take a breather!"
          description="No incidents match your selected filter criteria."
        />
      ) : (
        <BentoCard className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F5F2]/60 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                  <th className="py-3.5 px-4">Ticket ID</th>
                  <th className="py-3.5 px-4">Incident</th>
                  <th className="py-3.5 px-4">Source</th>
                  <th className="py-3.5 px-4">Module</th>
                  <th className="py-3.5 px-4">Error Code</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4">Owner</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filteredIncidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => navigate(`/engineer/incidents/${inc.id}`, inc.id)}
                    className="hover:bg-[#EFF6FF]/40 cursor-pointer transition"
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#3B6E8C] whitespace-nowrap">{inc.id}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#2B303A] max-w-xs truncate">{inc.title}</p>
                      <p className="text-xs text-[#64748B]">{inc.createdAt}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] whitespace-nowrap">{inc.source}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#2B303A] whitespace-nowrap">{inc.module}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#64748B] whitespace-nowrap">
                      {inc.errorCode}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#2B303A] whitespace-nowrap">
                      {inc.assignedOwner}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B6E8C]">
                        Investigate <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BentoCard>
      )}
    </div>
  );
}

// PAGE 9: Engineer Incident Details (Main Technical Investigation Page + 7 Stages + Focus Mode)
function EngineerIncidentDetails() {
  const {
    incidents,
    runbooks,
    rcas,
    selectedIncidentId,
    navigate,
    focusMode,
    setFocusMode,
    approveAndExecuteIncident,
    rejectAndEscalateIncident,
    executeLowRiskRunbook,
    setResolveModalIncident,
    setRcaModalReport,
  } = useApp();

  const [expandedLogs, setExpandedLogs] = useState({});

  const incident = incidents.find((i) => i.id === selectedIncidentId) || incidents[0];
  if (!incident) return <EmptyState title="Select an incident to investigate." />;

  const matchedRunbook = incident.matchedRunbookId
    ? runbooks.find((r) => r.id === incident.matchedRunbookId)
    : null;
  const blastRadius = incident.blastRadius || matchedRunbook?.blastRadius || {
    scope: `${incident.module || 'Related'} module — ${incident.process || 'affected service process'}`,
    reversibility: matchedRunbook?.riskLevel === 'High'
      ? 'State-changing operation; rollback or recovery may require operator intervention.'
      : 'Reversible operation; confirm the affected state can be restored if needed.',
    verificationCheck: 'Run the post-fix health check and confirm the affected service is healthy.',
  };
  const linkedRca = rcas.find((r) => r.incidentId === incident.id);

  const toggleLog = (idx) => {
    setExpandedLogs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate('/engineer/incidents')}
          className="text-sm font-medium text-[#64748B] hover:text-[#2B303A] inline-flex items-center gap-1"
        >
          ← Back to Incidents
        </button>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setFocusMode(!focusMode)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-medium text-[#2B303A] hover:bg-slate-50"
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {focusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
          </button>
        </div>
      </div>

      {/* 7-Stage Fixed Workflow Stepper */}
      <BentoCard className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            7-Stage Autonomous Resolution Pipeline
          </span>
          <span className="text-xs text-[#3B6E8C] font-medium">Simulated Frontend Execution</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {WORKFLOW_STAGES.map((stage, idx) => {
            const isCompleted =
              incident.status === 'Resolved' ? true : idx < incident.currentStageIndex;
            const isCurrent = incident.status !== 'Resolved' && idx === incident.currentStageIndex;
            const isFailed = incident.status === 'Escalated' && idx === incident.currentStageIndex;

            return (
              <div
                key={stage}
                className={`p-2.5 rounded-xl border text-xs transition ${
                  isFailed
                    ? 'bg-[#B91C1C]/10 border-[#B91C1C]/30 text-[#B91C1C]'
                    : isCurrent
                    ? 'bg-[#EFF6FF] border-[#3B6E8C] text-[#3B6E8C] font-semibold'
                    : isCompleted
                    ? 'bg-[#4A7C59]/10 border-[#4A7C59]/25 text-[#2B303A]'
                    : 'bg-[#F4F5F2]/60 border-[#E2E8F0] text-[#64748B]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold">0{idx + 1}</span>
                  {isCompleted && !isFailed && <Check className="w-3.5 h-3.5 text-[#4A7C59]" />}
                  {isFailed && <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C]" />}
                </div>
                <p className="leading-snug">{stage}</p>
              </div>
            );
          })}
        </div>
      </BentoCard>

      {/* A. Incident Information & B. AI Investigation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section A: Incident Information */}
        <BentoCard>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#3B6E8C] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full">
                  {incident.id}
                </span>
                <SeverityBadge severity={incident.severity} />
                {incident.deduplicatedCount > 1 && (
                  <span className="text-xs font-medium bg-slate-100 text-[#2B303A] px-2 py-0.5 rounded-full">
                    {incident.deduplicatedCount}x Alerts Deduplicated
                  </span>
                )}
              </div>
              <h1 className="mt-2 text-xl font-semibold text-[#2B303A]">{incident.title}</h1>
            </div>
            <StatusBadge status={incident.status} />
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm border-t border-[#E2E8F0] pt-4">
            <div>
              <dt className="text-xs text-[#64748B]">Source</dt>
              <dd className="font-medium text-[#2B303A] mt-0.5">{incident.source}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Related Module</dt>
              <dd className="font-medium text-[#2B303A] mt-0.5">{incident.module}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Error Code</dt>
              <dd className="font-mono text-xs font-semibold text-[#2B303A] mt-0.5">{incident.errorCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Assigned Owner</dt>
              <dd className="font-medium text-[#3B6E8C] mt-0.5">{incident.assignedOwner}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-[#64748B]">Affected Process</dt>
              <dd className="font-mono text-xs text-[#2B303A] mt-0.5">{incident.process}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-[#64748B]">Incident Description</dt>
              <dd className="text-[#2B303A] mt-1 leading-relaxed">{incident.description}</dd>
            </div>
          </dl>
        </BentoCard>

        {/* Section B: AI Investigation */}
        <BentoCard>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3B6E8C]" />
              <h2 className="text-base font-semibold text-[#2B303A]">AI Investigation & Matching</h2>
            </div>
            <span className="text-xs font-semibold text-[#3B6E8C] bg-[#EFF6FF] px-2.5 py-1 rounded-full">
              Confidence: {incident.confidence}%
            </span>
          </div>

          <div className="space-y-3.5 text-sm">
            {incident.crossModuleRedirect && (
              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-slate-800" role="status">
                <span className="inline-flex items-center rounded-full bg-indigo-100 border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-900">
                  Cross-Module Root-Cause Redirect
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {incident.crossModuleRedirect.originalModule} ({incident.crossModuleRedirect.originalOwner}){' '}
                  <span aria-hidden="true">-&gt;</span>{' '}
                  {incident.crossModuleRedirect.redirectedModule} ({incident.crossModuleRedirect.redirectedOwner})
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  <strong>Correlated deployment/change:</strong> {incident.crossModuleRedirect.correlatedChange}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  <strong>Why the owner changed:</strong> {incident.crossModuleRedirect.reason}
                </p>
              </div>
            )}
            {incident.status === 'Assigned' && incident.shadowMatch && (
              <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 text-slate-800">
                <span className="inline-flex items-center rounded-full bg-cyan-100 border border-cyan-200 px-2.5 py-1 text-xs font-semibold text-cyan-900">
                  AI Shadow Reference Hint
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {incident.shadowMatch.similarityPercent}% similarity
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  Similar reference: <strong>{incident.shadowMatch.matchedId}</strong> — {incident.shadowMatch.title}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{incident.shadowMatch.hint}</p>
              </div>
            )}
            {incident.driftDetected && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950">
                <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Potential Runbook Drift
                </span>
                <p className="mt-2 text-sm leading-relaxed">{incident.driftReason}</p>
              </div>
            )}
            <div className="p-3.5 rounded-xl bg-[#F4F5F2] border border-[#E2E8F0]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Root Cause Hypothesis
              </p>
              <p className="mt-1 text-[#2B303A] leading-relaxed">{incident.hypothesis}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Runbook Match Result</p>
                <p className="mt-1 font-semibold text-[#2B303A]">
                  {matchedRunbook ? `Known Error (${matchedRunbook.id})` : 'Unknown Error (No Runbook)'}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Correlated Deployment</p>
                <p className="mt-1 font-medium text-[#2B303A] truncate">
                  {incident.correlatedDeployment || 'None'}
                </p>
              </div>
            </div>

            {matchedRunbook && (
              <div className="p-3.5 rounded-xl bg-[#EFF6FF]/60 border border-[#3B6E8C]/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#3B6E8C]">
                    Matched Runbook: {matchedRunbook.id} — {matchedRunbook.title}
                  </span>
                  <RiskBadge risk={matchedRunbook.riskLevel} />
                </div>
                <p className="mt-1.5 text-xs text-[#2B303A]">{matchedRunbook.solution}</p>
              </div>
            )}
          </div>
        </BentoCard>
      </div>

      {/* D. Resolution Actions Panel (Context-Aware by Workflow State) */}
      <BentoCard className="border-[#3B6E8C]/35">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-[#2B303A]">Resolution & Governance Controls</h2>
          <span className="text-xs text-[#64748B]">Simulated Frontend Actions</span>
        </div>

        {/* Case 1: Known Error Awaiting Approval */}
        {incident.status === 'Awaiting Approval' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#B45309]/5 border border-[#B45309]/25">
              <p className="text-sm font-semibold text-[#B45309]">
                {incident.driftDetected
                  ? 'This fix needs your approval (Potential Runbook Drift)'
                  : 'This fix needs your approval (High-Risk Safety Gate)'}
              </p>
              {incident.driftDetected && (
                <div className="mt-2 rounded-lg bg-amber-50 border border-amber-300 p-3 text-amber-950">
                  <span className="inline-flex rounded-full bg-amber-100 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    Potential Runbook Drift
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed">{incident.driftReason}</p>
                </div>
              )}
              <p className="mt-1 text-xs text-[#2B303A]">
                {incident.driftDetected
                  ? <>Runbook <strong>{matchedRunbook?.id}</strong> is paused because a recent change may have made its assumptions stale. Review the preview before proceeding:</>
                  : <>Runbook <strong>{matchedRunbook?.id}</strong> modifies active production database connections. Review the simulated execution preview below before proceeding:</>}
              </p>
              <pre className="mt-2.5 p-3 rounded-lg bg-white border border-[#E2E8F0] text-xs font-mono text-[#2B303A] overflow-x-auto">
                {matchedRunbook?.executionCommand || 'pg_terminate_backend(idle > 120s)'}
              </pre>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5" aria-label="Pre-flight blast-radius preview">
                <div className="rounded-lg bg-white border border-amber-200 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Target Scope</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#2B303A]">{blastRadius.scope}</p>
                </div>
                <div className="rounded-lg bg-white border border-amber-200 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Reversibility</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#2B303A]">{blastRadius.reversibility}</p>
                </div>
                <div className="rounded-lg bg-white border border-amber-200 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Post-Fix Health Check</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#2B303A]">{blastRadius.verificationCheck}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => approveAndExecuteIncident(incident.id)}
                className="px-5 py-2.5 rounded-xl bg-[#4A7C59] hover:bg-[#3d684a] text-white text-sm font-medium inline-flex items-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve & Execute (Simulated)
              </button>
              <button
                onClick={() => rejectAndEscalateIncident(incident.id)}
                className="px-5 py-2.5 rounded-xl bg-white border border-[#B91C1C]/40 text-[#B91C1C] hover:bg-[#B91C1C]/5 text-sm font-medium inline-flex items-center gap-2 transition"
              >
                <AlertTriangle className="w-4 h-4" />
                Reject & Escalate to {incident.assignedOwner}
              </button>
            </div>
          </div>
        )}

        {/* Case 2: Unknown Error Assigned to Owner -> Resolve & Learn */}
        {incident.status === 'Assigned' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#EFF6FF]/60 border border-[#3B6E8C]/20">
            <div>
              <p className="text-sm font-semibold text-[#2B303A]">
                Unknown Error Routed to Module Owner: {incident.assignedOwner}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                No existing Runbook matched {incident.errorCode}. Provide a verified resolution to close the ticket
                and automatically teach AutoResolve AI a new Runbook.
              </p>
            </div>
            <button
              onClick={() => setResolveModalIncident(incident)}
              className="shrink-0 px-5 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium inline-flex items-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4" />
              Open Resolve & Learn Form
            </button>
          </div>
        )}

        {/* Case 3: Failed Verification / Escalated */}
        {incident.status === 'Escalated' && (
          <div className="p-4 rounded-xl bg-[#B91C1C]/5 border border-[#B91C1C]/25 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#B91C1C]">
                  Escalated to {incident.assignedOwner} ({incident.module} Owner)
                </p>
                <p className="mt-1 text-xs text-[#2B303A] leading-relaxed">
                  {incident.escalationReason ||
                    'Automated verification did not pass safety thresholds. Simulated rollback completed and owner notified.'}
                </p>
              </div>
            </div>
            <div>
              <button
                onClick={() => setResolveModalIncident(incident)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-medium text-[#2B303A] hover:bg-slate-50"
              >
                Manual Override: Resolve & Learn
              </button>
            </div>
          </div>
        )}

        {/* Case 4: Resolved */}
        {incident.status === 'Resolved' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#4A7C59]/10 border border-[#4A7C59]/25">
            <div>
              <p className="text-sm font-semibold text-[#4A7C59]">
                Incident Resolved & Verified
              </p>
              <p className="mt-1 text-xs text-[#2B303A]">
                {incident.finalResolution || 'Remediation executed and verified healthy.'}
              </p>
            </div>
            {linkedRca && (
              <button
                onClick={() => setRcaModalReport(linkedRca)}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-xs font-medium inline-flex items-center gap-2 transition"
              >
                <FileText className="w-4 h-4" />
                View RCA Report ({linkedRca.id})
              </button>
            )}
          </div>
        )}

        {/* Case 5: Investigating (Manual trigger if needed) */}
        {incident.status === 'Investigating' && matchedRunbook && (
          <button
            onClick={() => executeLowRiskRunbook(incident.id)}
            className="px-4 py-2.5 rounded-xl bg-[#3B6E8C] text-white text-sm font-medium"
          >
            Simulate Execute Approved Runbook ({matchedRunbook.id})
          </button>
        )}
      </BentoCard>

      {/* C. Agent Execution Timeline with Expandable Technical Logs */}
      <BentoCard>
        <h2 className="text-base font-semibold text-[#2B303A] mb-4">Agent Execution Timeline</h2>
        <div className="space-y-4">
          {(incident.timeline || []).map((step, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-[#F4F5F2]/70 border border-[#E2E8F0]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      step.status === 'failed'
                        ? 'bg-[#B91C1C]'
                        : step.status === 'pending_approval' || step.status === 'warning'
                        ? 'bg-[#B45309]'
                        : 'bg-[#4A7C59]'
                    }`}
                  />
                  <span className="text-sm font-semibold text-[#2B303A]">{step.stage}</span>
                  <span className="text-xs text-[#64748B] font-mono">{step.time}</span>
                </div>

                {step.techLog && (
                  <button
                    onClick={() => toggleLog(idx)}
                    className="text-xs font-medium text-[#3B6E8C] hover:underline inline-flex items-center gap-1"
                  >
                    {expandedLogs[idx] ? 'Hide Technical Log' : 'Expand Technical Log'}
                    {expandedLogs[idx] ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-sm text-[#2B303A]">{step.message}</p>
              {expandedLogs[idx] && step.techLog && (
                <pre className="mt-2.5 p-3 rounded-lg bg-white border border-[#E2E8F0] text-xs font-mono text-[#64748B] overflow-x-auto">
                  {step.techLog}
                </pre>
              )}
            </div>
          ))}
        </div>
      </BentoCard>
    </div>
  );
}

// PAGE 10: Runbook Library
function EngineerRunbookLibrary() {
  const { runbooks, setRunbookModalState } = useApp();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [selectedRb, setSelectedRb] = useState(null);

  const filtered = useMemo(() => {
    return runbooks.filter((rb) => {
      const mMod = moduleFilter === 'All' || rb.module === moduleFilter;
      const mRisk = riskFilter === 'All' || rb.riskLevel === riskFilter;
      const q = search.toLowerCase();
      const mQuery =
        !q ||
        rb.id.toLowerCase().includes(q) ||
        rb.title.toLowerCase().includes(q) ||
        rb.error.toLowerCase().includes(q) ||
        rb.process.toLowerCase().includes(q);
      return mMod && mRisk && mQuery;
    });
  }, [runbooks, moduleFilter, riskFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">Runbook Library</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Approved remediation playbooks and newly learned solutions indexed by AutoResolve AI.
          </p>
        </div>
        <button
          onClick={() => setRunbookModalState({ open: true, runbook: null })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-sm font-medium transition self-start"
        >
          <Plus className="w-4 h-4" />
          Add Runbook
        </button>
      </div>

      {/* Filters */}
      <BentoCard className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, error code, title..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A]"
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
          >
            <option value="All">All Modules</option>
            {Object.keys(MODULE_OWNER_MAP).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm text-[#2B303A] bg-white"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low">Low Risk</option>
            <option value="High">High Risk</option>
          </select>
        </div>
      </BentoCard>

      {/* Runbook Bento Grid */}
      {filtered.length === 0 ? (
        <EmptyState title="No Runbooks match your filter." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((rb) => (
            <BentoCard key={rb.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#3B6E8C] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full">
                      {rb.id}
                    </span>
                    <span className="text-xs font-mono text-[#64748B] bg-[#F4F5F2] px-2 py-0.5 rounded-md">
                      {rb.error}
                    </span>
                    <span className="text-xs text-[#64748B]">{rb.module}</span>
                    {rb.newlyLearned && (
                      <span className="text-[11px] font-medium text-[#4A7C59] bg-[#4A7C59]/10 px-2 py-0.5 rounded-full">
                        Newly Learned
                      </span>
                    )}
                  </div>
                  <RiskBadge risk={rb.riskLevel} />
                </div>

                <h3 className="mt-3 text-base font-semibold text-[#2B303A]">{rb.title}</h3>
                <p className="mt-1.5 text-sm text-[#64748B] leading-relaxed">{rb.description}</p>

                <div className="mt-4 p-3 rounded-xl bg-[#F4F5F2]/80 border border-[#E2E8F0] space-y-1.5 text-xs">
                  <div>
                    <span className="text-[#64748B]">Process: </span>
                    <span className="font-mono text-[#2B303A]">{rb.process}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Solution: </span>
                    <span className="text-[#2B303A]">{rb.solution}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="text-xs text-[#64748B]">Updated {rb.lastUpdated}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedRb(selectedRb?.id === rb.id ? null : rb)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#2B303A] hover:bg-slate-50"
                  >
                    {selectedRb?.id === rb.id ? 'Hide Command' : 'View Details'}
                  </button>
                  <button
                    onClick={() => setRunbookModalState({ open: true, runbook: rb })}
                    className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#3B6E8C] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#3B6E8C] hover:text-white transition"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                </div>
              </div>

              {selectedRb?.id === rb.id && (
                <pre className="mt-3 p-3 rounded-xl bg-[#F4F5F2] border border-[#E2E8F0] text-xs font-mono text-[#2B303A] overflow-x-auto">
                  {rb.executionCommand || rb.solution}
                </pre>
              )}
            </BentoCard>
          ))}
        </div>
      )}
    </div>
  );
}

// PAGE 11: RCA Reports
function EngineerRcaReports() {
  const { rcas, setRcaModalReport, addToast } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">RCA Reports</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Stage 7 automated Root Cause Analysis reports generated upon verified incident resolution.
        </p>
      </div>

      {rcas.length === 0 ? (
        <EmptyState
          title="No RCA reports generated yet."
          description="Resolve an incident in the simulator to automatically generate a structured RCA report."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {rcas.map((rca) => (
            <BentoCard key={rca.id}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#4A7C59] bg-[#4A7C59]/10 px-2.5 py-0.5 rounded-full">
                      {rca.id}
                    </span>
                    <span className="text-xs font-medium text-[#3B6E8C]">Incident {rca.incidentId}</span>
                    <span className="text-xs text-[#64748B]">• {rca.module}</span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-[#2B303A]">{rca.title}</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Generated {rca.generatedDate} • Owner: {rca.owner}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    onClick={() => setRcaModalReport(rca)}
                    className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-medium text-[#2B303A] hover:bg-slate-50"
                  >
                    Full Report
                  </button>
                  <button
                    onClick={() => downloadRcaMarkdown(rca, addToast)}
                    className="px-4 py-2 rounded-xl bg-[#3B6E8C] hover:bg-[#2F5A73] text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download RCA (.md)
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="p-3.5 rounded-xl bg-[#F4F5F2]/80 border border-[#E2E8F0]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Root Cause</p>
                  <p className="mt-1.5 text-xs text-[#2B303A] leading-relaxed">{rca.rootCause}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F4F5F2]/80 border border-[#E2E8F0]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Resolution Performed
                  </p>
                  <p className="mt-1.5 text-xs text-[#2B303A] leading-relaxed">{rca.resolutionPerformed}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#4A7C59]/5 border border-[#4A7C59]/20">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
                    Verification Result
                  </p>
                  <p className="mt-1.5 text-xs text-[#2B303A] leading-relaxed">{rca.verificationResult}</p>
                </div>
              </div>
            </BentoCard>
          ))}
        </div>
      )}
    </div>
  );
}

// PAGE 12: System Monitoring (Simulated Telemetry Data)
function EngineerSystemMonitoring() {
  const { incidents, addToast } = useApp();
  const [tick, setTick] = useState(0);

  const hasOpenHigh = incidents.some((i) => i.status === 'Awaiting Approval' || i.status === 'Escalated');

  const metrics = [
    {
      label: 'CPU Utilization (Simulated)',
      value: tick % 2 === 0 ? '42.8%' : '44.1%',
      detail: '16 vCPU Cluster • Nominal load',
      icon: Cpu,
    },
    {
      label: 'Memory Usage (Simulated)',
      value: tick % 2 === 0 ? '61.4%' : '62.0%',
      detail: '39.3 GB / 64.0 GB Allocated',
      icon: Server,
    },
    {
      label: 'Disk Usage (Simulated)',
      value: '48.2%',
      detail: '/var/log healthy after auto-cleanup',
      icon: HardDrive,
    },
  ];

  const services = [
    { name: 'Product Service', module: 'Product', owner: 'Hem', latency: '34ms', healthy: true },
    { name: 'CATS Tax Engine', module: 'CATS', owner: 'Stalin', latency: '48ms', healthy: true },
    {
      name: 'Sales Payment Gateway',
      module: 'Sales',
      owner: 'Mukesh',
      latency: hasOpenHigh ? '410ms (Degraded)' : '41ms',
      healthy: !hasOpenHigh,
    },
    { name: 'Purchase Reconciliation', module: 'Purchase', owner: 'Kavi', latency: '29ms', healthy: true },
    { name: 'API Gateway & Ingress', module: 'Infrastructure', owner: 'DevOps', latency: '18ms', healthy: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#2B303A]">System Monitoring</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#3B6E8C] border border-[#3B6E8C]/20">
              Simulated Telemetry Data
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Sample infrastructure and microservice health indicators for frontend demonstration (not connected to real
            servers).
          </p>
        </div>

        <button
          onClick={() => {
            setTick((t) => t + 1);
            addToast('Simulated telemetry snapshot refreshed.', 'info');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-medium text-[#2B303A] hover:bg-slate-50 self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Sample Telemetry
        </button>
      </div>

      {/* Simple Resource Cards (No noisy charts/rings) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <BentoCard key={m.label} className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#64748B]">{m.label}</p>
                <p className="mt-2 text-3xl font-semibold text-[#2B303A]">{m.value}</p>
                <p className="mt-1 text-xs text-[#64748B]">{m.detail}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#EFF6FF] text-[#3B6E8C]">
                <Icon className="w-5 h-5" />
              </div>
            </BentoCard>
          );
        })}
      </div>

      {/* Microservice Health Grid */}
      <BentoCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#2B303A]">Microservice Health (Simulated)</h2>
          <span className="text-xs text-[#64748B]">5 Core Enterprise Services</span>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-medium text-[#2B303A]">{svc.name}</p>
                <p className="text-xs text-[#64748B]">
                  Module: {svc.module} • Owner: {svc.owner} • Sample Latency: {svc.latency}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border self-start sm:self-center ${
                  svc.healthy
                    ? 'bg-[#4A7C59]/10 text-[#4A7C59] border-[#4A7C59]/25'
                    : 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${svc.healthy ? 'bg-[#4A7C59]' : 'bg-[#B45309]'}`} />
                {svc.healthy ? 'Healthy (Simulated)' : 'Attention Needed (Simulated)'}
              </span>
            </div>
          ))}
        </div>
      </BentoCard>
    </div>
  );
}

/**
 * ============================================================================
 * MAIN ROUTER & ROOT APP EXPORT
 * ============================================================================
 */

function MainRouter() {
  const { role, activeRoute, authRoute, navigateAuth, enterDemo, acceptAuthenticatedUser } = useApp();

  if (authRoute) return <AuthPage key={authRoute} page={authRoute} navigate={navigateAuth} onDemo={enterDemo} onAuthenticated={acceptAuthenticatedUser} />;

  if (role === 'select') {
    return <RoleSelectionScreen />;
  }

  // Employee Portal Routes (Pages 1–6)
  if (role === 'employee') {
    let page = <EmployeeDashboard />;
    if (activeRoute === '/employee/raise-issue') page = <EmployeeRaiseIssue />;
    else if (activeRoute === '/employee/tickets') page = <EmployeeMyTickets />;
    else if (activeRoute.startsWith('/employee/tickets/')) page = <EmployeeTicketDetails />;
    else if (activeRoute === '/employee/notifications') page = <EmployeeNotifications />;
    else if (activeRoute === '/employee/settings') page = <EmployeeSettings />;

    return <AppLayout>{page}</AppLayout>;
  }

  // IT Engineer Command Center Routes (Pages 7–12)
  let engineerPage = <EngineerDashboard />;
  if (activeRoute === '/engineer/incidents') engineerPage = <EngineerIncidentManagement />;
  else if (activeRoute.startsWith('/engineer/incidents/')) engineerPage = <EngineerIncidentDetails />;
  else if (activeRoute === '/engineer/runbooks') engineerPage = <EngineerRunbookLibrary />;
  else if (activeRoute === '/engineer/rca') engineerPage = <EngineerRcaReports />;
  else if (activeRoute === '/engineer/monitoring') engineerPage = <EngineerSystemMonitoring />;

  return <AppLayout>{engineerPage}</AppLayout>;
}

export default function App() {
  return (
    <AppProvider>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          background-color: #F4F5F2;
          color: #2B303A;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
      <MainRouter />
      <ResolveAndLearnModal />
      <RcaModal />
      <RunbookLibraryModal />
      <ConfirmationDialog />
      <ToastContainer />
    </AppProvider>
  );
}
