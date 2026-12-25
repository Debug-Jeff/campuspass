import { NextResponse } from "next/server";
import { ensureDbReady, getPool } from "@/lib/db";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureDbReady();
  const { slug } = await context.params;
  const body = (await req.json()) as {
    fullName?: string;
    email?: string;
    organization?: string;
    role?: string;
  };

  const fullName = (body.fullName ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const organization = (body.organization ?? "").trim();
  const role = (body.role ?? "Student").trim();

  if (fullName.length < 2) {
    return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const db = getPool();
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // Lock event row to prevent overselling seats under concurrent RSVPs
    const evRes = await client.query<{ id: number; capacity: number; title: string }>(
      "SELECT id, capacity, title FROM events WHERE slug = $1 FOR UPDATE",
      [slug],
    );
    const ev = evRes.rows[0];
    if (!ev) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    // Check if email already registered -> return their existing pass cleanly
    const existingRes = await client.query<{ ticket_code: string; status: string }>(
      "SELECT ticket_code, status FROM registrations WHERE event_id = $1 AND email = $2",
      [ev.id, email],
    );
    if (existingRes.rows[0]) {
      await client.query("COMMIT");
      return NextResponse.json({
        ticketCode: existingRes.rows[0].ticket_code,
        status: existingRes.rows[0].status,
        existing: true,
      });
    }

    const countRes = await client.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM registrations WHERE event_id = $1 AND status = 'CONFIRMED'",
      [ev.id],
    );
    const confirmedCount = Number(countRes.rows[0]?.count ?? 0);
    const status = confirmedCount < ev.capacity ? "CONFIRMED" : "WAITLISTED";
    const ticketCode = `CP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    await client.query(
      `INSERT INTO registrations (event_id, full_name, email, organization, role, status, ticket_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [ev.id, fullName, email, organization, role, status, ticketCode],
    );

    await client.query("COMMIT");
    return NextResponse.json({ ticketCode, status, existing: false }, { status: 201 });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("[campuspass] RSVP error:", err);
    return NextResponse.json({ error: "Could not complete RSVP." }, { status: 500 });
  } finally {
    client.release();
  }
}
