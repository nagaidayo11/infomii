import s from "./HotelTour.module.css";

export function OpeningBackdrop({ label = "読み込み中" }: { label?: string }) {
  return (
    <div className={s.backdrop} role="status">
      <span className="sr-only">{label}</span>
    </div>
  );
}
