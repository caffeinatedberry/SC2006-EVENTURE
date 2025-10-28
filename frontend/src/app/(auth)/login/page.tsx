"use client";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import React, { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callback_url");
  const infoMessage = params.get("message");
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nonFieldError, setNonFieldError] = useState<string | null>(null);
  const { data: session, status } = useSession();

  // Redirect based on role after session is updated
  useEffect(() => {
    if (status === "authenticated" && session?.user?.role) {
      console.log("Role from session:", session.user.role);
      if (session.user.role === "O") {
        router.push("/dashboard/organiser");
      } else if (session.user.role === "A") {
        router.push("/");   // TODO: Create admin dashboard page
      } else {
        router.push("/");
      }
    }
  }, [status, session, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    console.log("Form submitted");
    e.preventDefault();
    setLoading(true);
    setNonFieldError(null);

    // retrieve form input data values
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setIsSubmitting(true);

    // send POST req to backend
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setNonFieldError("Invalid credentials! Please try again.");
        setIsSubmitting(false);
        return;
      }

      // Session will be updated, and useEffect will handle redirection
      // no need to do anything here :)
    } catch (err: any) {
      console.error("Error!", err);
      setNonFieldError("Network error. Please try again.");
      setIsSubmitting(false);
    } finally {
      setLoading(false);
      setIsSubmitting(false);
    }
  };
  return (
    <div className="mx-auto w-full max-w-md rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Welcome back!
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        Pick up where you left off! Sign in to access your saved events,
        calendar and reminders, all in one place!
      </p>
      {infoMessage && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md text-sm text-blue-700 dark:text-blue-300">
          {infoMessage}
        </div>
      )}
      <form className="my-8" onSubmit={handleSubmit}>
        <LabelInputContainer className="mb-4 relative">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            name="email"
            placeholder="eventureisthebest@example.com"
            type="email"
            disabled={isSubmitting}
          />
        </LabelInputContainer>
        <LabelInputContainer className="mb-4 relative">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            placeholder="••••••••"
            type="password"
            disabled={isSubmitting}
          />
        </LabelInputContainer>

        <p className="mb-4 text-sm text-destructive">{nonFieldError}&nbsp;</p>

        <button
          className="group/btn relative block h-10 w-full rounded-md bg-accent font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Logging in..." : "Log in →"}
        </button>
        <div className="text-center mt-4">
          <a href="/forgot-password" className="text-sm text-accent hover:underline">
            Forgot your password?
          </a>
        </div>
      </form>
      <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />
      <p className="">
        Don't have an account with us?{" "}
        <a
          href={callbackUrl ? "/signup?callback_url=" + callbackUrl : "/signup"}
          className="underline font-semibold text-accent"
        >
          Sign up here
        </a>
      </p>
      <hr className="my-4 border-t border-dashed border-gray-300" />
      <p className="">
        Or {" "}
        <a
          href={callbackUrl ? "/Orgsignup?callback_url=" + callbackUrl : "/Orgsignup"}
          className="underline font-semibold text-accent"
        >
          Join us as an organiser!
        </a>
      </p>
    </div>
    
  );
}

const LabelInputContainer = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <div className={cn("flex w-full flex-col space-y-2", className)}>
      {children}
    </div>
  );
};
