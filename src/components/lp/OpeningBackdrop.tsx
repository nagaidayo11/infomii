import s from "./HotelTour.module.css";

export function OpeningBackdrop() {
  return (
    <div className={s.backdrop} role="status">
      <span className="sr-only">読み込み中</span>
    </div>
  );
}
