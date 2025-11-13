"use client";
import Image from "next/image";
import { toast } from "sonner";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { Oops } from "@/components/ui/Oops";
import { useSession } from "next-auth/react";
import { Loader } from "@/components/ui/Loader";
import { useEffect, useMemo, useState } from "react";
import { SearchInput } from "@/components/SearchInput";
import { BackToTopButton } from "@/components/ui/BackToTop";
import type { Event, EventApiResponse } from "@/types/event.type";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

type PageResult = { events: Event[]; nextPage?: number; count: number };

async function fetchSearchPage({
  pageParam = 1,
  api,
  search,
}: {
  pageParam?: number;
  api: ReturnType<typeof useApi>;
  search: string;
}): Promise<PageResult> {
  const qs = new URLSearchParams();
  qs.set("page", String(pageParam));
  if (search.trim()) qs.set("search", search.trim());
  const res = await api<{
    results: EventApiResponse[];
    next?: string;
    count?: number;
  }>(`/events/?${qs.toString()}`);
  if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);

  const events: Event[] = (res.data?.results ?? []).map((ev) => ({
    id: ev.id,
    title: ev.title,
    description: ev.description,
    tags: ev.tags,
    venue: ev.venue,
    dates: ev.dates
      ? ev.dates
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      : [],
    times: ev.times
      ? ev.times
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [],
    media: (ev.media || []).map((m) => (m ? m.url : "")),
    price_type: ev.price_type,
    ticket_url: ev.ticket_url ?? null,
    organiser: ev.organiser ?? null,
    organiser_name: ev.organiser_name ?? null,
  }));

  const count = res.data?.count || 0;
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
  return { events, nextPage, count };
}

