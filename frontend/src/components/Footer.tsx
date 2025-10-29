"use client";
import Link from "next/link";
import SVG from "@/components/SVG";
import { usePathname, useSearchParams } from "next/navigation";

export default function Footer() {
  const pathname: string = usePathname();
  const callbackUrl: string | null = useSearchParams().get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callbackUrl;
  const isHome =
    pathname === "/" ||
    callbackUrl === "/" ||
    pathname.includes("/this_weekend");

  // navigation mapping
  const navigationItems = [
    {
      href: "/",
      label: "HOME",
      icon: "cards",
      active: isHome,
    },
    {
      href: "/saved",
      label: "SAVED",
      icon: "saved",
      active: currentPath.includes("/saved"),
    },
    {
      href: "/calendar",
      label: "CALENDAR",
      icon: "calendar",
      active: currentPath.includes("/calendar"),
    },
    {
      href: "/profile",
      label: "PROFILE",
      icon: "user",
      active: currentPath.includes("/profile"),
    },
  ];

  const borderStyle = isHome
    ? ""
    : " border-t border-neutral-200 dark:border-white/[0.1]";

  return (
    <footer
      className={
        "grid lg:grid-rows-12 not-lg:grid-cols-12 items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold text-[8px] fixed inset-x-0 left-0 bottom-0 w-full py-4 bg-background" +
        borderStyle
      }
    >
      {navigationItems.map((item) => {
        const active = item.active;
        const itemClasses = `${
          active ? "opacity-100 text-accent" : "opacity-50 text-foreground"
        } col-span-3 w-full not-lg:text-center`;
        return (
          <nav key={item.href} className={`${itemClasses} transition-all`}>
            <Link href={item.href}>
              <div className="grid justify-items-center">
                <div className="relative h-6 w-6">
                  <SVG
                    icon={item.icon}
                    className={`${
                      item.icon === "saved"
                        ? active
                          ? "fill-accent"
                          : "fill-foreground"
                        : active
                        ? "stroke-accent"
                        : "stroke-foreground"
                    } transition-all`}
                  />
                </div>
                {item.label}
              </div>
            </Link>
          </nav>
        );
      })}
    </footer>
  );
}
