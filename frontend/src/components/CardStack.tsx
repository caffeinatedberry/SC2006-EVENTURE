"use client";
import Image from "next/image";
import { useApi } from "@/lib/apiAuth";
import Drawer from "@/components/Drawer";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { convertDates } from "@/lib/dateRange";
import type { Event } from "@/types/event.type";
import {
  InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  useEffect,
  useRef,
  useState,
  memo,
  useCallback,
  Dispatch,
  SetStateAction,
} from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useDragControls,
  animate,
} from "motion/react";


function removeIdFromInfiniteData<T extends { id: number }>(
  data: InfiniteData<{ cards: T[] }> | undefined,
  id: number
): InfiniteData<{ cards: T[] }> | undefined {
  if (!data) return data;
  const pages = data.pages.map((page) => {
    if (!page?.cards) return page;
    return {
      ...page,
      cards: page.cards.filter((c) => c.id !== id),
    };
  });

  return {
    ...data,
    pages,
  };
}

export const CardStack = ({
  items,
  query,
  resetKey,
}: {
  items: Event[];
  query: string;
  resetKey?: string | number;
}) => {
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const [cards, setCards] = useState<Event[]>(() => items ?? []);
  // keep set of ids the user removed locally (so we don't re-add them when new pages arrive)
  const removedIdsRef = useRef<Set<number>>(new Set());
  // track a stable "feed id" so we know when to hard reset local state (new search/filters)
  const prevResetKeyRef = useRef<any>(resetKey);

  // on-mount, initialize from items
  useEffect(() => {
    setCards(items ?? []);
    removedIdsRef.current.clear();
    prevResetKeyRef.current = resetKey;
  }, []); // run only once on mount

  useEffect(() => {
    // handle explicit resetKey changes: hard reset
    if (resetKey !== undefined && prevResetKeyRef.current !== resetKey) {
      prevResetKeyRef.current = resetKey;
      removedIdsRef.current.clear();
      setCards(items ?? []);
      return;
    }

    // If no incoming items, nothing to do
    if (!items || items.length === 0) return;

    const incomingIds = new Set(items.map((i) => i.id));
    removedIdsRef.current.forEach((rid) => {
      if (incomingIds.has(rid)) {
        removedIdsRef.current.delete(rid);
      }
    });

    setCards((prevCards) => {
      // if prevCards empty (first real load), just use items
      if (!prevCards || prevCards.length === 0) return items ?? [];

      // build new list in server order, excluding any ids still in removedIdsRef
      const nextList = (items ?? []).filter(
        (it) => !removedIdsRef.current.has(it.id)
      );

      // if identical to prev (same ids in same order), keep prev to avoid rerender/flash
      const prevIds = prevCards.map((c) => c.id);
      const nextIds = nextList.map((c) => c.id);
      if (
        prevIds.length === nextIds.length &&
        prevIds.every((v, i) => v === nextIds[i])
      ) {
        return prevCards;
      }

      return nextList;
    });
  }, [items, resetKey]);

  // when local swipe removes an id, we add to removedIdsRef so merges won't re-insert it
  const markRemoved = useCallback((id: number) => {
    removedIdsRef.current.add(id);
    setCards((pv) => pv.filter((c) => c.id !== id));
  }, []);

  // pass a wrapper setCards to Card to mark removal consistently
  const safeSetCards = useCallback(
    (updater: (prev: Event[]) => Event[] | Event[]) => {
      // if updater is function
      if (typeof updater === "function") {
        setCards((prev) => {
          const next = (updater as (p: Event[]) => Event[])(prev);
          // if length decreased, those removals are local swipes -> mark them removed
          if (prev.length > next.length) {
            const removed = prev.filter(
              (p) => !next.some((n) => n.id === p.id)
            );
            removed.forEach((r) => removedIdsRef.current.add(r.id));
          }
          return next;
        });
      } else {
        // if updater is array
        const next = updater as Event[];
        setCards((prev) => {
          if (prev.length > next.length) {
            const removed = prev.filter(
              (p) => !next.some((n) => n.id === p.id)
            );
            removed.forEach((r) => removedIdsRef.current.add(r.id));
          }
          return next;
        });
      }
    },
    []
  );

  // Handle save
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
      await queryClient.cancelQueries({ queryKey: [query, userId] });

      const previous = queryClient.getQueryData([query, userId]) as any;

      const newData = removeIdFromInfiniteData(previous, eventId);
      queryClient.setQueryData([query, userId], newData);
      return { previous };
    },
    onError: (err, eventId, context) => {
      if (context?.previous) {
        queryClient.setQueryData([query, userId], context.previous);
      }
    },
    onSettled: () => {
      if (!userId) return;
      queryClient.invalidateQueries({ queryKey: [query, userId] });
      queryClient.invalidateQueries({ queryKey: ["saved_events"] });
    },
  });

  // Handle dismiss
  const dismissMutation = useMutation({
    mutationFn: async (eventId: number) => {
      // if not authenticated
      if (!userId) return;

      const res = await api(`/dismissed_events/`, {
        method: "POST",
        body: { user: userId, event: eventId },
      });
      if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
      return res.data;
    },
    onMutate: async (eventId: number) => {
      await queryClient.cancelQueries({ queryKey: [query, userId] });
      const previous = queryClient.getQueryData([query, userId]) as any;
      const newData = removeIdFromInfiniteData(previous, eventId);
      queryClient.setQueryData([query, userId], newData);
      return { previous };
    },
    onError: (err, eventId, context) => {
      if (context?.previous) {
        queryClient.setQueryData([query, userId], context.previous);
      }
    },
    onSettled: () => {
      if (!userId) return;
      queryClient.invalidateQueries({ queryKey: [query, userId] });
    },
  });

  const handleSave = (eventId: number) => saveMutation.mutate(eventId);
  const handleDismiss = (eventId: number) => dismissMutation.mutate(eventId);

  return (
    <div className="relative aspect-[9/16] lg:w-3/5 not-lg:w-[88%] not-lg:max-h-[55rem] z-10">
      {[...cards].reverse().map((card) => {
        return (
          <Card
            key={card.id}
            cards={cards}
            setCards={safeSetCards}
            markRemoved={markRemoved}
            user_id={userId}
            handleSave={handleSave}
            handleDismiss={handleDismiss}
            {...card}
          />
        );
      })}
    </div>
  );
};

