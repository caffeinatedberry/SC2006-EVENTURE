// components/EventDetailsDrawer.tsx
"use client";
import useMeasure from "react-use-measure";
import { ReadMore } from "@/components/ReadMore";
import CloseButton from "@/components/CloseButton";
import { Dispatch, SetStateAction, ReactNode, useState } from "react";
import {
  motion,
  useDragControls,
  useAnimate,
  useMotionValue,
} from "motion/react";
import SVG from "./SVG";
import { convertDates } from "@/lib/dateRange";

/**
 * Props:
 * - open, setOpen: control visibility
 * - children: optional custom content to render inside the drawer (preferred for reuse)
 * - event?: optional event object (if you prefer the drawer to render event fields itself)
 */
export type EventDetailsProps = {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  children?: ReactNode;
  event?: {
    id?: number;
    title?: string;
    description?: string;
    tags?: string[];
    venue?: string;
    dates?: string[];
    price_type?: string;
    ticket_url?: string | null;
    organiser?: string | null;
  };
  className?: string;
};

export default function Drawer({
  open,
  setOpen,
  children,
  event,
  className,
}: EventDetailsProps) {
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
            className={`absolute -bottom-10 lg:h-[85vh] not-lg:h-[75vh] w-full overflow-hidden rounded-t-3xl bg-background ${className}`}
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
              <div className="lg:col-span-6">
                {children ?? (
                  <div className="grid auto-rows text-left">
                    <div className="grid auto-rows gap-2">
                      <p className="text-3xl font-semibold mb-2">
                        {event?.title}
                      </p>

                      {event?.organiser ? (
                        <div className="inline-flex font-light">
                          <p className="italic">
                            Organised by {event.organiser}
                          </p>
                        </div>
                      ) : null}

                      {event?.venue ? (
                        <div className="inline-flex font-light">
                          <div className="h-4 w-4 mt-1">
                            <SVG icon={"pin"} className={"stroke-accent"} />
                          </div>
                          <p className="font-medium text-accent mx-2">Venue:</p>
                          <p>{event.venue}</p>
                        </div>
                      ) : null}

                      {event?.price_type ? (
                        <div className="inline-flex font-light">
                          <div className="h-4 w-4 mt-1">
                            <SVG icon={"ticket"} className={"stroke-accent"} />
                          </div>
                          <p className="font-medium text-accent mx-2">
                            Ticket:
                          </p>
                          <p>{event.price_type === "P" ? "Paid" : "Free"}</p>
                        </div>
                      ) : null}

                      {event?.dates?.length ? (
                        <div className="inline-flex font-light">
                          <div className="relative h-4 w-4 mt-1">
                            <SVG
                              icon={"calendar"}
                              className={"stroke-accent"}
                            />
                          </div>
                          <p className="font-medium text-accent mx-2">Dates:</p>
                          <ul>
                            {event.dates.map((date, i) => (
                              <li key={i}>{convertDates([date])}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />

                    <div className="grid auto-rows-auto gap-8">
                      {event?.tags && event.tags.length ? (
                        <div className="inline-flex flex-wrap gap-2 font-medium">
                          {event.tags.map((tag, i) => (
                            <p
                              key={i}
                              className="bg-neutral-300 dark:bg-neutral-600 text-foreground opacity-60 rounded-full px-3 py-1.5 w-fit"
                            >
                              #{tag}
                            </p>
                          ))}
                        </div>
                      ) : null}

                      {event?.description ? (
                        <div>
                          <p className="text-xl font-semibold pb-2">
                            Description
                          </p>
                          <ReadMore
                            id={"event" + event.id + "_description"}
                            text={event.description.trim()}
                          />
                        </div>
                      ) : null}

                      {event?.ticket_url ? (
                        <div>
                          <p className="text-xl font-semibold pb-2">
                            Available to book on:
                          </p>
                          <a
                            href={event.ticket_url}
                            target="_blank"
                            className="text-accent underline italic wrap-anywhere"
                          >
                            {event.ticket_url}
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
              <div className="lg:col-span-3 not-lg:hidden" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
