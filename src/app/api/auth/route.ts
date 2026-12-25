import { NextResponse } from "next/server";
import { ensureDbReady, getPool } from "@/lib/db";
import {
  clearOrganizerCookie,
  getOrganizerSession,
  hashPassword,
  setOrganizerCookie,
  verifyPassword,
} from "@/lib/auth";

export async function GET() {
  const organizer = await getOrganizerSession();
  return NextResponse.json({ organizer });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const db = getPool();
  const body = (await req.json()) as {
    mode?: "login" | "register";
    name?: string;
    email?: string;
    organization?: string;
    password?: string;
  };

  const mode = body.mode ?? "login";
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  if (mode === "register") {
    const name = (body.name ?? "").trim();
    const organization = (body.organization ?? "").trim() || "Independent Host";
    if (name.length < 2) {
      return NextResponse.json({ error: "Enter your name." }, { status: 400 });
    }

    const exists = await db.query<{ id: number }>(
      "SELECT id FROM organizers WHERE email = $1",
      [email],
    );
    if (exists.rows[0]) {
      return NextResponse.json(
        { error: "An organizer account with this email already exists. Sign in instead." },
        { status: 409 },
      );
    }

    const inserted = await db.query<{ id: number }>(
      `INSERT INTO organizers (name, email, organization, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [name, email, organization, hashPassword(password)],
    );

    const session = { id: inserted.rows[0].id, name, email, org: organization };
    await setOrganizerCookie(session);
    return NextResponse.json({ ok: true, organizer: session }, { status: 201 });
  }

  // Login
  const res = await db.query<{
    id: number;
    name: string;
    email: string;
    organization: string;
    password_hash: string;
  }>("SELECT id, name, email, organization, password_hash FROM organizers WHERE email = $1", [
    email,
  ]);
  const user = res.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const session = { id: user.id, name: user.name, email: user.email, org: user.organization };
  await setOrganizerCookie(session);
  return NextResponse.json({ ok: true, organizer: session });
}

export async function DELETE() {
  await clearOrganizerCookie();
  return NextResponse.json({ ok: true });
}
