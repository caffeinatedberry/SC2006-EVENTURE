"use client";
import Image from "next/image";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import useMeasure from "react-use-measure";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { Card } from "@/app/(feed)/page";
import { convertDates } from "@/lib/dateRange";
import { ReadMore } from "@/components/ReadMore";
import CloseButton from "@/components/CloseButton";
import {
  InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState,
  memo,
  useCallback,
} from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useDragControls,
  useAnimate,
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
  items: Card[];
  query: string;
  resetKey?: string | number;
}) => {
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const [cards, setCards] = useState<Card[]>(() => items ?? []);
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
      const nextList = (items ?? []).filter((it) => !removedIdsRef.current.has(it.id));

      // if identical to prev (same ids in same order), keep prev to avoid rerender/flash
      const prevIds = prevCards.map((c) => c.id);
      const nextIds = nextList.map((c) => c.id);
      if (prevIds.length === nextIds.length && prevIds.every((v, i) => v === nextIds[i])) {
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
    (updater: (prev: Card[]) => Card[] | Card[]) => {
      // if updater is function
      if (typeof updater === "function") {
        setCards((prev) => {
          const next = (updater as (p: Card[]) => Card[])(prev);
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
        const next = updater as Card[];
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
        router.push('/login');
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
    media,
    price_type,
    ticket_url,
    organiser,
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
    media: string[];
    price_type: string;
    ticket_url: string | null;
    organiser: string | null;
    cards: Card[];
    setCards:
      | Dispatch<SetStateAction<Card[]>>
      | ((updater: (prev: Card[]) => Card[]) => void);
    markRemoved: (id: number) => void;
    user_id: number | null;
    handleSave: (id: number) => void;
    handleDismiss: (id: number) => void;
  }) => {
    const [open, setOpen] = useState(false);
    const cardDragControls = useDragControls();
    // Swipe interaction
    const x = useMotionValue(0);
    const opacity = useTransform(x, [-150, 0, 150], [0, 1, 0]);
    const rotateRaw = useTransform(x, [-150, 150], [-18, 18]);

    const isFront = id === cards[0]?.id;

    const rotate = useTransform(() => {
      const offset = isFront ? 0 : id % 2 ? 2.5 : -2.5;
      return rotateRaw.get() + offset;
    });

    const handleDragEnd = () => {
      if (x.get() > 50) {
        markRemoved(id);
        setCards((pv: Card[]) => pv.filter((v) => v.id !== id));
        handleSave(id);
      } else if (x.get() < -50) {
        markRemoved(id);
        setCards((pv: Card[]) => pv.filter((v) => v.id !== id));
        handleDismiss(id);
      }
    };
    return (
      <div>
        <motion.div
          key={id}
          className="absolute bg-background h-full w-full rounded-3xl p-1.5 border border-neutral-200 dark:border-white/[0.1] flex flex-col justify-between hover:cursor-grab active:cursor-grabbing"
          style={{
            transformOrigin: "bottom",
            gridRow: 1,
            gridColumn: 1,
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
            <div className="absolute right-0 bg-background p-2 w-16 h-16 overflow-hidden m-2 rounded-xl text-center leading-tight grid items-center justify-items-center border border-neutral-200 dark:border-white/[0.1] uppercase">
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
            {/* <div className="relative h-4 w-6">
            <SVG icon={"chevron-up"} className={"stroke-background"} />
          </div>
          <i>details</i> */}
          </motion.div>
        </motion.div>
        {/* Event Details Drawer - Draggable Component */}
        <DraggableDrawer open={open} setOpen={setOpen}>
          <div className="grid auto-rows text-left">
            <div className="grid auto-rows gap-2">
              <p className="text-3xl font-semibold mb-2">{title}</p>
              {/* Organiser */}
              {organiser ? (
                <div className="inline-flex font-light">
                  <p className="italic">Organised by {organiser}</p>
                </div>
              ) : (
                <></>
              )}
              {/* Venue */}
              <div className="inline-flex font-light">
                <div className="h-4 w-4 mt-1">
                  <SVG icon={"pin"} className={"stroke-accent"} />
                </div>
                <p className="font-medium text-accent mx-2">Venue:</p>
                <p>{venue}</p>
              </div>
              {/* Ticketing Price Type */}
              <div className="inline-flex font-light">
                <div className="h-4 w-4 mt-1">
                  <SVG icon={"ticket"} className={"stroke-accent"} />
                </div>
                <p className="font-medium text-accent mx-2">Ticket:</p>
                <p>{price_type === "P" ? "Paid" : "Free"}</p>
              </div>
              {/* Dates */}
              <div className="inline-flex font-light">
                <div className="relative h-4 w-4 mt-1">
                  <SVG icon={"calendar"} className={"stroke-accent"} />
                </div>
                <p className="font-medium text-accent mx-2">Dates:</p>
                <ul className="">
                  {dates.map((date, i) => (
                    <li key={i}>{convertDates([date])}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />
            <div className="grid auto-rows-auto gap-8">
              {tags.length === 0 ? (
                <></>
              ) : (
                <div className="inline-flex flex-wrap gap-2 font-medium">
                  {tags.map((tag, i) => (
                    <p
                      key={i}
                      id={"event" + id + "_tag" + i}
                      className="bg-neutral-300 dark:bg-neutral-600 text-foreground opacity-60 rounded-full px-3 py-1.5 w-fit"
                    >
                      #{tag}
                    </p>
                  ))}
                </div>
              )}
              {description.length === 0 ? (
                <></>
              ) : (
                <div className="">
                  <p className="text-xl font-semibold pb-2">Description</p>
                  <ReadMore
                    id={"event" + id + "_description"}
                    text={description.trim()}
                  />
                </div>
              )}
              {ticket_url ? (
                <div className="">
                  <p className="text-xl font-semibold pb-2">
                    Available to book on:
                  </p>
                  <a
                    href={ticket_url}
                    target="_blank"
                    className="text-accent underline italic wrap-anywhere"
                  >
                    {ticket_url}
                  </a>
                </div>
              ) : (
                <></>
              )}
            </div>
          </div>
        </DraggableDrawer>
      </div>
    );
  }
);

const DraggableDrawer = ({
  open,
  setOpen,
  children,
}: {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  children: any;
}) => {
  const [isProcessing, setIsProcessing] = useState(false);

  // To animate the closing of the drawer element
  const [scope, animate] = useAnimate();

  // Get height of drawer element
  const [drawerRef, { height }] = useMeasure();

  const handleClose = async () => {
    if (!isProcessing) {
      // disable close function until handleClose completes
      setIsProcessing(true);
      animate(scope.current, {
        opacity: [1, 0],
      });

      const yStart = typeof y.get() === "number" ? y.get() : 0;

      await animate("#drawer", {
        y: [yStart, height],
      });
      setOpen(false);
      setIsProcessing(false); // enable close function again
    }
  };

  const controls = useDragControls();
  const y = useMotionValue(0);

  return (
    <>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.125 }}
          onClick={handleClose}
          ref={scope}
          className="fixed inset-0 z-50 bg-neutral-950/70"
        >
          <div
            className="absolute left-4 top-4 z-50 cursor-pointer"
            onClick={handleClose}
          >
            <CloseButton />
          </div>
          <motion.div
            id="drawer"
            ref={drawerRef}
            initial={{ y: "100%" }}
            animate={{ y: "0%" }}
            style={{ y }}
            transition={{
              ease: "easeInOut",
            }}
            onClick={(e) => e.stopPropagation()}
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{
              top: 0,
              bottom: 0,
            }}
            dragElastic={{
              top: 0.1,
              bottom: 1,
            }}
            onDragEnd={() => {
              if (y.get() >= 150) {
                handleClose();
              }
            }}
            className="absolute -bottom-10 lg:h-[85vh] not-lg:h-[75vh] w-full overflow-hidden rounded-t-3xl bg-background"
          >
            <div className="absolute left-0 right-0 top-0 z-10 flex justify-center bg-background">
              <button
                onPointerDown={(e) => {
                  controls.start(e);
                }}
                className="h-6 w-full z-10 !cursor-grab active:!cursor-grabbing touch-none opacity-0"
              />
              <hr className="absolute top-3 h-1 w-14 rounded-full bg-foreground opacity-50" />
            </div>
            <div className="relative z-0 h-full overflow-y-scroll grid lg:grid-cols-12 p-8 pt-10 pb-20">
              <div className="lg:col-span-3 not-lg:hidden" />
              <div className="lg:col-span-6">{children}</div>
              <div className="lg:col-span-3 not-lg:hidden" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
};
