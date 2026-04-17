import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  soft?: boolean;
}

export function Card({ children, soft, className = "", ...rest }: CardProps) {
  const shadow = soft ? "shadow-card-soft" : "shadow-card";
  return (
    <div
      {...rest}
      className={`rounded-lg bg-white ${shadow} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between px-5 pt-4 pb-3 ${className}`}>
      {children}
    </div>
  );
}

export function CardBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`px-5 pb-5 ${className}`}>{children}</div>;
}

export function CardTitle({ children }: { children: ReactNode }) {
  return (
    <h3
      className="text-base font-semibold text-[color:var(--color-ink)]"
      style={{ letterSpacing: "-0.32px" }}
    >
      {children}
    </h3>
  );
}

export function CardSubtitle({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm text-[color:var(--color-gray-600)]">{children}</p>
  );
}
