"use client";
import Image from "next/image";
import { motion, useMotionValue, useTransform } from "motion/react";
import { Dispatch, SetStateAction, useState } from "react";

type Card = {
  id: number;
  name: string;
  venue: string;
  imageUrls: string[];
};

export const CardStack = ({ items }: { items: Card[] }) => {
  const [cards, setCards] = useState<Card[]>(items);
  return (
    <div className="relative aspect-[10/16] lg:w-2/3 not-lg:w-11/12 not-lg:max-h-[55rem]">
      {[...cards].reverse().map((card) => {
        return <Card key={card.id}
          cards={cards}
          setCards={setCards}
          {...card} />
      })}
    </div>
  );
};

const Card = ({
  id,
  name, 
  venue, 
  imageUrls,
  cards,
  setCards,
}: { 
  id: number, 
  name: string, 
  venue: string, 
  imageUrls: string[],
  cards: Card[],
  setCards: Dispatch<SetStateAction<Card[]>>;
}) => {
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
      setCards(pv => pv.filter((v) => v.id !== id));
    } else if (x.get() < -50) {
      // TODO: Send request to backend to add DismissedEvent
      console.log("DISMISSED");
      setCards(pv => pv.filter((v) => v.id !== id));
    }
  }
  return (
    <motion.div
      key={id}
      className="absolute bg-background h-full w-full rounded-3xl p-4 shadow-xl border border-neutral-200 dark:border-white/[0.1]  shadow-black/[0.1] dark:shadow-white/[0.05] flex flex-col justify-between"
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
      <div className="relative h-full w-full rounded-xl overflow-hidden mb-2">
        <Image
          src={imageUrls[0]}
          alt="Card Image"
          className="object-cover hover:cursor-grab active:cursor-grabbing"
          fill
          priority
        />
      </div>
      <div>
        <p className="text-neutral-500 font-medium text-xl dark:text-white">
          {name}
        </p>
        <p className="text-neutral-400 font-light dark:text-neutral-200">
          {venue}
        </p>
      </div>
    </motion.div>
  )
}