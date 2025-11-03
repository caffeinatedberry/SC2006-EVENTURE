"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { fetchData } from "@/lib/api";
import { Loader } from "@/components/ui/Loader";
import { convertDates } from "@/lib/dateRange";
import { useState } from "react";


/* ===== Types ===== */
type EventMedia = { id: number; url: string; alt_text: string; sort_order: number };
type EventApi = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string | null;
  dates: string;
  price_type: "F" | "P";
  status:
    | "DRAFT" | "PENDING" | "REJECTED" | "APPROVED"
    | "UPCOMING" | "ONGOING" | "PAST" | "CANCELLED" | "POSTPONED";
  ticket_url: string | null;
  organiser: number | null;
  media: EventMedia[];
};
type ApiList<T> = { results: T[]; next?: string | null; previous?: string | null } | T[];

/* ===== Helpers ===== */
async function getEvents(path: string, token?: string): Promise<EventApi[]> {
  const res = await fetchData<ApiList<EventApi>>(path, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const msg =
      (typeof res.error === "object" ? JSON.stringify(res.error) : res.error) ||
      `HTTP ${res.status}`;
    throw new Error(msg);
  }
  const data = res.data!;
  return Array.isArray(data) ? data : data.results ?? [];
}

const statusColors: Record<string, string> = {
  DRAFT: "bg-gray-200 text-gray-800",
  PENDING: "bg-amber-200 text-amber-900",
  REJECTED: "bg-red-200 text-red-900",
  APPROVED: "bg-emerald-200 text-emerald-900",
  UPCOMING: "bg-blue-200 text-blue-900",
  ONGOING: "bg-indigo-200 text-indigo-900",
  PAST: "bg-slate-200 text-slate-900",
  CANCELLED: "bg-rose-200 text-rose-900",
  POSTPONED: "bg-yellow-200 text-yellow-900",
};

/* ===== Page ===== */
export default function MyRequestsPage() {
  const { data: session, status: authStatus } = useSession();

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "DRAFT" | "PENDING" | "REJECTED" | "APPROVED"
  >("ALL");

  const organiserId: number | null =
    (session as any)?.user?.organiser_id ??
    (session as any)?.user?.organiserId ??
    (session as any)?.user?.organiser?.id ??
    (session as any)?.user?.id ??
    null;

  const accessToken: string | undefined =
    (session as any)?.accessToken || (session as any)?.user?.accessToken;

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<EventApi[], Error>({
    enabled: authStatus !== "loading",
    queryKey: ["events-for-me", organiserId],
    queryFn: () =>
      organiserId
        ? getEvents(`/events/?organiser=${organiserId}`, accessToken)
        : getEvents(`/events/`, accessToken),
    staleTime: 60_000,
  });

  if (authStatus === "loading") {
    return (
      <div className="h-[60vh] grid place-items-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="px-4 pb-8">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">My Events</h1>
        <Link
          href="/O_dashboard/CreateEvent"
          className="px-4 py-2 rounded-md bg-accent text-white hover:opacity-85"
        >
          + Create Event
        </Link>
      </div>

      <div className="flex justify-end mb-4">
        <label htmlFor="statusFilter" className="sr-only">Filter by status</label>
        <select
          id="statusFilter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-2 py-1 rounded-md border border-neutral-300 dark:border-white/10 bg-white dark:bg-neutral-900 text-sm"
          aria-label="Filter by status"
        >
          <option value="ALL">All</option>
          <option value="DRAFT">Draft</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
          <option value="APPROVED">Approved</option>
        </select>
      </div>

      {isLoading ? (
        <div className="h-[50vh] grid place-items-center">
          <Loader />
        </div>
      ) : isError ? (
        <div className="text-destructive p-4">
          Failed to load events: {error?.message}
          <div className="mt-2">
            <button
              onClick={() => refetch()}
              className="px-3 py-1 rounded bg-accent text-white"
            >
              Retry
            </button>
          </div>
        </div>
      ) : (
        (() => {
          const events = (data ?? []).filter(
            (ev) =>
              organiserId != null &&
              ev.organiser === organiserId &&
              (statusFilter === "ALL" || ev.status === statusFilter)
          );


          if (!organiserId) {
            return (
              <div className="p-4 text-destructive">
                Could not determine your organiser ID. Please re-login.
              </div>
            );
          }

          if (events.length === 0) {
            return (
              <div className="grid place-items-center text-center py-16">
                <div className="text-lg font-semibold mb-2">No events yet</div>
                <p className="opacity-60 mb-6">
                  You haven’t created any events. Click below to start.
                </p>
                <Link
                  href="/O_dashboard/CreateEvent"
                  className="px-4 py-2 rounded-md bg-accent text-white hover:opacity-85"
                >
                  Create your first event
                </Link>
              </div>
            );
          }

          return (
            <ul className="grid gap-4">
              {events.map((ev) => {
                const datesArr = (ev.dates || "")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);

                const cover = ev.media?.[0]?.url || "";
                const statusClass =
                  statusColors[ev.status] || "bg-gray-200 text-gray-800";

                const dateText =
                  datesArr.length === 0
                    ? "No dates"
                    : datesArr.length === 1
                    ? convertDates([datesArr[0]])
                    : `${convertDates([datesArr[0]])} (+${datesArr.length - 1} more)`;

                return (
                  <li
                    key={ev.id}
                    className="relative flex gap-4 rounded-2xl border border-neutral-200 dark:border-white/[0.1] p-3 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition"
                  >
                    {/* Make entire card clickable */}
                    <Link
                      href={`/O_dashboard/EditEvent/${ev.id}`}
                      className="absolute inset-0 z-0"
                      aria-label={`Edit ${ev.title}`}
                    />
                    <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-lg bg-neutral-100 z-10">
                      {cover ? (
                        <Image
                          src={cover}
                          alt={ev.title}
                          fill
                          className="object-cover"
                          sizes="144px"
                        />
                      ) : (
                        <div className="h-full w-full grid place-items-center text-xs opacity-50">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 z-10">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold truncate">{ev.title}</h3>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${statusClass}`}
                        >
                          {ev.status}
                        </span>
                        {/* Edit button */}
                        <Link
                          href={`/O_dashboard/EditEvent/${ev.id}`}
                          className="ml-auto text-sm px-2 py-1 rounded border hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          Edit
                        </Link>
                      </div>
                      <div className="text-sm opacity-70 mt-1 truncate">
                        {ev.venue || "—"} • {dateText}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {ev.tags?.slice(0, 6).map((t, i) => (
                          <span
                            key={`${ev.id}-tag-${i}`}
                            className="text-xs px-2 py-0.5 rounded-full bg-neutral-200/70 dark:bg-neutral-700/60"
                          >
                            #{t}
                          </span>
                        ))}
                        {ev.tags && ev.tags.length > 6 && (
                          <span className="text-xs opacity-60">
                            +{ev.tags.length - 6} more
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          );
        })()
      )}
    </div>
  );
}



