"use client";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { Oops } from "@/components/ui/Oops";
import { useSession } from "next-auth/react";
import type { Card } from "@/app/(feed)/page";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";
import { memo, useMemo, useState } from "react";
import { EventApiResponse } from "@/app/(feed)/page";
import { getStatusTheme, isDateInCurrentYear } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type SavedEventDetailsApiResponse = EventApiResponse & {
  saved_event_id: number;
};

type SavedEventCard = Card & {
  saved_event_id: number;
  is_removed: boolean;
};

type SavedEventOccurrence = SavedEventCard & {
  occurrenceDate: string;
  originalDates: string[];
};

// helper function to determine event status for a single occurrence date
const getStatusForOccurrence = (occurrenceDate: string) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const occ = new Date(occurrenceDate);
  occ.setHours(0, 0, 0, 0);

  if (now < occ) return "upcoming";
  if (now > occ) return "past";
  return "ongoing";
};

async function fetchEvents(
  api: ReturnType<typeof useApi>
): Promise<SavedEventOccurrence[]> {
  const res = await api<SavedEventDetailsApiResponse[]>(
    "/saved_events/events/"
  );
  if (!res.ok) {
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  // flatten results into one occurrence per date
  const list: SavedEventOccurrence[] = [];
  if (res.data) {
    for (const ev of res.data) {
      const dates = ev.dates
        ? ev.dates
            .split(",")
            .map((d: string) => d.trim())
            .filter(Boolean)
        : [];
  
      const media = (ev.media || []).map((m: any) => (m ? m.url : ""));
  
      // for each date, push one occurrence object
      for (const occurrenceDate of dates) {
        list.push({
          saved_event_id: ev.saved_event_id,
          is_removed: false,
          id: ev.id,
          title: ev.title,
          description: ev.description,
          tags: ev.tags,
          venue: ev.venue,
          dates,
          originalDates: dates,
          media,
          occurrenceDate,
        } as SavedEventOccurrence);
      }
    }
  }
  return list;
}

export default function Timeline() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;

  const {
    data: occurrences,
    isLoading,
    isError,
    error,
    isFetching,
    isRefetching,
    refetch,
  } = useQuery<SavedEventOccurrence[], Error>({
    queryKey: ["saved_events"],
    queryFn: () => fetchEvents(api),
    staleTime: 60_000,
    retry: 1,
    refetchOnMount: 'always',
  });

  const toggleMutation = useMutation({
    mutationFn: async ({
      savedEventId,
      isRemoved,
    }: {
      savedEventId: number;
      isRemoved: boolean;
    }) => {
      const res = await api(
        `/saved_events/${savedEventId}/${isRemoved ? "remove" : "restore"}/`,
        {
          method: "POST",
        }
      );
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return res.data;
    },
    onMutate: async ({ savedEventId, isRemoved }) => {
      // cancel any outgoing refetches to not overwrite our update
      await queryClient.cancelQueries({ queryKey: ["saved_events"] });
      const previous = queryClient.getQueryData<SavedEventOccurrence[]>([
        "saved_events",
      ]);

      if (previous) {
        // update all occurrences for that savedEventId
        const next = previous.map((item) =>
          item.saved_event_id === savedEventId
            ? { ...item, is_removed: isRemoved }
            : item
        );
        queryClient.setQueryData<SavedEventOccurrence[]>(
          ["saved_events"],
          next
        );
      }

      return { previous };
    },
    onError: (_err, _variables, context: any) => {
      // rollback to previous on error
      if (context?.previous) {
        queryClient.setQueryData<SavedEventOccurrence[]>(
          ["saved_events"],
          context.previous
        );
      }
    },
    onSettled: () => {
      // uncomment this if we want to remove from list and forego the undo feature
      // queryClient.invalidateQueries({ queryKey: ["saved_events"] });
      queryClient.invalidateQueries({ queryKey: ["event_feed", userId] });
    },
  });

  // sort occurrences chronologically by occurrenceDate (ascending)
  const sorted = useMemo(() => {
    return [...(occurrences ?? [])].sort(
      (a, b) =>
        new Date(a.occurrenceDate).getTime() -
        new Date(b.occurrenceDate).getTime()
    );
  }, [occurrences]);

  // Filters
  const FILTER_KEYS = ["upcoming", "ongoing", "past"] as const;
  type FilterKey = (typeof FILTER_KEYS)[number];

  // sets the default status filters
  const defaultFilters: FilterKey[] = ["upcoming", "ongoing"];
  const [selectedFilters, setSelectedFilters] =
    useState<FilterKey[]>(defaultFilters);

  const toggleFilter = (key: FilterKey) => {
    setSelectedFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const filtered = useMemo(() => {
    // if no filters selected, return empty (or you may choose to return all)
    if (!selectedFilters || selectedFilters.length === 0) return [];
    return sorted.filter((occ) =>
      selectedFilters.includes(
        getStatusForOccurrence(occ.occurrenceDate) as FilterKey
      )
    );
  }, [sorted, selectedFilters]);

  const selectAllFilters = () => setSelectedFilters([...FILTER_KEYS]);
  // const clearAllFilters = () => setSelectedFilters([]);

  return (
    <div className="px-4 text-left h-full grid grid-rows-[auto_1fr] relative">
      {/* Filter Bar */}
      <div className="flex self-start w-full items-center gap-3 flex-wrap mb-8">
        {FILTER_KEYS.map((key) => {
          const label = key.toUpperCase();
          const active = selectedFilters.includes(key);
          const theme = getStatusTheme(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleFilter(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleFilter(key);
                }
              }}
              aria-pressed={active}
              className={`rounded-full px-4 py-1.5 w-fit text-sm font-semibold transition-all border ${
                active ? `${theme.btnActive}` : `${theme.btnInactive}`
              }`}
            >
              {label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={selectAllFilters}
          className="text-sm underline border-l ml-2 pl-4"
        >
          ALL
        </button>
      </div>
      {isLoading || isFetching ? (
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      ) : isError ? (
        <Oops
          onRetry={() => refetch()}
          isRetrying={isRefetching}
          details={error?.message}
        />
      ) : sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center justify-self-center px-6 text-center">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon={"saved"} className={"fill-foreground opacity-50"} />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            You haven't saved any events yet.
          </h3>
          <p className="mb-6 text-md max-w-md opacity-50">
            Start saving events you love to keep track of them and revisit
            later!
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center justify-self-center px-6 text-center">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon={"saved"} className={"fill-foreground opacity-50"} />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            No saved events matched your filters.
          </h3>
          <p className="mb-6 text-md max-w-md opacity-50">
            Reset your filters back to default and try again!
          </p>

          <div className="flex gap-2 w-full">
            <button
              type="button"
              onClick={() => setSelectedFilters(defaultFilters)}
              className="group/btn relative block uppercase py-2 w-full rounded-md bg-accent font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
            >
              <span>Reset to defaults</span>
            </button>
          </div>
        </div>
      ) : (
        <ol className="relative border-s border-gray-200 dark:border-gray-700 ml-2">
          {filtered.map((occurrence, index) => {
            const first = index === 0;
            const status = getStatusForOccurrence(occurrence.occurrenceDate);
            const sameDateAsPrev =
              index > 0 &&
              filtered[index - 1].occurrenceDate === occurrence.occurrenceDate;

            const handleToggle = (
              savedEventId: number,
              currentlyRemoved: boolean
            ) => {
              toggleMutation.mutate({
                savedEventId,
                isRemoved: !currentlyRemoved,
              });
            };

            return (
              <Card
                key={`${occurrence.saved_event_id}-${occurrence.occurrenceDate}`}
                occurrence={occurrence}
                first={first}
                status={status}
                sameDate={sameDateAsPrev}
                toggleSave={() =>
                  handleToggle(occurrence.saved_event_id, occurrence.is_removed)
                }
                isMutating={toggleMutation.isPending}
              />
            );
          })}
        </ol>
      )}
    </div>
  );
}

// ------------------- Card Component -------------------
const Card = memo(
  ({
    occurrence,
    first,
    status,
    sameDate,
    toggleSave,
    isMutating,
  }: {
    occurrence: SavedEventOccurrence;
    first: boolean;
    status: string;
    sameDate: boolean;
    toggleSave: () => void;
    isMutating: boolean;
  }) => {
    const {
      title,
      venue,
      tags,
      media,
      occurrenceDate,
      originalDates,
      is_removed,
    } = occurrence;

    return (
      <li
        className={`ms-2 px-2 flex flex-col justify-between ${
          first ? "" : sameDate ? "mt-4" : "mt-12"
        }`}
      >
        {!sameDate ? (
          <>
            <div className="absolute w-3 h-3 bg-gray-200 rounded-full -start-1.5 border border-white dark:border-gray-900 dark:bg-gray-700"></div>
            <time className="my-1 pb-4 font-semibold leading-none -mt-0.5">
              {isDateInCurrentYear(occurrenceDate)
                ? convertDates([occurrenceDate], { shortMonth: true })
                    .split(" ")
                    .slice(0, 2)
                    .join(" ")
                : convertDates([occurrenceDate], { shortMonth: true })}
            </time>
          </>
        ) : null}

        <div className="p-4 rounded-2xl border border-neutral-200 dark:border-white/[0.1]">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>

          <p
            className={`text-sm font-medium mb-1 uppercase ${
              getStatusTheme(status as any).badgeText
            }`}
          >
            {status}
          </p>

          <p className="text-sm text-foreground/75 line-clamp-1">
            📍 <a className="italic">{venue}</a>
          </p>

          {tags.length ? (
            <div className="flex flex-wrap gap-2 mt-4">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-lg"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          <button
            className="inline-flex items-center px-4 py-2 mt-4 bg-background border border-gray-200 rounded-lg hover:bg-gray-100 focus:z-10 focus:ring-2 focus:outline-none focus:ring-gray-100 dark:bg-gray-800 dark:border-gray-600 dark:hover:bg-gray-700 dark:focus:ring-gray-700"
            onClick={toggleSave}
            aria-label={
              is_removed ? "Restore saved event" : "Remove saved event"
            }
            disabled={isMutating}
          >
            <div className="relative h-4 w-4">
              <SVG
                icon={"saved"}
                className={is_removed ? "fill-foreground/[0.5]" : "fill-accent"}
              />
            </div>
          </button>
        </div>
      </li>
    );
  }
);
