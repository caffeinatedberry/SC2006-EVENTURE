"use client";
import SVG from "@/components/SVG";

export default function BackButton() {
  return (
    <div className="relative h-10 w-10 rounded-full bg-foreground border-4 border-foreground opacity-50">
      <SVG icon={"chevron-left"} className={"stroke-background"} />
    </div>
  )
}