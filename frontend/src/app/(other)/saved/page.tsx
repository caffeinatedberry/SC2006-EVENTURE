"use client";
import { memo } from "react";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import type { Card } from "@/app/page";
import { Oops } from "@/components/ui/Oops";
import { EventApiResponse } from "@/app/page";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";
import { isDateInCurrentYear } from "@/lib/utils";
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
  const res = await api<{ results: SavedEventDetailsApiResponse[] }>(
    "/saved_events/events/"
  );
  if (!res.ok) {
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  // flatten results into one occurrence per date
  const list: SavedEventOccurrence[] = [];
  for (const ev of res.data!.results) {
    const dates = ev.dates
      ? ev.dates
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      : [];

    const media = (ev.media || []).map((m) => (m ? m.url : ""));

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

  return list;
}

export default function Timeline() {
  const api = useApi();
  const queryClient = useQueryClient();

  const {
    data: occurrences,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useQuery<SavedEventOccurrence[], Error>({
    queryKey: ["saved_events"],
    queryFn: () => fetchEvents(api),
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: true,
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
    },
  });

  // sort occurrences chronologically by occurrenceDate (ascending)
  const sorted = [...(occurrences ?? [])].sort(
    (a, b) =>
      new Date(a.occurrenceDate).getTime() -
      new Date(b.occurrenceDate).getTime()
  );

  return (
    <div className="px-4 text-left h-full grid">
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
      ) : (
        <ol className="relative border-s border-gray-200 dark:border-gray-700">
          {sorted.map((occurrence, index) => {
            const first = index === 0;
            const status = getStatusForOccurrence(occurrence.occurrenceDate);
            const sameDateAsPrev =
              index > 0 &&
              sorted[index - 1].occurrenceDate === occurrence.occurrenceDate;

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
        className={`ms-2 px-4 flex flex-col justify-between ${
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

        <div className="p-4 rounded-3xl border border-neutral-200 dark:border-white/[0.1]">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>

          <p
            className={`text-sm font-medium mb-1 uppercase ${
              status === "upcoming"
                ? "text-green-600"
                : status === "ongoing"
                ? "text-yellow-600"
                : "text-gray-500"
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
