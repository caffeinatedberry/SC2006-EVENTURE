"use client";
import { cn } from "@/lib/utils";
import React, { useState } from "react";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import { useRouter, useSearchParams } from "next/navigation";

// Retrieve Backend API base URL from public environment variable
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Signup() {
  const router = useRouter();
  const callbackUrl = useSearchParams().get("callback_url");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [nonFieldError, setNonFieldError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    console.log("Form submitted");
    e.preventDefault();
    setErrors({});
    setNonFieldError(null);

    // retrieve form input data values
    const formData = new FormData(e.currentTarget);
    const first_name = String(formData.get("firstname") ?? "").trim();
    const last_name = String(formData.get("lastname") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const passwordConfirm = String(formData.get("confirmpassword") ?? "");

    // client-side sanity checks
    // TODO: password complexity checks
    if (password !== passwordConfirm) {
      setErrors({ confirmpassword: ["Passwords do not match."] });
      return;
    }

    // payload to send backend
    const payload = {
      display_name: email.split("@")[0],
      email,
      password,
      role: "U",
    };

    setIsSubmitting(true);

    // send POST req to backend
    try {
      const res = await fetch(`${API_BASE_URL}/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        // credentials: "include",
      });

      if (!res.ok) {
        setNonFieldError("Registration failed! Please try again.");
        setIsSubmitting(false);
        return;
      }

      // success — backend creates user and redirects to login
      router.push("/login");
    } catch (err: any) {
      console.error("Error!", err);
      setNonFieldError("Network error. Please try again.");
      setIsSubmitting(false);
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="mx-auto w-full max-w-md rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8  lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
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

        <button
          className="group/btn relative block h-10 w-full rounded-md bg-accent font-medium text-white shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Signing up..." : "Sign up →"}
          <BottomGradient />
        </button>
      </form>
      <div className="my-8 h-[1px] w-full bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-700" />
      <p className="">
        Already have an account?{" "}
        <a href={ callbackUrl ? "/login?callback_url="+callbackUrl : "/login"} className="underline font-semibold text-accent">
          Log in here
        </a>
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

const BottomGradient = () => {
  return (
    <>
      <span className="absolute inset-x-0 -bottom-px block h-px w-full bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-0 transition duration-500 group-hover/btn:opacity-100" />
      <span className="absolute inset-x-10 -bottom-px mx-auto block h-px w-1/2 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-0 blur-sm transition duration-500 group-hover/btn:opacity-100" />
    </>
  );
};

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
