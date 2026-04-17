import type { ReactNode } from "react";

interface MetricProps {
  label: string;
  value: ReactNode;
  suffix?: string;
  hint?: string;
  accent?: "default" | "develop" | "preview" | "ship";
}

const accentMap = {
  default: "text-[color:var(--color-ink)]",
  develop: "text-[color:var(--color-develop)]",
  preview: "text-[color:var(--color-preview)]",
  ship: "text-[color:var(--color-ship)]",
};

export function Metric({
  label,
  value,
  suffix,
  hint,
  accent = "default",
}: MetricProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-micro text-[color:var(--color-gray-500)]">{label}</span>
      <div className="flex items-baseline gap-1.5">
        <span
          className={`tabular font-semibold ${accentMap[accent]}`}
          style={{
            fontSize: "40px",
            lineHeight: 1.1,
            letterSpacing: "-2.4px",
          }}
        >
          {value}
        </span>
        {suffix && (
          <span className="text-sm text-[color:var(--color-gray-500)]">
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <span className="text-xs text-[color:var(--color-gray-500)]">{hint}</span>
      )}
    </div>
  );
}
