"use client";
import SVG from "../SVG";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";


const BackToTopButton = () => {
  const [isVisible, setIsVisible] = useState(false);

  const toggleVisibility = () => {
    setIsVisible(window.scrollY > 500);
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const jumpAnimation = {
    y: [0, -5, 0, -5, 0],
    transition: {
      y: {
        duration: 1,
        ease: "easeOut",
        repeat: 1,
      },
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 0 }}
      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 20 }}
      transition={{ duration: 0.3 }}
      className="fixed lg:bottom-0 not-lg:bottom-16 lg:right-0 not-lg:right-2 z-50"
    >
      {isVisible && (
        <motion.button
          whileHover={jumpAnimation}
          onClick={scrollToTop}
          aria-label="Back to top"
        >
          <div className="relative w-12 h-12 p-1 m-4 bg-background/50 rounded-2xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200/50 active:bg-neutral-200/50 dark:hover:bg-neutral-700/50 dark:active:bg-neutral-700/50 transition-opacity">
            <SVG icon={"chevron-up"} className={"stroke-foreground/70"} />
          </div>
        </motion.button>
      )}
    </motion.div>
  );
};

export { BackToTopButton };
