"use client";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import SVG from "../SVG";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group text-left *:!gap-4 not-lg:*:!text-sm"
      icons={{
        success: <SVG icon={"circle-check"} className="size-6 stroke-[1.5]" />,
        info: <SVG icon={"info"} className="size-6 stroke-[1.5]" />,
        warning: <SVG icon={"alert"} className="size-6 stroke-[1.5]" />,
        error: <SVG icon={"circle-x"} className="size-6 stroke-[1.5]" />,
        loading: <SVG icon={"spinner"} className="size-6 stroke-[1.5]" />,
      }}
      style={
        {
          "--normal-bg": "var(--background)",
          "--normal-text": "var(--foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
