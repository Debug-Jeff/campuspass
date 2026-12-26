# CampusPass — Tech Club & Hackathon Event RSVP + QR Check-In

A full-stack campus event ticketing, waitlist management, and QR check-in platform built with **Next.js 15**, **PostgreSQL (Neon)**, and **TypeScript**.

## Features
- **Public Event Directory (`/`):** Browse upcoming university tech club workshops, hackathons, and meetups with live seat availability, category filters, and automatic waitlist detection.
- **Transactional RSVP & Capacity Locking (`/events/[slug]`):** Uses PostgreSQL `FOR UPDATE` row locking inside ACID transactions to guarantee seat limits are never oversold—automatically issuing `CONFIRMED` passes or `WAITLISTED` queue tickets.
- **Real Scannable QR Ticket Passes (`/ticket/[code]`):** Generates a unique `CP-XXXXXX` ticket code and real scannable SVG QR code encoding the pass verification URL, plus printable badge view and live check-in state.
- **Organizer Check-In Console (`/organizer`):** Hosts create an account, publish events, scan or type pass codes at the door, and promote waitlisted attendees. Each host can only see and manage their own events.

## Configuration
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Signs organizer sessions; at least 32 random characters, required in production |
| `SEED_ORGANIZER_PASSWORD` | Optional password for the seeded organizer; changing it rotates the password on the next start |

## Stack
Next.js 15 (App Router) · TypeScript · PostgreSQL (`pg` / Neon) · `qrcode` · Tailwind CSS

## License
MIT License. See [LICENSE](./LICENSE).
