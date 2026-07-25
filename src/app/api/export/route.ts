import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import db from "@/lib/db";
import { formatStatus } from "@/lib/badges";

type ExportRow = {
  code: string;
  type: string;
  title: string;
  system_name: string;
  severity: string;
  priority: string;
  status: string;
  reporter: string | null;
  assignee: string | null;
  description: string | null;
  steps_to_reproduce: string | null;
  expected_result: string | null;
  actual_result: string | null;
  root_cause: string | null;
  corrective_action: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const severity = searchParams.get("severity");
  const type = searchParams.get("type");
  const systemId = searchParams.get("system_id");
  const q = searchParams.get("q");
  const idsParam = searchParams.get("ids");
  const ids = idsParam
    ? idsParam
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
    : [];

  const clauses: string[] = [];
  const values: (string | number)[] = [];

  if (ids.length) {
    clauses.push(`b.id IN (${ids.map(() => "?").join(",")})`);
    values.push(...ids);
  }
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

  const rows = db
    .prepare(
      `SELECT b.code, b.type, b.title, s.name as system_name, b.severity, b.priority, b.status,
              b.reporter, b.assignee, b.description, b.steps_to_reproduce, b.expected_result,
              b.actual_result, b.root_cause, b.corrective_action, b.created_at, b.updated_at, b.resolved_at
       FROM bugs b JOIN systems s ON s.id = b.system_id
       ${where}
       ORDER BY b.created_at DESC`
    )
    .all(...values) as ExportRow[];

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "QMS Bug Tracker";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Bugs & Enhancements", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Code", key: "code", width: 12 },
    { header: "Type", key: "type", width: 12 },
    { header: "Title", key: "title", width: 40 },
    { header: "System", key: "system_name", width: 20 },
    { header: "Severity", key: "severity", width: 12 },
    { header: "Priority", key: "priority", width: 12 },
    { header: "Status", key: "status", width: 14 },
    { header: "Reporter", key: "reporter", width: 18 },
    { header: "Assignee", key: "assignee", width: 18 },
    { header: "Description", key: "description", width: 40 },
    { header: "Steps to Reproduce", key: "steps_to_reproduce", width: 40 },
    { header: "Expected Result", key: "expected_result", width: 30 },
    { header: "Actual Result", key: "actual_result", width: 30 },
    { header: "Root Cause", key: "root_cause", width: 30 },
    { header: "Corrective Action", key: "corrective_action", width: 30 },
    { header: "Created At", key: "created_at", width: 20 },
    { header: "Updated At", key: "updated_at", width: 20 },
    { header: "Resolved At", key: "resolved_at", width: 20 },
  ];

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E293B" },
  };
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.autoFilter = { from: "A1", to: "R1" };

  for (const row of rows) {
    sheet.addRow({
      ...row,
      type: row.type === "enhancement" ? "Enhancement" : "Bug",
      severity: row.severity.charAt(0).toUpperCase() + row.severity.slice(1),
      priority: row.priority.charAt(0).toUpperCase() + row.priority.slice(1),
      status: formatStatus(row.status),
    });
  }

  const summary = workbook.addWorksheet("Summary");
  summary.columns = [
    { header: "Metric", key: "metric", width: 30 },
    { header: "Count", key: "count", width: 12 },
  ];
  summary.getRow(1).font = { bold: true };

  const total = rows.length;
  const byStatus = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});
  const byType = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.type] = (acc[r.type] ?? 0) + 1;
    return acc;
  }, {});

  summary.addRow({ metric: "Total Items", count: total });
  summary.addRow({ metric: "Bugs", count: byType.bug ?? 0 });
  summary.addRow({ metric: "Enhancements", count: byType.enhancement ?? 0 });
  for (const [status, n] of Object.entries(byStatus)) {
    summary.addRow({ metric: formatStatus(status), count: n });
  }
  summary.addRow({});
  summary.addRow({ metric: "Generated", count: new Date().toISOString() });

  const buffer = await workbook.xlsx.writeBuffer();
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="qms-report-${date}.xlsx"`,
    },
  });
}
