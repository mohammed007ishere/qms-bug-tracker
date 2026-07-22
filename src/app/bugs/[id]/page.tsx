import { notFound } from "next/navigation";
import db from "@/lib/db";
import { deleteBugAction, updateBugAction } from "@/lib/actions";
import { formatStatus, severityColors, statusColors, typeColors } from "@/lib/badges";
import { severities, priorities, statuses, itemTypes } from "@/lib/validation";

type Bug = {
  id: number;
  code: string;
  type: string;
  system_id: number;
  system_name: string;
  title: string;
  description: string;
  steps_to_reproduce: string;
  expected_result: string;
  actual_result: string;
  severity: string;
  priority: string;
  status: string;
  reporter: string;
  assignee: string;
  root_cause: string;
  corrective_action: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

type BugEvent = {
  id: number;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  note: string | null;
  created_at: string;
};

export default async function BugDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bug = db
    .prepare(
      `SELECT b.*, s.name as system_name FROM bugs b JOIN systems s ON s.id = b.system_id WHERE b.id = ?`
    )
    .get(id) as Bug | undefined;

  if (!bug) notFound();

  const events = db
    .prepare("SELECT * FROM bug_events WHERE bug_id = ? ORDER BY created_at DESC")
    .all(id) as BugEvent[];

  const systems = db
    .prepare("SELECT id, name FROM systems ORDER BY name")
    .all() as { id: number; name: string }[];

  const boundUpdate = updateBugAction.bind(null, bug.id);
  const boundDelete = deleteBugAction.bind(null, bug.id);

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">{bug.code}</p>
          <h1 className="text-2xl font-semibold text-white mt-1">{bug.title}</h1>
          <p className="text-slate-400 text-sm mt-1">{bug.system_name}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`rounded-full border px-2.5 py-1 text-xs capitalize ${typeColors[bug.type]}`}
          >
            {bug.type}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs capitalize ${severityColors[bug.severity]}`}
          >
            {bug.severity}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs ${statusColors[bug.status]}`}
          >
            {formatStatus(bug.status)}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Section title="Description" content={bug.description} />
          <Section title="Steps to Reproduce" content={bug.steps_to_reproduce} pre />
          <div className="grid sm:grid-cols-2 gap-4">
            <Section title="Expected Result" content={bug.expected_result} />
            <Section title="Actual Result" content={bug.actual_result} />
          </div>
          <Section title="Root Cause" content={bug.root_cause} />
          <Section title="Corrective Action" content={bug.corrective_action} />

          <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
            <h2 className="font-medium text-slate-200 mb-4">Audit Trail</h2>
            <ol className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="text-sm border-l-2 border-slate-700 pl-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">
                      {e.event_type === "status_change"
                        ? `Status: ${formatStatus(e.from_status ?? "")} → ${formatStatus(
                            e.to_status ?? ""
                          )}`
                        : e.event_type === "created"
                          ? `${bug.type === "enhancement" ? "Enhancement" : "Bug"} created`
                          : "Comment"}
                    </span>
                    <span className="text-slate-500 text-xs">
                      {new Date(e.created_at).toLocaleString()}
                    </span>
                  </div>
                  {e.note && <p className="text-slate-400 mt-1">{e.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <form
            action={boundUpdate}
            className="space-y-4 rounded-lg border border-slate-800 bg-slate-900/40 p-5"
          >
            <h2 className="font-medium text-slate-200">Update Issue</h2>

            <FormField label="Type" htmlFor="type">
              <select
                id="type"
                name="type"
                defaultValue={bug.type}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 capitalize"
              >
                {itemTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Status" htmlFor="status">
              <select
                id="status"
                name="status"
                defaultValue={bug.status}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {formatStatus(s)}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Severity" htmlFor="severity">
              <select
                id="severity"
                name="severity"
                defaultValue={bug.severity}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 capitalize"
              >
                {severities.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Priority" htmlFor="priority">
              <select
                id="priority"
                name="priority"
                defaultValue={bug.priority}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 capitalize"
              >
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="System" htmlFor="system_id">
              <select
                id="system_id"
                name="system_id"
                defaultValue={bug.system_id}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
              >
                {systems.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Assignee" htmlFor="assignee">
              <input
                id="assignee"
                name="assignee"
                defaultValue={bug.assignee}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
              />
            </FormField>

            <FormField label="Root Cause" htmlFor="root_cause">
              <textarea
                id="root_cause"
                name="root_cause"
                defaultValue={bug.root_cause}
                rows={2}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
              />
            </FormField>

            <FormField label="Corrective Action" htmlFor="corrective_action">
              <textarea
                id="corrective_action"
                name="corrective_action"
                defaultValue={bug.corrective_action}
                rows={2}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
              />
            </FormField>

            <FormField label="Note (optional, logged to audit trail)" htmlFor="note">
              <textarea
                id="note"
                name="note"
                rows={2}
                placeholder="Reason for change..."
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </FormField>

            <button
              type="submit"
              className="w-full rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400"
            >
              Save Changes
            </button>
          </form>

          <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5 text-sm text-slate-400 space-y-1">
            <p>Reporter: {bug.reporter || "—"}</p>
            <p>Created: {new Date(bug.created_at).toLocaleString()}</p>
            <p>Updated: {new Date(bug.updated_at).toLocaleString()}</p>
            {bug.resolved_at && <p>Resolved: {new Date(bug.resolved_at).toLocaleString()}</p>}
          </div>

          <form action={boundDelete}>
            <button
              type="submit"
              className="w-full rounded-md border border-red-900 bg-red-950/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-950"
            >
              Delete
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, content, pre }: { title: string; content: string; pre?: boolean }) {
  if (!content) return null;
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
      <h2 className="font-medium text-slate-200 mb-2">{title}</h2>
      <p className={`text-slate-300 text-sm ${pre ? "whitespace-pre-wrap" : ""}`}>{content}</p>
    </section>
  );
}

function FormField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-slate-400">
        {label}
      </label>
      {children}
    </div>
  );
}
