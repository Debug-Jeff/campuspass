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
        <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}
      <div>
        <label className="block text-xs font-medium text-stone-700">Full Name</label>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Wanjiku Kamau"
          required
          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-stone-700">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@university.ac.ke"
          required
          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-stone-700">University / Org</label>
          <input
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-700">Track / Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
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
        className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition disabled:opacity-60 ${
          isFull ? "bg-amber-700 hover:bg-amber-800" : "bg-stone-900 hover:bg-stone-800"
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
