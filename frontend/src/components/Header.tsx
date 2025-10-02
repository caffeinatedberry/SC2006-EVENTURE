"use client";

import Image from "next/image";
import { SearchInput } from "@/components/SearchInput";

export default function Header() {
  const placeholders = [
    "Search", 
    "Looking for something?", 
    "Type here"
  ];
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log(e.target.value);
  };
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log("submitted");
  };

  return (
    <div className="grid lg:grid-rows-12 not-lg:grid-cols-12 lg:items-end not-lg:items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold h-full">
      <div className="lg:row-span-1 not-lg:col-span-2 self-center">
        <a href="/" className="lg:grid lg:grid-cols-[auto_1fr]">
          <div className="relative h-10 w-10 rounded-full bg-white border-4 dark:border-white">
            <Image 
              id="logo"
              src="/logo.svg"
              alt="Logo"
              className="object-cover aspect-square"
              fill
              quality={100}
              priority
            />
          </div>
          <div className="not-lg:hidden my-auto px-4">
            <h1 className="text-2xl">Eventure</h1>
          </div>
        </a>
      </div>
      <div className="lg:row-span-1 not-lg:col-span-4 w-full not-lg:text-center">
        <a href="/" className="">Explore</a>
        <hr className="opacity-100 -mb-1 lg:hidden w-1/3 h-0.5 not-lg:mx-auto border-0 bg-gray-100 dark:bg-gray-700" />
      </div>
      <div className="lg:row-span-1 not-lg:col-span-4 w-full not-lg:text-center opacity-50">
        <a href="/" className="">This Week</a>
      </div>
      {/* Desktop-only Navigation */}
      <div className="lg:row-span-1 not-lg:hidden w-full not-lg:text-center opacity-50">
        <a href="/saved" className="">Saved</a>
      </div>
      <div className="lg:row-span-1 not-lg:hidden w-full not-lg:text-center opacity-50">
        <a href="/calendar" className="">Calendar</a>
      </div>
      <div className="lg:row-span-1 not-lg:hidden w-full not-lg:text-center opacity-50">
        <a href="/profile" className="">Profile</a>
      </div>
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
          <Image 
            id="search"
            src="/search.svg"
            alt="Search icon"
            className="object-cover aspect-square invert dark:invert-0"
            fill
            quality={100}
            priority
          />
        </div>
      </div>
    </div>
  );
}
