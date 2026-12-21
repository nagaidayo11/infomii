"use client";

import { useSiteText } from "@/components/SiteLanguage";

import Image from "next/image";
import type { PageBlock } from "./types";
import { usePageEditorStore } from "./store";
import { IconTokenSelect } from "@/components/editor/IconTokenSelect";
import { LineIcon, normalizeIconToken } from "@/components/cards/LineIcon";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-ds-primary focus:ring-2 focus:ring-ds-primary/20";
const labelClass = "mb-1.5 block text-xs font-medium text-slate-500";

type BlockRendererProps = {
  block: PageBlock;
  mode: "canvas" | "preview";
  isSelected?: boolean;
};

export function BlockRenderer({
  block,
  mode,
  isSelected = false,
}: BlockRendererProps) {
  const tr = useSiteText();
  const updateBlock = usePageEditorStore((s) => s.updateBlock);
  const selectBlock = usePageEditorStore((s) => s.selectBlock);

  const editable = mode === "canvas";

  const baseCard =
    "rounded-xl border transition " +
    (isSelected && editable
      ? "border-blue-400/70 bg-ds-card shadow-md ring-2 ring-blue-500/15"
      : "border-ds-border bg-ds-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-slate-300");

  switch (block.type) {
    case "text":
      if (editable) {
        return (
          <div
            className={baseCard + " p-4"}
            onClick={() => selectBlock(block.id)}
          >
            <div
              contentEditable
              suppressContentEditableWarning
              className="min-h-[1.5em] w-full outline-none focus:ring-0"
              onBlur={(e) =>
                updateBlock(block.id, {
                  content: e.currentTarget.textContent ?? "",
                } as Partial<PageBlock>)
              }
              onInput={(e) =>
                updateBlock(block.id, {
                  content: e.currentTarget.textContent ?? "",
                } as Partial<PageBlock>)
              }
            >
              {block.content}
            </div>
          </div>
        );
      }
      return (
        <p className="px-1 py-2 text-base font-medium text-slate-800">
          {block.content || " "}
        </p>
      );

    case "image":
      if (editable) {
        return (
          <div
            className={baseCard + " overflow-hidden p-2"}
            onClick={() => selectBlock(block.id)}
          >
            {block.src ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-100">
                <div className="absolute inset-0">
                  <Image
                    src={block.src}
                    alt={block.alt ?? ""}
                    fill
                    className="object-cover object-center"
                    unoptimized={block.src.startsWith("http")}
                  />
                </div>
              </div>
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">
                {tr("右パネルから画像をアップロード")}
              </div>
            )}
            <p className="mt-2 text-center text-xs text-slate-500">{tr("画像は右の設定パネルから追加できます")}</p>
          </div>
        );
      }
      if (!block.src) return null;
      return (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100">
          <div className="absolute inset-0">
            <Image
              src={block.src}
              alt={block.alt ?? ""}
              fill
              className="object-cover object-center"
              unoptimized={block.src.startsWith("http")}
            />
          </div>
        </div>
      );

    case "button":
      if (editable) {
        return (
          <div
            className={baseCard + " space-y-2 p-4"}
            onClick={() => selectBlock(block.id)}
          >
            <input
              type="text"
              value={block.label}
              onChange={(e) =>
                updateBlock(block.id, { label: e.target.value } as Partial<PageBlock>)
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium"
            />
            <input
              type="text"
              value={block.href ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { href: e.target.value } as Partial<PageBlock>)
              }
              placeholder={tr("リンクURL")}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <span className="inline-flex rounded-xl bg-ds-primary px-4 py-2 text-sm font-medium text-white shadow-sm">
              {block.label}
            </span>
          </div>
        );
      }
      return (
        <a
          href={block.href || "#"}
          className="my-2 inline-flex w-full items-center justify-center rounded-xl bg-ds-primary px-4 py-3 text-sm font-medium text-white shadow-sm"
        >
          {block.label}
        </a>
      );

    case "icon":
      if (editable) {
        return (
          <div
            className={baseCard + " space-y-3 p-4"}
            onClick={() => selectBlock(block.id)}
          >
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full min-w-0 shrink-0 sm:w-48">
                <IconTokenSelect
                  label={tr("アイコン")}
                  hideLabel
                  value={block.icon}
                  onChange={(next) =>
                    updateBlock(block.id, { icon: next } as Partial<PageBlock>)
                  }
                  className={inputClass}
                  labelClassName={labelClass}
                />
              </div>
              <input
                type="text"
                value={block.label ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { label: e.target.value } as Partial<PageBlock>)
                }
                placeholder={tr("ラベル")}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              value={block.description ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { description: e.target.value } as Partial<PageBlock>)
              }
              placeholder={tr("補足（任意）")}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              rows={2}
            />
          </div>
        );
      }
      return (
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center text-slate-700">
              <LineIcon
                name={normalizeIconToken(block.icon, "info")}
                className="h-6 w-6"
              />
            </span>
            {block.label && (
              <span className="text-sm font-medium text-slate-800">{block.label}</span>
            )}
          </div>
          {block.description != null && block.description !== "" && (
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{block.description}</p>
          )}
        </div>
      );

    case "divider":
      if (editable) {
        return (
          <div
            className={baseCard + " py-3"}
            onClick={() => selectBlock(block.id)}
          >
            <hr className="border-slate-200" />
          </div>
        );
      }
      return <hr className="my-3 border-slate-200" />;

    case "map":
      if (editable) {
        return (
          <div
            className={baseCard + " space-y-2 p-4"}
            onClick={() => selectBlock(block.id)}
          >
            <input
              type="text"
              value={block.address ?? ""}
              onChange={(e) =>
                updateBlock(block.id, {
                  address: e.target.value,
                } as Partial<PageBlock>)
              }
              placeholder={tr("住所")}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="flex h-32 items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">
              {tr("地図プレビュー")}
            </div>
          </div>
        );
      }
      return (
        <div className="my-2 rounded-xl bg-slate-100 py-8 text-center text-sm text-slate-600">
          {block.address || tr("地図")}
        </div>
      );

    case "gallery":
      if (editable) {
        return (
          <div
            className={baseCard + " space-y-2 p-4"}
            onClick={() => selectBlock(block.id)}
          >
            <p className="text-xs font-medium text-slate-500">{tr("ギャラリー")}</p>
            <p className="text-xs text-slate-500">{tr("右パネルから各画像をアップロードしてください")}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {block.items.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-square overflow-hidden rounded-lg bg-slate-100"
                >
                  {item.src ? (
                    <Image
                      src={item.src}
                      alt={item.caption ?? ""}
                      fill
                      className="object-cover object-center"
                      unoptimized={item.src.startsWith("http") || item.src.startsWith("data:")}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-2 text-center text-[10px] text-slate-400">
                      {tr("未設定")}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }
      return (
        <div className="grid grid-cols-2 gap-2 py-2">
          {block.items
            .filter((i) => i.src)
            .map((item) => (
              <div
                key={item.id}
                className="relative aspect-square overflow-hidden rounded-lg bg-slate-100"
              >
                <div className="absolute inset-0">
                  <Image
                    src={item.src}
                    alt={item.caption ?? ""}
                    fill
                    className="object-cover object-center"
                    unoptimized={item.src.startsWith("http")}
                  />
                </div>
              </div>
            ))}
        </div>
      );

    case "wifi":
      if (editable) {
        return (
          <div className={baseCard + " p-4"} onClick={() => selectBlock(block.id)}>
            <p className="text-xs font-medium text-slate-500">{tr("WiFi — 右パネルで編集")}</p>
            <p className="mt-1 text-sm text-slate-700">{block.label || "WiFi"}</p>
          </div>
        );
      }
      return (
        <div className="rounded-xl border border-ds-border bg-ds-card p-4 shadow-[var(--shadow-ds-sm)]">
          <p className="text-sm font-medium text-slate-800">📶 {block.label || "WiFi"}</p>
          {block.ssid && <p className="mt-1 text-xs text-slate-600">{block.ssid}</p>}
        </div>
      );

    case "schedule":
      if (editable) {
        return (
          <div className={baseCard + " p-4"} onClick={() => selectBlock(block.id)}>
            <p className="text-xs font-medium text-slate-500">{tr("Schedule — 右パネルで編集")}</p>
            <p className="mt-1 text-sm text-slate-700">{block.title || tr("営業時間")}</p>
          </div>
        );
      }
      return (
        <div className="rounded-xl border border-ds-border bg-ds-card p-4 shadow-[var(--shadow-ds-sm)]">
          <p className="text-sm font-medium text-slate-800">{block.title || tr("営業時間")}</p>
          <p className="mt-1 text-xs text-slate-600">{block.items?.length ?? 0} {tr("件")}</p>
        </div>
      );

    case "menu":
      if (editable) {
        return (
          <div className={baseCard + " p-4"} onClick={() => selectBlock(block.id)}>
            <p className="text-xs font-medium text-slate-500">{tr("メニュー — 右パネルで編集")}</p>
            <p className="mt-1 text-sm text-slate-700">{block.title || tr("メニュー")}</p>
          </div>
        );
      }
      return (
        <div className="rounded-xl border border-ds-border bg-ds-card p-4 shadow-[var(--shadow-ds-sm)]">
          <p className="text-sm font-medium text-slate-800">{block.title || tr("メニュー")}</p>
          <p className="mt-1 text-xs text-slate-600">{block.items?.length ?? 0} {tr("品")}</p>
        </div>
      );

    case "breakfast":
      if (editable) {
        return (
          <div className={baseCard + " p-4"} onClick={() => selectBlock(block.id)}>
            <p className="text-xs font-medium text-slate-500">{tr("朝食 — 右パネルで編集")}</p>
            <p className="mt-1 text-sm text-slate-700">{block.title || tr("朝食")}</p>
          </div>
        );
      }
      return (
        <div className="rounded-xl border border-ds-border bg-ds-card p-4 shadow-[var(--shadow-ds-sm)]">
          <p className="text-sm font-medium text-slate-800">{block.title || tr("朝食")}</p>
          {(block.time || block.place) && (
            <p className="mt-1 text-xs text-slate-600">
              {[block.time, block.place].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      );

    case "checkout":
      if (editable) {
        return (
          <div className={baseCard + " p-4"} onClick={() => selectBlock(block.id)}>
            <p className="text-xs font-medium text-slate-500">{tr("チェックアウト — 右パネルで編集")}</p>
            <p className="mt-1 text-sm text-slate-700">{block.title || tr("チェックアウト")}</p>
          </div>
        );
      }
      return (
        <div className="rounded-xl border border-ds-border bg-ds-card p-4 shadow-[var(--shadow-ds-sm)]">
          <p className="text-sm font-medium text-slate-800">{block.title || tr("チェックアウト")}</p>
          {block.time && <p className="mt-1 text-xs text-slate-600">{block.time}</p>}
        </div>
      );

    case "notice":
      if (editable) {
        return (
          <div className={baseCard + " p-4"} onClick={() => selectBlock(block.id)}>
            <p className="text-xs font-medium text-slate-500">{tr("お知らせ — 右パネルで編集")}</p>
            <p className="mt-1 text-sm text-slate-700">{block.title || tr("お知らせ")}</p>
          </div>
        );
      }
      const noticeVariant = block.variant === "warning" ? "bg-amber-50 border-amber-200/80" : "bg-sky-50/80 border-sky-200/80";
      return (
        <div className={`rounded-xl border bg-ds-card p-4 shadow-[var(--shadow-ds-sm)] ${noticeVariant}`}>
          <p className="text-sm font-medium text-slate-800">{block.title || tr("お知らせ")}</p>
          {block.body && <p className="mt-1 text-xs text-slate-600">{block.body}</p>}
        </div>
      );

    default:
      return null;
  }
}
