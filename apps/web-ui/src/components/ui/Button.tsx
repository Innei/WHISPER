import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "pill";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

const base =
  "inline-flex items-center justify-center gap-1.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
  primary:
    "bg-[color:var(--color-ink)] text-white rounded-md px-3 py-1.5 hover:bg-[color:var(--color-gray-700)]",
  ghost:
    "bg-white text-[color:var(--color-ink)] rounded-md px-3 py-1.5 shadow-ring-soft hover:bg-[color:var(--color-paper-soft)]",
  pill:
    "bg-[color:var(--color-paper-soft)] text-[color:var(--color-gray-700)] rounded-full px-3 py-1 shadow-ring-soft hover:text-[color:var(--color-ink)] data-[active=true]:bg-[color:var(--color-ink)] data-[active=true]:text-white",
};

export function Button({
  variant = "ghost",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button {...rest} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}
