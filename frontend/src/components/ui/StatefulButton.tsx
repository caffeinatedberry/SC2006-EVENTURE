"use client";
import { cn } from "@/lib/utils";
import React, { useEffect, useState } from "react";
import { motion, useAnimate } from "motion/react";

type ButtonState = "idle" | "loading" | "success" | "error";

interface StatefulButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string;
  children: React.ReactNode;
  state?: ButtonState;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => Promise<any> | void;
  successHoldMs?: number;
  errorHoldMs?: number;
  disabled?: boolean;
}

export const StatefulButton = ({
  className,
  children,
  state,
  onClick,
  successHoldMs = 1500,
  errorHoldMs = 1500,
  disabled = false,
  ...props
}: StatefulButtonProps) => {
  const [scope, animate] = useAnimate();
  const [internalState, setInternalState] = useState<ButtonState>(
    state ?? "idle"
  );

  useEffect(() => {
    if (state !== undefined) {
      setInternalState(state);
    }
  }, [state]);

  // animation helpers
  const animateLoading = async () => {
    await animate(
      ".loader",
      { width: "20px", scale: 1, display: "block", opacity: 1 },
      { duration: 0.18 }
    );
  };

  const animateHideLoading = async () => {
    await animate(
      ".loader",
      { width: "0px", scale: 0, display: "none", opacity: 0 },
      { duration: 0.15 }
    );
  };

  const animateSuccess = async () => {
    await animateHideLoading();
    await animate(
      ".check",
      { width: "20px", scale: 1, display: "block", opacity: 1 },
      { duration: 0.18 }
    );
  };

  const animateHideSuccess = async () => {
    await animate(
      ".check",
      { width: "0px", scale: 0, display: "none", opacity: 0 },
      { duration: 0.15 }
    );
  };

  const animateError = async () => {
    await animateHideLoading();
    await animate(
      ".check",
      {
        width: "20px",
        scale: 1,
        display: "block",
        opacity: 1,
        rotate: [0, -15, 15, -10, 0],
      },
      { duration: 0.35 }
    );
  };

  // when internalState changes, run the appropriate animation
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!mounted) return;
      if (internalState === "loading") {
        await animateLoading();
      } else if (internalState === "success") {
        await animateSuccess();
        // hold then hide and go back to idle if uncontrolled
        if (state === undefined) {
          setTimeout(() => {
            animateHideSuccess();
            setInternalState("idle");
          }, successHoldMs);
        }
      } else if (internalState === "error") {
        await animateError();
        if (state === undefined) {
          setTimeout(() => {
            animateHideSuccess();
            setInternalState("idle");
          }, errorHoldMs);
        }
      } else {
        // idle: hide everything
        await animateHideLoading();
        await animateHideSuccess();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [internalState, state, animate, successHoldMs, errorHoldMs]);

  // handleClick: supports both controlled (just forward) and uncontrolled (auto state) modes
  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!onClick) return;

    // if parent controls state, just forward event
    if (state !== undefined) {
      onClick(e);
      return;
    }

    try {
      setInternalState("loading");
      const result = onClick(e);
      if (result && typeof (result as Promise<any>).then === "function") {
        await result;
        setInternalState("success");
      } else {
        // synchronous onClick: show success briefly
        setInternalState("success");
      }
    } catch (err) {
      setInternalState("error");
      console.error("Button action error:", err);
    }
  };

  const isBusy = internalState === "loading";

  return (
    <motion.button
      ref={scope}
      type={props.type ?? "button"}
      className={cn(
        "flex min-w-[120px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 font-medium text-white ring-offset-2 transition duration-200 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]",
        className
      )}
      onClick={handleClick}
      disabled={disabled || isBusy}
      {...props}
    >
      <div className="flex items-center gap-2">
        <Loader />
        <CheckIcon />
        <span>{children}</span>
      </div>
    </motion.button>
  );
};

const Loader = () => (
  <motion.svg
    animate={{ rotate: [0, 360] }}
    initial={{ scale: 0, width: 0, display: "none", opacity: 0 }}
    style={{ scale: 0.5, display: "none" }}
    transition={{ duration: 0.3, repeat: Infinity, ease: "linear" }}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="loader text-white"
    aria-hidden
  >
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <path d="M12 3a9 9 0 1 0 9 9" />
  </motion.svg>
);

const CheckIcon = () => {
  return (
    <motion.svg
      initial={{
        scale: 0,
        width: 0,
        display: "none",
      }}
      style={{
        scale: 0.5,
        display: "none",
      }}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="check text-white"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
      <path d="M9 12l2 2l4 -4" />
    </motion.svg>
  );
};

export default StatefulButton;
