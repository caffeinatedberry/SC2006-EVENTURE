"use client";
import SVG from "@/components/SVG";
import { usePathname, useSearchParams } from "next/navigation";

export default function Footer() {
  const pathname: string = usePathname();
  const callback_url: string | null = useSearchParams().get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callback_url;

  const borderStyle = pathname === "/" ? "" : " border-t border-neutral-200 dark:border-white/[0.1]";

  return (
    <footer className={"flex justify-between items-center lg:p-10 uppercase font-semibold text-[8px] fixed inset-x-0 left-0 bottom-0 w-full py-4 bg-background" + borderStyle}>
      <div
        className={
          (pathname === "/O_dashboard/MyRequests" || callback_url === "/O_dashboard/MyRequests"
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full text-center"
        }
      >
        <a href="/O_dashboard/MyRequests" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"My Requests"}
              className={
                pathname === "/MyRequests" || callback_url === "/O_dashboard/MyRequests"
                  ? "stroke-accent"
                  : "stroke-foreground"
              }
            />
          </div>
          My Request
        </a>
      </div>
      <div
        className={
          (currentPath.includes("saved")
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full text-center"
        }
      >
        <a href="/O_dashboard/CreateEvent" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"Create Event"}
              className={
                currentPath.includes("CreateEvent")
                  ? "fill-accent"
                  : "fill-foreground"
              }
            />
          </div>
          Create Event
        </a>
      </div>
      
      <div
        className={
          (currentPath.includes("OrgProfile")
            ? "opacity-100 text-accent"
            : "opacity-50") + " col-span-3 w-full not-lg:text-center"
        }
      >
        <a href="/O_dashboard/OrgProfile" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <SVG
              icon={"user"}
              className={
                currentPath.includes("OrgProfile")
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
