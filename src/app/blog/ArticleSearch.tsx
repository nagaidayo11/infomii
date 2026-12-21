"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { Children, useState, type ReactNode } from "react";
import s from "./journal.module.css";

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[-‐‑・]/g, "");
}

export function ArticleSearch({
  index,
  children,
  featured,
}: {
  index: string[];
  children: ReactNode;
  featured?: boolean;
}) {
  const tr = useSiteText();
  const [query, setQuery] = useState("");
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const items = Children.toArray(children).filter((_, i) => {
    if (!words.length) return !featured || i !== 0;
    const text = normalize(index[i]);
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <div className={s.search} role="search">
        <input
          type="search"
          aria-label={tr("記事のタイトルと紹介文を検索")}
          placeholder={tr("記事を検索（例：朝食、Wi-Fi）")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span role="status">
          {words.length
            ? items.length + tr("件が該当")
            : tr("全") + index.length + tr("記事")}
        </span>
      </div>
      {items.length ? (
        <ul className={s.cards}>{items}</ul>
      ) : (
        <p>
          {tr("該当する記事がありません。")}
          <button className="underline" onClick={() => setQuery("")}>
            {tr("検索をクリア")}
          </button>
        </p>
      )}
    </>
  );
}
