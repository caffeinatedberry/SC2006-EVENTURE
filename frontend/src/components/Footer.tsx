"use client";

import Image from "next/image";

export default function Footer() {
  return (
    <div className="grid lg:grid-rows-12 not-lg:grid-cols-12 items-center lg:justify-items-start not-lg:justify-items-center lg:p-10 uppercase font-semibold h-full text-[8px]">
      <div className="col-span-3 w-full not-lg:text-center opacity-100">
        <a href="/" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <Image 
              id="home"
              src="/home.svg"
              alt="Home icon"
              className="object-cover aspect-square dark:invert invert-0"
              fill
              quality={100}
              priority
            />
          </div>
          HOME
        </a>
      </div>
      <div className="col-span-3 w-full not-lg:text-center opacity-50">
        <a href="/saved" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <Image 
              id="saved"
              src="/saved.svg"
              alt="Saved icon"
              className="object-cover aspect-square dark:invert invert-0"
              fill
              quality={100}
              priority
            />
          </div>
          SAVED
        </a>
      </div>
      <div className="col-span-3 w-full not-lg:text-center opacity-50">
        <a href="/calendar" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <Image 
              id="calendar"
              src="/calendar.svg"
              alt="Calendar icon"
              className="object-cover aspect-square dark:invert invert-0"
              fill
              quality={100}
              priority
            />
          </div>
          CALENDAR
        </a>
      </div>
      <div className="col-span-3 w-full not-lg:text-center opacity-50">
        <a href="/profile" className="grid justify-items-center">
          <div className="relative h-6 w-6">
            <Image 
              id="profile"
              src="/user.svg"
              alt="Profile icon"
              className="object-cover aspect-square dark:invert invert-0"
              fill
              quality={100}
              priority
            />
          </div>
          PROFILE
        </a>
      </div>
    </div>
  );
}
