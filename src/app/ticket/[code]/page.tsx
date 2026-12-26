import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, Calendar, CalendarPlus, CheckCircle2, Clock, MapPin, User } from "lucide-react";
import { TIME_ZONE } from "@/lib/time";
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
    cover_image: string;
  }>(
    `SELECT r.id, r.full_name, r.organization, r.role, r.status, r.ticket_code, r.checked_in_at,
            e.title AS event_title, e.slug AS event_slug, e.host_org, e.venue, e.city, e.starts_at, e.cover_image
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE UPPER(r.ticket_code) = UPPER($1)`,
    [code],
  );

  const ticket = rows[0];
  if (!ticket) notFound();

  const qrSvg = await QRCode.toString(ticket.ticket_code, {
    type: "svg",
    margin: 1,
    width: 196,
    color: { dark: "#10281F", light: "#FFF3D6" },
  });

  const checkedIn = Boolean(ticket.checked_in_at);
  const badge = checkedIn
    ? { label: "Checked In", cls: "bg-card text-ok", Icon: CheckCircle2 }
    : ticket.status === "CONFIRMED"
      ? { label: "Confirmed Seat", cls: "bg-card text-ok", Icon: CheckCircle2 }
      : { label: "Waitlisted", cls: "bg-card text-warn", Icon: Clock };

  const BadgeIcon = badge.Icon;

  return (
    <div className="min-h-screen px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/events/${ticket.event_slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Event details
          </Link>
          <a
            href={`/api/events/${ticket.event_slug}/ics`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-field px-3 py-1 text-xs font-medium text-ink hover:bg-fill"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Add to Calendar
          </a>
        </div>

        <article className="overflow-hidden rounded-3xl border border-line surface shadow-lg">
          <div className="relative h-36 bg-btn">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ticket.cover_image}
              alt={ticket.event_title}
              className="h-full w-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-2 text-white">
              <div>
                <p className="text-[11px] text-white/90">
                  {ticket.host_org}
                </p>
                <h1 className="mt-0.5 font-semibold tracking-tight text-2xl leading-tight">{ticket.event_title}</h1>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${badge.cls}`}
              >
                <BadgeIcon className="h-3 w-3" />
                {badge.label}
              </span>
            </div>
          </div>

          {/* Perforated QR Stub */}
          <div className="relative flex flex-col items-center border-b-2 border-dashed border-line px-6 py-7">
            <div className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full border border-line bg-page" />
            <div className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full border border-line bg-page" />
            <div
              className="rounded-2xl border border-line bg-qr p-3"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <p className="mt-3 text-lg font-bold tracking-[0.18em] text-ink">
              {ticket.ticket_code}
            </p>
            <p className="mt-1 text-xs text-muted">
              Scan this pass at the registration desk
            </p>
          </div>

          <div className="space-y-3 p-6 text-sm">
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-muted" />
              <div>
                <p className="font-semibold text-ink">{ticket.full_name}</p>
                <p className="text-xs text-muted">
                  {ticket.role}
                  {ticket.organization ? ` · ${ticket.organization}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs text-soft">
              <Calendar className="h-4 w-4 text-muted" />
              <span>
                {ticket.starts_at.toLocaleDateString("en-US", {
                  timeZone: TIME_ZONE,
                  weekday: "short",
                  month: "long",
                  day: "numeric",
                })}{" "}
                ·{" "}
                {ticket.starts_at.toLocaleTimeString("en-US", {
                  timeZone: TIME_ZONE,
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-soft">
              <MapPin className="h-4 w-4 text-muted" />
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
