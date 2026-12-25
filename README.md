# CampusPass — Tech Club & Hackathon Event RSVP + QR Check-In

A full-stack campus event ticketing, waitlist management, and QR check-in platform built with **Next.js 15**, **PostgreSQL (Neon)**, and **TypeScript**.

## Features
- **Public Event Directory (`/`):** Browse upcoming university tech club workshops, hackathons, and meetups with live seat availability, category filters, and automatic waitlist detection.
- **Transactional RSVP & Capacity Locking (`/events/[slug]`):** Uses PostgreSQL `FOR UPDATE` row locking inside ACID transactions to guarantee seat limits are never oversold—automatically issuing `CONFIRMED` passes or `WAITLISTED` queue tickets.
- **Real Scannable QR Ticket Passes (`/ticket/[code]`):** Generates a unique `CP-XXXXXX` ticket code and real scannable SVG QR code encoding the pass verification URL, plus printable badge view and live check-in state.
- **Organizer Check-In Console (`/organizer`):** Publicly viewable attendance overview with 1-click Demo Organizer sign-in to verify ticket codes at the door, promote waitlisted attendees, and publish new events.

## Stack
Next.js 15 (App Router) · TypeScript · PostgreSQL (`pg` / Neon) · `qrcode` · Tailwind CSS

## License
MIT License. See [LICENSE](./LICENSE).
