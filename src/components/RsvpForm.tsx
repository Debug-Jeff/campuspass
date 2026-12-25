"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Ticket } from "lucide-react";

interface RsvpFormProps {
  slug: string;
  isFull: boolean;
}

export default function RsvpForm({ slug, isFull }: RsvpFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("Africa Nazarene University");
  const [role, setRole] = useState("CS Student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, organization, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not complete RSVP.");
        setLoading(false);
        return;
      }
      router.push(`/ticket/${json.ticketCode}`);
    } catch {
      setError("Network error while issuing pass.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {error && (
        <div className="rounded-xl bg-bad/15 p-3 text-xs text-bad">{error}</div>
      )}
      <div>
        <label className="block text-xs font-medium text-soft">Full Name</label>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Wanjiku Kamau"
          required
          className="mt-1 w-full rounded-xl border border-line bg-field px-3.5 py-2.5 text-sm outline-none focus:border-btn"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-soft">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@university.ac.ke"
          required
          className="mt-1 w-full rounded-xl border border-line bg-field px-3.5 py-2.5 text-sm outline-none focus:border-btn"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-soft">University / Org</label>
          <input
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-field px-3.5 py-2.5 text-sm outline-none focus:border-btn"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-soft">Track / Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-field px-3.5 py-2.5 text-sm outline-none focus:border-btn"
          >
            <option>CS Student</option>
            <option>Frontend / Web</option>
            <option>Backend / Systems</option>
            <option>Android / Mobile</option>
            <option>UI/UX Designer</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-btn-ink transition disabled:opacity-60 ${
          isFull ? "bg-btn hover:bg-btn-hover" : "bg-btn hover:bg-btn-hover"
        }`}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Ticket className="h-4 w-4" />
        )}
        {isFull ? "Join Automatic Waitlist & Get Pass" : "Confirm RSVP & Generate QR Pass"}
      </button>
    </form>
  );
}
