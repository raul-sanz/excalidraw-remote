export const AUTH_COOKIE = "draw_auth";
const SESSION_DAYS = 7;

function getSecret(): string {
  return process.env.AUTH_SECRET || "dev-secret-change-me";
}

function getCreds(): { user: string; pass: string } {
  return {
    user: process.env.SCENES_USER || "admin",
    pass: process.env.SCENES_PASS || "changeme",
  };
}

export function checkCreds(username: string, password: string): boolean {
  const { user, pass } = getCreds();
  return username === user && password === pass;
}

async function hmacHex(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(message)
  );
  return Buffer.from(sig).toString("hex");
}

export async function createSessionValue(): Promise<string> {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `ok:${exp}`;
  const sig = await hmacHex(payload);
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

export async function verifySessionValue(
  value: string | undefined
): Promise<boolean> {
  if (!value) return false;
  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    const [marker, expStr, sig] = decoded.split(":");
    if (marker !== "ok" || !expStr || !sig) return false;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || exp < Date.now()) return false;
    const expected = await hmacHex(`ok:${exp}`);
    return sig === expected;
  } catch {
    return false;
  }
}
