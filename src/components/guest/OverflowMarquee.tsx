"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/** One pixel keeps the last glyph from being shaved, without a visible gap. */
const END_PADDING_PX = 1;
const HOLD_MS = 2000;
const SPEED_PX_PER_SECOND = 28;
const FADE_MS = 700;

/** Shared by the guest header and photo captions. Reset only while invisible. */
export function OverflowMarquee({
  text,
  className = "",
  style,
}: {
  text: string;
  className?: string;
  /** Applied on the glyphs so an ancestor font rule cannot restyle the span. */
  style?: CSSProperties;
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
      if (view.clientWidth <= 0 || reduced.matches) return;
      const clip = textNode.offsetWidth - view.clientWidth;
      if (clip <= 0) return;

      const end = `translateX(-${clip + END_PADDING_PX}px)`;
      const start = "translateX(0)";
      const travel = ((clip + END_PADDING_PX) / SPEED_PX_PER_SECOND) * 1000;
      const fadeAt = HOLD_MS * 2 + travel;
      const duration = fadeAt + FADE_MS;
      const reset = (fadeAt + FADE_MS / 2) / duration;
      animation = track.animate(
        [
          { transform: start, opacity: 1, offset: 0 },
          { transform: start, opacity: 1, offset: HOLD_MS / duration },
          { transform: end, opacity: 1, offset: (HOLD_MS + travel) / duration },
          { transform: end, opacity: 1, offset: fadeAt / duration, easing: "ease-in-out" },
          { transform: end, opacity: 0, offset: reset },
          { transform: start, opacity: 0, offset: reset, easing: "ease-in-out" },
          { transform: start, opacity: 1, offset: 1 },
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
    <span ref={viewRef} className={"block min-w-0 max-w-full overflow-hidden text-left " + className} style={style}>
      <span
        ref={trackRef}
        className="inline-flex w-max max-w-none whitespace-nowrap [overflow-wrap:normal] [word-break:keep-all]"
        style={style}
      >
        <span ref={textRef} style={style}>{text}</span>
      </span>
    </span>
  );
}
