"use client";
import Link from "next/link";
import { fetchData } from "@/lib/api";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";


export default function VerifyEmail() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [isVerifying, setIsVerifying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("No verification token provided.");
      return;
    }
    (async () => {
      setIsVerifying(true);
      const res = await fetchData("/register/verify-email/", {
        method: "POST",
        body: { token },
      });
      if (res.ok) {
        setMessage("Email verified successfully! Redirecting to login...");
        setTimeout(() => router.push("/login"), 2500);
      } else {
        const detail =
          typeof res.error === "string" ? res.error : res.error?.error;
        setError(
          detail || "Verification failed. The link may be invalid or expired."
        );
      }
      setIsVerifying(false);
    })();
  }, [token, router]);

  return (
    <div className="mx-auto w-full max-w-md rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Email Verification
      </h2>

      <div className="my-8 text-center">
        {isVerifying && (
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
            <p className="text-neutral-600 dark:text-neutral-300">
              Verifying your email...
            </p>
          </div>
        )}
        {message && (
          <div className="text-green-600 dark:text-green-400 text-lg font-medium">
            {message}
          </div>
        )}
        {error && (
          <div className="space-y-4">
            <div className="text-red-600 dark:text-red-400 text-lg font-medium">
              {error}
            </div>
            <Link
              href="/login"
              className="text-accent hover:underline font-medium"
            >
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
