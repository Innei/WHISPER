import type { ReactNode } from "react";

type Tone = "default" | "ship" | "preview" | "develop" | "mono";

interface BadgeProps {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}

const toneMap: Record<Tone, string> = {
  default: "bg-[color:var(--color-badge-bg)] text-[color:var(--color-badge-text)]",
  ship: "bg-[#fff1f0] text-[color:var(--color-ship)]",
  preview: "bg-[#fdecf6] text-[color:var(--color-preview)]",
  develop: "bg-[color:var(--color-badge-bg)] text-[color:var(--color-develop)]",
  mono: "bg-[color:var(--color-paper-soft)] text-[color:var(--color-gray-600)] shadow-ring-soft",
};

export function Badge({ children, tone = "default", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${toneMap[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
