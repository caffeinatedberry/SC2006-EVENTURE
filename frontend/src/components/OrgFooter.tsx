"use client";
import SVG from "@/components/SVG";
import { usePathname, useSearchParams } from "next/navigation";

export default function Footer() {
  const pathname: string = usePathname();
  const callback_url: string | null = useSearchParams().get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callback_url;

  const borderStyle = pathname === "/" ? "" : " border-t border-neutral-200 dark:border-white/[0.1]";

  return (
    <footer className={"grid lg:grid-rows-12 not-lg:grid-cols-12 items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold text-[8px] fixed inset-x-0 left-0 bottom-0 w-full py-4 bg-background"+borderStyle}>
      <div
        className={
          (pathname === "/" || callback_url === "/O_dashboard/MyRequests"
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"home"}
              className={
                pathname === "/O_dashboard/MyRequests" || callback_url === "/O_dashboard/MyRequests"
                  ? "stroke-accent"
                  : "stroke-foreground"
              }
            />
          </div>
          My Events
        </a>
      </div>
      <div
        className={
          (currentPath.includes("saved")
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/saved" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"saved"}
              className={
                currentPath.includes("saved")
                  ? "fill-accent"
                  : "fill-foreground"
              }
            />
          </div>
          SAVED
        </a>
      </div>
      <div
        className={
          (currentPath.includes("calendar")
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/calendar" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"calendar"}
              className={
                currentPath.includes("calendar")
                  ? "fill-accent"
                  : "fill-foreground"
              }
            />
          </div>
          CALENDAR
        </a>
      </div>
      <div
        className={
          (currentPath.includes("profile")
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/profile" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"user"}
              className={
                currentPath.includes("profile")
                  ? "stroke-accent"
                  : "stroke-foreground"
              }
            />
          </div>
          PROFILE
        </a>
      </div>
    </footer>
  );
}
