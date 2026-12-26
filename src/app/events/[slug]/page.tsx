import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CalendarPlus, MapPin, Users } from "lucide-react";
import { TIME_ZONE } from "@/lib/time";
import { ensureDbReady, getPool } from "@/lib/db";
import RsvpForm from "@/components/RsvpForm";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await ensureDbReady();
  const db = getPool();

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
  }>(
    `SELECT e.*,
      COUNT(*) FILTER (WHERE r.status = 'CONFIRMED')::text AS confirmed_count,
      COUNT(*) FILTER (WHERE r.status = 'WAITLISTED')::text AS waitlisted_count
     FROM events e
     LEFT JOIN registrations r ON r.event_id = e.id
     WHERE e.slug = $1
     GROUP BY e.id`,
    [slug],
  );

  const ev = rows[0];
  if (!ev) notFound();

  const confirmedCount = Number(ev.confirmed_count);
  const waitlistedCount = Number(ev.waitlisted_count);
  const seatsLeft = Math.max(0, ev.capacity - confirmedCount);
  const isFull = seatsLeft === 0;

  return (
    <div className="min-h-screen pb-16">
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All events
          </Link>
          <a
            href={`/api/events/${ev.slug}/ics`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-field px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-fill"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Add to Calendar (.ics)
          </a>
        </div>

        {/* Cover Hero */}
        <div className="relative mt-5 aspect-[21/9] w-full overflow-hidden rounded-3xl border border-line bg-btn">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ev.cover_image}
            alt={ev.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <span className="rounded-full bg-field/20 px-3 py-1 text-[11px] font-medium backdrop-blur">
                {ev.category} · {ev.host_org}
              </span>
              <h1 className="mt-2 font-semibold tracking-tight text-3xl leading-tight sm:text-5xl">
                {ev.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-3xl border border-line surface p-6 shadow-xs sm:p-8">
              <p className="text-base leading-relaxed text-soft">{ev.tagline}</p>

              <div className="mt-6 space-y-3 border-y border-line py-5 text-sm text-soft">
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 shrink-0 text-muted" />
                  <span>
                    {ev.starts_at.toLocaleDateString("en-US", {
                      timeZone: TIME_ZONE,
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    ·{" "}
                    {ev.starts_at.toLocaleTimeString("en-US", {
                      timeZone: TIME_ZONE,
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 shrink-0 text-muted" />
                  <span>
                    {ev.venue}, {ev.city}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 shrink-0 text-muted" />
                  <span>
                    {confirmedCount} / {ev.capacity} confirmed
                    {isFull ? ` · ${waitlistedCount} on waitlist` : ` · ${seatsLeft} seats open`}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <h2 className="text-[11px] font-semibold text-muted">
                  About this session
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-soft">{ev.description}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-3xl border border-line surface p-6 shadow-xs">
              <div className="mb-4">
                <h2 className="font-semibold tracking-tight text-2xl text-ink">
                  {isFull ? "Join the Waitlist" : "Reserve your seat"}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Free registration · instant digital QR pass delivered immediately.
                </p>
              </div>

              <RsvpForm slug={ev.slug} isFull={isFull} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
