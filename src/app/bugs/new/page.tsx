import db from "@/lib/db";
import { createBugAction } from "@/lib/actions";
import { severities, priorities, itemTypes } from "@/lib/validation";

type System = { id: number; name: string };

export default async function NewBugPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const defaultType = params.type === "enhancement" ? "enhancement" : "bug";
  const systems = db.prepare("SELECT id, name FROM systems ORDER BY name").all() as System[];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Report an Issue</h1>
        <p className="text-slate-400 text-sm mt-1">
          Log a new bug or enhancement request for tracking through resolution.
        </p>
      </div>

      <form action={createBugAction} className="space-y-5">
        <Field label="Type" htmlFor="type">
          <select
            id="type"
            name="type"
            defaultValue={defaultType}
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 capitalize"
          >
            {itemTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>

        <Field label="System" htmlFor="system_id">
          <select
            id="system_id"
            name="system_id"
            required
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          >
            {systems.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Title" htmlFor="title">
          <input
            id="title"
            name="title"
            required
            minLength={3}
            maxLength={200}
            placeholder="Short, descriptive summary"
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Severity" htmlFor="severity">
            <select
              id="severity"
              name="severity"
              defaultValue="medium"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 capitalize"
            >
              {severities.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Priority" htmlFor="priority">
            <select
              id="priority"
              name="priority"
              defaultValue="medium"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 capitalize"
            >
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description" htmlFor="description">
          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="What is happening?"
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </Field>

        <Field label="Steps to Reproduce" htmlFor="steps_to_reproduce">
          <textarea
            id="steps_to_reproduce"
            name="steps_to_reproduce"
            rows={3}
            placeholder="1. Go to...\n2. Click...\n3. Observe..."
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Expected Result" htmlFor="expected_result">
            <textarea
              id="expected_result"
              name="expected_result"
              rows={2}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </Field>
          <Field label="Actual Result" htmlFor="actual_result">
            <textarea
              id="actual_result"
              name="actual_result"
              rows={2}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Reporter" htmlFor="reporter">
            <input
              id="reporter"
              name="reporter"
              placeholder="Your name"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </Field>
          <Field label="Assignee" htmlFor="assignee">
            <input
              id="assignee"
              name="assignee"
              placeholder="Optional"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </Field>
        </div>

        <button
          type="submit"
          className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400"
        >
          Submit
        </button>
      </form>
    </div>
  );
}

function Field({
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
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-slate-300">
        {label}
      </label>
      {children}
    </div>
  );
}
