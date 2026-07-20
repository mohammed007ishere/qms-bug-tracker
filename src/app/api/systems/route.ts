import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { createSystemSchema } from "@/lib/validation";

export async function GET() {
  const systems = db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM bugs b WHERE b.system_id = s.id) as bug_count,
        (SELECT COUNT(*) FROM bugs b WHERE b.system_id = s.id AND b.status NOT IN ('resolved','closed')) as open_count
       FROM systems s ORDER BY s.name ASC`
    )
    .all();
  return NextResponse.json({ systems });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createSystemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = db
      .prepare("INSERT INTO systems (name, description) VALUES (?, ?)")
      .run(parsed.data.name, parsed.data.description);
    const system = db
      .prepare("SELECT * FROM systems WHERE id = ?")
      .get(result.lastInsertRowid);
    return NextResponse.json({ system }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return NextResponse.json(
        { error: "A system with that name already exists" },
        { status: 409 }
      );
    }
    throw err;
  }
}
