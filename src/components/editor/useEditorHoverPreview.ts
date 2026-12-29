"use client";

import { useEffect, useState } from "react";

/** Desktop + fine pointer only: block library side hover preview (lg+). */
export function useEditorHoverPreviewEnabled(allowCompact = false) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(any-hover: hover) and (any-pointer: fine)" + (allowCompact ? "" : " and (min-width: 1024px)"));
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [allowCompact]);

  return enabled;
}
