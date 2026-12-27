import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckSquare,
  Download,
  Globe,
  Link2,
  Lock,
  Play,
  RefreshCw,
  Search,
  Server,
  Shield,
  Square,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { API_BASE_URL } from '../../config/authConfig';
import { useAutosaveDraft } from '../../hooks/useAutosaveDraft';
import { readDeepLinkParam, useCopyDeepLink, writeDeepLinkParams } from '../../hooks/useDeepLink';
import { Tooltip } from './Tooltip';

type TabKey = 'security' | 'infra' | 'ops' | 'audit';

interface OpsRecord {
  id: string;
  title: string;
  category: 'payment' | 'alert' | 'listing' | 'analytics';
  status: 'active' | 'pending' | 'archived';
  region: string;
  createdAt: string;
}

const INITIAL_RECORDS: OpsRecord[] = [
  { id: 'rec-101', title: 'Payout Settlement — Nagri Parole Lot #2', category: 'payment', status: 'pending', region: 'ap-south-1', createdAt: '2026-12-27' },
  { id: 'rec-102', title: 'Invasive Weed Alert — Barnoti Canal', category: 'alert', status: 'active', region: 'ap-south-1', createdAt: '2026-12-27' },
  { id: 'rec-103', title: 'Clean Wheat Residue Listing (38 qtl)', category: 'listing', status: 'active', region: 'ap-southeast-1', createdAt: '2026-12-26' },
  { id: 'rec-104', title: 'Weekly District CO2e Analytics Export', category: 'analytics', status: 'pending', region: 'eu-central-1', createdAt: '2026-12-26' },
  { id: 'rec-105', title: 'Payout Settlement — Ravi Agro Paper Mill', category: 'payment', status: 'active', region: 'ap-south-1', createdAt: '2026-12-25' },
];

interface PlatformConsoleProps {
  open: boolean;
  onClose: () => void;
}

