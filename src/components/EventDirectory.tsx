"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
  Users,
  Loader2,
} from "lucide-react";

interface EventItem {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  hostOrg: string;
  venue: string;
  city: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  accent: string;
  confirmedCount: number;
  waitlistedCount: number;
  checkedInCount: number;
}

const ACCENT_MAP: Record<string, string> = {
  emerald: "from-emerald-900 via-emerald-800 to-teal-900",
  amber: "from-amber-900 via-orange-900 to-stone-900",
  stone: "from-stone-900 via-zinc-800 to-stone-900",
  teal: "from-teal-900 via-cyan-900 to-slate-900",
};

export default function EventDirectory() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("All");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/events", { cache: "no-store" });
      const data = await res.json();
      setEvents(data.events ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = ["All", ...Array.from(new Set(events.map((e) => e.category)))];
  const visible =
    category === "All" ? events : events.filter((e) => e.category === category);

  return (
    <div className="min-h-screen pb-16">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf8f4]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-amber-300">
              <Ticket className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-stone-900">
                CampusPass
              </span>
              <span className="ml-2 hidden rounded-full bg-stone-200/70 px-2 py-0.5 text-[10px] font-medium text-stone-600 sm:inline">
                Nairobi Tech Clubs
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              href="/organizer"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-800 transition hover:bg-stone-100"
            >
              <QrCode className="h-3.5 w-3.5" />
              Organizer Check-In
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        {/* Hero */}
        <section className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs sm:p-10">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Live RSVP · Transactional Capacity · Scannable QR Passes
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              Campus tech workshops, hackathons &amp; instant QR passes.
            </h1>
            <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
              Pick an upcoming session below to claim a confirmed seat (or automatic waitlist spot)
              and receive a real scannable QR ticket pass. Switch to the{" "}
              <Link href="/organizer" className="font-medium text-stone-900 underline underline-offset-4">
                Organizer Check-In Console
              </Link>{" "}
              to test door verification and waitlist promotion.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  category === cat
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 hover:text-stone-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Event Grid */}
        <section className="mt-8">
          {loading ? (
            <div className="flex justify-center py-20 text-sm text-stone-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading upcoming campus events...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {visible.map((ev) => {
                const seatsLeft = Math.max(0, ev.capacity - ev.confirmedCount);
                const isFull = seatsLeft === 0;
                const fillPct = Math.min(100, Math.round((ev.confirmedCount / ev.capacity) * 100));
                const grad = ACCENT_MAP[ev.accent] ?? ACCENT_MAP.emerald;
                const startDate = new Date(ev.startsAt);

                return (
                  <Link
                    key={ev.id}
                    href={`/events/${ev.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md"
                  >
                    <div className={`relative bg-gradient-to-br ${grad} p-5 text-white`}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium backdrop-blur">
                          {ev.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                            isFull
                              ? "bg-amber-400/20 text-amber-200 border border-amber-300/30"
                              : "bg-emerald-400/20 text-emerald-100 border border-emerald-300/30"
                          }`}
                        >
                          {isFull
                            ? `Waitlist (${ev.waitlistedCount})`
                            : `${seatsLeft} seats left`}
                        </span>
                      </div>
                      <h2 className="mt-4 text-xl font-bold tracking-tight">{ev.title}</h2>
                      <p className="mt-1 text-xs text-white/80">{ev.hostOrg}</p>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-sm text-stone-600">{ev.tagline}</p>

                        <div className="mt-4 space-y-1.5 text-xs text-stone-500">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                            <span>
                              {startDate.toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}{" "}
                              ·{" "}
                              {startDate.toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                            <span className="truncate">
                              {ev.venue} · {ev.city}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-stone-100 pt-4">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 text-stone-600">
                            <Users className="h-3.5 w-3.5 text-stone-400" />
                            {ev.confirmedCount} / {ev.capacity} confirmed
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-stone-900 group-hover:translate-x-0.5 transition">
                            {isFull ? "Join Waitlist" : "Claim QR Pass"}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                          <div
                            className={`h-full rounded-full ${isFull ? "bg-amber-500" : "bg-emerald-600"}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
