"use client";

import { useSiteText } from "@/components/SiteLanguage";

import { useState, useRef, useEffect, type CSSProperties } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { CardRenderer } from "@/components/cards/CardRenderer";
import {
  CARD_FULL_BLEED_CLASS,
  CARD_INSET_GUTTER_CLASS,
  GUEST_CARD_STACK_CLASS,
  GUEST_CARD_SURFACE_CLASS,
  GUEST_CARD_SURFACE_MEDIA_CLASS,
  isCardFullBleed,
} from "@/lib/editor/card-width-mode";
import { CardEditProvider } from "@/components/cards/card-inline-edit";
import { blockColorClasses, cardInnerSurfaceOverridden, getBlockStyle, isMediaCardType, type EditorCard } from "./types";

/** Guest viewport widths (matches public page). */
const VIEWPORT_SIZES = [
  { label: "375px", width: 375 },
  { label: "414px", width: 414 },
] as const;

/** Single-sheet mobile preview on the canvas (no gray “chassis” / notch stack). */
function MobileCanvasFrame({
  children,
  width = 375,
}: {
  children: React.ReactNode;
  width?: number;
}) {
  const tr = useSiteText();
  return (
    <div className="flex shrink-0 flex-col items-center" aria-label={tr("モバイルプレビュー（ゲスト表示）")}>
      <div
        className="flex min-h-[480px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/65 bg-white shadow-[0_12px_36px_-8px_rgba(15,23,42,0.12)]"
        style={{ width }}
      >
        {children}
      </div>
    </div>
  );
}

type CanvasProps = {
  cards: EditorCard[];
  selectedCardId: string | null;
  lastAddedCardId?: string | null;
  highlightedCardIds?: Set<string>;
  onSelectCard: (id: string | null) => void;
  onReorder: (cards: EditorCard[]) => void;
  onDuplicateCard?: (id: string) => void;
  onRemoveCard?: (id: string) => void;
};

function CardContextMenu({
  x,
  y,
  onClose,
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  x: number;
  y: number;
  onClose: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}) {
  const tr = useSiteText();
  return (
    <>
      <div
        className="fixed inset-0 z-40"
        aria-hidden
        onClick={onClose}
      />
      <div
        className="fixed z-50 min-w-[160px] rounded-lg border border-slate-200 bg-white py-1 shadow-xl"
        style={{ left: x, top: y }}
        role="menu"
      >
        {onMoveUp && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onMoveUp();
              onClose();
            }}
            disabled={!canMoveUp}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            {tr("上へ移動")}
          </button>
        )}
        {onMoveDown && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onMoveDown();
              onClose();
            }}
            disabled={!canMoveDown}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            {tr("下へ移動")}
          </button>
        )}
        {(onMoveUp || onMoveDown) && <div className="my-1 border-t border-slate-100" />}
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onDuplicate();
            onClose();
          }}
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
        >
          {tr("複製")}
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onRemove();
            onClose();
          }}
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
        >
          {tr("削除")}
        </button>
      </div>
    </>
  );
}

