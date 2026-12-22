"use client";

import { useSiteText } from "@/components/SiteLanguage";
import Image from "next/image";
import type { ImageBlockData } from "./types";

export type ImageBlockProps = {
  data: ImageBlockData;
  className?: string;
  /** When true, omit render if src is empty */
  hideWhenEmpty?: boolean;
};

/**
 * Renders image from JSON: { "type": "image", "src": "..." } (アップロードURLまたは data URL)
 */
export function ImageBlock({
  data,
  className = "",
  hideWhenEmpty = true,
}: ImageBlockProps) {
  const tr = useSiteText();
  const src = data.src?.trim() ?? "";
  if (!src && hideWhenEmpty) return null;

  if (!src) {
    return (
      <div
        className={`flex aspect-video items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500 ${className}`.trim()}
        data-block-type="image"
      >
        {tr("画像未設定")}
      </div>
    );
  }

  const unoptimized = src.startsWith("http") || src.startsWith("data:");

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100 ${className}`.trim()}
      data-block-type="image"
    >
      <div className="absolute inset-0">
        <Image
          src={src}
          alt={data.alt ?? ""}
          fill
          className="object-cover object-center"
          unoptimized={unoptimized}
        />
      </div>
    </div>
  );
}
