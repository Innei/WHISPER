import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { motion } from "motion/react";
import { api } from "~/lib/api";
import { rangeAtom } from "~/state/filters";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card, CardBody, CardHeader, CardTitle } from "~/components/ui/Card";
import { Badge } from "~/components/ui/Badge";
import { Skeleton } from "~/components/ui/Skeleton";
import { BarList } from "~/components/charts/BarList";

export function TypesPage() {
  const days = useAtomValue(rangeAtom);
  const types = useQuery({
    queryKey: ["types", days],
    queryFn: () => api.types(days),
  });
  const catalog = useQuery({
    queryKey: ["personalities"],
    queryFn: () => api.personalities(),
  });

  const visible =
    types.data?.entries.filter((e) => e.face === "visible") ?? [];
  const hidden = types.data?.entries.filter((e) => e.face === "hidden") ?? [];
  const unknown = types.data?.entries.filter((e) => !e.face) ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <PageHeader
        eyebrow="Types"
        title="Personality distribution."
        description="32 codes · 16 visible, 16 hidden. Measured from result_view events."
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Visible face</CardTitle>
              <p className="text-xs text-[color:var(--color-gray-500)] mt-0.5">
                Four-letter coordinate types.
              </p>
            </div>
            <Badge tone="develop">显</Badge>
          </CardHeader>
          <CardBody>
            {types.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <BarList
                rows={visible.map((e) => ({
                  label: e.name ? `${e.code} · ${e.name}` : e.code ?? "—",
                  value: e.count,
                }))}
                tone="ink"
                empty="No visible types tallied yet."
              />
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Hidden face</CardTitle>
              <p className="text-xs text-[color:var(--color-gray-500)] mt-0.5">
                Triggered when three or more questions are tucked away.
              </p>
            </div>
            <Badge tone="preview">隐</Badge>
          </CardHeader>
          <CardBody>
            {types.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <BarList
                rows={hidden.map((e) => ({
                  label: e.name ? `${e.code} · ${e.name}` : e.code ?? "—",
                  value: e.count,
                }))}
                tone="preview"
                empty="No hidden types tallied yet."
              />
            )}
          </CardBody>
        </Card>
      </section>

      {unknown.length > 0 && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Unknown codes</CardTitle>
            <Badge tone="mono">UNMAPPED</Badge>
          </CardHeader>
          <CardBody>
            <BarList
              rows={unknown.map((e) => ({
                label: e.code ?? "—",
                value: e.count,
              }))}
              tone="ship"
            />
          </CardBody>
        </Card>
      )}

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Catalog</CardTitle>
          <Badge tone="mono">{catalog.data?.codes.length ?? 0} TYPES</Badge>
        </CardHeader>
        <CardBody>
          {catalog.data ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
              {catalog.data.codes.map((c) => (
                <div key={c.code} className="flex items-center justify-between">
                  <span className="font-mono text-sm text-[color:var(--color-ink)]">
                    {c.code}
                  </span>
                  <span className="text-xs text-[color:var(--color-gray-500)]">
                    {c.name}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <Skeleton className="h-24 w-full" />
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
}
