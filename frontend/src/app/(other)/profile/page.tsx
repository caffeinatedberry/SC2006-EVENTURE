"use client";
import SVG from "@/components/SVG";
import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";  // Import useRouter from 'next/navigation'
import { useEffect } from "react";  // Import useEffect to handle client-side logic

export default function Profile() {
  const { data: session } = useSession();
  const router = useRouter();

  // useEffect to handle redirection after the component has mounted
  useEffect(() => {
    if (session?.user?.role === "O") {
      router.push("/O_dashboard/MyRequests");  // Redirect to the organizer dashboard
    }
    else if (session?.user?.role === "A") {
      router.push("/A_dashboard/EventRequests");  // Redirect to the admin dashboard
    }
  }, [session, router]); // Dependency array to make sure it runs when session or router changes

  return (
    <div className="not-lg:px-4 h-full grid auto-rows-[auto_1fr]">
      <div className="grid lg:grid-cols-12 not-lg:grid-rows-12 justify-items-center lg:pb-6">
        <div className="lg:col-span-6 not-lg:row-span-6">
          <div className="relative lg:h-48 lg:w-48 not-lg:h-32 not-lg:w-32 rounded-full bg-zinc-500 lg:border-24 not-lg:border-16 border-zinc-500">
            <SVG icon={"user"} className={"fill-background"} />
          </div>
        </div>
        <div className="lg:col-span-6 not-lg:row-span-6 lg:justify-self-start">
          <div className="grid auto-rows-auto lg:text-left mt-6">
            <p className="">first_name last_name</p>
            <p className="font-semibold text-3xl">
              {session?.user?.display_name}
            </p>
            <p className="opacity-50 italic">Joined since date_joined</p>
          </div>
        </div>
      </div>
      <div className="not-lg:row-span-4 w-full lg:text-left h-full grid auto-rows-[auto_1fr]">
        <p className="text-2xl font-semibold border-secondary border-b pl-2">
          Your Profile
        </p>
        <div className="p-4">
          <p>ID: {session?.user?.id}</p>
          <p>Email Address: {session?.user?.email}</p>
          <p>Role: {session?.user?.role}</p>
        </div>
        <button
          className="group/btn self-end relative block h-10 w-full rounded-md bg-destructive font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
          onClick={() => signOut({ callbackUrl: "/", redirect: false })}
        >
          Log Out →
        </button>
      </div>
    </div>
  );
}
