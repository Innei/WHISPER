import * as styles from "./OptionRow.css";

export function OptionRow({
  label,
  meta,
  onSelect,
  active = false,
}: {
  label: string;
  meta?: string;
  onSelect: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.option}
      data-active={active}
      aria-pressed={active}
      onClick={onSelect}
    >
      <span>{label}</span>
      {meta ? <span className={styles.meta}>{meta}</span> : null}
    </button>
  );
}
