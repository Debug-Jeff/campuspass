import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export interface OrganizerSession {
  name: string;
  org: string;
  role: "ORGANIZER";
}

const COOKIE_NAME = "campuspass_organizer";

function getSecret(): string {
  return process.env.SESSION_SECRET || "campuspass-demo-hmac-secret-2026";
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export async function getOrganizerSession(): Promise<OrganizerSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = sign(data);
  try {
    if (
      sig.length !== expected.length ||
      !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return null;
    }
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as OrganizerSession;
  } catch {
    return null;
  }
}

export async function setOrganizerCookie(session: OrganizerSession): Promise<void> {
  const store = await cookies();
  const data = Buffer.from(JSON.stringify(session)).toString("base64url");
  store.set(COOKIE_NAME, `${data}.${sign(data)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearOrganizerCookie(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
