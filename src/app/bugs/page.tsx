import Link from "next/link";
import db from "@/lib/db";
import { formatStatus, severityColors, statusColors, typeColors } from "@/lib/badges";
import { severities, statuses, itemTypes } from "@/lib/validation";

type Bug = {
  id: number;
  code: string;
  type: string;
  title: string;
  status: string;
  severity: string;
  priority: string;
  system_name: string;
  assignee: string | null;
  created_at: string;
};

type System = { id: number; name: string };

export default async function BugsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";
  const severity = typeof params.severity === "string" ? params.severity : "";
  const type = typeof params.type === "string" ? params.type : "";
  const systemId = typeof params.system_id === "string" ? params.system_id : "";
  const q = typeof params.q === "string" ? params.q : "";

  const clauses: string[] = [];
  const values: (string | number)[] = [];

  if (status) {
    clauses.push("b.status = ?");
    values.push(status);
  }
  if (severity) {
    clauses.push("b.severity = ?");
    values.push(severity);
  }
  if (type) {
    clauses.push("b.type = ?");
    values.push(type);
  }
  if (systemId) {
    clauses.push("b.system_id = ?");
    values.push(Number(systemId));
  }
  if (q) {
    clauses.push("(b.title LIKE ? OR b.code LIKE ?)");
    values.push(`%${q}%`, `%${q}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  const bugs = db
    .prepare(
      `SELECT b.id, b.code, b.type, b.title, b.status, b.severity, b.priority, b.assignee, b.created_at, s.name as system_name
       FROM bugs b JOIN systems s ON s.id = b.system_id
       ${where}
       ORDER BY b.created_at DESC`
    )
    .all(...values) as Bug[];

  const systems = db.prepare("SELECT id, name FROM systems ORDER BY name").all() as System[];

  const exportQuery = new URLSearchParams();
  if (status) exportQuery.set("status", status);
  if (severity) exportQuery.set("severity", severity);
  if (type) exportQuery.set("type", type);
  if (systemId) exportQuery.set("system_id", systemId);
  if (q) exportQuery.set("q", q);
  const exportHref = `/api/export${exportQuery.toString() ? `?${exportQuery.toString()}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">Bugs &amp; Enhancements</h1>
        <div className="flex items-center gap-2">
          <a
            href={exportHref}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Export to Excel
          </a>
          <Link
            href="/bugs/new"
            className="rounded-md bg-indigo-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-400"
          >
            + New Issue
          </Link>
        </div>
      </div>

      <form className="flex flex-wrap gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-4">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search title or code..."
          className="min-w-[200px] flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
        <select
          name="type"
          defaultValue={type}
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 capitalize"
        >
          <option value="">All types</option>
          {itemTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={status}
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {formatStatus(s)}
            </option>
          ))}
        </select>
        <select
          name="severity"
          defaultValue={severity}
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        >
          <option value="">All severities</option>
          {severities.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>
        <select
          name="system_id"
          defaultValue={systemId}
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
        >
          <option value="">All systems</option>
          {systems.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-md bg-slate-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-600"
        >
          Filter
        </button>
        {(status || severity || type || systemId || q) && (
          <Link
            href="/bugs"
            className="rounded-md px-3 py-1.5 text-sm text-slate-400 hover:text-slate-200"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-sm">
          <thead className="bg-slate-900/60 text-left text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">System</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assignee</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {bugs.map((b) => (
              <tr key={b.id} className="hover:bg-slate-900/40">
                <td className="px-4 py-3">
                  <Link
                    href={`/bugs/${b.id}`}
                    className="font-mono text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    {b.code}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs capitalize ${typeColors[b.type]}`}
                  >
                    {b.type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/bugs/${b.id}`} className="text-slate-200 hover:text-white">
                    {b.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-400">{b.system_name}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs capitalize ${severityColors[b.severity]}`}
                  >
                    {b.severity}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs ${statusColors[b.status]}`}
                  >
                    {formatStatus(b.status)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-400">{b.assignee || "—"}</td>
                <td className="px-4 py-3 text-slate-500 text-xs">
                  {new Date(b.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {bugs.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No items match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
