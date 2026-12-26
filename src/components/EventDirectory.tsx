"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  MapPin,
  Plus,
  Search,
  Ticket,
  Users,
  Loader2,
} from "lucide-react";
import { TIME_ZONE } from "@/lib/time";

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
  coverImage: string;
  confirmedCount: number;
  waitlistedCount: number;
  checkedInCount: number;
}

export default function EventDirectory() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");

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
  const filtered = events.filter((e) => {
    const matchCat = category === "All" || e.category === category;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.hostOrg.toLowerCase().includes(q) ||
      e.venue.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const featured = category === "All" && !query.trim() ? filtered[0] : null;
  const gridEvents = featured ? filtered.slice(1) : filtered;

  return (
    <div className="min-h-screen pb-20">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-btn text-btn-ink">
              <Ticket className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-ink">
              CampusPass
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/tickets"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-soft transition hover:bg-fill hover:text-ink"
            >
              My Passes
            </Link>
            <Link
              href="/organizer"
              className="inline-flex items-center gap-1.5 rounded-full bg-btn px-3.5 py-1.5 text-xs font-medium text-btn-ink transition hover:bg-btn-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Host Event
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        {/* Editorial Intro + Search/Filter */}
        <div className="flex flex-col gap-6 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] text-muted">
              Nairobi · Tech Clubs &amp; Builders
            </p>
            <h1 className="mt-2 font-semibold tracking-tight text-4xl leading-[1.12] text-ink sm:text-[2.6rem]">
              Upcoming workshops, hackathons &amp; study jams.
            </h1>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events, clubs, venues..."
              className="w-full rounded-full border border-line bg-field py-2.5 pl-10 pr-4 text-xs text-ink outline-none transition placeholder:text-muted focus:border-btn"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-y border-line py-3.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                category === cat
                  ? "bg-btn text-btn-ink"
                  : "bg-transparent text-soft hover:bg-fill hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-24 text-sm text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading events...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-semibold tracking-tight text-2xl text-ink">No matching sessions found.</p>
            <p className="mt-1 text-xs text-muted">Try clearing your search or category filter.</p>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {/* Featured Spotlight Event */}
            {featured && (() => {
              const seatsLeft = Math.max(0, featured.capacity - featured.confirmedCount);
              const isFull = seatsLeft === 0;
              const fillPct = Math.min(100, Math.round((featured.confirmedCount / featured.capacity) * 100));
              const d = new Date(featured.startsAt);
              const month = d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, month: "short" }).toUpperCase();
              const dayNum = d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, day: "numeric" });

              return (
                <Link
                  href={`/events/${featured.slug}`}
                  className="group grid grid-cols-1 overflow-hidden rounded-3xl border border-line surface shadow-xs transition hover:border-muted hover:shadow-md lg:grid-cols-12"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-black lg:col-span-7 lg:aspect-auto lg:min-h-[360px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featured.coverImage}
                      alt={featured.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                    <div className="absolute left-5 top-5 flex flex-col items-center rounded-2xl on-page px-3.5 py-2 text-center shadow-md backdrop-blur">
                      <span className="text-[10px] font-semibold text-muted">
                        {month}
                      </span>
                      <span className="font-semibold tracking-tight text-2xl leading-none text-ink">
                        {dayNum}
                      </span>
                    </div>
                    <span className="absolute bottom-5 left-5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
                      Featured · {featured.category}
                    </span>
                  </div>

                  <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                    <div>
                      <p className="text-[11px] text-muted">
                        {featured.hostOrg}
                      </p>
                      <h2 className="mt-2 font-semibold tracking-tight text-3xl leading-[1.12] text-ink sm:text-4xl">
                        {featured.title}
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-soft">
                        {featured.tagline}
                      </p>

                      <div className="mt-6 space-y-2 text-xs text-soft">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="h-4 w-4 shrink-0 text-muted" />
                          <span>
                            {d.toLocaleDateString("en-US", {
                              timeZone: TIME_ZONE,
                              weekday: "long",
                              month: "long",
                              day: "numeric",
                            })}{" "}
                            ·{" "}
                            {d.toLocaleTimeString("en-US", {
                              timeZone: TIME_ZONE,
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 shrink-0 text-muted" />
                          <span>
                            {featured.venue}, {featured.city}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 border-t border-line pt-5">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-soft">
                          <Users className="h-3.5 w-3.5 text-muted" />
                          {featured.confirmedCount} / {featured.capacity} attending
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isFull ? "text-warn" : "text-ok"
                          }`}
                        >
                          {isFull ? `Waitlist (${featured.waitlistedCount})` : `${seatsLeft} seats left`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-fill">
                        <div
                          className={`h-full rounded-full ${isFull ? "bg-warn" : "bg-btn"}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>

                      <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-btn px-5 py-2.5 text-xs font-semibold text-btn-ink transition group-hover:bg-btn-hover">
                        {isFull ? "Join Waitlist" : "Reserve a Seat"}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })()}

            {/* Remaining Events Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {gridEvents.map((ev) => {
                const seatsLeft = Math.max(0, ev.capacity - ev.confirmedCount);
                const isFull = seatsLeft === 0;
                const d = new Date(ev.startsAt);
                const month = d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, month: "short" }).toUpperCase();
                const dayNum = d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, day: "numeric" });

                return (
                  <Link
                    key={ev.id}
                    href={`/events/${ev.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-line surface shadow-xs transition hover:-translate-y-0.5 hover:border-muted hover:shadow-md"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-btn">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ev.coverImage}
                        alt={ev.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                      <div className="absolute left-3.5 top-3.5 flex flex-col items-center rounded-xl on-page px-2.5 py-1.5 text-center shadow-sm">
                        <span className="text-[9px] font-semibold text-muted">
                          {month}
                        </span>
                        <span className="font-semibold tracking-tight text-xl leading-none text-ink">
                          {dayNum}
                        </span>
                      </div>
                      <span
                        className={`absolute right-3.5 top-3.5 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur ${
                          isFull
                            ? "bg-black/75 text-warn"
                            : "bg-black/75 text-ok"
                        }`}
                      >
                        {isFull ? `Waitlist (${ev.waitlistedCount})` : `${seatsLeft} left`}
                      </span>
                      <span className="absolute bottom-3 left-3.5 text-[11px] font-medium text-white/90">
                        {ev.category} · {ev.hostOrg}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h3 className="font-semibold tracking-tight text-xl leading-snug text-ink group-hover:text-ink">
                          {ev.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-soft">
                          {ev.tagline}
                        </p>
                      </div>

                      <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-muted">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-muted">
                            {ev.confirmedCount}/{ev.capacity} confirmed
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-ink">
                            {isFull ? "Join Waitlist" : "RSVP"}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
