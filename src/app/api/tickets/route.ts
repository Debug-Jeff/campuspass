import { NextResponse } from "next/server";
import { ensureDbReady, getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const email = (searchParams.get("email") ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Enter the email address you registered with." }, { status: 400 });
  }

  await ensureDbReady();
  const db = getPool();

  const { rows } = await db.query<{
    ticket_code: string;
    full_name: string;
    status: string;
    checked_in_at: Date | null;
    event_title: string;
    event_slug: string;
    venue: string;
    city: string;
    starts_at: Date;
    cover_image: string;
  }>(
    `SELECT r.ticket_code, r.full_name, r.status, r.checked_in_at,
            e.title AS event_title, e.slug AS event_slug, e.venue, e.city, e.starts_at, e.cover_image
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE LOWER(r.email) = $1
     ORDER BY e.starts_at ASC`,
    [email],
  );

  return NextResponse.json({
    tickets: rows.map((r) => ({
      ticketCode: r.ticket_code,
      fullName: r.full_name,
      status: r.status,
      checkedInAt: r.checked_in_at?.toISOString() ?? null,
      eventTitle: r.event_title,
      eventSlug: r.event_slug,
      venue: r.venue,
      city: r.city,
      startsAt: r.starts_at.toISOString(),
      coverImage: r.cover_image,
    })),
  });
}
