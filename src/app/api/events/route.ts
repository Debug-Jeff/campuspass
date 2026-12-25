import { NextResponse } from "next/server";
import { ensureDbReady, getPool } from "@/lib/db";
import { getOrganizerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureDbReady();
  const db = getPool();
  const organizer = await getOrganizerSession();

  const { rows } = await db.query<{
    id: number;
    slug: string;
    title: string;
    tagline: string;
    description: string;
    category: string;
    host_org: string;
    venue: string;
    city: string;
    starts_at: Date;
    ends_at: Date;
    capacity: number;
    cover_image: string;
    confirmed_count: string;
    waitlisted_count: string;
    checked_in_count: string;
  }>(
    `SELECT e.*,
      COUNT(*) FILTER (WHERE r.status = 'CONFIRMED')::text AS confirmed_count,
      COUNT(*) FILTER (WHERE r.status = 'WAITLISTED')::text AS waitlisted_count,
      COUNT(*) FILTER (WHERE r.checked_in_at IS NOT NULL)::text AS checked_in_count
     FROM events e
     LEFT JOIN registrations r ON r.event_id = e.id
     GROUP BY e.id
     ORDER BY e.starts_at ASC`,
  );

  return NextResponse.json({
    organizer,
    events: rows.map((e) => ({
      id: e.id,
      slug: e.slug,
      title: e.title,
      tagline: e.tagline,
      description: e.description,
      category: e.category,
      hostOrg: e.host_org,
      venue: e.venue,
      city: e.city,
      startsAt: e.starts_at.toISOString(),
      endsAt: e.ends_at.toISOString(),
      capacity: e.capacity,
      coverImage: e.cover_image,
      confirmedCount: Number(e.confirmed_count),
      waitlistedCount: Number(e.waitlisted_count),
      checkedInCount: Number(e.checked_in_count),
    })),
  });
}

const ALLOWED_COVERS = [
  "/events/webgl-night.jpg",
  "/events/security-ctf.jpg",
  "/events/shipping-sprint.jpg",
  "/events/android-jam.jpg",
];

export async function POST(req: Request) {
  const organizer = await getOrganizerSession();
  if (!organizer) {
    return NextResponse.json({ error: "Sign in or create a host account to publish an event." }, { status: 401 });
  }

  await ensureDbReady();
  const body = (await req.json()) as {
    title?: string;
    tagline?: string;
    description?: string;
    category?: string;
    hostOrg?: string;
    venue?: string;
    city?: string;
    startsAt?: string;
    capacity?: number;
    coverImage?: string;
  };

  const title = (body.title ?? "").trim();
  const tagline = (body.tagline ?? "").trim();
  const description = (body.description ?? "").trim();
  const venue = (body.venue ?? "").trim();
  const city = (body.city ?? "Nairobi, KE").trim() || "Nairobi, KE";
  const capacity = Number(body.capacity ?? 40);
  const coverImage =
    body.coverImage && ALLOWED_COVERS.includes(body.coverImage)
      ? body.coverImage
      : ALLOWED_COVERS[0];

  if (title.length < 3 || !venue || !Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
    return NextResponse.json(
      { error: "Provide a valid title, venue, and capacity (1–500)." },
      { status: 400 },
    );
  }

  const startsAt = body.startsAt ? new Date(body.startsAt) : new Date(Date.now() + 7 * 86400000);
  const endsAt = new Date(startsAt.getTime() + 3 * 3600000);
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 5);

  const db = getPool();
  const inserted = await db.query<{ id: number; slug: string }>(
    `INSERT INTO events (slug, title, tagline, description, category, host_org, venue, city, starts_at, ends_at, capacity, cover_image, organizer_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING id, slug`,
    [
      slug,
      title,
      tagline || "Community tech session hosted on CampusPass",
      description || "Join fellow developers for hands-on sessions, live demos, and discussion.",
      body.category || "Workshop",
      body.hostOrg || organizer.org,
      venue,
      city,
      startsAt,
      endsAt,
      capacity,
      coverImage,
      organizer.id,
    ],
  );

  return NextResponse.json(inserted.rows[0], { status: 201 });
}
