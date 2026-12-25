"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpCircle,
  CheckCircle2,
  Eye,
  Loader2,
  LogOut,
  Plus,
  QrCode,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";

interface OrgEvent {
  id: number;
  slug: string;
  title: string;
  capacity: number;
  startsAt: string;
  confirmedCount: number;
  waitlistedCount: number;
  checkedInCount: number;
}

interface RosterItem {
  id: number;
  fullName: string;
  email: string;
  organization: string;
  role: string;
  status: "CONFIRMED" | "WAITLISTED" | "CANCELLED";
  ticketCode: string;
  checkedInAt: string | null;
}

function OrganizerContent() {
  const searchParams = useSearchParams();
  const [organizer, setOrganizer] = useState<{ name: string; org: string } | null>(null);
  const [events, setEvents] = useState<OrgEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [roster, setRoster] = useState<RosterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState(searchParams.get("code") ?? "");
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [venue, setVenue] = useState("Innovation Lab, Main Campus");
  const [capacity, setCapacity] = useState("40");
  const [category, setCategory] = useState("Workshop");

  const load = useCallback(async (evId?: number | null) => {
    const q = evId ? `?eventId=${evId}` : "";
    const res = await fetch(`/api/organizer/checkin${q}`, { cache: "no-store" });
    const data = await res.json();
    setOrganizer(data.organizer);
    setEvents(data.events ?? []);
    setSelectedEventId(data.selectedEventId ?? null);
    setRoster(data.roster ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signInDemo = async () => {
    setBusy(true);
    await fetch("/api/auth/demo", { method: "POST" });
    await load(selectedEventId);
    setBusy(false);
    setStatusBanner({ ok: true, text: "Signed in as Club Organizer — check-in & event tools unlocked." });
  };

  const signOutDemo = async () => {
    setBusy(true);
    await fetch("/api/auth/demo", { method: "DELETE" });
    await load(selectedEventId);
    setBusy(false);
    setStatusBanner({ ok: true, text: "Switched back to read-only attendance preview." });
  };

  const handleCheckIn = async (ticketCode: string) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/organizer/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "checkin", ticketCode }),
      });
      const json = await res.json();
      setStatusBanner({ ok: res.ok, text: json.message || json.error });
      if (res.ok) {
        setCodeInput("");
        await load(selectedEventId);
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePromote = async (registrationId: number) => {
    setBusy(true);
    const res = await fetch("/api/organizer/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "promote", registrationId }),
    });
    const json = await res.json();
    setStatusBanner({ ok: res.ok, text: json.message || json.error });
    if (res.ok) await load(selectedEventId);
    setBusy(false);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        tagline,
        venue,
        capacity: Number(capacity),
        category,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setShowCreate(false);
      setTitle("");
      setTagline("");
      await load(json.id);
      setStatusBanner({ ok: true, text: `Published new event "${title}".` });
    } else {
      setStatusBanner({ ok: false, text: json.error || "Could not create event." });
    }
    setBusy(false);
  };

  const activeEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const isAuth = Boolean(organizer);

  return (
    <div className="min-h-screen pb-16">
      {/* Top Preview / Auth Bar */}
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Events
            </Link>
            <span className="text-stone-300">|</span>
            {isAuth ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                {organizer?.name} ({organizer?.org})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                <Eye className="h-3.5 w-3.5" />
                Read-only organizer preview
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isAuth ? (
              <>
                <button
                  onClick={() => setShowCreate(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Event
                </button>
                <button
                  onClick={signOutDemo}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Guest view
                </button>
              </>
            ) : (
              <button
                onClick={signInDemo}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Demo as Club Organizer (1-click)
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Organizer Check-In Console
            </h1>
            <p className="text-sm text-stone-500">
              Verify QR ticket codes at the door, track live room capacity, and promote waitlisted students.
            </p>
          </div>
        </div>

        {statusBanner && (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
              statusBanner.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        {/* Event Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {events.map((ev) => (
            <button
              key={ev.id}
              onClick={() => load(ev.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                ev.id === activeEvent?.id
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
              }`}
            >
              {ev.title} ({ev.confirmedCount}/{ev.capacity})
            </button>
          ))}
        </div>

        {loading || !activeEvent ? (
          <div className="flex justify-center py-16 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading roster...
          </div>
        ) : (
          <>
            {/* Door Scanner + Stats */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <QrCode className="h-4 w-4 text-emerald-600" />
                  Door Ticket Verification
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  Enter or scan a <code className="font-mono">CP-XXXXXX</code> ticket code to check an attendee in.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheckIn(codeInput);
                  }}
                  className="mt-4 flex gap-2"
                >
                  <input
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="CP-01000"
                    className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm uppercase outline-none focus:border-stone-900"
                  />
                  <button
                    type="submit"
                    disabled={busy || !isAuth}
                    title={isAuth ? "Verify & Check In" : "Sign in as Organizer first"}
                    className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    Check In
                  </button>
                </form>
                {!isAuth && (
                  <p className="mt-2 text-[11px] text-amber-700">
                    Browsing read-only — click &ldquo;Demo as Club Organizer&rdquo; above to check in passes.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 lg:col-span-6">
                <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                    Confirmed
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-stone-900">
                    {activeEvent.confirmedCount}
                    <span className="text-sm font-normal text-stone-400">/{activeEvent.capacity}</span>
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                    Checked In
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
                    {activeEvent.checkedInCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                    Waitlist
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-amber-700">
                    {activeEvent.waitlistedCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Attendee Roster */}
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
              <div className="border-b border-stone-100 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-stone-900">
                  Live Attendee Roster ({roster.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-[11px] uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-5 py-3">Attendee</th>
                      <th className="px-5 py-3">Pass Code</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {roster.map((r) => (
                      <tr key={r.id} className="hover:bg-stone-50/70">
                        <td className="px-5 py-3">
                          <p className="font-medium text-stone-900">{r.fullName}</p>
                          <p className="text-xs text-stone-500">
                            {r.role}
                            {r.organization ? ` · ${r.organization}` : ""}
                          </p>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          <Link
                            href={`/ticket/${r.ticketCode}`}
                            className="inline-flex items-center gap-1 text-stone-700 underline decoration-stone-300 underline-offset-2 hover:text-stone-900"
                          >
                            <Ticket className="h-3 w-3" />
                            {r.ticketCode}
                          </Link>
                        </td>
                        <td className="px-5 py-3">
                          {r.checkedInAt ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              Checked in
                            </span>
                          ) : r.status === "CONFIRMED" ? (
                            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                              Confirmed
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                              Waitlisted
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {r.checkedInAt ? (
                            <span className="text-xs text-stone-400">Verified</span>
                          ) : r.status === "WAITLISTED" ? (
                            <button
                              disabled={!isAuth || busy}
                              onClick={() => handlePromote(r.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-40"
                            >
                              <ArrowUpCircle className="h-3.5 w-3.5" />
                              Promote
                            </button>
                          ) : (
                            <button
                              disabled={!isAuth || busy}
                              onClick={() => handleCheckIn(r.ticketCode)}
                              className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-40"
                            >
                              Check In
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Create Event Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Publish New Campus Event</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-stone-700">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="e.g. Rust & Systems Night"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Tagline</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short one-line pitch"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
                  >
                    <option>Workshop</option>
                    <option>Hackathon</option>
                    <option>Study Jam</option>
                    <option>Meetup</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Venue</label>
                <input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-full border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-stone-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-60"
                >
                  Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrganizerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-stone-500">
          Loading organizer console...
        </div>
      }
    >
      <OrganizerContent />
    </Suspense>
  );
}
