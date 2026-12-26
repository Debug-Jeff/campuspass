"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpCircle,
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Plus,
  QrCode,
  Search,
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

const COVER_CHOICES = [
  { label: "Creative Coding", src: "/events/webgl-night.jpg" },
  { label: "Security Lab", src: "/events/security-ctf.jpg" },
  { label: "Builder Sprint", src: "/events/shipping-sprint.jpg" },
  { label: "Mobile Studio", src: "/events/android-jam.jpg" },
];

function OrganizerContent() {
  const searchParams = useSearchParams();
  const [organizer, setOrganizer] = useState<{ id: number; name: string; email: string; org: string } | null>(null);
  const [events, setEvents] = useState<OrgEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [roster, setRoster] = useState<RosterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState(searchParams.get("code") ?? "");
  const [rosterQuery, setRosterQuery] = useState("");
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Real auth form state
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authName, setAuthName] = useState("");
  const [authOrg, setAuthOrg] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  // Camera QR scanner state
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Create Event modal
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("Innovation Lab, Main Campus");
  const [capacity, setCapacity] = useState("40");
  const [category, setCategory] = useState("Workshop");
  const [coverImage, setCoverImage] = useState(COVER_CHOICES[0].src);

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

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: authMode,
          name: authName,
          organization: authOrg,
          email: authEmail,
          password: authPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Authentication failed.");
        return;
      }
      await load(selectedEventId);
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    await fetch("/api/auth", { method: "DELETE" });
    await load(selectedEventId);
    setBusy(false);
  };

  const handleCheckIn = useCallback(
    async (ticketCode: string) => {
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
    },
    [load, selectedEventId],
  );

  const startCameraScan = async () => {
    setStatusBanner(null);
    if (!("BarcodeDetector" in window)) {
      setStatusBanner({
        ok: false,
        text: "Camera QR scanning requires Chrome/Edge on Android or desktop with BarcodeDetector. You can still type or paste pass codes below.",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);
      setTimeout(async () => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        // @ts-expect-error BarcodeDetector browser API
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const raw = String(codes[0].rawValue).trim();
              stopCamera();
              setCodeInput(raw);
              await handleCheckIn(raw);
              return;
            }
          } catch {
            // continue scanning
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, 150);
    } catch {
      setStatusBanner({ ok: false, text: "Camera permission denied or unavailable." });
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
        description,
        venue,
        capacity: Number(capacity),
        category,
        coverImage,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setShowCreate(false);
      setTitle("");
      setTagline("");
      setDescription("");
      await load(json.id);
      setStatusBanner({ ok: true, text: `Published "${title}" — now live on the event directory.` });
    } else {
      setStatusBanner({ ok: false, text: json.error || "Could not publish event." });
    }
    setBusy(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading host console...
      </div>
    );
  }

  // Real Host Sign-In / Sign-Up Gate (so anyone can create an account & host real events)
  if (!organizer) {
    return (
      <div className="min-h-screen px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-md space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to events
          </Link>

          <div className="rounded-3xl border border-line surface p-7 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-btn text-btn-ink">
                <Ticket className="h-4 w-4" />
              </div>
              <div>
                <h1 className="font-semibold tracking-tight text-3xl leading-none text-ink">
                  {authMode === "register" ? "Create a Host Account" : "Organizer Sign In"}
                </h1>
                <p className="mt-1 text-xs text-muted">
                  Publish workshops, manage waitlists, and scan QR tickets at the door.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 rounded-full bg-fill p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError(null);
                }}
                className={`rounded-full py-1.5 transition ${
                  authMode === "register" ? "bg-btn text-btn-ink" : "text-muted"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError(null);
                }}
                className={`rounded-full py-1.5 transition ${
                  authMode === "login" ? "bg-btn text-btn-ink" : "text-muted"
                }`}
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
              {authError && (
                <div className="rounded-xl bg-bad/15 p-3 text-xs text-bad">{authError}</div>
              )}
              {authMode === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-soft">Your Name</label>
                    <input
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      required
                      placeholder="e.g. Amina Wanjiku"
                      className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-soft">
                      Club / Organization
                    </label>
                    <input
                      value={authOrg}
                      onChange={(e) => setAuthOrg(e.target.value)}
                      placeholder="e.g. Cyberene Tech Club"
                      className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-medium text-soft">Email</label>
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                  placeholder="host@club.org"
                  className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-soft">Password</label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-btn py-3 text-xs font-semibold text-btn-ink transition hover:bg-btn-hover disabled:opacity-60"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {authMode === "register" ? "Create Host Account" : "Sign In to Console"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const activeEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const filteredRoster = roster.filter((r) => {
    const q = rosterQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.ticketCode.toLowerCase().includes(q) ||
      r.organization.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-medium text-soft hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Events
            </Link>
            <span className="text-muted">|</span>
            <span className="font-medium text-ink">{organizer.name}</span>
            <span className="hidden text-muted sm:inline">· {organizer.org}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-btn px-3.5 py-1.5 text-xs font-medium text-btn-ink hover:bg-btn-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Publish Event
            </button>
            <button
              onClick={handleSignOut}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-muted hover:bg-fill hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-8 sm:px-6">
        <div>
          <h1 className="font-semibold tracking-tight text-3xl text-ink sm:text-4xl">Host &amp; Check-In Desk</h1>
          <p className="mt-1 text-sm text-muted">
            Scan QR codes at the door, verify pass codes, manage waitlists, and publish new events.
          </p>
        </div>

        {statusBanner && (
          <div
            className={`surface rounded-2xl border px-4 py-3 text-sm font-medium ${
              statusBanner.ok
                ? "border-ok/40 text-ok"
                : "border-bad/40 text-bad"
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {events.map((ev) => (
            <button
              key={ev.id}
              onClick={() => load(ev.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                ev.id === activeEvent?.id
                  ? "border-btn bg-btn text-btn-ink"
                  : "border-line bg-field text-soft hover:border-muted"
              }`}
            >
              {ev.title} ({ev.confirmedCount}/{ev.capacity})
            </button>
          ))}
        </div>

        {!activeEvent && (
          <div className="surface rounded-2xl border border-line p-8 text-center">
            <p className="text-lg font-semibold">You have no events yet</p>
            <p className="mt-1 text-sm text-muted">
              Publish one to get its attendee list and check-in desk here.
            </p>
          </div>
        )}

        {activeEvent && (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-line surface p-5 shadow-xs lg:col-span-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <QrCode className="h-4 w-4 text-ok" />
                    Door Ticket Verification
                  </div>
                  <button
                    type="button"
                    onClick={scanning ? stopCamera : startCameraScan}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:bg-fill"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {scanning ? "Stop Camera" : "Scan QR"}
                  </button>
                </div>

                {scanning && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-line bg-black">
                    <video ref={videoRef} className="h-48 w-full object-cover" muted playsInline />
                  </div>
                )}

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
                    className="flex-1 rounded-xl border border-line px-3.5 py-2 text-sm uppercase outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-btn px-4 py-2 text-xs font-semibold text-btn-ink hover:bg-btn-hover disabled:opacity-50"
                  >
                    Check In
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-3 gap-3 lg:col-span-6">
                <div className="rounded-2xl border border-line surface p-4 shadow-xs">
                  <p className="text-[10px] text-muted">
                    Confirmed
                  </p>
                  <p className="mt-2 text-2xl font-bold text-ink">
                    {activeEvent.confirmedCount}
                    <span className="text-sm font-normal text-muted">/{activeEvent.capacity}</span>
                  </p>
                </div>
                <div className="rounded-2xl border border-line surface p-4 shadow-xs">
                  <p className="text-[10px] text-muted">
                    Checked In
                  </p>
                  <p className="mt-2 text-2xl font-bold text-ok">
                    {activeEvent.checkedInCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-line surface p-4 shadow-xs">
                  <p className="text-[10px] text-muted">
                    Waitlist
                  </p>
                  <p className="mt-2 text-2xl font-bold text-warn">
                    {activeEvent.waitlistedCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-line surface shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <h2 className="text-sm font-semibold text-ink">
                  Attendee Roster ({filteredRoster.length})
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    value={rosterQuery}
                    onChange={(e) => setRosterQuery(e.target.value)}
                    placeholder="Filter by name or pass code..."
                    className="w-full rounded-full border border-line bg-field py-1.5 pl-8 pr-3 text-xs placeholder:text-muted outline-none focus:border-btn"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-fill text-[11px] text-muted">
                    <tr>
                      <th className="px-5 py-3">Attendee</th>
                      <th className="px-5 py-3">Pass Code</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredRoster.map((r) => (
                      <tr key={r.id} className="hover:bg-fill">
                        <td className="px-5 py-3">
                          <p className="font-medium text-ink">{r.fullName}</p>
                          <p className="text-xs text-muted">
                            {r.role}
                            {r.organization ? ` · ${r.organization}` : ""}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <Link
                            href={`/ticket/${r.ticketCode}`}
                            className="inline-flex items-center gap-1 text-soft underline decoration-muted underline-offset-2 hover:text-ink"
                          >
                            <Ticket className="h-3 w-3" />
                            {r.ticketCode}
                          </Link>
                        </td>
                        <td className="px-5 py-3">
                          {r.checkedInAt ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2.5 py-0.5 text-xs font-medium text-ok">
                              <CheckCircle2 className="h-3 w-3" />
                              Checked in
                            </span>
                          ) : r.status === "CONFIRMED" ? (
                            <span className="rounded-full bg-fill px-2.5 py-0.5 text-xs font-medium text-soft">
                              Confirmed
                            </span>
                          ) : (
                            <span className="rounded-full bg-warn/15 px-2.5 py-0.5 text-xs font-medium text-warn">
                              Waitlisted
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {r.checkedInAt ? (
                            <span className="text-xs text-muted">Verified</span>
                          ) : r.status === "WAITLISTED" ? (
                            <button
                              disabled={busy}
                              onClick={() => handlePromote(r.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-warn/40 bg-warn/15 px-3 py-1 text-xs font-medium text-warn hover:bg-warn/15 disabled:opacity-40"
                            >
                              <ArrowUpCircle className="h-3.5 w-3.5" />
                              Promote
                            </button>
                          ) : (
                            <button
                              disabled={busy}
                              onClick={() => handleCheckIn(r.ticketCode)}
                              className="rounded-full border border-line bg-field px-3 py-1 text-xs font-medium text-ink hover:bg-fill disabled:opacity-40"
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

      {/* Publish New Event Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold tracking-tight text-2xl text-ink">Publish New Event</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-full p-1 text-muted hover:bg-fill"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-soft">Cover Photography</label>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {COVER_CHOICES.map((c) => (
                    <button
                      key={c.src}
                      type="button"
                      onClick={() => setCoverImage(c.src)}
                      className={`overflow-hidden rounded-xl border-2 transition ${
                        coverImage === c.src ? "border-btn" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.src} alt={c.label} className="aspect-[16/10] w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-soft">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="e.g. Rust & Systems Night"
                  className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-soft">Tagline</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short one-line pitch"
                  className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-soft">Details</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="What attendees should bring or expect..."
                  className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-soft">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                  >
                    <option>Workshop</option>
                    <option>Hackathon</option>
                    <option>Study Jam</option>
                    <option>Meetup</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-soft">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-soft">Venue</label>
                <input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-btn bg-field text-ink placeholder:text-muted"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-full border border-line px-4 py-2 text-xs font-medium text-soft"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-btn px-5 py-2 text-xs font-semibold text-btn-ink disabled:opacity-60"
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
        <div className="flex min-h-screen items-center justify-center text-sm text-muted">
          Loading host console...
        </div>
      }
    >
      <OrganizerContent />
    </Suspense>
  );
}
