import db from "@/lib/db";
import { createSystemAction } from "@/lib/actions";

type System = {
  id: number;
  name: string;
  description: string;
  bug_count: number;
  open_count: number;
};

export default function SystemsPage() {
  const systems = db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM bugs b WHERE b.system_id = s.id) as bug_count,
        (SELECT COUNT(*) FROM bugs b WHERE b.system_id = s.id AND b.status NOT IN ('resolved','closed')) as open_count
       FROM systems s ORDER BY s.name ASC`
    )
    .all() as System[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Systems</h1>
        <p className="text-slate-400 text-sm mt-1">
          Register each system or product you want to track bugs for.
        </p>
      </div>

      <form
        action={createSystemAction}
        className="flex flex-wrap gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-4"
      >
        <input
          name="name"
          required
          minLength={2}
          placeholder="System name (e.g. Payments API)"
          className="min-w-[220px] flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
        <input
          name="description"
          placeholder="Description (optional)"
          className="min-w-[220px] flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
        <button
          type="submit"
          className="rounded-md bg-indigo-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-400"
        >
          Add System
        </button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {systems.map((s) => (
          <div key={s.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
            <h2 className="font-medium text-slate-100">{s.name}</h2>
            {s.description && (
              <p className="text-slate-400 text-sm mt-1">{s.description}</p>
            )}
            <p className="text-slate-500 text-xs mt-3">
              {s.open_count} open / {s.bug_count} total bugs
            </p>
          </div>
        ))}
        {systems.length === 0 && (
          <p className="text-slate-500 text-sm">No systems registered yet.</p>
        )}
      </div>
    </div>
  );
}
