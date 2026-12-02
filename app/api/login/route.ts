import { NextResponse } from "next/server";
import { AUTH_COOKIE, checkCreds, createSessionValue } from "@/lib/auth";

export async function POST(req: Request) {
  const { username, password } = await req.json().catch(() => ({}));

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !checkCreds(username, password)
  ) {
    return NextResponse.json({ error: "invalid credentials" }, { status: 401 });
  }

  const value = await createSessionValue();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
