"use client";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import React, { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { StatefulButton } from "@/components/ui/StatefulButton";


export default function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callback_url");
  const infoMessage = params.get("message");
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [nonFieldError, setNonFieldError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const { data: session, status } = useSession();

  // Redirect based on role after session is updated
  useEffect(() => {
    if (status === "authenticated" && session?.user?.role) {
      console.log("Role from session:", session.user.role);
      if (session.user.role === "O") {
        router.push("/dashboard/organiser");
      } else if (session.user.role === "A") {
        router.push("/"); // TODO: Create admin dashboard page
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
    setSubmitSuccess(false);

    // retrieve form input data values
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    setEmailInput(email);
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
        if (
          res.error.toLowerCase().includes("email not verified") ||
          res.error.toLowerCase().includes("email_not_verified")
        ) {
          setNonFieldError(
            "Your email is not verified. Please check your inbox for the verification email or request a new verification link."
          );
          setShowResend(true);
        } else {
          setNonFieldError("Invalid credentials! Please try again.");
          setShowResend(false);
        }
        setIsSubmitting(false);
        return;
      }

      if (session?.user?.role) {
        if (session.user.role === "O") {
          router.push("/O_dashboard/MyRequests");  // Organizer dashboard
        } else if (session.user.role === "U") {
          router.push("/");  // User landing page
        } else if (session.user.role === "A") {
          router.push("/A_dashboard/EventRequests");  // Admin dashboard
        }
      }

      // Session will be updated, and useEffect will handle redirection
      // no need to do anything here :)
      setSubmitSuccess(true);
    } catch (err: any) {
      console.error("Error!", err);
      setNonFieldError("Network error. Please try again.");
      setIsSubmitting(false);
    } finally {
      setLoading(false);
      setTimeout(
        () => {
          setIsSubmitting(false);
          setTimeout(() => setSubmitSuccess(false), 1000);
        },
        submitSuccess ? 2000 : 0
      );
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
            onChange={(e) => setEmailInput(e.target.value)}
            value={emailInput}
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

        <p className="mb-2 text-sm text-destructive">{nonFieldError}&nbsp;</p>
        {showResend && (
          <div className="mb-4">
            <button
              type="button"
              className="underline text-accent disabled:opacity-60"
              disabled={resendLoading || !emailInput}
              onClick={async () => {
                setResendMessage(null);
                if (!emailInput) {
                  setResendMessage(
                    "Enter your email above to resend the verification link."
                  );
                  return;
                }
                try {
                  setResendLoading(true);
                  // Use the public URL (accessible from the browser), not the Docker-internal base URL
                  const res = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/register/resend-verification/`,
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: emailInput.trim() }),
                    }
                  );
                  const data = await res.json().catch(() => ({}));
                  if (res.ok) {
                    setResendMessage(
                      "Verification email sent. Please check your inbox (and spam)."
                    );
                  } else {
                    setResendMessage(
                      data?.error ||
                        "Could not resend verification email. Try again later."
                    );
                  }
                } catch (e) {
                  setResendMessage("Network error. Please try again.");
                } finally {
                  setResendLoading(false);
                }
              }}
            >
              {resendLoading ? "Sending..." : "Resend verification email"}
            </button>
            {resendMessage && (
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                {resendMessage}
              </p>
            )}
          </div>
        )}

        <StatefulButton
          type="submit"
          state={isSubmitting ? "loading" : submitSuccess ? "success" : "idle"}
          disabled={isSubmitting || submitSuccess ? true : false}
          className="w-full"
        >
          {isSubmitting || submitSuccess ? "Logging in..." : "Log in →"}
        </StatefulButton>
        
        <div className="text-center mt-4">
          <Link href="/forgot-password" className="text-accent hover:underline">
            Forgot your password?
          </Link>
        </div>
      </form>
      <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />
      <p className="my-2">
        Don't have an account with us?{" "}
        <Link
          href={callbackUrl ? "/signup?callback_url=" + callbackUrl : "/signup"}
          className="underline font-semibold text-accent"
        >
          Sign up here!
        </Link>
      </p>
      <p className="italic">or</p>
      <p className="my-2">
        Looking to plan events?{" "}
        <Link
          href={
            callbackUrl
              ? "/Orgsignup?callback_url=" + callbackUrl
              : "/Orgsignup"
          }
          className="underline font-semibold text-accent"
        >
          Join us as an organiser!
        </Link>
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
