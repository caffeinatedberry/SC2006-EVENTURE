"use client";
import Image from "next/image";
import { toast } from "sonner";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import Drawer from "@/components/Drawer";
import { Oops } from "@/components/ui/Oops";
import { useSession } from "next-auth/react";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";
import { memo, useMemo, useState } from "react";
import { BackToTopButton } from "@/components/ui/BackToTop";
import { ExportToCalendarButton } from "@/components/ExportToCalendarButton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  SavedEventDetailsApiResponse,
  SavedEventOccurrence,
} from "@/types/event.type";
import {
  formatDate,
  formatTime,
  getStatusTheme,
  isDateInCurrentYear,
  parseOccurrenceTimestamp,
} from "@/lib/utils";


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

      const times = ev.times
        ? ev.times
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean)
        : [];

      const media = (ev.media || []).map((m: any) => (m ? m.url : ""));

      // for each date, push one occurrence object
      for (let i = 0; i < dates.length; i++) {
        const occurrenceDate = dates[i];
        const occurrenceTime = times[i];

        list.push({
          saved_event_id: ev.saved_event_id,
          reminder_at: ev.saved_event_reminder_at,
          is_removed: false,
          id: ev.id,
          title: ev.title,
          description: ev.description,
          tags: ev.tags,
          venue: ev.venue,
          dates,
          times,
          originalDates: dates,
          media,
          price_type: ev.price_type,
          ticket_url: ev.ticket_url,
          organiser: ev.organiser,
          organiser_name: ev.organiser_name,
          occurrenceDate,
          occurrenceTime,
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
    isRefetching,
    refetch,
  } = useQuery<SavedEventOccurrence[], Error>({
    queryKey: ["saved_events"],
    queryFn: () => fetchEvents(api),
    staleTime: 60_000,
    retry: 1,
    refetchOnMount: "always",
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
    onSuccess: (data, _variables, context: any) => {
      // display success toast
      const message = _variables.isRemoved
        ? `Event removed from your saved list 🗑️`
        : `Event added back to your saved list 💫`;
      toast.success(message);
    },
    onSettled: () => {
      // uncomment this if we want to remove from list and forego the undo feature
      // queryClient.invalidateQueries({ queryKey: ["saved_events"] });
      queryClient.invalidateQueries({ queryKey: ["event_feed", userId] });
    },
  });

  // sort occurrences chronologically (ascending)
  const sorted = useMemo(() => {
    return [...(occurrences ?? [])].sort((a, b) => {
      const ta = parseOccurrenceTimestamp(
        a.occurrenceDate,
        (a as any).occurrenceTime
      );
      const tb = parseOccurrenceTimestamp(
        b.occurrenceDate,
        (b as any).occurrenceTime
      );
      return ta - tb;
    });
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

  const setReminderMutation = useMutation({
    mutationFn: async ({
      savedEventId,
      datetime,
      reminder,
    }: {
      savedEventId: number;
      datetime: string;
      reminder: boolean;
    }) => {
      const res = await api(`/saved_events/${savedEventId}/set_reminder/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: { datetime },
      });
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return res.data;
    },
    onMutate: async ({ savedEventId, datetime }) => {
      await queryClient.cancelQueries({ queryKey: ["saved_events"] });
      const previous = queryClient.getQueryData<SavedEventOccurrence[]>([
        "saved_events",
      ]);
      if (previous) {
        // manually add datetime to reminder_at field
        const next = previous.map((item) => {
          if (item.saved_event_id !== savedEventId) return item;
          const existing = item.reminder_at ?? "";
          const parts = existing
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          let newParts: string[];
          if (parts.includes(datetime)) {
            newParts = parts.filter((p) => p !== datetime);
          } else {
            newParts = parts.concat(datetime).filter(Boolean);
          }
          const newReminderAt = newParts.join(",");
          return {
            ...item,
            reminder_at: newReminderAt,
          };
        });
        queryClient.setQueryData<SavedEventOccurrence[]>(
          ["saved_events"],
          next
        );
      }
      return { previous };
    },
    onError: (_err, _variables, context: any) => {
      if (context?.previous) {
        queryClient.setQueryData<SavedEventOccurrence[]>(
          ["saved_events"],
          context.previous
        );
      }
      // display error toast
      const message = _variables.reminder
        ? `Unable to cancel reminder`
        : `Unable to set reminder`;
      toast.error(`${message}, ${_err.message.toLowerCase()}`);
    },
    onSuccess: (data, _variables, context: any) => {
      // display success toast
      const message = _variables.reminder
        ? `Reminder cancelled 🔕`
        : `Reminder set 🔔`;
      toast.success(message);
    },
  });

  return (
    <div className="px-4 text-left h-full grid grid-rows-[auto_1fr] relative not-lg:mb-16">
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
        <>
          <ol className="relative border-s border-neutral-200 dark:border-neutral-700 ml-2">
            {filtered.map((occurrence, index) => {
              const first = index === 0;
              const status = getStatusForOccurrence(occurrence.occurrenceDate);
              const sameDateAsPrev: boolean =
                index > 0 &&
                filtered[index - 1].occurrenceDate ===
                  occurrence.occurrenceDate;
              const reminder: boolean = occurrence.reminder_at
                ? occurrence.reminder_at.includes(
                    `${occurrence.occurrenceDate} ${
                      occurrence.occurrenceTime ?? "00:00:00"
                    }`
                  )
                : false;

              const handleToggle = (
                savedEventId: number,
                currentlyRemoved: boolean
              ) => {
                toggleMutation.mutate({
                  savedEventId,
                  isRemoved: !currentlyRemoved,
                });
              };

              const handleSetReminder = (savedEventId: number) => {
                const datetime = `${occurrence.occurrenceDate} ${
                  occurrence.occurrenceTime ?? "00:00:00"
                }`;
                setReminderMutation.mutate({
                  savedEventId,
                  datetime,
                  reminder,
                });
              };

              return (
                <Card
                  key={`${occurrence.saved_event_id}-${occurrence.occurrenceDate}`}
                  occurrence={occurrence}
                  first={first}
                  status={status}
                  sameDate={sameDateAsPrev}
                  reminder={reminder}
                  toggleSave={() =>
                    handleToggle(
                      occurrence.saved_event_id,
                      occurrence.is_removed
                    )
                  }
                  setReminder={() => {
                    handleSetReminder(occurrence.saved_event_id);
                  }}
                  isMutating={
                    toggleMutation.isPending || setReminderMutation.isPending
                  }
                />
              );
            })}
          </ol>
          <BackToTopButton />
        </>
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
    reminder,
    toggleSave,
    setReminder,
    isMutating,
  }: {
    occurrence: SavedEventOccurrence;
    first: boolean;
    status: string;
    sameDate: boolean;
    reminder: boolean;
    toggleSave: () => void;
    setReminder: () => void;
    isMutating: boolean;
  }) => {
    const [open, setOpen] = useState(false);
    const {
      id,
      title,
      description,
      venue,
      tags,
      media,
      price_type,
      ticket_url,
      organiser,
      organiser_name,
      occurrenceDate,
      occurrenceTime,
      is_removed,
    } = occurrence;

    let eventDate: string = formatDate(occurrenceDate);

    if (eventDate !== "today" && eventDate !== "tomorrow") {
      eventDate = isDateInCurrentYear(occurrenceDate)
        ? convertDates([occurrenceDate], { shortMonth: true })
            .split(" ")
            .slice(0, 2)
            .join(" ")
        : convertDates([occurrenceDate], { shortMonth: true });
    }

    return (
      <li
        id={occurrenceDate}
        className={`ms-2 px-2 flex flex-col justify-between ${
          first ? "" : sameDate ? "pt-4" : "pt-12"
        }`}
      >
        {!sameDate ? (
          <>
            <div className="absolute w-5 h-5 rounded-full -start-[0.65rem] border-4 border-background bg-neutral-200 dark:bg-neutral-700" />
            <div className="grid grid-cols-[auto_1fr] gap-2 mt-0.5 pb-4 leading-none">
              <time className="font-semibold text-left capitalize">
                {eventDate}
              </time>
              <span className="text-foreground/50 not-lg:text-right">
                {new Date(occurrenceDate).toLocaleDateString("en-US", {
                  weekday: "long",
                })}
              </span>
            </div>
          </>
        ) : null}

        <div className="lg:p-4 not-lg:p-3 rounded-2xl border border-neutral-200 dark:border-neutral-700">
          <div className="grid grid-cols-[auto_1fr] items-center mb-2">
            <p
              className={`text-sm font-medium w-fit h-fit rounded-lg px-2 py-1 uppercase ${
                getStatusTheme(status as any).badgeText
              }`}
            >
              {status}
            </p>
            <div className="grid justify-items-end">
              <p className="text-foreground/50">
                {formatTime(occurrenceDate, occurrenceTime)}
              </p>
            </div>
          </div>
          <div className="relative aspect-[16/9] overflow-clip rounded-lg w-full lg:mb-4 not-lg:mb-2">
            <Image
              src={media[0]}
              alt={`Eventure Thumbnail for ${title}`}
              className="object-cover select-none grid justify-items-center bg-foreground/10 z-0"
              fill
              priority
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
            />
            <button
              className="absolute right-0 bg-background w-10 h-10 overflow-hidden lg:m-4 not-lg:m-3 rounded-md text-center leading-tight grid items-center justify-items-center border border-neutral-200 dark:border-neutral-700 uppercase"
              onClick={toggleSave}
              aria-label={
                is_removed ? "Restore saved event" : "Remove saved event"
              }
              disabled={isMutating}
            >
              <div className="relative h-6 w-6">
                <SVG
                  icon={"saved"}
                  className={`${
                    is_removed
                      ? "fill-transparent stroke-neutral-500"
                      : "fill-accent stroke-accent"
                  } transition-all duration-150`}
                />
              </div>
            </button>
            <button
              className="absolute right-0 top-14 bg-background w-10 h-10 overflow-hidden lg:m-4 not-lg:m-3 rounded-md text-center leading-tight grid items-center justify-items-center border border-neutral-200 dark:border-neutral-700 uppercase"
              onClick={() => setOpen(true)}
              aria-label={
                is_removed ? "Restore saved event" : "Remove saved event"
              }
              disabled={isMutating}
            >
              <div className="relative h-6 w-6">
                <SVG
                  icon={"info"}
                  className={
                    "fill-transparent stroke-neutral-500 transition-all duration-150"
                  }
                />
              </div>
            </button>
          </div>

          <h3 className="lg:text-2xl not-lg:text-lg font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
            {title}
          </h3>

          <p className="lg:text-md not-lg:text-sm text-foreground/75 line-clamp-1">
            📍 <a className="italic">{venue}</a>
          </p>

          {tags.length ? (
            <div className="flex flex-wrap gap-2 mt-4">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="lg:text-sm not-lg:text-xs bg-neutral-100 dark:bg-neutral-700 px-2 py-1 rounded-lg"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          {status === "past" ? null : (
            <div
              className={`grid lg:gap-2 lg:grid-cols-[repeat(auto-fit,_minmax(0,_1fr))]`}
            >
              {/* Ticket URL button */}
              {occurrence.ticket_url ? (
                <a
                  href={occurrence.ticket_url}
                  target="_blank"
                  className="block w-full text-center border border-neutral-200 dark:border-neutral-700 bg-transparent hover:bg-neutral-200 active:bg-neutral-200 
                  dark:hover:bg-neutral-700 dark:active:bg-neutral-700 transition-all rounded-lg py-3 mt-4 font-light"
                >
                  <div className="flex items-center justify-center gap-2">
                    <SVG
                      icon="ticket"
                      className="h-4 w-4 stroke-foreground stroke-[1.5]"
                    />
                    <span className="leading-none">Get Tickets</span>
                  </div>
                </a>
              ) : null}

              {/* Export to Calendar (ICS format) button */}
              <ExportToCalendarButton
                occurrence={{
                  id: occurrence.saved_event_id,
                  title: occurrence.title,
                  description: occurrence.description,
                  venue: occurrence.venue,
                  ticket_url: occurrence.ticket_url,
                  occurrenceDate: occurrence.occurrenceDate,
                  occurrenceTime: occurrence.occurrenceTime ?? undefined,
                }}
              />

              {/* Set/Cancel Reminder button */}
              <button
                onClick={setReminder}
                disabled={is_removed}
                className="block text-center border border-neutral-200 dark:border-neutral-700 bg:transparent hover:bg-neutral-200 active:bg-neutral-200 dark:hover:bg-neutral-700 dark:active:bg-neutral-700 disabled:opacity-50 disabled:hover:bg-transparent disabled:active:bg-transparent transition-all rounded-lg px-4 py-3 mt-4 font-light"
              >
                <div className="flex items-center justify-center gap-2">
                  <SVG
                    icon={reminder ? "bell-off" : "bell-ring"}
                    className="h-4 w-4 stroke-foreground stroke-[1.5]"
                  />
                  <span className="leading-none">
                    {reminder ? "Cancel Reminder" : "Set Reminder"}
                  </span>
                </div>
              </button>
            </div>
          )}
        </div>
        {/* Event Details Drawer - Draggable Component */}
        <Drawer
          open={open}
          setOpen={setOpen}
          event={{
            id: id,
            title: title,
            description: description,
            tags: tags,
            venue: venue,
            dates: [occurrenceDate],
            times: [occurrenceTime],
            price_type: price_type,
            ticket_url: ticket_url,
            organiser: organiser,
            organiser_name: organiser_name,
          }}
        />
      </li>
    );
  }
);
