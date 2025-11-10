"use client";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { fetchData } from "@/lib/api";
import React, { useState } from "react";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import { useRouter, useSearchParams } from "next/navigation";
import { StatefulButton } from "@/components/ui/StatefulButton";


export default function Signup() {
  const router = useRouter();
  const callbackUrl = useSearchParams().get("callback_url");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [nonFieldError, setNonFieldError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    console.log("Form submitted");
    e.preventDefault();
    setErrors({});
    setNonFieldError(null);
    setSubmitSuccess(false);

    // retrieve form input data values
    const formData = new FormData(e.currentTarget);
    const first_name = String(formData.get("firstname") ?? "").trim();
    const last_name = String(formData.get("lastname") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const passwordConfirm = String(formData.get("confirmpassword") ?? "");

    // client-side sanity checks
    // TODO: password complexity checks
    const passwordError = validatePassword(password);
    if (passwordError) {
      setErrors({ password: [passwordError] });
      return;
    }

    if (password !== passwordConfirm) {
      setErrors({ confirmpassword: ["Passwords do not match."] });
      return;
    }

    // payload to send backend
    const payload = {
      display_name: email.split("@")[0],
      first_name,
      last_name,
      email,
      password,
      role: "U",
    };

    setIsSubmitting(true);

    // send POST req to backend
    try {
      const res = await fetchData(`/register/`, {
        method: "POST",
        body: payload,
      });

      if (!res || !res.ok) {
        setNonFieldError("Registration failed! Please try again.");
        setIsSubmitting(false);
        return;
      }

      // success — backend creates user and redirects to login
      // Include a hint to check email for verification
      setSubmitSuccess(true);
      const message = encodeURIComponent(
        "Please check your email to verify your account."
      );
      router.push(`/login?message=${message}`);
    } catch (err: any) {
      console.error("Error!", err);
      setNonFieldError("Network error. Please try again.");
      setIsSubmitting(false);
    } finally {
      setIsSubmitting(false);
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
    <div className="mx-auto w-full max-w-md rounded-none bg-background p-4 not-lg:py-0 md:rounded-2xl md:p-8 not-lg:px-8  lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Create your account
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        Start your Eventure here! Easily save events, manage upcoming plans, and
        set reminders for them!
      </p>
      <form className="my-8" onSubmit={handleSubmit}>
        <div className="mb-4 flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
          <LabelInputContainer>
            <Label htmlFor="firstname">First name</Label>
            <Input
              id="firstname"
              name="firstname"
              placeholder="John"
              type="text"
              disabled={isSubmitting}
            />
          </LabelInputContainer>
          <LabelInputContainer>
            <Label htmlFor="lastname">Last name</Label>
            <Input
              id="lastname"
              name="lastname"
              placeholder="Eventurer"
              type="text"
              disabled={isSubmitting}
            />
          </LabelInputContainer>
        </div>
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
          {errors.password && <FieldErrors errors={errors.password} />}
        </LabelInputContainer>
        <LabelInputContainer className="mb-4 relative">
          <Label htmlFor="confirmpassword">Confirm password</Label>
          {errors.confirmpassword && (
            <FieldErrors errors={errors.confirmpassword} />
          )}
          <Input
            id="confirmpassword"
            name="confirmpassword"
            placeholder="••••••••"
            type="password"
            disabled={isSubmitting}
          />
        </LabelInputContainer>

        <p className="mb-4 text-sm text-destructive">{nonFieldError}&nbsp;</p>

        <StatefulButton
          type="submit"
          state={isSubmitting ? "loading" : submitSuccess ? "success" : "idle"}
          disabled={isSubmitting || submitSuccess ? true : false}
          className="w-full"
        >
          {isSubmitting || submitSuccess ? "Signing up..." : "Sign up →"}
        </StatefulButton>
      </form>
      <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />
      <p className="">
        Already have an account?{" "}
        <Link
          href={callbackUrl ? "/login?callback_url=" + callbackUrl : "/login"}
          className="underline font-semibold text-accent"
        >
          Log in here!
        </Link>
      </p>
    </div>
  );
}

const FieldErrors = ({ errors }: { errors: string[] }) => (
  <ul className="absolute right-0 text-xs font-medium text-destructive">
    {errors.map((e, i) => (
      <li key={i}>{e}</li>
    ))}
  </ul>
);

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

// Simple one-by-one password validator
// Order matters: 1) length>8, 2) uppercase, 3) lowercase, 4) number, 5) special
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
