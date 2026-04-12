import * as styles from "./OptionRow.css";

export function OptionRow({
  label,
  meta,
  onSelect,
  active = false,
  disabled = false,
}: {
  label: string;
  meta?: string;
  onSelect: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.option}
      data-active={active}
      aria-pressed={active}
      disabled={disabled}
      onClick={onSelect}
    >
      <span>{label}</span>
      {meta ? <span className={styles.meta}>{meta}</span> : null}
    </button>
  );
}
