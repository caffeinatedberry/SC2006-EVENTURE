"use client";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { useSession } from "next-auth/react";
import { SearchInput } from "@/components/SearchInput";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function Header() {
  const api = useApi();
  const pathname: string = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const callbackUrl: string | null = sp.get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callbackUrl;
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.user?.id);
  const userRole = session?.user.role ?? "U";
  // Pre-fill from current URL (?search=...)
  const search = (sp.get("search") || "").trim();
  const [term, setTerm] = useState<string>(search);

  useEffect(() => {
    setTerm(search);
  }, [search]);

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
      label: "Explore",
      icon: "home",
      active: pathname === "/" || callbackUrl === "/",
      access: ["U"],
    },
    {
      href: "/this_weekend",
      label: "This Weekend",
      icon: "speaker",
      active: currentPath.includes("/this_weekend"),
      access: ["U"],
    },
    {
      href: "/saved",
      label: "Saved",
      icon: "saved",
      active: currentPath.includes("/saved"),
      desktopOnly: true,
      access: ["U"],
    },
    {
      href: "/notifications",
      label: "Notifications",
      icon: "bell",
      active: currentPath.includes("/notifications"),
      desktopOnly: true,
      unread: unreadCount,
      access: ["U"],
    },
    {
      href: "/O_dashboard/MyRequests",
      label: "My Events",
      icon: "home",
      active: currentPath.includes("/O_dashboard/MyRequests"),
      desktopOnly: true,
      access: ["O"],
    },
    {
      href: "/O_dashboard/CreateEvent",
      label: "Create Event",
      icon: "square-pen",
      active: currentPath.includes("/O_dashboard/CreateEvent"),
      activeStyle: "stroke-accent fill-none",
      desktopOnly: true,
      access: ["O"],
    },
    {
      href: "/A_dashboard/EventRequests",
      label: "Event Requests",
      icon: "square-pen",
      active: currentPath.includes("/A_dashboard/EventRequests"),
      activeStyle: "stroke-accent fill-none",
      desktopOnly: true,
      access: ["A"],
    },
    {
      href: "/profile",
      label: "Profile",
      icon: "user",
      active: currentPath.includes("/profile"),
      desktopOnly: true,
      access: ["A", "U", "O"],
    },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTerm(e.target.value);
  };
  
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const q = term.trim();

    if (q) params.set("search", q);
    else params.delete("search"); // clear filter when empty

    // Preserve the current pathname if we're already on the search page
    const isSearchPage = pathname === "/search";
    router.replace(`${isSearchPage ? pathname : "/search"}?${params.toString()}`);
  };

  return (
    <header className="grid lg:grid-rows-12 not-lg:grid-cols-12 lg:items-end not-lg:items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold h-full">
      <div className="lg:row-span-1 not-lg:col-span-2 self-center">
        <Link href={"/"}>
          <div className="lg:grid lg:grid-cols-[auto_1fr]">
            <div className="relative h-10 w-10 rounded-full bg-white border-4 border-white">
              <Image
                id="logo"
                src="/logo.svg"
                alt="Logo"
                className="object-cover aspect-square"
                fill
                priority
              />
            </div>
            <div className="not-lg:hidden my-auto px-4">
              <h1 className="text-2xl">Eventure</h1>
            </div>
          </div>
        </Link>
      </div>
      {navigationItems.map((item) => {
        if (!item.access.includes(userRole)) return;
        const active = item.active;
        const activeOpacity = `${active ? "opacity-100" : "opacity-75"}`;
        const hideOnMobile = item.desktopOnly ? "not-lg:hidden" : "";
        return (
          <nav
            key={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`${hideOnMobile} lg:row-span-1 not-lg:col-span-4 w-full not-lg:text-center`}
          >
            <Link href={item.href}>
              <div
                className={cn(
                  `nav-item lg:grid lg:grid-cols-[auto_1fr] lg:gap-4 w-full lg:p-2 bg:transparent hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all rounded-lg`
                )}
              >
                <div className={`relative h-6 w-6 not-lg:hidden`}>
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
                        "unread-count absolute grid items-center text-center bg-destructive w-4 h-4 outline-2 outline-background rounded-full -top-1.5 -right-1.5 transition-all"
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
                <span
                  className={`${
                    active
                      ? "lg:text-accent"
                      : "lg:text-foreground not-lg:text-foreground/75"
                  } ${activeOpacity}`}
                >
                  {item.label}
                </span>
              </div>
              <hr
                className={cn(
                  `${hideOnMobile} -mb-1 lg:hidden w-1/3 h-0.5 not-lg:mx-auto border-0 dark:bg-gray-100 bg-gray-700 transition-opacity`,
                  item.active ? "opacity-100" : "opacity-0"
                )}
              />
            </Link>
          </nav>
        );
      })}
      <div className="lg:row-span-54 not-lg:hidden"></div>
      {/* Desktop Search - Search Bar Input */}
      <div className="lg:row-span-1 not-lg:hidden">
        <SearchInput onChange={handleChange} onSubmit={onSubmit} />
      </div>
      {/* Mobile Search */}
      <div className="lg:hidden not-lg:col-span-2">
        <Link href={"/search"}>
          <div className="relative h-6 w-6">
            <SVG icon={"search"} className={"stroke-foreground"} />
          </div>
        </Link>
      </div>
    </header>
  );
}
