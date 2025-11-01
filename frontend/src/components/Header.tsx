"use client";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import SVG from "@/components/SVG";
import { SearchInput } from "@/components/SearchInput";
import { usePathname, useSearchParams } from "next/navigation";


export default function Header() {
  const pathname: string = usePathname();
  const callbackUrl: string | null = useSearchParams().get("callback_url");
  const currentPath: string = pathname + "?callback_url=" + callbackUrl;

  // navigation mapping
  const navigationItems = [
    {
      href: "/",
      label: "Explore",
      active: pathname === "/" || callbackUrl === "/",
    },
    {
      href: "/this_weekend",
      label: "This Weekend",
      active: currentPath.includes("/this_weekend"),
    },
    {
      href: "/saved",
      label: "Saved",
      active: currentPath.includes("/saved"),
      desktopOnly: true,
    },
    {
      href: "/notifications",
      label: "Notifications",
      active: currentPath.includes("/notifications"),
      desktopOnly: true,
    },
    {
      href: "/profile",
      label: "Profile",
      active: currentPath.includes("/profile"),
      desktopOnly: true,
    },
  ];

  const placeholders = ["Search", "Looking for something?", "Type here"];
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log(e.target.value);
  };
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log("submitted");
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
                  "block w-full lg:p-2 bg:transparent hover:bg-neutral-200 transition-all rounded-lg",
                  item.active ? "opacity-100" : "opacity-50"
                )}
              >
                {item.label}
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
        <SearchInput
          placeholders={placeholders}
          onChange={handleChange}
          onSubmit={onSubmit}
        />
      </div>
      {/* Mobile Search */}
      <div className="lg:hidden not-lg:col-span-2">
        <div className="relative h-6 w-6">
          <SVG icon={"search"} className={"stroke-foreground"} />
        </div>
      </div>
    </header>
  );
}
