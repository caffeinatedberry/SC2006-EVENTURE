"use client";
import Link from "next/link";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { useSession } from "next-auth/react";
import { usePathname, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export default function Footer() {
  const api = useApi();
  const pathname: string = usePathname();
  const callbackUrl: string | null = useSearchParams().get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callbackUrl;
  const isHome =
    pathname === "/" ||
    callbackUrl === "/" ||
    pathname.includes("/this_weekend");
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.user?.id);
  const userRole = session?.user.role ?? "U";

  // fetch unread count from backend
  const fetchUnreadCount = async (): Promise<number> => {
    const res = await api<{ count: number }>(`/notifications/unread_count/`);
    if (!res.ok) throw new Error(res.error?.detail || `HTTP ${res.status}`);
    return res.data?.count ?? 0;
  };

  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ["notifications", "unread_count"],
    queryFn: fetchUnreadCount,
    enabled: isAuthenticated,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    refetchInterval: () => {
      // refetch only when tab visible and when not on notifications page
      if (typeof window === "undefined") return false;
      if (document.hidden) return false;
      if (pathname?.startsWith("/notifications")) return false;
      return 60_000;
    },
    refetchIntervalInBackground: false,
  });

  // navigation mapping
  const navigationItems = [
    {
      href: "/",
      label: "HOME",
      icon: "home",
      active: isHome,
      access: ["U"],
    },
    {
      href: "/saved",
      label: "SAVED",
      icon: "saved",
      active: currentPath.includes("/saved"),
      access: ["U"],
    },
    {
      href: "/notifications",
      label: "NOTIFICATIONS",
      icon: "bell",
      active: currentPath.includes("/notifications"),
      unread: unreadCount,
      access: ["U"],
    },
    {
      href: "/O_dashboard/MyRequests",
      label: "MY EVENTS",
      icon: "home",
      active: currentPath.includes("/O_dashboard/MyRequests"),
      unread: unreadCount,
      access: ["O"],
    },
    {
      href: "/O_dashboard/CreateEvent",
      label: "CREATE EVENT",
      icon: "square-pen",
      active: currentPath.includes("/O_dashboard/CreateEvent"),
      activeStyle: "stroke-accent fill-none",
      unread: unreadCount,
      access: ["O"],
    },
    {
      href: "/A_dashboard/EventRequests",
      label: "EVENT REQUESTS",
      icon: "square-pen",
      active: currentPath.includes("/A_dashboard/EventRequests"),
      activeStyle: "stroke-accent fill-none",
      unread: unreadCount,
      access: ["A"],
    },
    {
      href: "/profile",
      label: "PROFILE",
      icon: "user",
      active: currentPath.includes("/profile"),
      access: ["A", "U", "O"],
    },
  ];

  const borderStyle = isHome
    ? ""
    : " border-t border-neutral-200 dark:border-white/[0.1]";

  return (
    <footer
      className={
        "grid lg:grid-rows-12 not-lg:grid-cols-[repeat(auto-fit,_minmax(0,_1fr))] items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold text-[8px] fixed inset-x-0 left-0 bottom-0 w-full py-4 bg-background" +
        borderStyle
      }
    >
      {navigationItems.map((item) => {
        if (!item.access.includes(userRole)) return;
        const active = item.active;
        const activeOpacity = `${active ? "opacity-100" : "opacity-33"}`;
        const itemClasses = `${
          active ? "text-accent" : "text-foreground"
        } w-full not-lg:text-center`;
        return (
          <nav key={item.href} className={`${itemClasses} transition-opacity`}>
            <Link href={item.href}>
              <div className="grid justify-items-center">
                <div className="relative h-6 w-6">
                  <SVG
                    icon={item.icon}
                    className={`${
                      active
                      ? item.activeStyle ?? "stroke-accent fill-accent"
                      : "stroke-foreground fill-transparent"
                    } stroke-2 ${activeOpacity}`}
                  />
                  {item.unread ? (
                    <div
                      className={
                        "absolute grid items-center bg-destructive w-4 h-4 outline-2 outline-background rounded-full -top-1.5 -right-1.5"
                      }
                    >
                      <span
                        aria-hidden={false}
                        aria-label={`${item.unread} unread notifications`}
                        className={"text-[10px] text-background"}
                      >
                        {item.unread > 99 ? "++" : item.unread}
                      </span>
                    </div>
                  ) : null}
                </div>
                <span className={activeOpacity}>{item.label}</span>
              </div>
            </Link>
          </nav>
        );
      })}
    </footer>
  );
}
