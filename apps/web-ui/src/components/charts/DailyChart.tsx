import type { DailyPoint } from "~/lib/api";

interface DailyChartProps {
  series: DailyPoint[];
  height?: number;
}

export function DailyChart({ series, height = 180 }: DailyChartProps) {
  if (!series.length) {
    return (
      <div
        className="flex items-center justify-center rounded-md text-sm text-[color:var(--color-gray-500)]"
        style={{ height }}
      >
        No data in this range.
      </div>
    );
  }

  const max = Math.max(...series.map((p) => p.total), 1);
  const padT = 16;
  const padB = 24;
  const padX = 4;
  const chartH = height - padT - padB;
  const count = series.length;

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
      >
        {series.map((p, i) => {
          const barW = Math.max(0.5, (100 - padX * 2) / count - 0.6);
          const x = padX + (i / count) * (100 - padX * 2);
          const h = (p.total / max) * chartH;
          const y = padT + chartH - h;
          const isLast = i === count - 1;
          return (
            <g key={p.date}>
              <rect
                x={`${x}%`}
                y={y}
                width={`${barW}%`}
                height={h}
                rx="1"
                fill={isLast ? "var(--color-ink)" : "#171717"}
                fillOpacity={isLast ? 1 : 0.72}
              />
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-between px-1 pt-2 text-[10px] text-[color:var(--color-gray-500)]">
        <span className="tabular">{series[0]?.date.slice(5)}</span>
        <span className="tabular">{series[series.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}
