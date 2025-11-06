"use client";
import Link from "next/link";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { Oops } from "@/components/ui/Oops";
import { useSession } from "next-auth/react";
import { Loader } from "@/components/ui/Loader";
import { useEffect, useMemo, useRef } from "react";
import { BackToTopButton } from "@/components/ui/BackToTop";
import { cn, formatNotificationTime, getNotifTheme, getUrl } from "@/lib/utils";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

export default function Notifications() {
  const api = useApi();
  const queryClient = useQueryClient();
  const { data: session, status } = useSession();
  const userId = session?.user.id ?? null;

  const fetchNotificationsPage = async ({
    pageParam = 1,
  }: {
    pageParam: unknown;
  }): Promise<NotificationsPage> => {
    const res = await api<NotificationsPage>(
      `/notifications/?page=${pageParam}`
    );
    if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
    return res.data!;
  };

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isRefetching,
  } = useInfiniteQuery<NotificationsPage, Error>({
    queryKey: ["notifications", userId],
    queryFn: ({ pageParam = 1 }) => fetchNotificationsPage({ pageParam }),
    getNextPageParam: (lastPage) => {
      if (lastPage.next) {
        const url = new URL(lastPage.next);
        return url.searchParams.get("page");
      }
      return undefined;
    },
    initialPageParam: 1,
    staleTime: 30_000,
    retry: 1,
    refetchInterval: 60_000,
  });

  // flatten the pages into one array
  const notifications = useMemo(() => {
    return (data?.pages ?? []).flatMap((p) => p.results ?? []);
  }, [data]);

  const queryKey = ["notifications"];

  // mutation to mark single notification as read
  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api(`/notifications/${id}/mark_read/`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return res.data;
    },
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<Notif[]>(queryKey);
      queryClient.setQueryData(queryKey, (old: any) => {
        if (!old) return old;
        const pages = old.pages.map((pg: NotificationsPage) => ({
          ...pg,
          results: pg.results.map((n) =>
            n.id === id ? { ...n, read: true, justRead: true } : n
          ),
        }));
        return { ...old, pages };
      });
      return { prev };
    },
    onError: (_err, _variables, context: any) => {
      if (context?.prev) queryClient.setQueryData(queryKey, context.prev);
    },
    onSettled: () => {
      // invalidate unread count
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread_count"],
      });
    },
  });

  return (
    <div className="px-4 text-left h-full grid relative items-center justify-items-center">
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
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center px-6 text-center">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG
              icon={"bell"}
              className={"stroke-neutral-500 fill-neutral-500"}
            />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            You have no notifications right now!
          </h3>
          <p className="mb-6 text-md max-w-md opacity-50">
            Check back again later, we'll let you know when we have news for you!
          </p>
        </div>
      ) : (
        <>
          <ul className="self-start space-y-3 w-full">
            {notifications.map((n) => (
              <li key={n.id}>
                <NotificationItem
                  notification={n}
                  onMarkRead={() => markReadMutation.mutate(n.id)}
                />
              </li>
            ))}
          </ul>
          <div className="self-start mt-12 mb-8">
            {hasNextPage ? (
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="group/btn relative block uppercase px-4 py-2 rounded-md bg-background font-medium text-foreground border border-neutral-200 dark:border-neutral-700 duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
              >
                {isFetchingNextPage ? "Loading..." : "Load more"}
              </button>
            ) : (
              <div className="text-sm text-foreground/50">
                No more notifications
              </div>
            )}
          </div>
        </>
      )}
      <BackToTopButton />
    </div>
  );
}

function NotificationItem({
  notification,
  onMarkRead,
}: {
  notification: Notif;
  onMarkRead: () => void;
}) {
  const {
    id,
    type,
    message,
    link_url,
    created_at,
    deliver_at,
    read,
    justRead,
  } = notification;
  const seen = read && !justRead;
  const style = getNotifTheme(type);
  const timestamp = deliver_at
    ? formatNotificationTime(deliver_at)
    : formatNotificationTime(created_at);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // mark as read once the container comes into the user's screen view
  useEffect(() => {
    if (read) return;

    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            onMarkRead();
            observer.unobserve(entry.target);
            observer.disconnect();
          }
        });
      },
      {
        root: null,
        rootMargin: "0px",
        threshold: [0.5],
      }
    );
    observer.observe(el);
    return () => {
      try {
        observer.disconnect();
      } catch (e) {}
    };
  }, [containerRef]);

  return (
    <div
      ref={containerRef}
      id={`notif-${id}`}
      className={cn(
        "flex items-start gap-3 w-full lg:p-4 not-lg:p-3 rounded-2xl border border-neutral-200 dark:border-neutral-700",
        seen ? "bg-background" : "bg-accent/10 border-accent/10"
      )}
    >
      <div
        className={`block p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 ${style.bg}`}
      >
        <div className="w-6 h-6">
          <SVG icon={style.icon} className={`stroke-2 ${style.iconStyle}`} />
        </div>
      </div>

      <div className="grid auto-rows-auto w-full items-start gap-1">
        <p className="text-xs uppercase text-foreground/50">
          {typeLabelMap(type)}
        </p>
        <div className="">{message}</div>
        {link_url ? (
          <Link
            href={getUrl(link_url)}
            className="block text-center border border-neutral-200 dark:border-neutral-700 bg:transparent hover:bg-neutral-200 active:bg-neutral-200  dark:hover:bg-neutral-700 dark:active:bg-neutral-700 transition-all rounded-lg font-light py-2 my-2"
          >
            Go Now {">"}
          </Link>
        ) : null}
        <div className="grid grid-cols-[auto_1fr] w-full text-xs text-foreground/50">
          <div>{timestamp}</div>
          <div className="text-right">{seen ? "Seen" : "New"}</div>
        </div>
      </div>
    </div>
  );
}

function typeLabelMap(type: NotificationType) {
  switch (type) {
    case "REMINDER":
      return "Reminder";
    case "EVENT_UPDATED":
      return "Event updated";
    case "EVENT_CANCELLED":
      return "Event cancelled";
    case "EVENT_POSTPONED":
      return "Event postponed";
    default:
      return "System message";
  }
}
