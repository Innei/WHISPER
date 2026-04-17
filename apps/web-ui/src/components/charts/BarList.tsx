interface Row {
  label: string;
  value: number;
  hint?: string;
}

interface BarListProps {
  rows: Row[];
  tone?: "ink" | "develop" | "preview" | "ship";
  empty?: string;
}

const toneMap = {
  ink: "bg-[color:var(--color-ink)]",
  develop: "bg-[color:var(--color-develop)]",
  preview: "bg-[color:var(--color-preview)]",
  ship: "bg-[color:var(--color-ship)]",
};

export function BarList({ rows, tone = "ink", empty = "No data." }: BarListProps) {
  if (!rows.length) {
    return (
      <p className="text-sm text-[color:var(--color-gray-500)] py-6">{empty}</p>
    );
  }
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => {
        const pct = (row.value / max) * 100;
        return (
          <li key={row.label} className="flex items-center gap-3">
            <span className="w-28 truncate text-sm text-[color:var(--color-gray-700)]">
              {row.label}
            </span>
            <span className="relative flex-1 overflow-hidden rounded-sm h-1.5 bg-[color:var(--color-gray-100)]">
              <span
                className={`absolute left-0 top-0 h-full rounded-sm ${toneMap[tone]}`}
                style={{ width: `${pct}%` }}
              />
            </span>
            <span className="tabular w-12 text-right text-sm text-[color:var(--color-ink)]">
              {row.value}
            </span>
            {row.hint && (
              <span className="w-10 text-right text-xs text-[color:var(--color-gray-500)]">
                {row.hint}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
