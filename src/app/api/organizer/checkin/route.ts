import { NextResponse } from "next/server";
import { ensureDbReady, getPool } from "@/lib/db";
import { getOrganizerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const organizer = await getOrganizerSession();
  if (!organizer) {
    return NextResponse.json({ organizer: null, selectedEventId: null, events: [], roster: [] });
  }

  await ensureDbReady();
  const db = getPool();
  const { searchParams } = new URL(req.url);
  const eventIdParam = searchParams.get("eventId");

  const eventsRes = await db.query<{
    id: number;
    slug: string;
    title: string;
    capacity: number;
    starts_at: Date;
    confirmed_count: string;
    waitlisted_count: string;
    checked_in_count: string;
  }>(
    `SELECT e.id, e.slug, e.title, e.capacity, e.starts_at,
      COUNT(*) FILTER (WHERE r.status = 'CONFIRMED')::text AS confirmed_count,
      COUNT(*) FILTER (WHERE r.status = 'WAITLISTED')::text AS waitlisted_count,
      COUNT(*) FILTER (WHERE r.checked_in_at IS NOT NULL)::text AS checked_in_count
     FROM events e
     LEFT JOIN registrations r ON r.event_id = e.id
     WHERE e.organizer_id = $1
     GROUP BY e.id
     ORDER BY e.starts_at ASC`,
    [organizer.id],
  );

  // Only ever select from this organizer's own events.
  const selectedEventId =
    (eventsRes.rows.find((e) => e.id === Number(eventIdParam)) ?? eventsRes.rows[0])?.id ?? null;

  const rosterRes = selectedEventId
    ? await db.query<{
        id: number;
        full_name: string;
        email: string;
        organization: string;
        role: string;
        status: "CONFIRMED" | "WAITLISTED" | "CANCELLED";
        ticket_code: string;
        checked_in_at: Date | null;
        created_at: Date;
      }>(
        `SELECT * FROM registrations
         WHERE event_id = $1
         ORDER BY checked_in_at DESC NULLS LAST, status ASC, created_at DESC
         LIMIT 60`,
        [selectedEventId],
      )
    : { rows: [] };

  return NextResponse.json({
    organizer,
    selectedEventId,
    events: eventsRes.rows.map((e) => ({
      id: e.id,
      slug: e.slug,
      title: e.title,
      capacity: e.capacity,
      startsAt: e.starts_at.toISOString(),
      confirmedCount: Number(e.confirmed_count),
      waitlistedCount: Number(e.waitlisted_count),
      checkedInCount: Number(e.checked_in_count),
    })),
    roster: rosterRes.rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      organization: r.organization,
      role: r.role,
      status: r.status,
      ticketCode: r.ticket_code,
      checkedInAt: r.checked_in_at?.toISOString() ?? null,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  const organizer = await getOrganizerSession();
  if (!organizer) {
    return NextResponse.json({ error: "Sign in as Club Organizer to check in tickets." }, { status: 401 });
  }

  await ensureDbReady();
  const db = getPool();
  const body = (await req.json()) as {
    action: "checkin" | "promote";
    ticketCode?: string;
    registrationId?: number;
  };

  if (body.action === "promote" && body.registrationId) {
    const res = await db.query<{ full_name: string; ticket_code: string }>(
      `UPDATE registrations
       SET status = 'CONFIRMED'
       WHERE id = $1 AND status = 'WAITLISTED'
         AND event_id IN (SELECT id FROM events WHERE organizer_id = $2)
       RETURNING full_name, ticket_code`,
      [body.registrationId, organizer.id],
    );
    if (!res.rows[0]) {
      return NextResponse.json({ error: "Registration not found on waitlist." }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      message: `Promoted ${res.rows[0].full_name} (${res.rows[0].ticket_code}) to Confirmed.`,
    });
  }

  const rawCode = (body.ticketCode ?? "").trim().toUpperCase();
  if (!rawCode) {
    return NextResponse.json({ error: "Enter a ticket code (e.g. CP-01000)." }, { status: 400 });
  }

  const found = await db.query<{
    id: number;
    full_name: string;
    status: string;
    checked_in_at: Date | null;
    event_title: string;
  }>(
    `SELECT r.id, r.full_name, r.status, r.checked_in_at, e.title AS event_title
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE UPPER(r.ticket_code) = $1 AND e.organizer_id = $2`,
    [rawCode, organizer.id],
  );

  const reg = found.rows[0];
  if (!reg) {
    return NextResponse.json({ error: `Ticket ${rawCode} not found for your events.` }, { status: 404 });
  }
  if (reg.status === "WAITLISTED") {
    return NextResponse.json(
      { error: `${reg.full_name} is currently WAITLISTED. Promote to Confirmed first.` },
      { status: 409 },
    );
  }
  if (reg.checked_in_at) {
    return NextResponse.json({
      ok: true,
      alreadyCheckedIn: true,
      message: `${reg.full_name} (${rawCode}) was already checked in.`,
    });
  }

  await db.query("UPDATE registrations SET checked_in_at = NOW() WHERE id = $1", [reg.id]);
  return NextResponse.json({
    ok: true,
    alreadyCheckedIn: false,
    message: `Checked in ${reg.full_name} for ${reg.event_title} (${rawCode}).`,
  });
}
