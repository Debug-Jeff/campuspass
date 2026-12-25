import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, QrCode, User } from "lucide-react";
import { ensureDbReady, getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TicketPassPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  await ensureDbReady();
  const db = getPool();

  const { rows } = await db.query<{
    id: number;
    full_name: string;
    organization: string;
    role: string;
    status: "CONFIRMED" | "WAITLISTED" | "CANCELLED";
    ticket_code: string;
    checked_in_at: Date | null;
    event_title: string;
    event_slug: string;
    host_org: string;
    venue: string;
    city: string;
    starts_at: Date;
  }>(
    `SELECT r.id, r.full_name, r.organization, r.role, r.status, r.ticket_code, r.checked_in_at,
            e.title AS event_title, e.slug AS event_slug, e.host_org, e.venue, e.city, e.starts_at
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE UPPER(r.ticket_code) = UPPER($1)`,
    [code],
  );

  const ticket = rows[0];
  if (!ticket) notFound();

  const qrSvg = await QRCode.toString(
    JSON.stringify({
      app: "CampusPass",
      code: ticket.ticket_code,
      event: ticket.event_slug,
    }),
    { type: "svg", margin: 1, width: 200, color: { dark: "#1c1917", light: "#ffffff" } },
  );

  const checkedIn = Boolean(ticket.checked_in_at);
  const badge = checkedIn
    ? { label: "Checked In", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", Icon: CheckCircle2 }
    : ticket.status === "CONFIRMED"
      ? { label: "Confirmed Seat", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2 }
      : { label: "Waitlisted", cls: "bg-amber-50 text-amber-800 border-amber-200", Icon: Clock };

  const BadgeIcon = badge.Icon;

  return (
    <div className="min-h-screen px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/events/${ticket.event_slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Event page
          </Link>
          <Link
            href={`/organizer?code=${encodeURIComponent(ticket.ticket_code)}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-800 hover:bg-stone-50"
          >
            <QrCode className="h-3.5 w-3.5" />
            Test Check-In at Door
          </Link>
        </div>

        <article className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-lg">
          <div className="bg-stone-900 p-6 text-white">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">
                CampusPass Digital Ticket
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
              >
                <BadgeIcon className="h-3 w-3" />
                {badge.label}
              </span>
            </div>
            <h1 className="mt-3 text-xl font-bold leading-snug">{ticket.event_title}</h1>
            <p className="mt-1 text-xs text-stone-400">{ticket.host_org}</p>
          </div>

          <div className="flex flex-col items-center border-b border-dashed border-stone-200 px-6 py-7">
            <div
              className="rounded-2xl border border-stone-200 bg-white p-3 shadow-xs"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <p className="mt-3 font-mono text-lg font-bold tracking-widest text-stone-900">
              {ticket.ticket_code}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Present this QR code or pass code at the registration desk
            </p>
          </div>

          <div className="space-y-3 p-6 text-sm">
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-stone-400" />
              <div>
                <p className="font-semibold text-stone-900">{ticket.full_name}</p>
                <p className="text-xs text-stone-500">
                  {ticket.role}
                  {ticket.organization ? ` · ${ticket.organization}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs text-stone-600">
              <Calendar className="h-4 w-4 text-stone-400" />
              <span>
                {ticket.starts_at.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "long",
                  day: "numeric",
                })}{" "}
                ·{" "}
                {ticket.starts_at.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-stone-600">
              <MapPin className="h-4 w-4 text-stone-400" />
              <span>
                {ticket.venue}, {ticket.city}
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
