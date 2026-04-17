import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-5 pb-8 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && (
          <p className="text-micro text-[color:var(--color-gray-500)]">
            {eyebrow}
          </p>
        )}
        <h1 className="h-display mt-2">{title}</h1>
        {description && (
          <p className="mt-3 max-w-xl text-[color:var(--color-gray-600)]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