function SortableCardWrapper({
  card,
  isSelected,
  isNewlyAdded,
  isTemplateHighlighted,
  onSelect,
  onContextMenuClick,
  children,
}: {
  card: EditorCard;
  isSelected: boolean;
  isNewlyAdded: boolean;
  onSelect: () => void;
  onContextMenuClick?: (e: React.MouseEvent) => void;
  isTemplateHighlighted?: boolean;
  children: React.ReactNode;
}) {
  const tr = useSiteText();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: transition ?? "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
    pointerEvents: isDragging ? ("none" as const) : undefined,
  };

  const fullBleed = isCardFullBleed(card);
  const mediaOrStatus =
    isMediaCardType(card.type) ||
    card.type === "breakfast_crowd" ||
    card.type === "dinner_crowd" ||
    card.type === "spa_crowd";
  const layoutOnly = card.type === "space" || card.type === "divider";
  const surfaceClass = fullBleed
    ? "rounded-none"
    : layoutOnly
      ? ""
      : mediaOrStatus
        ? GUEST_CARD_SURFACE_MEDIA_CLASS
        : GUEST_CARD_SURFACE_CLASS;
  /** Media keeps overflow hidden for radius clip; info/entrance cards need visible for tile shadows. */
  const overflowClass = mediaOrStatus ? "overflow-hidden" : "overflow-visible";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={
        "group relative editor-reorder-smooth " +
        (fullBleed ? CARD_FULL_BLEED_CLASS : CARD_INSET_GUTTER_CLASS)
      }
      data-card-id={card.id}
    >
      {isDragging ? (
        <div
          className={
            "editor-card-drop-placeholder relative min-h-[72px] w-full overflow-hidden border-2 border-dashed border-blue-200 bg-blue-50/40 shadow-[0_0_0_2px_rgba(37,99,235,0.12)] " +
            (fullBleed ? "rounded-none" : "rounded-[var(--guest-card-radius,0.75rem)]")
          }
          aria-hidden
        >
          <div
            className="pointer-events-none absolute left-0 top-0 z-10 h-full w-9 border-r border-blue-200/50 bg-blue-100/60"
            aria-hidden
          />
          <div className="min-h-[72px] w-full bg-blue-50/20" />
        </div>
      ) : (
        <div
          className={
            "editor-card-selected relative transition-[transform,box-shadow,border-color,background-color] duration-250 ease-out " +
            overflowClass +
            " " +
            (surfaceClass ? surfaceClass + " " : "") +
            (isNewlyAdded ? "editor-card-enter " : "") +
            (isTemplateHighlighted ? "ring-2 ring-emerald-400/60 bg-emerald-50/40 " : "") +
            (isSelected
              ? "editor-card-selected--active border border-blue-200/80 bg-blue-50/30 shadow-[0_6px_20px_-4px_rgba(0,0,0,0.08),0_2px_8px_-2px_rgba(0,0,0,0.04)] ring-[3px] ring-blue-200/40 ring-inset"
              : mediaOrStatus || layoutOnly
                ? ""
                : "lg:hover:border-slate-300 lg:hover:shadow-[0_8px_20px_-6px_rgba(0,0,0,0.1)]")
          }
        >
          <button
            type="button"
            className={
              "absolute left-0 top-0 z-20 flex h-full w-9 cursor-grab items-center justify-center border-r border-slate-200/80 bg-slate-50/95 text-slate-400 shadow-[1px_0_0_rgba(0,0,0,0.04)] transition-all duration-200 ease-out active:cursor-grabbing " +
              (isSelected
                ? "border-blue-200/80 opacity-100"
                : "opacity-70 lg:opacity-0 lg:group-hover:opacity-100")
            }
            {...attributes}
            {...listeners}
            aria-label={tr("並べ替え")}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M8 6h2v2H8V6zm0 5h2v2H8v-2zm0 5h2v2H8v-2zm5-10h2v2h-2V6zm0 5h2v2h-2v-2zm0 5h2v2h-2v-2z" />
            </svg>
          </button>
          <div
            role="button"
            tabIndex={0}
            aria-pressed={isSelected}
            onContextMenu={onContextMenuClick}
            aria-label={isSelected ? tr("カードを選択中。右パネルで編集") : tr("カードを選択")}
            className={
              "editor-card relative min-w-0 w-full border-0 transition-[background-color] duration-250 ease-out " +
              overflowClass +
              " " +
              blockColorClasses(card.style) + " " +
              (cardInnerSurfaceOverridden(card.style) ? "editor-inner-surface-overridden " : "") +
              (card.type === "space" || isMediaCardType(card.type) ? "bg-transparent " : "bg-white ")
            }
            style={getBlockStyle(card)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            }}
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Mobile preview canvas. Renders cards with cards.map() and CardRenderer.
 * Drag-and-drop reorder via dnd-kit. Click to select; live preview updates from store.
 * Drag: lifted card in overlay with shadow; list animates with spacing.
 */
export function Canvas({
  cards,
  selectedCardId,
  lastAddedCardId = null,
  highlightedCardIds,
  onSelectCard,
  onReorder,
  onDuplicateCard,
  onRemoveCard,
}: CanvasProps) {
  const tr = useSiteText();
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState(375);
  const [contextMenu, setContextMenu] = useState<{
    cardId: string;
    x: number;
    y: number;
  } | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // When a card is added, scroll it into view after layout so the animation is visible. Double rAF ensures layout is done.
  useEffect(() => {
    if (!lastAddedCardId || !scrollContainerRef.current) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const el = scrollContainerRef.current?.querySelector(
          `[data-card-id="${lastAddedCardId}"]`
        ) as HTMLElement | null;
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "end" });
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [lastAddedCardId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveCardId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = cards.findIndex((c) => c.id === active.id);
    const newIndex = cards.findIndex((c) => c.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) {
      const next = arrayMove(cards, oldIndex, newIndex);
      const withOrder = next.map((c, i) => ({ ...c, order: i }));
      onReorder(withOrder);
    }
  };

  const sortedCards = [...cards].sort((a, b) => a.order - b.order);
  const activeCard = activeCardId ? sortedCards.find((c) => c.id === activeCardId) ?? null : null;

  const closeContextMenu = () => setContextMenu(null);

  const moveCard = (cardId: string, direction: "up" | "down") => {
    const idx = sortedCards.findIndex((c) => c.id === cardId);
    if (idx < 0) return;
    const newIdx = direction === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= sortedCards.length) return;
    const next = arrayMove(sortedCards, idx, newIdx);
    const withOrder = next.map((c, i) => ({ ...c, order: i }));
    onReorder(withOrder);
  };

  return (
    <CardEditProvider inlineEditable>
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      modifiers={[restrictToVerticalAxis]}
    >
      <div
        className="flex flex-1 flex-col overflow-hidden outline-none"
        tabIndex={-1}
        onClick={() => onSelectCard(null)}
      >
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-center gap-2 border-b border-slate-200/60 bg-slate-100 py-2">
            <span className="text-xs font-medium text-slate-500">{tr("プレビュー幅")}</span>
            {VIEWPORT_SIZES.map(({ label, width }) => (
              <button
                key={width}
                type="button"
                onClick={() => setViewportWidth(width)}
                className={`rounded-lg px-2.5 py-1 text-xs transition ${
                  viewportWidth === width
                    ? "bg-slate-900 !text-white font-semibold"
                    : "bg-slate-100 font-medium text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="editor-canvas-outer-scroll flex w-full min-w-0 flex-1 justify-center overflow-y-auto p-5">
          <MobileCanvasFrame width={viewportWidth}>
              <div
                ref={scrollContainerRef}
                className="editor-phone-body-scroll template-preview-scroll flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain bg-white"
                data-mobile-preview
                onClick={(e) => e.stopPropagation()}
              >
                <div className="guest-page guest-content-gutter mx-auto box-border min-h-0 w-full min-w-0 guest-page-main">
                <SortableContext
                  items={sortedCards.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {sortedCards.length === 0 ? (
                    <div
                      className="card-content-inset flex flex-col items-center justify-center rounded-[var(--guest-card-radius,0.75rem)] border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center"
                    >
                      <p className="text-sm font-medium text-slate-600">
                        {tr("左のカードライブラリから追加、または")} <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs">/</kbd> {tr("でクイック挿入")}
                      </p>
                      <p className="mt-3 text-xs text-slate-500">
                        Click any text to edit inline · Drag to reorder · Right panel for settings
                      </p>
                    </div>
                  ) : (
                    <div
                      className={GUEST_CARD_STACK_CLASS}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) onSelectCard(null);
                      }}
                    >
                      {sortedCards.map((card) => (
                        <SortableCardWrapper
                          key={card.id}
                          card={card}
                          isSelected={selectedCardId === card.id}
                          isNewlyAdded={card.id === lastAddedCardId}
                          isTemplateHighlighted={highlightedCardIds?.has(card.id)}
                          onSelect={() => onSelectCard(card.id)}
                          onContextMenuClick={
                            onDuplicateCard && onRemoveCard
                              ? (e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setContextMenu({ cardId: card.id, x: e.clientX, y: e.clientY });
                                }
                              : undefined
                          }
                        >
                          <CardRenderer
                            card={card}
                            isSelected={selectedCardId === card.id}
                          />
                        </SortableCardWrapper>
                      ))}
                    </div>
                  )}
                </SortableContext>
                </div>
              </div>
          </MobileCanvasFrame>
          </div>
        </div>
      </div>

      <DragOverlay
        dropAnimation={{
          duration: 260,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {activeCard ? (
          <div
            className="editor-card-dragging relative overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-white"
            style={{
              boxShadow:
                "0 24px 56px -12px rgba(0,0,0,0.24), 0 12px 28px -8px rgba(0,0,0,0.16), 0 0 0 1px rgba(0,0,0,0.06)",
              transform: "translateY(-14px) scale(1.02)",
            }}
          >
            <div
              className="pointer-events-none absolute left-0 top-0 z-10 h-full w-9 border-r border-slate-200/80 bg-slate-50/95 shadow-[1px_0_0_rgba(0,0,0,0.04)]"
              aria-hidden
            />
            <div className="relative min-w-0 w-full border-0 bg-white">
              <CardRenderer card={activeCard} isSelected={false} />
            </div>
          </div>
        ) : null}
      </DragOverlay>

      {contextMenu && (() => {
        const card = sortedCards.find((c) => c.id === contextMenu.cardId);
        if (!card || !onDuplicateCard || !onRemoveCard) return null;
        const idx = sortedCards.findIndex((c) => c.id === contextMenu.cardId);
        return (
          <CardContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onClose={closeContextMenu}
            onDuplicate={() => onDuplicateCard(card.id)}
            onRemove={() => onRemoveCard(card.id)}
            onMoveUp={idx > 0 ? () => moveCard(card.id, "up") : undefined}
            onMoveDown={idx < sortedCards.length - 1 ? () => moveCard(card.id, "down") : undefined}
            canMoveUp={idx > 0}
            canMoveDown={idx < sortedCards.length - 1}
          />
        );
      })()}
    </DndContext>
    </CardEditProvider>
  );
}
