import { NextResponse } from "next/server";
import { ensureDbReady, getPool } from "@/lib/db";

function toIcsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureDbReady();
  const { slug } = await context.params;
  const db = getPool();

  const { rows } = await db.query<{
    slug: string;
    title: string;
    description: string;
    venue: string;
    city: string;
    starts_at: Date;
    ends_at: Date;
  }>("SELECT slug, title, description, venue, city, starts_at, ends_at FROM events WHERE slug = $1", [
    slug,
  ]);

  const ev = rows[0];
  if (!ev) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CampusPass//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${ev.slug}@campuspass.app`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(ev.starts_at)}`,
    `DTEND:${toIcsDate(ev.ends_at)}`,
    `SUMMARY:${escapeIcs(ev.title)}`,
    `DESCRIPTION:${escapeIcs(ev.description)}`,
    `LOCATION:${escapeIcs(`${ev.venue}, ${ev.city}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${ev.slug}.ics"`,
    },
  });
}
