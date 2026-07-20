import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { createBugSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const severity = searchParams.get("severity");
  const systemId = searchParams.get("system_id");
  const q = searchParams.get("q");

  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (status) {
    clauses.push("b.status = ?");
    params.push(status);
  }
  if (severity) {
    clauses.push("b.severity = ?");
    params.push(severity);
  }
  if (systemId) {
    clauses.push("b.system_id = ?");
    params.push(Number(systemId));
  }
  if (q) {
    clauses.push("(b.title LIKE ? OR b.code LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  const bugs = db
    .prepare(
      `SELECT b.*, s.name as system_name
       FROM bugs b JOIN systems s ON s.id = b.system_id
       ${where}
       ORDER BY b.created_at DESC`
    )
    .all(...params);

  return NextResponse.json({ bugs });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createBugSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const system = db
    .prepare("SELECT id FROM systems WHERE id = ?")
    .get(parsed.data.system_id);
  if (!system) {
    return NextResponse.json({ error: "Unknown system_id" }, { status: 400 });
  }

  const insertBug = db.transaction((data: typeof parsed.data) => {
    const result = db
      .prepare(
        `INSERT INTO bugs
          (code, system_id, title, description, steps_to_reproduce, expected_result, actual_result, severity, priority, reporter, assignee)
         VALUES ('', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.system_id,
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
    const code = `BUG-${String(id).padStart(4, "0")}`;
    db.prepare("UPDATE bugs SET code = ? WHERE id = ?").run(code, id);
    db.prepare(
      `INSERT INTO bug_events (bug_id, event_type, from_status, to_status, note)
       VALUES (?, 'created', NULL, 'open', 'Bug reported')`
    ).run(id);

    return id;
  });

  const id = insertBug(parsed.data);
  const bug = db
    .prepare(
      `SELECT b.*, s.name as system_name FROM bugs b JOIN systems s ON s.id = b.system_id WHERE b.id = ?`
    )
    .get(id);

  return NextResponse.json({ bug }, { status: 201 });
}
