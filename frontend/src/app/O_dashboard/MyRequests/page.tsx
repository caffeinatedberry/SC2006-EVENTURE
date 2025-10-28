"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Helpers
function norm(str: unknown) {
  return String(str ?? "").trim().toLowerCase();
}
function isOrganiserRole(role: unknown) {
  const r = norm(role);
  return r === "o" || r === "organiser" || r === "organizer";
}

type EventItem = {
  id: number | string;
  title: string;
  status?: string;
  venue_type?: string;
  created_at?: string;
  start_datetime?: string;
  price?: number | string | null;
};

export default function OrganiserDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 🔒 Auth + Role Gate (organisers only), but DO NOT redirect until we actually know the role
  useEffect(() => {
    if (status === "loading") return; // wait

    if (status === "unauthenticated") {
      router.replace(`/login?callback_url=${encodeURIComponent("/O_dashboard")}`);
      return;
    }

    // authenticated:
    const role = (session as any)?.user?.role;
    // Only kick them out if we *know* the role and it's not organiser.
    if (role != null && role !== "" && !isOrganiserRole(role)) {
      router.replace("/");
    }
  }, [status, session, router]);

  // Build auth headers (if you store a token)
  const authHeaders = useMemo(() => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token =
      (session as any)?.access_token ||
      (session as any)?.user?.access_token ||
      (session as any)?.jwt;
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  }, [session]);

  // Fetch organiser's events *only when* we know the user is authenticated AND role is organiser
  useEffect(() => {
    if (status !== "authenticated") return;
    const role = (session as any)?.user?.role;
    if (!isOrganiserRole(role)) return; // don't fetch until confirmed organiser

    const organiserId = (session as any)?.user?.id;
    if (!organiserId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function fetchEvents() {
      setLoading(true);
      setError(null);
      try {
        const url = `${API_BASE_URL}/events/?organiser=${encodeURIComponent(organiserId)}`;
        const res = await fetch(url, { method: "GET", headers: authHeaders });
        if (!res.ok) throw new Error(`Failed to fetch events (${res.status})`);
        const data = await res.json();
        if (!cancelled) setEvents(Array.isArray(data) ? data : data?.results ?? []);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Unable to load events.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchEvents();
    return () => {
      cancelled = true;
    };
  }, [status, session, authHeaders]);

  // Avoid flicker while session/role is unknown
  if (status === "loading") {
    return <p className="p-6">Checking your session…</p>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b bg-card/60 backdrop-blur">
        <div className="mx-auto max-w-6xl flex items-center justify-between p-4">
          <h1 className="text-lg font-semibold">Organiser Dashboard</h1>
          <nav className="flex items-center gap-3">
            <Link
              href="/CreateEvent"
              className="rounded-lg bg-accent px-4 py-2 text-white text-sm font-medium hover:opacity-80"
            >
              Create Event
            </Link>
            <Link
              href="/OrgProfile"
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              Profile
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl p-6">
        <h2 className="mb-4 text-xl font-semibold">Your Events</h2>

        {status === "authenticated" && loading && <p>Loading your events…</p>}
        {status === "authenticated" && error && (
          <p className="text-destructive">{error}</p>
        )}

        {status === "authenticated" && !loading && !error && events.length === 0 && (
          <p className="text-muted-foreground">You haven’t created any events yet.</p>
        )}

        {status === "authenticated" && !loading && events.length > 0 && (
          <ul className="space-y-3">
            {events.map((event) => (
              <li
                key={String(event.id)}
                className="rounded-xl border border-border bg-card p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-semibold">
                      {event.title || "Untitled Event"}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {(event.venue_type || "Venue").toString()}
                      {" • "}
                      {(event.status || "Status").toString()}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(event.start_datetime || event.created_at)}
                      {typeof event.price !== "undefined" && event.price !== null
                        ? ` • ${formatPrice(event.price)}`
                        : ""}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <Link
                      href={`/event/${event.id}`}
                      className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-white hover:opacity-80"
                    >
                      View →
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function formatDate(input?: string) {
  if (!input) return "";
  const d = new Date(input);
  if (isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

function formatPrice(value: number | string) {
  const num = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(num)) return String(value);
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "SGD",
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `$${num.toFixed(2)}`;
  }
}


