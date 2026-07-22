import Link from "next/link";
import db from "@/lib/db";
import { formatStatus, severityColors, statusColors, typeColors } from "@/lib/badges";

type StatusCount = { status: string; n: number };
type SeverityCount = { severity: string; n: number };
type TypeCount = { type: string; n: number };
type SystemStat = {
  id: number;
  name: string;
  open_count: number;
  bug_count: number;
};
type RecentBug = {
  id: number;
  code: string;
  type: string;
  title: string;
  status: string;
  severity: string;
  system_name: string;
  created_at: string;
};

export default function DashboardPage() {
  const totalBugs = (
    db.prepare("SELECT COUNT(*) as n FROM bugs").get() as { n: number }
  ).n;

  const openBugs = (
    db
      .prepare(
        "SELECT COUNT(*) as n FROM bugs WHERE status NOT IN ('resolved','closed')"
      )
      .get() as { n: number }
  ).n;

  const criticalOpen = (
    db
      .prepare(
        "SELECT COUNT(*) as n FROM bugs WHERE severity = 'critical' AND status NOT IN ('resolved','closed')"
      )
      .get() as { n: number }
  ).n;

  const resolvedBugs = (
    db
      .prepare("SELECT COUNT(*) as n FROM bugs WHERE status IN ('resolved','closed')")
      .get() as { n: number }
  ).n;

  const byStatus = db
    .prepare("SELECT status, COUNT(*) as n FROM bugs GROUP BY status")
    .all() as StatusCount[];

  const bySeverity = db
    .prepare(
      "SELECT severity, COUNT(*) as n FROM bugs WHERE status NOT IN ('resolved','closed') GROUP BY severity"
    )
    .all() as SeverityCount[];

  const byType = db
    .prepare("SELECT type, COUNT(*) as n FROM bugs GROUP BY type")
    .all() as TypeCount[];

  const bySystem = db
    .prepare(
      `SELECT s.id, s.name,
        (SELECT COUNT(*) FROM bugs b WHERE b.system_id = s.id) as bug_count,
        (SELECT COUNT(*) FROM bugs b WHERE b.system_id = s.id AND b.status NOT IN ('resolved','closed')) as open_count
       FROM systems s ORDER BY open_count DESC`
    )
    .all() as SystemStat[];

  const recentBugs = db
    .prepare(
      `SELECT b.id, b.code, b.type, b.title, b.status, b.severity, b.created_at, s.name as system_name
       FROM bugs b JOIN systems s ON s.id = b.system_id
       ORDER BY b.created_at DESC LIMIT 8`
    )
    .all() as RecentBug[];

  const statusMap = Object.fromEntries(byStatus.map((s) => [s.status, s.n]));
  const severityMap = Object.fromEntries(bySeverity.map((s) => [s.severity, s.n]));
  const typeMap = Object.fromEntries(byType.map((t) => [t.type, t.n]));

  return (
    <div className="space-y-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">
            Quality overview across all tracked systems.
          </p>
        </div>
        <a
          href="/api/export"
          className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800 shrink-0"
        >
          Export Full Report
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Items" value={totalBugs} />
        <StatCard label="Open" value={openBugs} accent="text-blue-400" />
        <StatCard label="Critical (Open)" value={criticalOpen} accent="text-red-400" />
        <StatCard label="Resolved / Closed" value={resolvedBugs} accent="text-emerald-400" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="font-medium text-slate-200 mb-4">By Status</h2>
          <div className="space-y-2">
            {["open", "in_progress", "in_review", "resolved", "closed", "reopened"].map(
              (status) => (
                <div key={status} className="flex items-center justify-between text-sm">
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-xs ${statusColors[status]}`}
                  >
                    {formatStatus(status)}
                  </span>
                  <span className="text-slate-300">{statusMap[status] ?? 0}</span>
                </div>
              )
            )}
          </div>
        </section>

        <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="font-medium text-slate-200 mb-4">By Type</h2>
          <div className="space-y-2">
            {["bug", "enhancement"].map((type) => (
              <div key={type} className="flex items-center justify-between text-sm">
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 text-xs capitalize ${typeColors[type]}`}
                >
                  {type}
                </span>
                <span className="text-slate-300">{typeMap[type] ?? 0}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="font-medium text-slate-200 mb-4">Open by Severity</h2>
          <div className="space-y-2">
            {["critical", "high", "medium", "low"].map((severity) => (
              <div key={severity} className="flex items-center justify-between text-sm">
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 text-xs capitalize ${severityColors[severity]}`}
                >
                  {severity}
                </span>
                <span className="text-slate-300">{severityMap[severity] ?? 0}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
        <h2 className="font-medium text-slate-200 mb-4">Systems</h2>
        <div className="space-y-2">
          {bySystem.map((s) => (
            <div key={s.id} className="flex items-center justify-between text-sm">
              <span className="text-slate-200">{s.name}</span>
              <span className="text-slate-400">
                {s.open_count} open / {s.bug_count} total
              </span>
            </div>
          ))}
          {bySystem.length === 0 && (
            <p className="text-slate-500 text-sm">No systems yet.</p>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-medium text-slate-200">Recent Bugs</h2>
          <Link href="/bugs" className="text-sm text-indigo-400 hover:text-indigo-300">
            View all →
          </Link>
        </div>
        <div className="divide-y divide-slate-800">
          {recentBugs.map((b) => (
            <Link
              key={b.id}
              href={`/bugs/${b.id}`}
              className="flex items-center justify-between py-3 text-sm hover:bg-slate-800/40 -mx-2 px-2 rounded"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-slate-500 font-mono text-xs shrink-0">{b.code}</span>
                <span className="text-slate-200 truncate">{b.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-500 text-xs hidden sm:inline">{b.system_name}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs capitalize ${typeColors[b.type]}`}
                >
                  {b.type}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs capitalize ${severityColors[b.severity]}`}
                >
                  {b.severity}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs ${statusColors[b.status]}`}
                >
                  {formatStatus(b.status)}
                </span>
              </div>
            </Link>
          ))}
          {recentBugs.length === 0 && (
            <p className="text-slate-500 text-sm py-3">No items reported yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
      <p className="text-slate-400 text-xs">{label}</p>
      <p className={`text-3xl font-semibold mt-1 ${accent ?? "text-white"}`}>{value}</p>
    </div>
  );
}
