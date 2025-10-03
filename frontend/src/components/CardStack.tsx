"use client";
import Image from "next/image";
import useMeasure from "react-use-measure";
import { Dispatch, SetStateAction, useState } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useDragControls,
  useAnimate,
} from "motion/react";

type Card = {
  id: number;
  title: string;
  description: string;
  venue: string;
  dates: string;
  media: string[];
};

export const CardStack = ({ items }: { items: Card[] }) => {
  const [cards, setCards] = useState<Card[]>(items);
  return (
    <div className="relative aspect-[10/16] lg:w-2/3 not-lg:w-11/12 not-lg:max-h-[55rem]">
      {[...cards].reverse().map((card) => {
        return (
          <Card key={card.id} cards={cards} setCards={setCards} {...card} />
        );
      })}
    </div>
  );
};

const Card = ({
  id,
  title,
  description,
  venue,
  dates,
  media,
  cards,
  setCards,
}: {
  id: number;
  title: string;
  description: string;
  venue: string;
  dates: string;
  media: string[];
  cards: Card[];
  setCards: Dispatch<SetStateAction<Card[]>>;
}) => {
  const [open, setOpen] = useState(false);
  // Swipe interaction
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-150, 0, 150], [0, 1, 0]);
  const rotateRaw = useTransform(x, [-150, 150], [-18, 18]);

  const isFront = id === cards[0].id;

  const rotate = useTransform(() => {
    const offset = isFront ? 0 : id % 2 ? 3 : -3;
    return rotateRaw.get() + offset;
  });

  const handleDragEnd = () => {
    if (x.get() > 50) {
      // TODO: Send request to backend to add SavedEvent
      console.log("SAVED");
      setCards((pv) => pv.filter((v) => v.id !== id));
    } else if (x.get() < -50) {
      // TODO: Send request to backend to add DismissedEvent
      console.log("DISMISSED");
      setCards((pv) => pv.filter((v) => v.id !== id));
    }
  };
  return (
    <div>
      <motion.div
        key={id}
        className="absolute bg-background h-full w-full rounded-3xl p-2 shadow-xl border border-neutral-200 dark:border-white/[0.1]  shadow-black/[0.1] dark:shadow-white/[0.05] flex flex-col justify-between hover:cursor-grab active:cursor-grabbing"
        style={{
          transformOrigin: "bottom",
          gridRow: 1,
          gridColumn: 1,
          x,
          opacity,
          rotate,
          transition: "0.125s ease transform",
          boxShadow: isFront
            ? "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)"
            : undefined,
          scale: isFront ? 1 : 0.95,
        }}
        drag="x"
        dragConstraints={{
          left: 0,
          right: 0,
        }}
        onDragEnd={handleDragEnd}
      >
        <div className="relative h-full w-full rounded-2xl overflow-hidden">
          <Image
            id={"event" + id + "_image"}
            src={media[0]}
            alt="Card Image"
            className="object-cover"
            fill
            priority
          />
          {/* Inset shadow if we wish to change to it in the future */}
          {/* <div className="absolute bottom-0 z-20 inset-x-0 h-48 bg-gradient-to-t via-30% from-background dark:from-background via-background dark:via-background to-transparent w-full pointer-events-none text-foreground text-start grid grid-rows-6 px-4" /> */}
        </div>
        <div className="text-foreground text-start px-2 grid grid-rows-4 not-lg:text-sm mb-8">
          <p className="font-medium text-2xl row-span-2 self-end truncate">
            {title}
          </p>
          <div className="inline-flex items-center truncate">
            <div className="relative h-4 w-4 mr-1">
              <Image
                id={"event" + id + "_location"}
                src="/pin.svg"
                alt={"Location icon for event " + id}
                className="object-cover aspect-square dark:invert invert-0"
                fill
              />
            </div>
            <p>{venue}</p>
          </div>
          <div className="inline-flex items-center truncate">
            <div className="relative h-4 w-4 mr-1">
              <Image
                id={"event" + id + "_dates"}
                src="/calendar.svg"
                alt={"Dates icon for event " + id}
                className="object-cover aspect-square dark:invert invert-0"
                fill
              />
            </div>
            <p>{dates}</p>
          </div>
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
          onDragEnd={() => {setOpen(true)}}
          onClick={() => setOpen(true)}
          className="absolute left-0 bottom-2 w-full grid grid-row-2 items-center justify-items-center text-sm opacity-50 cursor-grab active:cursor-grabbing touch-none"
        >
          <div className="relative h-2 w-6">
            <Image
              id={"event" + id + "_details"}
              src="/chevron-up.svg"
              alt={"More details icon for event " + id}
              className="object-cover aspect-square dark:invert invert-0"
              fill
            />
          </div>
          <u><i>more details</i></u>
        </motion.div>
      </motion.div>
      {/* Event Details Drawer - Draggable Component */}
      <DraggableDrawer open={open} setOpen={setOpen}>
        <div className="grid auto-rows text-left">
          <div className="grid auto-rows">
            <p className="text-3xl font-semibold mb-2">{title}</p>
            <div className="inline-flex items-center truncate opacity-50">
              <div className="relative h-4 w-4 mr-1">
                <Image
                  id={"event" + id + "_location"}
                  src="/pin.svg"
                  alt={"Location icon for event " + id}
                  className="object-cover aspect-square dark:invert invert-0"
                  fill
                />
              </div>
              <p>{venue}</p>
            </div>
            <div className="inline-flex items-center truncate opacity-50">
              <div className="relative h-4 w-4 mr-1">
                <Image
                  id={"event" + id + "_dates"}
                  src="/calendar.svg"
                  alt={"Dates icon for event " + id}
                  className="object-cover aspect-square dark:invert invert-0"
                  fill
                />
              </div>
              <p>{dates}</p>
            </div>
          </div>
          <hr className="h-0.5 w-3/4 mx-auto bg-foreground opacity-15 my-4" />
          <div className="">
            <p className="text-xl font-semibold pb-2">Description</p>
            <p className="whitespace-pre-wrap">{ description }</p>
          </div>
        </div>
      </DraggableDrawer>
    </div>
  );
};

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
          onClick={handleClose}
          ref={scope}
          className="fixed inset-0 z-50 bg-neutral-950/70"
        >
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
              top: 0,
              bottom: 0.5,
            }}
            onDragEnd={() => {
              if (y.get() >= 100) {
                handleClose();
              }
            }}
            className="absolute bottom-0 h-[75vh] w-full overflow-hidden rounded-t-3xl bg-background"
          >
            <div className="absolute left-0 right-0 top-0 z-10 flex justify-center bg-background p-4">
              <button
                onPointerDown={(e) => {
                  controls.start(e);
                }}
                className="h-4 w-full cursor-grab active:cursor-grabbing touch-none bg-background"
              />
              <hr className="absolute h-1 w-14 rounded-full bg-foreground opacity-50" />
            </div>
            <div className="relative z-0 h-full overflow-y-scroll grid lg:grid-cols-12 p-8 pt-12">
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
