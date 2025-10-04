"use client";
import SVG from "@/components/SVG";

export default function Footer({ currentPath }: { currentPath: string }) {
  return (
    <div className="grid lg:grid-rows-12 not-lg:grid-cols-12 items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold h-full text-[8px]">
      <div
        className={
          (currentPath === "home" ? "opacity-100 text-accent" : "opacity-50") +
          " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            {/* <Image
              id="home"
              src="/home.svg"
              alt="Home icon"
              className="object-cover aspect-square dark:invert invert-0"
              fill
              priority
            /> */}
            <SVG
              icon={"home"}
              className={
                currentPath === "home" ? "stroke-accent" : "stroke-foreground"
              }
            />
          </div>
          HOME
        </a>
      </div>
      <div
        className={
          (currentPath === "saved" ? "opacity-100 text-accent" : "opacity-50") +
          " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/saved" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"saved"}
              className={
                currentPath === "saved" ? "fill-accent" : "fill-foreground"
              }
            />
          </div>
          SAVED
        </a>
      </div>
      <div
        className={
          (currentPath === "calendar"
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/calendar" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"calendar"}
              className={
                currentPath === "calendar" ? "fill-accent" : "fill-foreground"
              }
            />
          </div>
          CALENDAR
        </a>
      </div>
      <div
        className={
          (currentPath === "profile"
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/profile" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"user"}
              className={
                currentPath === "profile" ? "stroke-accent" : "stroke-foreground"
              }
            />
          </div>
          PROFILE
        </a>
      </div>
    </div>
  );
}