const Card = memo(
  ({
    id,
    title,
    description,
    tags,
    venue,
    dates,
    times,
    media,
    price_type,
    ticket_url,
    organiser,
    organiser_name,
    cards,
    setCards,
    markRemoved,
    user_id,
    handleSave,
    handleDismiss,
  }: {
    id: number;
    title: string;
    description: string;
    tags: string[];
    venue: string;
    dates: string[];
    times: string[];
    media: string[];
    price_type: string;
    ticket_url: string | null;
    organiser: string | null;
    organiser_name: string | null;
    setCards:
      | Dispatch<SetStateAction<Event[]>>
      | ((updater: (prev: Event[]) => Event[]) => void);
    markRemoved: (id: number) => void;
    user_id: number | null;
    cards: Event[];
    handleSave: (id: number) => void;
    handleDismiss: (id: number) => void;
  }) => {
    const [open, setOpen] = useState(false);
    const [swipedDirection, setSwipedDirection] = useState<
      "left" | "right" | null
    >(null);
    const cardDragControls = useDragControls();
    // Swipe interaction
    const x = useMotionValue(0);
    const opacity = useTransform(() => {
      if (swipedDirection !== null) return 0;
      const xVal = Math.abs(x.get());
      if (xVal >= 150) return 0;
      return 1 - xVal / 150;
    });
    const rotateRaw = useTransform(x, [-150, 150], [-18, 18]);

    const isFront = id === cards[0]?.id;

    // Hide badge after animation completes (0.3s)
    useEffect(() => {
      if (swipedDirection !== null) {
        const timer = setTimeout(() => {
          setSwipedDirection(null);
        }, 300);
        return () => clearTimeout(timer);
      }
    }, [swipedDirection]);

    const rotate = useTransform(() => {
      const offset = isFront ? 0 : id % 2 ? 2.5 : -2.5;
      return rotateRaw.get() + offset;
    });

    // heart and x badge animations
    const heartOpacity = useTransform(() => {
      if (swipedDirection === "right") return 1;
      const xVal = x.get();
      // Fade out when card is off-screen (beyond 150)
      if (xVal > 150) return 0;
      if (xVal <= 0) return 0;
      if (xVal >= 50) return 1;
      return xVal / 50;
    });
    const heartScale = useTransform(x, [0, 50, 150], [0.5, 0.8, 1.2]);
    const heartRotate = useTransform(x, [0, 150], [-20, 0]);

    const xBadgeOpacity = useTransform(() => {
      if (swipedDirection === "left") return 1;
      const xVal = x.get();
      // Fade out when card is off-screen (beyond -150)
      if (xVal < -150) return 0;
      if (xVal >= 0) return 0;
      if (xVal <= -50) return 1;
      return Math.abs(xVal) / 50;
    });
    const xBadgeScale = useTransform(x, [-150, -50, 0], [1.2, 0.8, 0.5]);
    const xBadgeRotate = useTransform(x, [-150, 0], [0, 20]);

    const handleDragEnd = () => {
      if (x.get() > 50) {
        setSwipedDirection("right");
        handleSave(id);
        // keep animating and show badge for 1s
        animate(x, 300, { duration: 0.3 });
      } else if (x.get() < -50) {
        setSwipedDirection("left");
        if (user_id) {
          handleDismiss(id);
        } else {
          // for guests: immediately remove card from stack
          markRemoved(id);
          setCards((pv: Event[]) => pv.filter((v) => v.id !== id));
        }
        animate(x, -300, { duration: 0.3 });
      }
    };

    const swipeRightProgrammatic = () => {
      if (swipedDirection !== null) return;
      setSwipedDirection("right");
      handleSave(id);
      try {
        animate(x, 300, { duration: 0.3 });
      } catch (e) {
        x.set(300);
      }
    };

    return (
      <div
        className="absolute h-full w-full"
        style={{ gridRow: 1, gridColumn: 1 }}
      >
        {/* heart badge  */}
        {isFront && (
          <motion.div
            className="absolute top-8 -right-12 pointer-events-none z-20"
            style={{
              opacity: heartOpacity,
              scale: heartScale,
              rotate: heartRotate,
              x,
            }}
          >
            <div className="bg-green-500 rounded-full p-5 shadow-[0_10px_40px_rgba(34,197,94,0.6)] border-[5px] border-white backdrop-blur-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="white"
                className="w-14 h-14 drop-shadow-lg"
              >
                <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
              </svg>
            </div>
          </motion.div>
        )}

        {/* x badge  */}
        {isFront && (
          <motion.div
            className="absolute top-8 -left-12 pointer-events-none z-20"
            style={{
              opacity: xBadgeOpacity,
              scale: xBadgeScale,
              rotate: xBadgeRotate,
              x,
            }}
          >
            <div className="bg-red-500 rounded-full p-5 shadow-[0_10px_40px_rgba(239,68,68,0.6)] border-[5px] border-white backdrop-blur-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="white"
                className="w-14 h-14 drop-shadow-lg"
              >
                <path
                  fillRule="evenodd"
                  d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </motion.div>
        )}

        <motion.div
          key={id}
          className="absolute bg-background h-full w-full rounded-3xl p-1.5 border border-neutral-200 dark:border-neutral-700 flex flex-col justify-between hover:cursor-grab active:cursor-grabbing"
          style={{
            transformOrigin: "bottom",
            x,
            opacity,
            rotate,
            transition: "0.125s ease-out all",
            boxShadow: isFront
              ? "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)"
              : undefined,
            scale: isFront ? 1 : 0.95,
            touchAction: "pan-y",
          }}
          drag="x"
          dragControls={cardDragControls} // ← 2) hook controls to parent
          dragListener={false}
          dragConstraints={{
            left: 0,
            right: 0,
          }}
          onDragEnd={handleDragEnd}
        >
          <div
            className="relative h-full w-full rounded-t-[18px] rounded-b-lg overflow-hidden"
            onPointerDown={(e) => cardDragControls.start(e)}
          >
            <Image
              id={"event" + id + "_image"}
              src={media[0]}
              alt="Card Image"
              className="object-cover select-none"
              fill
              priority
              draggable={false} // ← 4) disable native drag
              onDragStart={(e) => e.preventDefault()}
            />
            {/* Inset shadow if we wish to change to it in the future */}
            {/* <div className="absolute bottom-0 z-20 inset-x-0 h-48 bg-gradient-to-t via-30% from-background dark:from-background via-background dark:via-background to-transparent w-full pointer-events-none text-foreground text-start grid grid-rows-6 px-4" /> */}
            {/* Start Date Container */}
            <div className="absolute right-0 bg-background p-2 w-16 h-16 overflow-hidden m-2 rounded-xl text-center leading-tight grid items-center justify-items-center border border-neutral-200 dark:border-neutral-700 uppercase">
              <p className="text-2xl font-bold">
                {convertDates([dates[0]], { shortMonth: true }).split(" ")[0]}
              </p>
              <p className="text-sm -mt-1.5">
                {convertDates([dates[0]], { shortMonth: true }).split(" ")[1]}
              </p>
            </div>
          </div>
          <div className="text-foreground text-start px-2 grid auto-rows-auto not-lg:text-sm my-2">
            {/* <p className="font-medium text-accent truncate">{convertDates(dates)}</p> */}
            <p className="font-medium text-2xl text-foreground self-end truncate">
              {title}
            </p>
            <p className="truncate opacity-50">{venue}</p>
          </div>
          <motion.div
            drag="y"
            dragConstraints={{
              top: 0,
              bottom: 0,
            }}
            dragElastic={{
              top: 0,
              bottom: 0,
            }}
            onDragEnd={() => {
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            className="w-full grid grid-row-2 items-center justify-items-center text-sm cursor-pointer touch-none text-white bg-accent rounded-b-[18px] rounded-t-lg p-2 font-medium active:opacity-75 hover:opacity-75 selection:opacity-75 duration-75"
          >
            FIND OUT MORE!
          </motion.div>
        </motion.div>
        {/* Event Details Drawer - Draggable Component */}
        <Drawer
          open={open}
          setOpen={setOpen}
          onTriggerSave={swipeRightProgrammatic}
          event={{
            id: id,
            title: title,
            description: description,
            tags: tags,
            venue: venue,
            dates: dates,
            times: times,
            price_type: price_type,
            ticket_url: ticket_url,
            organiser: organiser,
            organiser_name: organiser_name,
          }}
        />
      </div>
    );
  }
);
