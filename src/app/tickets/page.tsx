"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Calendar, Loader2, MapPin, Search, Ticket } from "lucide-react";

interface FoundTicket {
  ticketCode: string;
  fullName: string;
  status: string;
  checkedInAt: string | null;
  eventTitle: string;
  eventSlug: string;
  venue: string;
  city: string;
  startsAt: string;
  coverImage: string;
}

export default function MyTicketsPage() {
  const [email, setEmail] = useState("");
  const [tickets, setTickets] = useState<FoundTicket[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/tickets?email=${encodeURIComponent(email.trim())}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not look up passes.");
        return;
      }
      setTickets(json.tickets ?? []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to events
        </Link>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
              <Ticket className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-serif text-3xl text-stone-900">Find My Passes</h1>
              <p className="text-xs text-stone-500">
                Enter the email address you registered with to retrieve your QR passes.
              </p>
            </div>
          </div>

          <form onSubmit={handleLookup} className="mt-6 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.ac.ke"
                className="w-full rounded-full border border-stone-300 bg-stone-50/60 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-stone-900 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-stone-900 px-6 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Look up passes
            </button>
          </form>

          {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
        </div>

        {tickets && (
          <div className="space-y-3">
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
                No passes found for that email address yet.
              </div>
            ) : (
              tickets.map((t) => (
                <Link
                  key={t.ticketCode}
                  href={`/ticket/${t.ticketCode}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs transition hover:border-stone-300 hover:shadow-md"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={t.coverImage}
                      alt={t.eventTitle}
                      className="h-16 w-24 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-stone-500">
                        {t.ticketCode} · {t.checkedInAt ? "CHECKED IN" : t.status}
                      </p>
                      <h2 className="truncate font-serif text-xl text-stone-900">
                        {t.eventTitle}
                      </h2>
                      <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-stone-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(t.startsAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {t.venue}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-400" />
                </Link>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
