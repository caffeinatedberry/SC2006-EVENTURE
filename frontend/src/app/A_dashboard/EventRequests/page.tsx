"use client";

import Image from "next/image";
import SVG from "@/components/SVG";
import { ReadMore } from "@/components/ReadMore";
import CloseButton from "@/components/CloseButton";
import { convertDates } from "@/lib/dateRange";
import { useState, Dispatch, SetStateAction } from "react";
import {
  motion,
  useAnimate,
  useDragControls,
  useMotionValue,
} from "motion/react";
import useMeasure from "react-use-measure";
import { useApi } from "@/lib/apiAuth";
import { useSession } from "next-auth/react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  InfiniteData,
} from "@tanstack/react-query";

/* ---------- Types ---------- */
export type EventApiResponse = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string | null;
  dates: string; // comma-separated
  media: { id: number; url: string; alt_text: string }[];
  price_type: "P" | "F" | string;
  ticket_url: string | null;
  organiser: number | null;               // <-- number (matches DRF output)
  status?: "PENDING" | "APPROVED" | "REJECTED" | string;
};

export type EventCardData = {
  id: number;
  title: string;
  blurb: string;
  description: string;
  tags: string[];
  venue: string | null;
  dates: string[]; // ISO strings
  media: string[];
  price_type: "P" | "F";
  ticket_url: string | null;
  organiser: number | null;               // <-- number (matches DRF output)
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
};

type RequestsPageData = {
  cards: EventCardData[];
  nextPage?: number;
  raw: any;
};

