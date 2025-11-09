"use client";
import SVG from "@/components/SVG";
import { usePathname, useSearchParams } from "next/navigation";

export default function Footer() {
  const pathname: string = usePathname();
  const callback_url: string | null = useSearchParams().get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callback_url;

  const borderStyle = pathname === "/" ? "" : " border-t border-neutral-200 dark:border-white/[0.1]";

  return (
    <footer className={"flex justify-center items-center gap-12 uppercase font-semibold text-[8px] fixed inset-x-0 left-0 bottom-0 w-full py-4 bg-background border-t border-neutral-200 dark:border-white/[0.1]"}>
      <div
        className={
          (pathname === "/A_dashboard/EventRequests" || callback_url === "/A_dashboard/EventRequests"
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/A_dashboard/EventRequests" className="grid justify-items-center">
          <div className="flex justify-evenly items-center text-center">
            <SVG
              icon={"Event Requests"}
              className={
                pathname === "/A_dashboard/EventRequests" || callback_url === "/A_dashboard/EventRequests"
                  ? "stroke-accent"
                  : "stroke-foreground"
              }
            />
          </div>
          Event Requests
        </a>
      </div>
    
      <div
        className={
          (currentPath.includes("AdminProfile")
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/A_dashboard/AdminProfile" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"user"}
              className={
                currentPath.includes("AdminProfile")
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
