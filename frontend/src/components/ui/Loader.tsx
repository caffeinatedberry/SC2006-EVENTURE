"use client";
import React from "react";
import { motion } from "framer-motion";

interface LoaderProps {
  size?: "small" | "medium" | "large";
  colour?: "accent" | "background";
  className?: string;
}

export const Loader = ({
  size = "medium",
  colour = "accent",
  className = "",
}: LoaderProps) => {
  const sizeStyles = {
    small: "w-6 h-6 border-3",
    medium: "w-8 h-8 border-3",
    large: "w-12 h-12 border-4",
  };
  const colourStyles = {
    accent: "border-t-accent",
    background: "border-t-background dark:border-t-foreground",
  };

  return (
    <motion.div
      className={`flex items-center justify-center ${className}`}
      role="status"
      aria-live="polite"
    >
      <motion.div
        className={`relative ${sizeStyles[size]} border-foreground/[0.2] ${colourStyles[colour]} rounded-full animate-[spin_1s_linear_infinite]`}
        aria-hidden="true"
      ></motion.div>
      <style jsx>{`
        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </motion.div>
  );
};
