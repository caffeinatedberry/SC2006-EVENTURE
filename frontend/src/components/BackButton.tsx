"use client";
import SVG from "@/components/SVG";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";

export default function BackButton() {
  const { data: session, status } = useSession();
  let callbackUrl = useSearchParams().get("callback_url") ?? "/";

  // Handle edge case for mobile navigation
  if (callbackUrl === "/profile" && status === "unauthenticated") {
    callbackUrl = "/";
  }

  return (
    <a href={callbackUrl} className="col-span-1">
      <div className="relative h-10 w-10 rounded-full bg-foreground border-4 border-foreground opacity-50">
        <SVG icon={"chevron-left"} className={"stroke-background"} />
      </div>
    </a>
  );
}
