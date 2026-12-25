import { Pool } from "pg";

let pool: Pool | null = null;
let initPromise: Promise<void> | null = null;

export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured");
    }
    const useSsl =
      connectionString.includes("neon.tech") ||
      connectionString.includes("sslmode=require") ||
      process.env.NODE_ENV === "production";
    pool = new Pool({
      connectionString,
      max: 5,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }
  return pool;
}

const SEED_EVENTS = [
  {
    slug: "nairobi-webgl-night",
    title: "Nairobi WebGL & Creative Coding Night",
    tagline: "Hands-on shaders, Three.js scenes, and live browser demos.",
    description:
      "An evening workshop and lightning-demo night for student developers and creative technologists. Bring a laptop for the 60-minute GLSL lighting lab, followed by 5-minute community demos and pizza.",
    category: "Workshop",
    hostOrg: "Cyberene Tech Club · ANU",
    venue: "Innovation Lab, Ongata Rongai Campus",
    city: "Nairobi, KE",
    daysFromNow: 5,
    durationHours: 3,
    capacity: 60,
    accent: "emerald",
    seedConfirmed: 42,
    seedWaitlisted: 0,
  },
  {
    slug: "campus-security-ctf-2026",
    title: "Kenya Campus Security & CTF Bootcamp",
    tagline: "Network recon, web exploitation, and defensive hardening labs.",
    description:
      "Capture-the-flag qualifier prep covering packet inspection, Linux privilege boundaries, JWT & OAuth pitfalls, and live blue-team incident response. Currently at full room capacity — join the waitlist to be auto-promoted when seats open.",
    category: "Hackathon",
    hostOrg: "Cyberene Tech Club · Security Track",
    venue: "Auditorium B, Africa Nazarene University",
    city: "Nairobi, KE",
    daysFromNow: 9,
    durationHours: 6,
    capacity: 24,
    accent: "amber",
    seedConfirmed: 24,
    seedWaitlisted: 4,
  },
  {
    slug: "zero-to-prod-sprint",
    title: "Full-Stack Shipping Sprint: Zero to Production",
    tagline: "Build, wire Postgres, and ship a real URL in one Saturday.",
    description:
      "Skip localhost-only class projects. Over five focused hours we take a Next.js + PostgreSQL app from schema design to automated deployments, error telemetry, and clean portfolio case studies.",
    category: "Hackathon",
    hostOrg: "Nairobi Builders Collective",
    venue: "iHub Kilimani · Senteu Plaza",
    city: "Nairobi, KE",
    daysFromNow: 14,
    durationHours: 5,
    capacity: 45,
    accent: "stone",
    seedConfirmed: 31,
    seedWaitlisted: 0,
  },
  {
    slug: "kotlin-compose-study-jam",
    title: "Android & Jetpack Compose Study Jam",
    tagline: "Offline-first Room databases, Material 3 UI, and BLE APIs.",
    description:
      "Practical Android engineering session exploring unidirectional UI state, encrypted local storage with SQLCipher, and clean multi-screen navigation in Jetpack Compose.",
    category: "Study Jam",
    hostOrg: "GDG Campus Nairobi",
    venue: "Computer Lab 3, Main Campus",
    city: "Nairobi, KE",
    daysFromNow: 21,
    durationHours: 3,
    capacity: 35,
    accent: "teal",
    seedConfirmed: 19,
    seedWaitlisted: 0,
  },
];

const SAMPLE_ATTENDEES = [
  ["Amina Wanjiku", "Africa Nazarene University", "CS Year 4"],
  ["Brian Ochieng", "Strathmore University", "Backend Dev"],
  ["Faith Muthoni", "JKUAT", "UI/UX Designer"],
  ["Kevin Kamau", "University of Nairobi", "Security Track"],
  ["Mercy Njeri", "ANU Cyberene Club", "Android Dev"],
  ["David Kiprop", "Riara University", "Full-Stack"],
  ["Esther Akinyi", "Kenyatta University", "Data Science"],
  ["Samuel Mwangi", "Moringa Alumni", "Frontend Dev"],
  ["Grace Chebet", "Africa Nazarene University", "CS Year 3"],
  ["Dennis Otieno", "Nairobi Builders", "Systems Eng"],
];

