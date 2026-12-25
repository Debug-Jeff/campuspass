import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, ShieldCheck, Users } from "lucide-react";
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
      <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to all events
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
                  {ev.category}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    isFull
                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {isFull
                    ? `Room full · ${waitlistedCount} on waitlist`
                    : `${seatsLeft} of ${ev.capacity} seats available`}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900">
                {ev.title}
              </h1>
              <p className="mt-2 text-base text-stone-600">{ev.tagline}</p>

              <div className="mt-6 space-y-3 border-y border-stone-100 py-5 text-sm text-stone-600">
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 shrink-0 text-stone-400" />
                  <span>
                    {ev.starts_at.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    ·{" "}
                    {ev.starts_at.toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 shrink-0 text-stone-400" />
                  <span>
                    {ev.venue}, {ev.city}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 shrink-0 text-stone-400" />
                  <span>Hosted by {ev.host_org}</span>
                </div>
              </div>

              <div className="mt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  About this session
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-700">{ev.description}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-stone-900">
                  {isFull ? "Join the Waitlist" : "Reserve your seat"}
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  Instant scannable QR ticket issued via PostgreSQL row-locked capacity check.
                </p>
              </div>

              <RsvpForm slug={ev.slug} isFull={isFull} />

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-stone-50 p-3 text-[11px] text-stone-500">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  After RSVPing, copy your ticket code (e.g. <code className="font-mono">CP-XXXXXX</code>) and test door verification in the{" "}
                  <Link href="/organizer" className="font-medium text-stone-800 underline">
                    Organizer Console
                  </Link>
                  .
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
