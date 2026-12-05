"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const LOOP_GAP_PX = 40;

/** Single-line guest header title. Overflow scrolls left, holds, then continues the same way. */
export function GuestHeaderTitle({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  const viewRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  const [loop, setLoop] = useState(0);

  useEffect(() => {
    const view = viewRef.current;
    const text = textRef.current;
    if (!view || !text) return;

    const measure = () => {
      const textWidth = Math.ceil(text.scrollWidth);
      const overflow = textWidth - view.clientWidth;
      if (overflow > 4) {
        setShift(overflow);
        setLoop(textWidth + LOOP_GAP_PX);
      } else {
        setShift(0);
        setLoop(0);
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    return () => observer.disconnect();
  }, [title]);

  const scrolling = shift > 0 && loop > 0;
  const duration = Math.min(18, Math.max(8, loop / 28));

  return (
    <h1 className={"min-w-0 flex-1 overflow-hidden " + className}>
      <span ref={viewRef} className="block overflow-hidden">
        <span
          className={
            "inline-flex max-w-none whitespace-nowrap " +
            (scrolling ? "guest-header-title-marquee" : "")
          }
          style={
            scrolling
              ? ({
                  ["--guest-title-shift" as string]: `-${shift}px`,
                  ["--guest-title-loop" as string]: `-${loop}px`,
                  animationDuration: `${duration}s`,
                } as CSSProperties)
              : undefined
          }
        >
          <span ref={textRef}>{title}</span>
          {scrolling ? (
            <span aria-hidden className="inline-flex">
              <span style={{ width: LOOP_GAP_PX }} />
              <span>{title}</span>
            </span>
          ) : null}
        </span>
      </span>
    </h1>
  );
}
