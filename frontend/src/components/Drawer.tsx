"use client";
import SVG from "./SVG";
import { formatTime } from "@/lib/utils";
import useMeasure from "react-use-measure";
import { convertDates } from "@/lib/dateRange";
import { ReadMore } from "@/components/ReadMore";
import CloseButton from "@/components/CloseButton";
import { useEffect, useRef, useState } from "react";
import { getVenueUrl, Map } from "@/components/ui/Map";
import { EventDetailsProps } from "@/types/event.type";
import {
  motion,
  useDragControls,
  useAnimate,
  useMotionValue,
} from "motion/react";


export default function Drawer({
  open,
  setOpen,
  onTriggerSave,
  children,
  event,
  className,
}: EventDetailsProps) {
  const { q, url } = getVenueUrl(event.venue ?? "");
  const [isProcessing, setIsProcessing] = useState(false);

  // To animate the closing of the drawer element
  const [scope, animate] = useAnimate();

  // Get height of drawer element
  const [drawerRef, { height }] = useMeasure();

  const scrollYRef = useRef<number | null>(null);

  // Lock background scroll while Drawer is open
  useEffect(() => {
    if (!open) return;

    // save scroll position
    const scrollY = window.scrollY || window.pageYOffset;
    scrollYRef.current = scrollY;

    // lock body
    const body = document.body;
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    return () => {
      // restore body
      body.style.position = "";
      body.style.top = "";
      body.style.left = "";
      body.style.right = "";
      body.style.width = "";

      // restore scroll position
      const prev = scrollYRef.current ?? 0;
      window.scrollTo(0, prev);
      scrollYRef.current = null;
    };
  }, [open]);

  const handleClose = async () => {
    if (!isProcessing) {
      // disable close function until handleClose completes
      setIsProcessing(true);
      animate(scope.current, {
        opacity: [1, 0],
      });

      const yStart = typeof y.get() === "number" ? y.get() : 0;

      await animate(
        "#drawer",
        {
          y: [yStart, height],
        },
        { duration: 0.25 }
      );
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

            <div className="relative z-0 h-full overflow-y-scroll grid lg:grid-cols-12 p-8 pt-10 pb-40">
              <div className="lg:col-span-3 not-lg:hidden" />
              <div className="lg:col-span-6">
                {children ?? (
                  <div className="grid auto-rows text-left">
                    <div className="grid auto-rows gap-2">
                      <p className="text-3xl font-semibold mb-2">
                        {event.title}
                      </p>

                      {event.organiser_name ? (
                        <div className="inline-flex font-light">
                          <p className="italic">
                            Organised by {event.organiser_name}
                          </p>
                        </div>
                      ) : null}

                      {event.venue ? (
                        <div className="inline-flex font-light bg-border/25 p-2 rounded-lg">
                          <div className="h-5 w-5 mt-1">
                            <SVG icon={"pin"} className={"stroke-accent"} />
                          </div>
                          <p className="font-medium text-accent mx-2">Venue:</p>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:text-foreground/50 active:text-foreground/50 transition-all duration-150 w-full text-right"
                          >
                            {event.venue}
                          </a>
                        </div>
                      ) : null}

                      {event.price_type ? (
                        <div className="inline-flex font-light bg-border/25 p-2 rounded-lg">
                          <div className="h-5 w-5 mt-1">
                            <SVG icon={"ticket"} className={"stroke-accent"} />
                          </div>
                          <p className="font-medium text-accent mx-2">
                            Ticket:
                          </p>
                          <p className="w-full text-right">
                            {event.price_type === "P" ? "$$$" : "FREE"}
                          </p>
                        </div>
                      ) : null}

                      {event.dates?.length ? (
                        <div className="inline-flex font-light bg-border/25 p-2 rounded-lg">
                          <div className="relative h-5 w-5 mt-1">
                            <SVG
                              icon={"calendar"}
                              className={"stroke-accent stroke-2"}
                            />
                          </div>
                          <p className="font-medium text-accent mx-2">Dates:</p>
                          <ul className="w-full">
                            {event.dates.map((date, i) => (
                              <li key={i} className="inline-flex justify-end w-full gap-2">
                                <span>{convertDates([date])}</span>
                                •
                                <span>{formatTime(date, event.times![i])}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {event.tags && event.tags.length ? (
                        <div className="inline-flex flex-wrap gap-2 font-medium mt-4">
                          {event.tags.map((tag, i) => (
                            <p
                              key={i}
                              className="bg-border text-foreground opacity-60 rounded-full px-3 py-1.5 w-fit"
                            >
                              #{tag}
                            </p>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="my-12 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />

                    <div className="grid auto-rows-auto gap-12">
                      {event.description ? (
                        <div>
                          <p className="text-xl font-semibold mb-4">
                            Description
                          </p>
                          <ReadMore
                            id={"event" + event.id + "_description"}
                            text={event.description.trim()}
                          />
                        </div>
                      ) : null}

                      {event.venue ? (
                        <div>
                          <p className="text-xl font-semibold mb-4">Location</p>
                          <Map venue={event.venue} />
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
              <div className="lg:col-span-3 not-lg:hidden" />
            </div>
            <div className="sticky bottom-0 w-full grid lg:grid-cols-12 px-8 pt-4 pb-14 bg-background border-t border-border">
              <div className="lg:col-span-3 not-lg:hidden" />
              <div className="lg:col-span-6 grid grid-cols-[repeat(auto-fit,_minmax(0,_1fr))] gap-2">
                {event.ticket_url ? (
                  <a
                    href={event.ticket_url}
                    target="_blank"
                    className="block w-full text-center border border-border bg-transparent hover:bg-border active:bg-border dark:hover:bg-neutral-700 dark:active:bg-neutral-700 transition-all rounded-lg py-3 font-light"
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
                {onTriggerSave ? (
                  <button
                    onClick={() => {
                      setOpen(false); // close drawer
                      if (typeof onTriggerSave === "function") {
                        onTriggerSave();
                      }
                    }}
                    className="block w-full text-center border border-border bg-accent text-white hover:opacity-75 selection:opacity-75 active:opacity-75 disabled:opacity-50 disabled:hover:bg-transparent disabled:active:bg-transparent transition-all duration-200 rounded-lg px-4 py-3 font-light"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <SVG
                        icon={"saved"}
                        className="h-4 w-4 stroke-background dark:stroke-foreground stroke-[1.5]"
                      />
                      <span className="leading-none">Save</span>
                    </div>
                  </button>
                ) : null}
              </div>
              <div className="lg:col-span-3 not-lg:hidden" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
