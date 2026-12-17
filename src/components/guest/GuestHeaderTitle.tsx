"use client";

import { OverflowMarquee } from "./OverflowMarquee";

export function GuestHeaderTitle({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  return (
    <h1 className={"min-w-0 flex-1 overflow-hidden " + className}>
      <OverflowMarquee text={title} />
    </h1>
  );
}
