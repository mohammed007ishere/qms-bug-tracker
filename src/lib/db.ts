import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "qms.db");

declare global {
  var __qmsDb: Database.Database | undefined;
}

const db = global.__qmsDb ?? new Database(dbPath);
if (process.env.NODE_ENV !== "production") {
  global.__qmsDb = db;
}

db.pragma("busy_timeout = 5000");
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS systems (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bugs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    system_id INTEGER NOT NULL REFERENCES systems(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'bug' CHECK (type IN ('bug','enhancement')),
    title TEXT NOT NULL,
    description TEXT,
    steps_to_reproduce TEXT,
    expected_result TEXT,
    actual_result TEXT,
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('critical','high','medium','low')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('urgent','high','medium','low')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','in_review','resolved','closed','reopened')),
    reporter TEXT,
    assignee TEXT,
    root_cause TEXT,
    corrective_action TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    resolved_at TEXT
  );

  CREATE TABLE IF NOT EXISTS bug_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bug_id INTEGER NOT NULL REFERENCES bugs(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    from_status TEXT,
    to_status TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_bugs_system ON bugs(system_id);
  CREATE INDEX IF NOT EXISTS idx_bugs_status ON bugs(status);
  CREATE INDEX IF NOT EXISTS idx_bug_events_bug ON bug_events(bug_id);
`);

const bugColumns = db.prepare("PRAGMA table_info(bugs)").all() as { name: string }[];
if (!bugColumns.some((c) => c.name === "type")) {
  db.exec(
    `ALTER TABLE bugs ADD COLUMN type TEXT NOT NULL DEFAULT 'bug' CHECK (type IN ('bug','enhancement'))`
  );
}
db.exec(`CREATE INDEX IF NOT EXISTS idx_bugs_type ON bugs(type)`);

const systemCount = db.prepare("SELECT COUNT(*) as n FROM systems").get() as { n: number };
if (systemCount.n === 0) {
  db.prepare("INSERT INTO systems (name, description) VALUES (?, ?)").run(
    "General",
    "Default system for unclassified bugs"
  );
}

export default db;
