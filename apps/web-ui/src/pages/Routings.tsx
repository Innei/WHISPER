import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { motion } from "motion/react";
import { api } from "~/lib/api";
import { rangeAtom } from "~/state/filters";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card, CardBody, CardHeader, CardTitle } from "~/components/ui/Card";
import { Badge } from "~/components/ui/Badge";
import { Skeleton } from "~/components/ui/Skeleton";

const LABELS: Record<string, string> = {
  sunday: "Sunday afternoon",
  latenight: "Late night",
  morning: "Morning",
  afterdinner: "After dinner",
};

export function RoutingsPage() {
  const days = useAtomValue(rangeAtom);
  const routings = useQuery({
    queryKey: ["routings", days],
    queryFn: () => api.routings(days),
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <PageHeader
        eyebrow="Entry"
        title="When people sit down."
        description="Which time-of-day mood people choose before starting the quiz."
      />

      <Card>
        <CardHeader>
          <CardTitle>Routings</CardTitle>
          <Badge tone="mono">{`${days}D`}</Badge>
        </CardHeader>
        <CardBody>
          {routings.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : routings.data?.entries.length ? (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {routings.data.entries.map((e) => {
                const total = routings.data.entries.reduce(
                  (s, x) => s + x.count,
                  0,
                );
                const pct = total > 0 ? (e.count / total) * 100 : 0;
                return (
                  <li
                    key={e.routing ?? "unknown"}
                    className="rounded-md p-4 shadow-ring-soft"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[color:var(--color-ink)]">
                        {LABELS[e.routing ?? ""] ?? e.routing ?? "—"}
                      </span>
                      <span className="text-xs text-[color:var(--color-gray-500)] tabular">
                        {e.count.toLocaleString()} · {pct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-3 h-1 w-full overflow-hidden rounded-sm bg-[color:var(--color-gray-100)]">
                      <div
                        className="h-full bg-[color:var(--color-develop)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-[color:var(--color-gray-500)] py-6">
              No routings recorded.
            </p>
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
}
