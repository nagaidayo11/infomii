"use client";

import type { ReactNode } from "react";

/** Height + fade for guest accordion bodies. Stays mounted so close can ease out. */
export function SmoothCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className="pres-collapse" data-open={open ? "true" : "false"}>
      <div className="pres-collapse__inner">{children}</div>
    </div>
  );
}
