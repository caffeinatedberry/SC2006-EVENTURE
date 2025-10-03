"use client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";

export default function BackButton() {
  const callbackUrl = useSearchParams().get("callback_url") ?? "/";
  return (
    <a href={callbackUrl} className="col-span-1">
      <div className="relative h-10 w-10 rounded-full bg-foreground border-4 border-foreground opacity-50">
        <Image 
          id="back"
          src="/chevron-left.svg"
          alt="Back icon"
          className="object-cover aspect-square invert dark:invert-0"
          fill
          priority
        />
      </div>
    </a>
  )
}