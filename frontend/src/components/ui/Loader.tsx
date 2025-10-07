import React from "react";
import { motion } from "framer-motion";

export const Loader = () => {
  return (
    <div className="relative w-12 h-12">
      <motion.span
        className="block w-12 h-12 border-4 border-foreground/[0.2] border-t-4 border-t-accent rounded-[50%] box-border absolute top-0 left-0"
        animate={{ rotate: 360 }}
        transition={{
          repeat: Infinity,
          ease: "easeInOut",
          duration: 1.25
        }}
      />
    </div>
  );
};