export default function SearchPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const sp = useSearchParams();
  const router = useRouter();
  const pathname: string = usePathname();
  const search = (sp.get("search") || "").trim();
  const [term, setTerm] = useState<string>(search);

  useEffect(() => {
    setTerm(search);
  }, [search]);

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
  } = useInfiniteQuery<PageResult, Error>({
    queryKey: ["search_results", search],
    queryFn: ({ pageParam = 1 }) => fetchSearchPage({ pageParam, api, search }),
    getNextPageParam: (last) => last.nextPage,
    initialPageParam: 1,
    staleTime: 60_000,
    retry: 1,
    enabled: !!search, // 👈 gate the request, not the hook
  });

  const count = data?.pages?.[0]?.count ?? 0;
  const search_results = useMemo(() => {
    return (data?.pages ?? []).flatMap((p) => p.events ?? []);
  }, [data]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTerm(e.target.value);
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const q = term.trim();

    if (q) params.set("search", q);
    else params.delete("search"); // clear filter when empty

    router.replace(`${pathname}?${params.toString()}`);
  };

  // mutation to save an event
  const saveMutation = useMutation({
    mutationFn: async (eventId: number) => {
      // if not authenticated
      if (!userId) {
        router.push("/login");
        return;
      }
      const res = await api(`/saved_events/`, {
        method: "POST",
        body: { user: userId, event: eventId },
      });
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return res.data;
    },
    onMutate: async (eventId: number) => {
      await queryClient.cancelQueries({ queryKey: ["saved_events"] });
      return { eventId };
    },
    onError: (_err: any, eventId: number, _context: any) => {
      toast.error("⚠️ Failed to save event. Please try again.");
    },
    onSuccess: (_data, eventId: number) => {
      toast.success("Event added to your saved list 💫");
      queryClient.invalidateQueries({ queryKey: ["saved_events"] });
      queryClient.invalidateQueries({ queryKey: ["search_results", search] });
    },
  });

  return (
    <div className="px-4 text-left h-full grid grid-rows-[auto_1fr] gap-6">
      <div className="grid">
        <SearchInput
          text={search}
          placeholders={["Search by event title or tags..."]}
          onChange={handleChange}
          onSubmit={onSubmit}
        />
      </div>
      {isLoading ? (
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      ) : isError ? (
        <Oops
          onRetry={() => refetch()}
          isRetrying={isRefetching}
          details={error?.message}
        />
      ) : !search ? (
        <div className="flex flex-col self-center items-center text-center px-6">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon="search" className="stroke-foreground opacity-50" />
          </div>
          <h3 className="mb-2 text-lg font-semibold">Search for events.</h3>
          <p className="text-md max-w-md opacity-50">
            Try keywords like <i>music</i>, <i>family</i>, or <i>free</i>.
          </p>
        </div>
      ) : search_results.length === 0 ? (
        <div className="flex flex-col self-center items-center text-center px-6">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon="search" className="stroke-foreground opacity-50" />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            Oops! No results for “{search}”.
          </h3>
          <p className="text-md max-w-md opacity-50">
            No events matched your search, please try a different keyword.
          </p>
        </div>
      ) : (
        <>
          <div>
            <p className="text-2xl font-semibold">
              Displaying events for “{search}”:
            </p>
            <p className="opacity-50">{count} events found</p>
          </div>
          <ol className="grid gap-6">
            {search_results.map((ev) => {
              const cover = ev.media[0] || "";
              return (
                <li
                  key={ev.id}
                  className="border border-neutral-200 dark:border-neutral-700 rounded-2xl p-4 h-fit"
                >
                  <div className="relative aspect-[16/9] overflow-clip rounded-lg w-full mb-4">
                    <Image
                      src={cover}
                      alt={`Eventure Thumbnail for ${ev.title}`}
                      className="object-cover bg-foreground/10"
                      fill
                      priority
                    />
                  </div>
                  <h3 className="lg:text-2xl not-lg:text-lg font-semibold mb-1 line-clamp-2">
                    {ev.title}
                  </h3>
                  <p className="text-foreground/70 text-sm mb-2 line-clamp-2">
                    {ev.description}
                  </p>
                  <p className="text-sm text-foreground/75 mb-2">
                    📍 <span className="italic">{ev.venue}</span>
                  </p>
                  {ev.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {ev.tags.map((tag, i) => (
                        <span
                          key={i}
                          className="lg:text-sm not-lg:text-xs bg-neutral-100 dark:bg-neutral-700 px-2 py-1 rounded-lg"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className={`flex gap-2`}>
                    {ev.ticket_url && (
                      <a
                        href={ev.ticket_url}
                        target="_blank"
                        className="block w-full text-center border border-neutral-200 dark:border-neutral-700 bg-transparent hover:bg-neutral-200 active:bg-neutral-200 dark:hover:bg-neutral-700 dark:active:bg-neutral-700 transition-all rounded-lg py-3 mt-4 font-light"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <SVG
                            icon="ticket"
                            className="h-4 w-4 stroke-foreground stroke-[1.5]"
                          />
                          <span className="leading-none">Get Tickets</span>
                        </div>
                      </a>
                    )}
                    <button
                      onClick={() => {
                        saveMutation.mutate(ev.id);
                      }}
                      className="block w-full text-center text-white border border-neutral-200 dark:border-neutral-700 bg-accent hover:opacity-75 selection:opacity-75 active:opacity-75 transition-all rounded-lg py-3 mt-4 font-light"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <SVG
                          icon={"saved"}
                          className="h-4 w-4 stroke-background dark:stroke-foreground stroke-[1.5]"
                        />
                        <span className="leading-none">Save Event</span>
                      </div>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="w-full self-start my-4 text-center">
            {hasNextPage ? (
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="block w-full font-medium uppercase border border-neutral-200 dark:border-neutral-700 bg:transparent hover:bg-neutral-200 active:bg-neutral-200 dark:hover:bg-neutral-700 dark:active:bg-neutral-700 disabled:opacity-50 disabled:hover:bg-transparent disabled:active:bg-transparent transition-all rounded-lg px-4 py-3 mt-4"
              >
                {isFetchingNextPage ? "Loading..." : "Load more"}
              </button>
            ) : (
              <div className="text-sm text-foreground/50">No more events</div>
            )}
          </div>
        </>
      )}
      <BackToTopButton />
    </div>
  );
}
