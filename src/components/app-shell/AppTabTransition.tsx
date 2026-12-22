"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { appTabIndex, resolveAppTabId, type AppTabId } from "./app-tab-config";

type AppTabTransitionProps = {
  children: ReactNode;
};

function transitionKey(pathname: string, tabId: AppTabId | null): string {
  return tabId ?? `route:${pathname}`;
}

export function AppTabTransition({ children }: AppTabTransitionProps) {
  const pathname = usePathname() ?? "";
  const reduceMotion = useReducedMotion();
  const tabId = resolveAppTabId(pathname);
  const key = transitionKey(pathname, tabId);

  const [previous, setPrevious] = useState({ key, tabId, direction: 0 });
  let direction = previous.direction;
  if (previous.key !== key) {
    const from = appTabIndex(previous.tabId);
    const to = appTabIndex(tabId);
    direction = previous.tabId && tabId && from >= 0 && to >= 0 ? Math.sign(to - from) : 0;
    setPrevious({ key, tabId, direction });
  }

  const slide = reduceMotion ? 0 : 10;
  const floatY = reduceMotion ? 0 : 6;
  const duration = reduceMotion ? 0.1 : 0.2;


  const variants = {
    enter: (d: number) => ({
      opacity: 0,
      x: d * slide,
      y: floatY,
    }),
    center: {
      opacity: 1,
      x: 0,
      y: 0,
    },
    exit: (d: number) => ({
      opacity: 0,
      x: d * -slide * 0.6,
      y: -floatY * 0.35,
    }),
  };

  return (
    <AnimatePresence mode="wait" custom={direction} initial={false}>
      <motion.div
        key={key}
        custom={direction}
        variants={variants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-0 w-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
