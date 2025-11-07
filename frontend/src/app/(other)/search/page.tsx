"use client";

import Image from "next/image";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { Oops } from "@/components/ui/Oops";
import { Loader } from "@/components/ui/Loader";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import type { EventApiResponse } from "@/types/event.type";

type ApiFn = <T = any>(path: string, init?: RequestInit) => Promise<{
  ok: boolean; status: number; data: T | null; error?: any;
}>;

type SearchEvent = {
  id: number; title: string; description: string; tags: string[]; venue: string;
  dates: string[]; times: string[]; media: string[]; price_type: string;
  ticket_url: string | null; organiser: string | null;
};

type PageResult = { events: SearchEvent[]; nextPage?: number };

async function fetchSearchPage({
  pageParam = 1, api, search,
}: { pageParam?: number; api: ApiFn; search: string; }): Promise<PageResult> {
  const qs = new URLSearchParams();
  qs.set("page", String(pageParam));
  if (search.trim()) qs.set("search", search.trim());
  const res = await api<{ results: EventApiResponse[]; next?: string }>(
    `/event_feed/?${qs.toString()}`
  );
  if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);

  const events: SearchEvent[] = (res.data?.results ?? []).map((ev) => ({
    id: ev.id,
    title: ev.title,
    description: ev.description,
    tags: ev.tags,
    venue: ev.venue,
    dates: ev.dates ? ev.dates.split(",").map((d) => d.trim()).filter(Boolean) : [],
    times: ev.times ? ev.times.split(",").map((t) => t.trim()).filter(Boolean) : [],
    media: (ev.media || []).map((m) => (m ? m.url : "")),
    price_type: ev.price_type,
    ticket_url: ev.ticket_url ?? null,
    organiser: ev.organiser ?? null,
  }));

  let nextPage: number | undefined;
  const nextHref = res.data?.next;
  if (nextHref) {
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost";
      const url = new URL(nextHref, base);
      const page = url.searchParams.get("page");
      nextPage = page ? parseInt(page, 10) : pageParam + 1;
    } catch {
      nextPage = pageParam + 1;
    }
  }
  return { events, nextPage };
}

export default function SearchPage() {
  const api = useApi() as ApiFn;
  const sp = useSearchParams();
  const search = (sp.get("search") || "").trim();

  // ✅ Always call the hook; prevent fetching when no search term
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
  } = useInfiniteQuery<PageResult, Error>({
    queryKey: ["search_results", search],
    queryFn: ({ pageParam = 1 }) => fetchSearchPage({ pageParam, api, search }),
    getNextPageParam: (last) => last.nextPage,
    initialPageParam: 1,
    staleTime: 60_000,
    retry: 1,
    refetchOnMount: "always",
    enabled: !!search, // 👈 gate the request, not the hook
  });

  // UI
  if (!search) {
    return (
      <div className="px-4 text-left h-full grid place-items-center">
        <div className="flex flex-col items-center text-center px-6">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon="search" className="stroke-foreground opacity-50" />
          </div>
          <h3 className="mb-2 text-lg font-semibold">Search for events</h3>
          <p className="text-md max-w-md opacity-50">
            Try keywords like <i>music</i>, <i>family</i>, or <i>free</i>.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading || isFetching) {
    return (
      <div className="h-full flex justify-center items-center">
        <Loader />
      </div>
    );
  }

  if (isError) {
    return <Oops onRetry={() => refetch()} isRetrying={isRefetching} details={error?.message} />;
  }

  const items = data?.pages.flatMap((p) => p.events) ?? [];

  if (items.length === 0) {
    return (
      <div className="px-4 text-left h-full grid place-items-center">
        <div className="flex flex-col items-center text-center px-6">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon="search" className="stroke-foreground opacity-50" />
          </div>
          <h3 className="mb-2 text-lg font-semibold">No results for “{search}”.</h3>
          <p className="text-md max-w-md opacity-50">Try a different keyword or clear your filters.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 text-left h-full grid grid-rows-[1fr_auto] gap-6">
      <ol className="grid gap-6">
        {items.map((ev) => {
          const cover = ev.media[0] || "";
          const when = ev.dates[0] || "";
          const time = ev.times[0] || "";
          return (
            <li key={ev.id} className="border border-neutral-200 dark:border-neutral-700 rounded-2xl p-4">
              <div className="relative aspect-[16/9] overflow-clip rounded-lg w-full mb-4">
                <Image
                  src={cover}
                  alt={`Eventure Thumbnail for ${ev.title}`}
                  className="object-cover bg-foreground/10"
                  fill
                  priority
                />
              </div>
              <h3 className="lg:text-2xl not-lg:text-lg font-semibold mb-1 line-clamp-2">{ev.title}</h3>
              <p className="text-foreground/70 text-sm mb-2 line-clamp-2">{ev.description}</p>
              <p className="text-sm text-foreground/75 mb-2">📍 <span className="italic">{ev.venue}</span></p>
              {(when || time) && <p className="text-sm text-foreground/60">🗓 {when}{time ? ` • ${time}` : ""}</p>}
              {ev.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {ev.tags.map((tag, i) => (
                    <span key={i} className="lg:text-sm not-lg:text-xs bg-neutral-100 dark:bg-neutral-700 px-2 py-1 rounded-lg">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              {ev.ticket_url && (
                <a
                  href={ev.ticket_url}
                  target="_blank"
                  className="block text-center border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all rounded-lg py-3 mt-4 font-light"
                >
                  <div className="flex items-center justify-center gap-2">
                    <SVG icon="ticket" className="h-4 w-4 stroke-foreground stroke-[1.5]" />
                    <span className="leading-none">Get Tickets</span>
                  </div>
                </a>
              )}
            </li>
          );
        })}
      </ol>

      {hasNextPage && (
        <button
          type="button"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="group/btn relative block uppercase py-2 w-full rounded-md bg-accent font-medium text-white duration-150 hover:opacity-75 active:opacity-75"
        >
          {isFetchingNextPage ? "Loading…" : "Load more"}
        </button>
      )}
    </div>
  );
}
