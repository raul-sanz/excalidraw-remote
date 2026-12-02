import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT id, data, updated_at FROM scenes ORDER BY updated_at DESC")
    .all() as { id: string; data: string; updated_at: number }[];
  return NextResponse.json(
    {
      scenes: rows.map((r) => {
        let elements = 0;
        try {
          elements = JSON.parse(r.data).elements?.length ?? 0;
        } catch {}
        return { id: r.id, updatedAt: r.updated_at, elements };
      }),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