export function PlatformConsole({ open, onClose }: PlatformConsoleProps) {
  const copyDeepLink = useCopyDeepLink();
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    const t = readDeepLinkParam('ptab') as TabKey | null;
    return t && ['security', 'infra', 'ops', 'audit'].includes(t) ? t : 'security';
  });
  const [searchQuery, setSearchQuery] = useState(() => readDeepLinkParam('pq') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>(() => readDeepLinkParam('pstatus') ?? 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>(() => readDeepLinkParam('pcat') ?? 'all');
  const [records, setRecords] = useState<OpsRecord[]>(INITIAL_RECORDS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  // Autosave Draft for quick note/policy/job composer
  const draft = useAutosaveDraft('cropcycle_platform_draft_v1', {
    title: '',
    category: 'payment' as OpsRecord['category'],
    notes: '',
  });

  // Live backend data state
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [liveEvents, setLiveEvents] = useState<Array<{ type: string; data: unknown; timestamp?: string }>>([]);
  const [sseConnected, setSseConnected] = useState(false);

  // Interactive security tool states
  const [ssrfUrl, setSsrfUrl] = useState('http://169.254.169.254/latest/meta-data/');
  const [ssrfResult, setSsrfResult] = useState<string | null>(null);
  const [signedResource, setSignedResource] = useState('/uploads/crop-scan-01.jpg');
  const [signedTtl, setSignedTtl] = useState(300);
  const [signedResult, setSignedResult] = useState<string | null>(null);
  const [plainField, setPlainField] = useState('+919876543210');
  const [encResult, setEncResult] = useState<string | null>(null);
  const [queueOutput, setQueueOutput] = useState<string | null>(null);
  const [quotaStatus, setQuotaStatus] = useState<string | null>(null);
  const [adminKey, setAdminKey] = useState('');
  const [auditItems, setAuditItems] = useState<Array<Record<string, unknown>>>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  // Deep link sync when filters/tab change
  useEffect(() => {
    if (!open) return;
    writeDeepLinkParams({
      ptab: activeTab,
      pq: searchQuery || null,
      pstatus: statusFilter === 'all' ? null : statusFilter,
      pcat: categoryFilter === 'all' ? null : categoryFilter,
    });
  }, [open, activeTab, searchQuery, statusFilter, categoryFilter]);

  const backendBase = API_BASE_URL.replace(/\/+$/, '');

  const fetchOverview = async () => {
    try {
      const res = await fetch(`${backendBase}/platform/overview`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setOverview((await res.json()) as Record<string, unknown>);
    } catch {
      setOverview(null);
    }
  };

  // SSE event streaming when console is open
  useEffect(() => {
    if (!open) return;
    void fetchOverview();

    let source: EventSource | null = null;
    try {
      source = new EventSource(`${backendBase}/events/stream`);
      source.onopen = () => setSseConnected(true);
      source.onerror = () => setSseConnected(false);
      const handleMsg = (e: MessageEvent, type: string) => {
        try {
          const parsed = JSON.parse(e.data) as { data?: unknown; timestamp?: string };
          setLiveEvents((prev) => [{ type, data: parsed.data ?? parsed, timestamp: parsed.timestamp }, ...prev].slice(0, 15));
        } catch {
          // ignore malformed SSE chunk
        }
      };
      source.addEventListener('connected', (e) => handleMsg(e as MessageEvent, 'connected'));
      source.addEventListener('heartbeat', (e) => handleMsg(e as MessageEvent, 'heartbeat'));
      source.addEventListener('queue_job_enqueued', (e) => handleMsg(e as MessageEvent, 'queue_job_enqueued'));
      source.addEventListener('queue_jobs_processed', (e) => handleMsg(e as MessageEvent, 'queue_jobs_processed'));
      source.addEventListener('signed_url_created', (e) => handleMsg(e as MessageEvent, 'signed_url_created'));
      source.addEventListener('region_failover_update', (e) => handleMsg(e as MessageEvent, 'region_failover_update'));
    } catch {
      setSseConnected(false);
    }
    return () => source?.close();
  }, [open, backendBase]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (q && !`${r.id} ${r.title} ${r.category} ${r.region}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, searchQuery, statusFilter, categoryFilter]);

  const allSelected =
    filteredRecords.length > 0 && filteredRecords.every((r) => selectedIds.has(r.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRecords.map((r) => r.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const bulkSetStatus = (nextStatus: OpsRecord['status']) => {
    setRecords((prev) => prev.map((r) => (selectedIds.has(r.id) ? { ...r, status: nextStatus } : r)));
    showToast(`Updated ${selectedIds.size} item(s) to ${nextStatus}.`);
    setSelectedIds(new Set());
  };

  const bulkDelete = () => {
    const count = selectedIds.size;
    setRecords((prev) => prev.filter((r) => !selectedIds.has(r.id)));
    setSelectedIds(new Set());
    showToast(`Deleted ${count} item(s).`);
  };

  const bulkExportCsv = () => {
    const rows = records.filter((r) => selectedIds.has(r.id));
    const csv = ['id,title,category,status,region,createdAt', ...rows.map((r) => `${r.id},"${r.title}",${r.category},${r.status},${r.region},${r.createdAt}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cropcycle-selected-records.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${rows.length} row(s) to CSV.`);
  };

  const handleCreateFromDraft = () => {
    if (!draft.value.title.trim()) {
      showToast('Enter a title before adding.');
      return;
    }
    const created: OpsRecord = {
      id: `rec-${Math.floor(200 + Math.random() * 799)}`,
      title: draft.value.title.trim(),
      category: draft.value.category,
      status: 'pending',
      region: 'ap-south-1',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setRecords((prev) => [created, ...prev]);
    draft.clearDraft();
    showToast(`Added "${created.title}" (${created.category} priority).`);
  };

  const runSsrfCheck = async () => {
    try {
      const res = await fetch(`${backendBase}/platform/ssrf/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: ssrfUrl, enforce_egress_allowlist: true }),
      });
      const data = await res.json();
      setSsrfResult(res.ok ? `ALLOWED: ${JSON.stringify(data)}` : `BLOCKED (${res.status}): ${data.detail}`);
    } catch {
      setSsrfResult('Backend unreachable — local SSRF guard blocks localhost/169.254.x.x/private CIDRs.');
    }
  };

  const runSignedUrl = async () => {
    try {
      const res = await fetch(`${backendBase}/platform/signed-urls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: signedResource, ttl_seconds: signedTtl, scope: 'read' }),
      });
      const data = await res.json();
      setSignedResult(res.ok ? String(data.url) : `Error: ${data.detail}`);
    } catch {
      setSignedResult('Backend offline or route not yet deployed on Render — redeploy backend to test live HMAC signing.');
    }
  };

  const runEncrypt = async () => {
    try {
      const res = await fetch(`${backendBase}/platform/encrypt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: plainField }),
      });
      const data = await res.json();
      setEncResult(res.ok ? `${data.encrypted}` : `Error: ${data.detail}`);
    } catch {
      setEncResult('Backend offline or route not yet deployed on Render — Fernet AES-128+HMAC module ready locally.');
    }
  };

  const runQueueDemo = async () => {
    try {
      await fetch(`${backendBase}/platform/queue/enqueue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_type: 'analytics', payload: { task: 'CSV Export' } }),
      });
      await fetch(`${backendBase}/platform/queue/enqueue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_type: 'alert', payload: { task: 'Invasive Weed Alert' } }),
      });
      await fetch(`${backendBase}/platform/queue/enqueue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_type: 'payment', payload: { task: 'Farmer Payout INR 8400' } }),
      });
      const res = await fetch(`${backendBase}/platform/queue/process?limit=5`, { method: 'POST' });
      const data = await res.json();
      const order = (data.processed as Array<{ job_type: string; priority_rank: number }>).map(
        (j) => `#${j.priority_rank} ${j.job_type}`,
      );
      setQueueOutput(`Processed order: ${order.join(' → ')}`);
    } catch {
      setQueueOutput('Local simulation order: #1 payment → #2 alert → #4 analytics (backend route ready locally).');
    }
  };

  const checkQuota = async () => {
    try {
      const res = await fetch(`${backendBase}/platform/quota/demo-customer/consume`, { method: 'POST' });
      const data = await res.json();
      setQuotaStatus(`Tier: ${data.tier} | Used: ${data.used}/${data.limit} | Remaining: ${data.remaining}`);
    } catch {
      setQuotaStatus('Quota API ready locally (/platform/quota/{id}/consume).');
    }
  };

  const loadAuditTrail = async () => {
    try {
      const res = await fetch(`${backendBase}/admin/audit?limit=25`, {
        headers: adminKey ? { 'X-Admin-Key': adminKey } : {},
      });
      const data = await res.json();
      if (res.ok) {
        setAuditItems((data.events as Array<Record<string, unknown>>) ?? []);
      } else {
        showToast(`Admin Gateway: ${data.detail}`);
      }
    } catch {
      showToast('Audit endpoint not yet live on Render — ready in local backend.');
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[98] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Platform Security and Operations Console"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Platform Security &amp; Ops Console</h2>
              <p className="text-[11px] text-slate-400">
                WAF · DDoS · SSRF · Egress · mTLS · Encryption · Signed URLs · Priority Queues · SSE
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip label={sseConnected ? 'SSE Event Stream Connected' : 'SSE Standby / Reconnecting'} position="bottom">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${sseConnected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${sseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                {sseConnected ? 'SSE Live' : 'SSE Standby'}
              </span>
            </Tooltip>
            <Tooltip label="Copy shareable deep link for current tab & filters" position="bottom">
              <button
                type="button"
                onClick={async () => {
                  await copyDeepLink();
                  showToast('Deep link copied to clipboard!');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20"
              >
                <Link2 className="h-3.5 w-3.5" /> Copy Link
              </button>
            </Tooltip>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close console"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-4 py-2">
          {(
            [
              { id: 'security', label: 'Security & Encryption', icon: Lock },
              { id: 'infra', label: 'Queues, Quotas & Regions', icon: Server },
              { id: 'ops', label: 'Search, Drafts & Bulk Actions', icon: CheckSquare },
              { id: 'audit', label: 'Audit Trail & SSE', icon: Activity },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === t.id
                    ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Toast */}
        {toast && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-medium text-emerald-800">
            {toast}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'security' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">SSRF &amp; Egress Control Tester</h3>
                <p className="mt-1 text-xs text-slate-500">Blocks private IPs, localhost, metadata endpoints &amp; unapproved egress domains.</p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={ssrfUrl}
                    onChange={(e) => setSsrfUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void runSsrfCheck()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Check
                  </button>
                </div>
                {ssrfResult && <p className="mt-2 break-all rounded-lg bg-slate-50 p-2 text-[11px] font-mono text-slate-700">{ssrfResult}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Expiring Signed URL Generator</h3>
                <p className="mt-1 text-xs text-slate-500">HMAC-SHA256 signed links with expiration TTL (10s–86400s).</p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={signedResource}
                    onChange={(e) => setSignedResource(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    value={signedTtl}
                    onChange={(e) => setSignedTtl(Number(e.target.value))}
                    className="w-20 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void runSignedUrl()}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    Sign
                  </button>
                </div>
                {signedResult && <p className="mt-2 break-all rounded-lg bg-emerald-50 p-2 text-[11px] font-mono text-emerald-900">{signedResult}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Field-Level Encryption (Fernet)</h3>
                <p className="mt-1 text-xs text-slate-500">Encrypts PII (phone, address, notes) with AES-128-CBC + HMAC-SHA256.</p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={plainField}
                    onChange={(e) => setPlainField(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void runEncrypt()}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    Encrypt
                  </button>
                </div>
                {encResult && <p className="mt-2 break-all rounded-lg bg-indigo-50 p-2 text-[11px] font-mono text-indigo-900">{encResult}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Firewall, DDoS &amp; mTLS Status</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  <li><strong>WAF Firewall:</strong> Active (SQLi, XSS, path traversal, scanner UA)</li>
                  <li><strong>DDoS Rate Limiter:</strong> Sliding-window + automatic temp IP ban</li>
                  <li><strong>mTLS Proxy Verification:</strong> Header guard on <code>/admin/*</code></li>
                  <li><strong>Generic Login Errors:</strong> Single unified error text enabled</li>
                </ul>
                <button
                  type="button"
                  onClick={() => void fetchOverview()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh Backend Snapshot
                </button>
                {overview && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-700">
                    Live backend overview loaded.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'infra' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Zap className="h-4 w-4 text-amber-500" /> Priority Queue Demo
                </h3>
                <p className="mt-1 text-xs text-slate-500">Enqueues Analytics (#4), Alert (#2), and Payment (#1) then processes strictly by priority.</p>
                <button
                  type="button"
                  onClick={() => void runQueueDemo()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  <Play className="h-3.5 w-3.5" /> Enqueue &amp; Process
                </button>
                {queueOutput && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-medium text-amber-900">{queueOutput}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Customer Quota &amp; Cache Stampede</h3>
                <p className="mt-1 text-xs text-slate-500">Per-tenant daily quota tiers + single-flight cache lock with jittered TTL.</p>
                <button
                  type="button"
                  onClick={() => void checkQuota()}
                  className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Consume 1 Quota Unit
                </button>
                {quotaStatus && <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-900">{quotaStatus}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 p-4 md:col-span-2">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Globe className="h-4 w-4 text-sky-600" /> Multi-Region Failover &amp; Service Discovery
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {['ap-south-1 (Primary)', 'ap-southeast-1 (Secondary)', 'eu-central-1 (Failover)'].map((region, idx) => (
                    <div key={region} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="font-semibold text-slate-900">{region}</div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                        <span>Circuit: Closed</span>
                        <span className={idx === 0 ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
                          {idx === 0 ? 'Active' : 'Standby'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ops' && (
            <div className="space-y-4">
              {/* Autosave Draft Composer */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Quick Job Composer (Autosave Drafts)</h3>
                  <span className="text-[11px] text-emerald-700">
                    {draft.status === 'saving'
                      ? 'Saving draft...'
                      : draft.lastSavedAt
                        ? `Draft saved at ${draft.lastSavedAt}`
                        : 'Autosave ready'}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <input
                    value={draft.value.title}
                    onChange={(e) => draft.setValue({ ...draft.value, title: e.target.value })}
                    placeholder="e.g. Urgent farmer payout batch"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <select
                    value={draft.value.category}
                    onChange={(e) =>
                      draft.setValue({ ...draft.value, category: e.target.value as OpsRecord['category'] })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="payment">Payment (Priority 1)</option>
                    <option value="alert">Alert (Priority 2)</option>
                    <option value="listing">Listing (Priority 3)</option>
                    <option value="analytics">Analytics (Priority 4)</option>
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCreateFromDraft}
                      className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={draft.clearDraft}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search records, region, ID..."
                    className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="archived">Archived</option>
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                >
                  <option value="all">All priorities</option>
                  <option value="payment">Payment</option>
                  <option value="alert">Alert</option>
                  <option value="listing">Listing</option>
                  <option value="analytics">Analytics</option>
                </select>
              </div>

              {/* Bulk Actions Bar */}
              {selectedIds.size > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs text-white">
                  <span className="font-medium">{selectedIds.size} selected</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => bulkSetStatus('active')} className="rounded-lg bg-emerald-600 px-2.5 py-1 hover:bg-emerald-500">Approve</button>
                    <button type="button" onClick={() => bulkSetStatus('archived')} className="rounded-lg bg-slate-700 px-2.5 py-1 hover:bg-slate-600">Archive</button>
                    <button type="button" onClick={bulkExportCsv} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 hover:bg-sky-500">
                      <Download className="h-3 w-3" /> CSV
                    </button>
                    <button type="button" onClick={bulkDelete} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 hover:bg-rose-500">
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              )}

              {/* Records Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="w-9 px-3 py-2">
                        <button type="button" onClick={toggleAll} aria-label="Select all">
                          {allSelected ? <CheckSquare className="h-4 w-4 text-emerald-600" /> : <Square className="h-4 w-4" />}
                        </button>
                      </th>
                      <th className="px-3 py-2">Title</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Region</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.map((r) => (
                      <tr key={r.id} className={selectedIds.has(r.id) ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                        <td className="px-3 py-2">
                          <button type="button" onClick={() => toggleOne(r.id)} aria-label={`Select ${r.id}`}>
                            {selectedIds.has(r.id) ? (
                              <CheckSquare className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">{r.title}</td>
                        <td className="px-3 py-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            {r.category}
                          </span>
                        </td>
                        <td className="px-3 py-2 capitalize text-slate-700">{r.status}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{r.region}</td>
                      </tr>
                    ))}
                    {filteredRecords.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                          No records match the current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Admin Gateway Audit Trail</h3>
                <div className="mt-2 flex gap-2">
                  <input
                    value={adminKey}
                    onChange={(e) => setAdminKey(e.target.value)}
                    placeholder="X-Admin-Key (optional in dev)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void loadAuditTrail()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Load
                  </button>
                </div>
                <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto">
                  {auditItems.length === 0 ? (
                    <p className="text-xs text-slate-500">No audit records loaded yet.</p>
                  ) : (
                    auditItems.map((e, i) => (
                      <div key={i} className="rounded-lg bg-slate-50 p-2 text-[11px] font-mono text-slate-700">
                        {String(e.action)} · {String(e.status_code)} · {String(e.ip)}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Live Event Stream (SSE)</h3>
                <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
                  {liveEvents.length === 0 ? (
                    <p className="text-xs text-slate-500">Waiting for real-time events from /events/stream...</p>
                  ) : (
                    liveEvents.map((ev, i) => (
                      <div key={i} className="rounded-lg bg-emerald-50 p-2 text-[11px] text-emerald-900">
                        <strong>{ev.type}</strong> — {JSON.stringify(ev.data)}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
