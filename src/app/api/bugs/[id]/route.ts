import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { updateBugSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const bug = db
    .prepare(
      `SELECT b.*, s.name as system_name FROM bugs b JOIN systems s ON s.id = b.system_id WHERE b.id = ?`
    )
    .get(id);

  if (!bug) {
    return NextResponse.json({ error: "Bug not found" }, { status: 404 });
  }

  const events = db
    .prepare("SELECT * FROM bug_events WHERE bug_id = ? ORDER BY created_at ASC")
    .all(id);

  return NextResponse.json({ bug, events });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const existing = db.prepare("SELECT * FROM bugs WHERE id = ?").get(id) as
    | { status: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Bug not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateBugSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { note, ...fields } = parsed.data;
  const keys = Object.keys(fields) as (keyof typeof fields)[];

  if (keys.length === 0 && !note) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const applyUpdate = db.transaction(() => {
    if (keys.length > 0) {
      const setClause = keys.map((k) => `${k} = ?`).join(", ");
      const values = keys.map((k) => fields[k]);
      db.prepare(
        `UPDATE bugs SET ${setClause}, updated_at = datetime('now') WHERE id = ?`
      ).run(...values, id);
    }

    if (fields.status && fields.status !== existing.status) {
      db.prepare(
        `INSERT INTO bug_events (bug_id, event_type, from_status, to_status, note)
         VALUES (?, 'status_change', ?, ?, ?)`
      ).run(id, existing.status, fields.status, note ?? null);

      if (fields.status === "resolved" || fields.status === "closed") {
        db.prepare(
          "UPDATE bugs SET resolved_at = datetime('now') WHERE id = ?"
        ).run(id);
      }
    } else if (note) {
      db.prepare(
        `INSERT INTO bug_events (bug_id, event_type, from_status, to_status, note)
         VALUES (?, 'comment', NULL, NULL, ?)`
      ).run(id, note);
    }
  });

  applyUpdate();

  const bug = db
    .prepare(
      `SELECT b.*, s.name as system_name FROM bugs b JOIN systems s ON s.id = b.system_id WHERE b.id = ?`
    )
    .get(id);

  return NextResponse.json({ bug });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const result = db.prepare("DELETE FROM bugs WHERE id = ?").run(id);
  if (result.changes === 0) {
    return NextResponse.json({ error: "Bug not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
