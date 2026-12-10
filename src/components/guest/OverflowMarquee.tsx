"use client";

import { useEffect, useRef } from "react";

/** One pixel keeps the last glyph from being shaved, without a visible gap. */
const END_PADDING_PX = 1;
const HOLD_START_MS = 2000;
const HOLD_END_MS = 4500;

/**
 * One line of text. If it overflows, wait, scroll until the end is fully visible,
 * wait there, then return. It does not stream continuously.
 */
export function OverflowMarquee({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const viewRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const view = viewRef.current;
    const track = trackRef.current;
    const textNode = textRef.current;
    if (!view || !track || !textNode) return;

    let animation: Animation | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const play = () => {
      animation?.cancel();
      animation = null;
      track.style.transform = "";
      if (view.clientWidth <= 0 || reduced.matches) return;
      const range = document.createRange();
      range.selectNodeContents(textNode);
      const clip = range.getBoundingClientRect().right - view.getBoundingClientRect().right;
      range.detach();
      // A pixel or two is antialiasing, not a line that cannot fit. Only scroll
      // when a visible part of the text is actually cut off.
      if (clip < 4) return;

      const shift = clip + END_PADDING_PX;
      // Half the earlier pace: short labels still take a few seconds to travel.
      const travel = Math.max(3200, (shift / 14) * 1000);
      const duration = HOLD_START_MS + travel + HOLD_END_MS + travel;
      const at = (ms: number) => ms / duration;
      animation = track.animate(
        [
          { transform: "translateX(0)", easing: "linear" },
          { transform: "translateX(0)", offset: at(HOLD_START_MS), easing: "ease-in-out" },
          {
            transform: `translateX(-${shift}px)`,
            offset: at(HOLD_START_MS + travel),
            easing: "linear",
          },
          {
            transform: `translateX(-${shift}px)`,
            offset: at(HOLD_START_MS + travel + HOLD_END_MS),
            easing: "ease-in-out",
          },
          { transform: "translateX(0)", offset: 1 },
        ],
        { duration, iterations: Infinity },
      );
    };

    play();
    const observer = new ResizeObserver(play);
    observer.observe(view);
    observer.observe(textNode);
    reduced.addEventListener("change", play);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", play);
      animation?.cancel();
    };
  }, [text]);

  return (
    <span ref={viewRef} className={"block min-w-0 max-w-full overflow-hidden " + className}>
      <span
        ref={trackRef}
        className="inline-flex max-w-none whitespace-nowrap [overflow-wrap:normal] [word-break:keep-all]"
      >
        <span ref={textRef}>{text}</span>
      </span>
    </span>
  );
}
