"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import db from "@/lib/db";
import { generateCode } from "@/lib/codes";
import {
  createBugSchema,
  createSystemSchema,
  updateBugSchema,
} from "@/lib/validation";

export async function createBugAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = createBugSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const data = parsed.data;
  const insertBug = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO bugs
          (code, system_id, type, title, description, steps_to_reproduce, expected_result, actual_result, severity, priority, reporter, assignee)
         VALUES ('', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.system_id,
        data.type,
        data.title,
        data.description,
        data.steps_to_reproduce,
        data.expected_result,
        data.actual_result,
        data.severity,
        data.priority,
        data.reporter,
        data.assignee
      );
    const id = result.lastInsertRowid as number;
    const code = generateCode(data.type, id);
    db.prepare("UPDATE bugs SET code = ? WHERE id = ?").run(code, id);
    db.prepare(
      `INSERT INTO bug_events (bug_id, event_type, from_status, to_status, note)
       VALUES (?, 'created', NULL, 'open', ?)`
    ).run(id, data.type === "enhancement" ? "Enhancement requested" : "Bug reported");
    return id;
  });

  const id = insertBug();
  revalidatePath("/");
  revalidatePath("/bugs");
  redirect(`/bugs/${id}`);
}

export async function updateBugAction(bugId: number, formData: FormData) {
  const existing = db.prepare("SELECT * FROM bugs WHERE id = ?").get(bugId) as
    | { status: string }
    | undefined;
  if (!existing) throw new Error("Bug not found");

  const raw = Object.fromEntries(formData.entries());
  const parsed = updateBugSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const { note, ...fields } = parsed.data;
  const keys = Object.keys(fields) as (keyof typeof fields)[];

  db.transaction(() => {
    if (keys.length > 0) {
      const setClause = keys.map((k) => `${k} = ?`).join(", ");
      const values = keys.map((k) => fields[k]);
      db.prepare(
        `UPDATE bugs SET ${setClause}, updated_at = datetime('now') WHERE id = ?`
      ).run(...values, bugId);
    }

    if (fields.status && fields.status !== existing.status) {
      db.prepare(
        `INSERT INTO bug_events (bug_id, event_type, from_status, to_status, note)
         VALUES (?, 'status_change', ?, ?, ?)`
      ).run(bugId, existing.status, fields.status, note ?? null);

      if (fields.status === "resolved" || fields.status === "closed") {
        db.prepare(
          "UPDATE bugs SET resolved_at = datetime('now') WHERE id = ?"
        ).run(bugId);
      }
    } else if (note) {
      db.prepare(
        `INSERT INTO bug_events (bug_id, event_type, from_status, to_status, note)
         VALUES (?, 'comment', NULL, NULL, ?)`
      ).run(bugId, note);
    }
  })();

  revalidatePath("/");
  revalidatePath("/bugs");
  revalidatePath(`/bugs/${bugId}`);
}

export async function deleteBugAction(bugId: number) {
  db.prepare("DELETE FROM bugs WHERE id = ?").run(bugId);
  revalidatePath("/");
  revalidatePath("/bugs");
  redirect("/bugs");
}

export async function createSystemAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = createSystemSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  db.prepare("INSERT INTO systems (name, description) VALUES (?, ?)").run(
    parsed.data.name,
    parsed.data.description
  );
  revalidatePath("/systems");
  revalidatePath("/bugs/new");
}
