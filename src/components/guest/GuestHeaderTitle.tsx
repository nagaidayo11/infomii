"use client";

import { OverflowMarquee } from "./OverflowMarquee";

export function GuestHeaderTitle({
  title,
  className = "",
  as: Tag = "h1",
}: {
  title: string;
  className?: string;
  as?: "h1" | "div";
}) {
  return (
    <Tag className={"min-w-0 flex-1 overflow-hidden " + className}>
      <OverflowMarquee text={title} />
    </Tag>
  );
}
