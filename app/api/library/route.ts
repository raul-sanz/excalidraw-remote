import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const row = db
    .prepare("SELECT data FROM kv WHERE key = ?")
    .get("library") as { data: string } | undefined;

  return NextResponse.json(
    { items: row ? JSON.parse(row.data) : [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) {
    return NextResponse.json({ error: "invalid library" }, { status: 400 });
  }

  const db = getDb();
  const now = Date.now();
  db.prepare(
    `INSERT INTO kv (key, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  ).run("library", JSON.stringify(body.items), now);

  return NextResponse.json({ ok: true });
}
