import { NextResponse } from "next/server";
import { clearOrganizerCookie, getOrganizerSession, setOrganizerCookie } from "@/lib/auth";

export async function GET() {
  const organizer = await getOrganizerSession();
  return NextResponse.json({ organizer });
}

export async function POST() {
  const organizer = {
    name: "Club Organizer",
    org: "Cyberene Tech Club · ANU",
    role: "ORGANIZER" as const,
  };
  await setOrganizerCookie(organizer);
  return NextResponse.json({ ok: true, organizer });
}

export async function DELETE() {
  await clearOrganizerCookie();
  return NextResponse.json({ ok: true });
}
