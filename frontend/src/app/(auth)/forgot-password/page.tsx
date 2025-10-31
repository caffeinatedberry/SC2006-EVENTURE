"use client";
import Link from "next/link";
import { fetchData } from "@/lib/api";
import React, { useState } from "react";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";


export default function ForgotPassword() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    if (!email) {
      setError("Email is required.");
      return;
    }

    setIsSubmitting(true);
    const res = await fetchData("/register/forgot-password/", {
      method: "POST",
      body: { email },
    });
    if (res.ok) {
      setMessage(
        "If an account with this email exists, a password reset link has been sent."
      );
    } else {
      const detail =
        typeof res.error === "string" ? res.error : res.error?.error;
      setError(detail || "Failed to send reset email. Please try again.");
    }
    setIsSubmitting(false);
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Forgot Password
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        Enter your email address and we'll send you a link to reset your
        password.
      </p>

      <form className="my-8" onSubmit={handleSubmit}>
        <div className="mb-4 text-left">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            name="email"
            placeholder="you@example.com"
            type="email"
            disabled={isSubmitting}
          />
        </div>

        {message && (
          <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md text-sm">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md text-sm">
            {error}
          </div>
        )}

        <button
          className="group/btn relative block h-10 w-full rounded-md bg-accent font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending..." : "Send Reset Link →"}
        </button>
      </form>

      <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />

      <p className="text-center text-neutral-600 dark:text-neutral-300">
        Remember your password?{" "}
        <Link href="/login" className="underline font-semibold text-accent">
          Log in here!
        </Link>
      </p>
    </div>
  );
}
