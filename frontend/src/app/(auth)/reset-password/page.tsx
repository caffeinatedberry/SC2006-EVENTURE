"use client";
import Link from "next/link";
import { fetchData } from "@/lib/api";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";


export default function ResetPassword() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) setError("No reset token provided.");
  }, [token]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirmpassword") ?? "");

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("No reset token provided.");
      return;
    }

    setIsSubmitting(true);
    const res = await fetchData("/register/reset-password/", {
      method: "POST",
      body: { token, new_password: password },
    });
    if (res.ok) {
      setMessage("Password reset successfully! Redirecting to login...");
      setTimeout(() => router.push("/login"), 2500);
    } else {
      const detail =
        typeof res.error === "string" ? res.error : res.error?.error;
      setError(
        detail ||
          "Failed to reset password. The link may be invalid or expired."
      );
    }
    setIsSubmitting(false);
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Reset Password
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        Enter your new password below.
      </p>

      <form className="my-8" onSubmit={handleSubmit}>
        <div className="mb-4">
          <Label htmlFor="password">New Password</Label>
          <Input
            id="password"
            name="password"
            placeholder="••••••••"
            type="password"
            disabled={isSubmitting}
          />
        </div>
        <div className="mb-4">
          <Label htmlFor="confirmpassword">Confirm New Password</Label>
          <Input
            id="confirmpassword"
            name="confirmpassword"
            placeholder="••••••••"
            type="password"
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
          {isSubmitting ? "Resetting..." : "Reset Password →"}
        </button>
      </form>

      <p className="text-center text-sm text-neutral-600 dark:text-neutral-300">
        Go back to{" "}
        <Link href="/login" className="underline font-semibold text-accent">
          Login
        </Link>
      </p>
    </div>
  );
}

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password))
    return "Include at least one uppercase letter (A–Z).";
  if (!/[a-z]/.test(password))
    return "Include at least one lowercase letter (a–z).";
  if (!/[0-9]/.test(password)) return "Include at least one number (0–9).";
  if (!/[^A-Za-z0-9]/.test(password))
    return "Include at least one special character (e.g., !@#$%).";
  return null;
}