export async function ensureDbReady(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = getPool();
      await db.query(`
        CREATE TABLE IF NOT EXISTS events (
          id SERIAL PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          title TEXT NOT NULL,
          tagline TEXT NOT NULL,
          description TEXT NOT NULL,
          category TEXT NOT NULL,
          host_org TEXT NOT NULL,
          venue TEXT NOT NULL,
          city TEXT NOT NULL DEFAULT 'Nairobi, KE',
          starts_at TIMESTAMPTZ NOT NULL,
          ends_at TIMESTAMPTZ NOT NULL,
          capacity INTEGER NOT NULL CHECK (capacity > 0),
          accent TEXT NOT NULL DEFAULT 'emerald',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS registrations (
          id SERIAL PRIMARY KEY,
          event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL,
          organization TEXT NOT NULL DEFAULT '',
          role TEXT NOT NULL DEFAULT 'Student',
          status TEXT NOT NULL CHECK (status IN ('CONFIRMED', 'WAITLISTED', 'CANCELLED')),
          ticket_code TEXT UNIQUE NOT NULL,
          checked_in_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (event_id, email)
        );

        CREATE INDEX IF NOT EXISTS idx_registrations_event
          ON registrations (event_id, status, created_at);
      `);

      const { rows } = await db.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM events",
      );
      if (Number(rows[0]?.count ?? 0) === 0) {
        const now = Date.now();
        for (let eIdx = 0; eIdx < SEED_EVENTS.length; eIdx++) {
          const ev = SEED_EVENTS[eIdx];
          const startsAt = new Date(now + ev.daysFromNow * 86400000);
          startsAt.setUTCHours(14, 0, 0, 0);
          const endsAt = new Date(startsAt.getTime() + ev.durationHours * 3600000);

          const inserted = await db.query<{ id: number }>(
            `INSERT INTO events (slug, title, tagline, description, category, host_org, venue, city, starts_at, ends_at, capacity, accent)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
             ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
             RETURNING id`,
            [
              ev.slug,
              ev.title,
              ev.tagline,
              ev.description,
              ev.category,
              ev.hostOrg,
              ev.venue,
              ev.city,
              startsAt,
              endsAt,
              ev.capacity,
              ev.accent,
            ],
          );
          const eventId = inserted.rows[0].id;

          const totalSeed = ev.seedConfirmed + ev.seedWaitlisted;
          const values: string[] = [];
          const params: unknown[] = [];
          let p = 1;

          for (let i = 0; i < totalSeed; i++) {
            const base = SAMPLE_ATTENDEES[i % SAMPLE_ATTENDEES.length];
            const suffix = i >= SAMPLE_ATTENDEES.length ? ` ${Math.floor(i / SAMPLE_ATTENDEES.length) + 1}` : "";
            const fullName = `${base[0]}${suffix}`;
            const email = `${base[0].toLowerCase().replace(/[^a-z]+/g, ".")}${i + 1}@campus.demo`;
            const status = i < ev.seedConfirmed ? "CONFIRMED" : "WAITLISTED";
            const code = `CP-${String(eventId).padStart(2, "0")}${String(1000 + eIdx * 100 + i).slice(-4)}`;
            const checkedIn = eIdx === 0 && i < 6 ? new Date(now - (i + 1) * 900000) : null;

            values.push(`($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`);
            params.push(eventId, fullName, email, base[1], base[2], status, code, checkedIn);
          }

          if (values.length > 0) {
            await db.query(
              `INSERT INTO registrations (event_id, full_name, email, organization, role, status, ticket_code, checked_in_at)
               VALUES ${values.join(", ")}
               ON CONFLICT DO NOTHING`,
              params,
            );
          }
        }
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}