/* ---------- Helpers ---------- */
function removeIdFromInfiniteData<T extends { cards: { id: number }[] }>(
  data: InfiniteData<T> | undefined,
  id: number
): InfiniteData<T> | undefined {
  if (!data) return data;
  return {
    pageParams: data.pageParams,
    pages: data.pages.map((p) => ({
      ...p,
      cards: p.cards.filter((c) => c.id !== id),
    })),
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;

async function http<T = any>(path: string, init?: RequestInit) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    // If you use cookies/session auth, switch to "include" and set CORS properly
    credentials: "omit",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  let data: any = null;
  try {
    data = res.status === 204 ? null : await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

/** Build the full payload that your DRF serializer expects for PUT */
function toPutPayload(ev: EventCardData, newStatus: "APPROVED" | "REJECTED") {
  return {
    // DRF detail PUT generally ignores `id` in body, but harmless if present
    id: ev.id,
    title: ev.title ?? "",
    description: ev.description ?? "",
    tags: ev.tags ?? [],
    venue: ev.venue ?? null,
    dates: (ev.dates ?? []).join(","), // <-- convert array -> string
    price_type: ev.price_type ?? "F",
    ticket_url: ev.ticket_url ?? null,
    organiser:
      typeof ev.organiser === "number"
        ? ev.organiser
        : ev.organiser == null
        ? null
        : Number(ev.organiser) || null, // just in case
    status: newStatus,
    // media is usually read-only via nested serializer; omit to avoid validation noise
  };
}

/* ---------- Fetcher ---------- */
async function fetchRequestsPage({
  pageParam = 1,
  api,
}: {
  pageParam?: number;
  api: ReturnType<typeof useApi>;
}): Promise<RequestsPageData> {
  const res = await api<{ results: EventApiResponse[]; next?: string }>(
    `/events/?page=${pageParam}`
  );
  if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);

  const cards: EventCardData[] = (res.data?.results ?? []).map((e) => {
    const status = ((e.status ?? "PENDING") as string).toUpperCase() as EventCardData["status"];
    return {
      id: e.id,
      title: e.title,
      blurb: e.description?.slice(0, 140) || "",
      description: e.description || "",
      tags: e.tags || [],
      venue: e.venue || null,
      dates: e.dates ? e.dates.split(",").filter(Boolean) : [],
      media: (e.media || []).map((m) => (m?.url ? m.url : "")),
      price_type: (e.price_type === "P" ? "P" : "F") as "P" | "F",
      ticket_url: e.ticket_url ?? null,
      organiser: e.organiser ?? null,
      status,
    };
  });

  let nextPage: number | undefined;
  if (res.data?.next) {
    try {
      const url = new URL(res.data.next);
      const p = url.searchParams.get("page");
      nextPage = p ? parseInt(p, 10) : pageParam + 1;
    } catch {
      nextPage = pageParam + 1;
    }
  }
  return { cards, nextPage, raw: res.data };
}

/* ---------- Page ---------- */
export default function EventRequestPage() {
  const api = useApi();
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;
  const queryClient = useQueryClient();

  // Keep locally hidden so they never reappear even if backend lags
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(new Set());

  const { data, isLoading, isError, error, refetch } =
    useInfiniteQuery<RequestsPageData, Error>({
      queryKey: ["requests", userId],
      queryFn: ({ pageParam }: { pageParam?: number }) =>
        fetchRequestsPage({ pageParam, api }),
      getNextPageParam: (last) => last.nextPage,
      initialPageParam: 1,
      staleTime: 60_000,
      retry: 1,
      refetchOnMount: "always",
      enabled: status !== "loading",
    });

  const all = data?.pages.flatMap((p) => p.cards) ?? [];
  const items = all.filter(
    (c) => c.status.toUpperCase() === "PENDING" && !hiddenIds.has(c.id)
  );

  /* ---------- Approve / Reject ---------- */
  const approveMutation = useMutation({
    mutationFn: async (ev: EventCardData) => {
      const res = await api(`/events/${ev.id}/`, {
        method: "PATCH",
        body: { status: "APPROVED" },
      });
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return true;
    },
    onMutate: async (ev) => {
      await queryClient.cancelQueries({ queryKey: ["requests", userId] });
      const previous =
        queryClient.getQueryData(["requests", userId]) as
          | InfiniteData<RequestsPageData>
          | undefined;
      const optimistic = removeIdFromInfiniteData(previous, ev.id);
      queryClient.setQueryData(["requests", userId], optimistic);
      setHiddenIds((s) => new Set(s).add(ev.id));
      return { previous };
    },
    onError: () => {
      // keep hidden per your requirement
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", userId] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (ev: EventCardData) => {
      const res = await api(`/events/${ev.id}/`, {
        method: "PATCH",
        body: { status: "REJECTED" },
      });
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return true;
    },
    onMutate: async (ev) => {
      await queryClient.cancelQueries({ queryKey: ["requests", userId] });
      const previous =
        queryClient.getQueryData(["requests", userId]) as
          | InfiniteData<RequestsPageData>
          | undefined;
      const optimistic = removeIdFromInfiniteData(previous, ev.id);
      queryClient.setQueryData(["requests", userId], optimistic);
      setHiddenIds((s) => new Set(s).add(ev.id));
      return { previous };
    },
    onError: () => {},
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", userId] });
    },
  });

  const handleApprove = (ev: EventCardData) => approveMutation.mutate(ev);
  const handleReject = (ev: EventCardData) => rejectMutation.mutate(ev);

  return (
    <main className="min-h-dvh w-full bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <section className="w-full px-4 sm:px-6 lg:px-8 py-8 max-w-screen-xl mx-auto">
        <h1 className="text-center text-2xl font-semibold tracking-tight">
          Pending Event Requests
        </h1>

        {isLoading || status === "loading" ? (
          <div className="mt-10 text-center opacity-70">Loading…</div>
        ) : isError ? (
          <div className="mt-10 text-center text-red-500">
            Failed to load: {error?.message}
            <div>
              <button
                onClick={() => refetch()}
                className="mt-3 rounded-md bg-zinc-400 px-3 py-1 text-white hover:bg-zinc-500 dark:bg-zinc-600 dark:hover:bg-zinc-500"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-2">
            {items.map((ev) => (
              <RequestCard
                key={ev.id}
                data={ev}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
            {items.length === 0 && (
              <div className="col-span-full text-center opacity-60">
                No pending requests.
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

/* ---------- Request Card + Drawer ---------- */
function RequestCard({
  data,
  onApprove,
  onReject,
}: {
  data: EventCardData;
  onApprove: (ev: EventCardData) => void;
  onReject: (ev: EventCardData) => void;
}) {
  const [open, setOpen] = useState(false);
  const firstImage = data.media?.[0];

  return (
    <>
      <article className="rounded-3xl border border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-800">
        <div className="p-5 sm:p-6">
          {/* header */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-100">
              S
            </div>
            <h2 className="text-base font-semibold sm:text-lg line-clamp-2">
              {data.title}
            </h2>
          </div>

          {/* blurb */}
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 sm:mt-4 sm:text-base">
            {data.blurb}
          </p>

          {/* venue + date */}
          <div className="mt-3 space-y-2 sm:mt-4 text-sm text-zinc-600 dark:text-zinc-300">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 opacity-80" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5Z" />
              </svg>
              <span className="line-clamp-1">{data.venue ?? ""}</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 opacity-80" viewBox="0 0 24 24" fill="currentColor">
                <path d="M7 2h10a2 2 0 0 1 2 2v1H5V4a2 2 0 0 1 2-2Zm12 7H5v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9ZM7 0a4 4 0 0 0-4 4v16a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4V4a4 4 0 0 0-4-4H7Z" />
              </svg>
              <span className="line-clamp-1">
                {data.dates.length ? convertDates([data.dates[0]]) : "Dates TBA"}
              </span>
            </div>
          </div>

          {/* button -> opens drawer */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-4 w-full rounded-xl bg-zinc-400 px-4 py-2 text-center text-xs font-semibold text-white hover:bg-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300 dark:bg-zinc-600 dark:hover:bg-zinc-500 dark:focus-visible:ring-zinc-700 sm:mt-5 sm:text-sm"
          >
            Find out more
          </button>
        </div>
      </article>

      {/* Drawer */}
      <DraggableDrawer open={open} setOpen={setOpen}>
        <div className="grid auto-rows text-left">
          {firstImage ? (
            <div className="relative mb-6 h-48 w-full overflow-hidden rounded-2xl">
              <Image
                src={firstImage}
                alt={`${data.title} image`}
                fill
                className="object-cover"
                sizes="100vw"
                priority
              />
            </div>
          ) : null}

          <div className="grid auto-rows gap-2">
            <p className="text-3xl font-semibold mb-2">{data.title}</p>
            <div className="inline-flex font-light">
              <div className="h-4 w-4 mt-1">
                <SVG icon={"pin"} className={"stroke-accent"} />
              </div>
              <p className="font-medium text-accent mx-2">Venue:</p>
              <p>{data.venue ?? ""}</p>
            </div>
            <div className="inline-flex font-light">
              <div className="h-4 w-4 mt-1">
                <SVG icon={"ticket"} className={"stroke-accent"} />
              </div>
              <p className="font-medium text-accent mx-2">Ticket:</p>
              <p>{data.price_type === "P" ? "Paid" : "Free"}</p>
            </div>
            <div className="inline-flex font-light">
              <div className="relative h-4 w-4 mt-1">
                <SVG icon={"calendar"} className={"stroke-accent"} />
              </div>
              <p className="font-medium text-accent mx-2">Dates:</p>
              <ul>
                {data.dates.map((d, i) => (
                  <li key={i}>{convertDates([d])}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />

          <div className="grid auto-rows-auto gap-8">
            {data.tags?.length ? (
              <div className="inline-flex flex-wrap gap-2 font-medium">
                {data.tags.map((tag, i) => (
                  <p
                    key={i}
                    className="bg-neutral-300 dark:bg-neutral-600 text-foreground opacity-60 rounded-full px-3 py-1.5 w-fit"
                  >
                    #{tag}
                  </p>
                ))}
              </div>
            ) : null}

            {data.description?.trim()?.length ? (
              <div>
                <p className="text-xl font-semibold pb-2">Description</p>
                <ReadMore id={`event${data.id}_desc`} text={data.description.trim()} />
              </div>
            ) : null}

            {/* Actions */}
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  onReject(data);
                  setOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                Reject
              </button>
              <button
                onClick={() => {
                  onApprove(data);
                  setOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-emerald-500 text-white hover:bg-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      </DraggableDrawer>
    </>
  );
}

/* ---------------- Draggable Drawer ---------------- */
function DraggableDrawer({
  open,
  setOpen,
  children,
}: {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  children: React.ReactNode;
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [scope, animate] = useAnimate();
  const [drawerRef, { height }] = useMeasure();
  const controls = useDragControls();
  const y = useMotionValue(0);

  const handleClose = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    await animate(scope.current, { opacity: [1, 0] });
    const yStart = typeof y.get() === "number" ? y.get() : 0;
    await animate("#drawer", { y: [yStart, height] });
    setOpen(false);
    setIsProcessing(false);
  };

  if (!open) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.125 }}
      onClick={handleClose}
      ref={scope}
      className="fixed inset-0 z-50 bg-neutral-950/70"
    >
      <div className="absolute left-4 top-4 z-50 cursor-pointer" onClick={handleClose}>
        <CloseButton />
      </div>

      <motion.div
        id="drawer"
        ref={drawerRef}
        initial={{ y: "100%" }}
        animate={{ y: "0%" }}
        style={{ y }}
        transition={{ ease: "easeInOut" }}
        onClick={(e) => e.stopPropagation()}
        drag="y"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.1, bottom: 1 }}
        onDragEnd={() => {
          if (y.get() >= 150) handleClose();
        }}
        className="absolute -bottom-10 lg:h-[85vh] not-lg:h-[75vh] w-full overflow-hidden rounded-t-3xl bg-background"
      >
        {/* grabber */}
        <div className="absolute left-0 right-0 top-0 z-10 flex justify-center bg-background">
          <button
            onPointerDown={(e) => controls.start(e)}
            className="h-6 w-full z-10 !cursor-grab active:!cursor-grabbing touch-none opacity-0"
          />
          <hr className="absolute top-3 h-1 w-14 rounded-full bg-foreground opacity-50" />
        </div>

        {/* content scroll area */}
        <div className="relative z-0 h-full overflow-y-auto grid lg:grid-cols-12 p-8 pt-10 pb-20">
          <div className="lg:col-span-3 not-lg:hidden" />
          <div className="lg:col-span-6">{children}</div>
          <div className="lg:col-span-3 not-lg:hidden" />
        </div>
      </motion.div>
    </motion.div>
  );
}
