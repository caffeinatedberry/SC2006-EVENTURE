"use client";
import { memo } from "react";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import type { Card } from "@/app/page";
import { Oops } from "@/components/ui/Oops";
import { EventApiResponse } from "@/app/page";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";


type SavedEventDetailsApiResponse = EventApiResponse & {
  saved_event_id: number;
};

type SavedEventCard = Card & {
  saved_event_id: number;
  is_removed: boolean;
};

// helper function to determine event status
const getStatus = (dates: string[]) => {
  const now = new Date();
  now.setHours(8, 0, 0, 0);
  const start = new Date(dates[0]);
  const end = new Date(dates[dates.length - 1]);

  if (now < start) return "upcoming";
  if (now > end) return "past";
  return "ongoing";
};

async function fetchEvents(api: ReturnType<typeof useApi>): Promise<SavedEventCard[]> {
  const res = await api<{ results: SavedEventDetailsApiResponse[] }>(
    "/saved_events/events/"
  );
  if (!res.ok) {
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  return res.data!.results.map((event) => ({
    saved_event_id: event.saved_event_id,
    is_removed: false,
    id: event.id,
    title: event.title,
    description: event.description,
    tags: event.tags,
    venue: event.venue,
    dates: event.dates ? event.dates.split(",").filter(Boolean) : [],
    media: (event.media || []).map((m) => (m ? m.url : "")),
  }));
}

export default function Timeline() {
  const api = useApi();
  const queryClient = useQueryClient();

  const {
    data: cards,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useQuery<SavedEventCard[], Error>({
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

      // take a snapshot of the previous value
      const previous = queryClient.getQueryData<SavedEventCard[]>([
        "saved_events",
      ]);

      // set is_removed on the target item
      if (previous) {
        const next = previous.map((item) =>
          item.saved_event_id === savedEventId
            ? { ...item, is_removed: isRemoved }
            : item
        );
        queryClient.setQueryData<SavedEventCard[]>(["saved_events"], next);
      }

      return { previous };
    },
    onError: (_err, _variables, context: any) => {
      // rollback to previous on error
      if (context?.previous) {
        queryClient.setQueryData<SavedEventCard[]>(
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

  // Sort events chronologically
  const sortedCards = [...(cards ?? [])].sort(
    (a, b) => new Date(a.dates[0]).getTime() - new Date(b.dates[0]).getTime()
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
      ) : sortedCards.length === 0 ? (
        <div className="flex flex-col items-center justify-center justify-self-center px-6 text-center">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon={"saved"} className={"fill-foreground opacity-50"} />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            You haven't saved any events yet.
          </h3>
          <p className="mb-6 text-md max-w-md opacity-50">
            Start saving events you love to keep track of them and revisit later!
          </p>
        </div>
      ) : (
        <ol className="relative border-s border-gray-200 dark:border-gray-700">
          {sortedCards.map((card, index) => {
            const first = index == 0;
            const status = getStatus(card.dates);
            const sameDateAsPrev =
              index > 0 && sortedCards[index - 1].dates[0] === card.dates[0];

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
                key={index}
                {...card}
                first={first}
                status={status}
                sameDate={sameDateAsPrev}
                isRemoved={card.is_removed ?? false}
                toggleSave={() =>
                  handleToggle(card.saved_event_id, card.is_removed)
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
    id,
    title,
    description,
    tags,
    venue,
    dates,
    media,
    first,
    status,
    sameDate,
    isRemoved,
    toggleSave,
    isMutating,
  }: {
    id: number;
    title: string;
    description: string;
    tags: string[];
    venue: string;
    dates: string[];
    media: string[];
    first: boolean;
    status: string;
    sameDate: boolean;
    isRemoved: boolean;
    toggleSave: () => void;
    isMutating: boolean;
  }) => {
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
              {convertDates([dates[0]], { shortMonth: true })
                .split(" ")
                .slice(0, 2)
                .join(" ")}
            </time>
          </>
        ) : (
          <></>
        )}

        <div className="p-4 rounded-3xl border border-neutral-200 dark:border-white/[0.1]">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>

          <p
            className={`text-sm font-medium mb-1 uppercase ${
              status.toLowerCase() === "upcoming"
                ? "text-green-600"
                : status === "ongoing"
                ? "text-yellow-600"
                : "text-gray-500"
            }`}
          >
            {status}
          </p>

          <p className="text-sm text-foreground/75">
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
          ) : (
            <></>
          )}

          <button
            className="inline-flex items-center px-4 py-2 mt-4 bg-background border border-gray-200 rounded-lg hover:bg-gray-100 focus:z-10 focus:ring-2 focus:outline-none focus:ring-gray-100 dark:bg-gray-800 dark:border-gray-600 dark:hover:bg-gray-700 dark:focus:ring-gray-700"
            onClick={toggleSave}
            aria-label={
              isRemoved ? "Restore saved event" : "Remove saved event"
            }
            disabled={isMutating}
          >
            <div className="relative h-4 w-4">
              <SVG
                icon={"saved"}
                className={isRemoved ? "fill-foreground/[0.5]" : "fill-accent"}
              />
            </div>
          </button>
        </div>
      </li>
    );
  }
);
