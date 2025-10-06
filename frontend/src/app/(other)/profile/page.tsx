"use client";
import { useState } from "react";
import SVG from "@/components/SVG";

export default function Profile() {
  // TODO: Check if user is authenticated
  // Currently, to test authenticated, change below to `true`
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  return (
    <div className="not-lg:px-4">
      <div className="grid lg:grid-cols-12 not-lg:grid-rows-12 justify-items-center lg:pb-6">
        <div className="lg:col-span-6 not-lg:row-span-6">
          <div className="relative lg:h-48 lg:w-48 not-lg:h-32 not-lg:w-32 rounded-full bg-zinc-500 lg:border-24 not-lg:border-16 border-zinc-500">
            <SVG icon={"user"} className={"fill-background"} />
          </div>
        </div>
        {isAuthenticated ? (
          <div className="lg:col-span-6 not-lg:row-span-6 lg:justify-self-start">
            <div className="grid auto-rows-auto lg:text-left mt-6">
              <p className="">first_name last_name</p>
              <p className="font-semibold text-3xl">display_name</p>
              <p className="opacity-50 italic">Joined since date_joined</p>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-4 not-lg:row-span-4">
            <p className="text-xl my-8">Log in to view profile</p>
            <a
              href={"/login?callback_url=/profile"}
              className="relative block py-2 w-full rounded-md bg-accent font-medium text-white shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
            >
              Log in
            </a>
          </div>
        )}
      </div>
      {isAuthenticated ? (
        <div className="not-lg:row-span-4 w-full lg:text-left">
          <p className="text-2xl font-semibold border-secondary border-b pl-2">Your Profile</p>
          {/* TODO: EDIT/UPDATE PROFILE PAGE */}
        </div>
      ) : (
        <div className="lg:col-span-4 not-lg:row-span-4"></div>
      )}
    </div>
  );
}
