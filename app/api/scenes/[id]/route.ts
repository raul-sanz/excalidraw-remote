import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

function validId(id: string): boolean {
  return /^[a-zA-Z0-9-_]{1,64}$/.test(id);
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!validId(id)) {
    return NextResponse.json({ error: "invalid id" }, { status: 400 });
  }
  const db = getDb();
  const row = db
    .prepare("SELECT data, updated_at FROM scenes WHERE id = ?")
    .get(id) as { data: string; updated_at: number } | undefined;

  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json(
    {
      id,
      updatedAt: row.updated_at,
      ...JSON.parse(row.data),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!validId(id)) {
    return NextResponse.json({ error: "invalid id" }, { status: 400 });
  }
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.elements)) {
    return NextResponse.json({ error: "invalid scene" }, { status: 400 });
  }

  const db = getDb();
  const now = Date.now();
  // Defensa en servidor: `collaborators` es un Map en Excalidraw y nunca debe
  // persistirse (serializado queda como `{}` y rompe la carga con
  // `collaborators.forEach is not a function`).
  const safeAppState =
    body.appState && typeof body.appState === "object"
      ? (() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { collaborators, ...rest } = body.appState;
          return rest;
        })()
      : (body.appState ?? {});
  const data = JSON.stringify({
    elements: body.elements,
    appState: safeAppState,
    files: body.files ?? {},
  });
  db.prepare(
    `INSERT INTO scenes (id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  ).run(id, data, now);

  return NextResponse.json({ ok: true, id, updatedAt: now });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!validId(id)) {
    return NextResponse.json({ error: "invalid id" }, { status: 400 });
  }
  getDb().prepare("DELETE FROM scenes WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
