import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Play, Eye } from "lucide-react";
import { api } from "~/lib/api";
import { rangeAtom } from "~/state/filters";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card, CardBody, CardHeader, CardTitle } from "~/components/ui/Card";
import { Metric } from "~/components/ui/Metric";
import { Skeleton } from "~/components/ui/Skeleton";
import { Badge } from "~/components/ui/Badge";
import { DailyChart } from "~/components/charts/DailyChart";
import { BarList } from "~/components/charts/BarList";

export function OverviewPage() {
  const days = useAtomValue(rangeAtom);
  const overview = useQuery({
    queryKey: ["overview", days],
    queryFn: () => api.overview(days),
  });
  const daily = useQuery({
    queryKey: ["daily", days],
    queryFn: () => api.daily(days),
  });
  const types = useQuery({
    queryKey: ["types", days],
    queryFn: () => api.types(days),
  });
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
        eyebrow="Overview"
        title="Whisper, in numbers."
        description="A quiet dashboard for a quiet product. Sessions, completions, types — measured without noise."
        actions={
          <a
            href="https://telemetry.afilmory.art"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-[color:var(--color-ink)] shadow-ring-soft bg-white hover:bg-[color:var(--color-paper-soft)]"
          >
            Legacy panel
            <ArrowUpRight size={14} />
          </a>
        }
      />

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card soft>
          <div className="p-5">
            {overview.data ? (
              <Metric
                label="Sessions"
                value={overview.data.uniqueSessions.toLocaleString()}
                hint={`Last ${days}d · unique`}
              />
            ) : (
              <MetricSkeleton label="Sessions" />
            )}
          </div>
        </Card>
        <Card soft>
          <div className="p-5">
            {overview.data ? (
              <Metric
                label="Events"
                value={overview.data.totalEvents.toLocaleString()}
                hint="All tracked events"
              />
            ) : (
              <MetricSkeleton label="Events" />
            )}
          </div>
        </Card>
        <Card soft>
          <div className="p-5">
            {overview.data ? (
              <Metric
                label="Quiz starts"
                value={overview.data.quizStart.toLocaleString()}
                hint={`${overview.data.quizComplete} completed`}
                accent="develop"
              />
            ) : (
              <MetricSkeleton label="Quiz starts" />
            )}
          </div>
        </Card>
        <Card soft>
          <div className="p-5">
            {overview.data ? (
              <Metric
                label="Completion"
                value={overview.data.completionRate}
                suffix="%"
                hint="quiz_complete / quiz_start"
                accent={overview.data.completionRate >= 60 ? "develop" : "ship"}
              />
            ) : (
              <MetricSkeleton label="Completion" />
            )}
          </div>
        </Card>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>Daily events</CardTitle>
              <p className="text-xs text-[color:var(--color-gray-500)] mt-0.5">
                All event types combined.
              </p>
            </div>
            <Badge tone="mono">{`${days}D`}</Badge>
          </CardHeader>
          <CardBody>
            {daily.data ? (
              <DailyChart series={daily.data.series} />
            ) : (
              <Skeleton className="h-[180px] w-full" />
            )}
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Funnel</CardTitle>
            <Badge tone="mono">STAGES</Badge>
          </CardHeader>
          <CardBody>
            {overview.data ? (
              <ul className="flex flex-col gap-4">
                <FunnelRow
                  icon={<Play size={14} strokeWidth={1.75} />}
                  label="quiz_start"
                  value={overview.data.quizStart}
                  base={overview.data.quizStart}
                  tone="develop"
                />
                <FunnelRow
                  icon={<CheckCircle2 size={14} strokeWidth={1.75} />}
                  label="quiz_complete"
                  value={overview.data.quizComplete}
                  base={overview.data.quizStart}
                  tone="preview"
                />
                <FunnelRow
                  icon={<Eye size={14} strokeWidth={1.75} />}
                  label="result_view"
                  value={overview.data.resultView}
                  base={overview.data.quizStart}
                  tone="ship"
                />
              </ul>
            ) : (
              <Skeleton className="h-[180px] w-full" />
            )}
          </CardBody>
        </Card>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top personality codes</CardTitle>
            <Badge tone="mono">TYPES</Badge>
          </CardHeader>
          <CardBody>
            {types.data ? (
              <BarList
                rows={types.data.entries.slice(0, 10).map((e) => ({
                  label: e.name ? `${e.code} · ${e.name}` : e.code ?? "—",
                  value: e.count,
                  hint: e.face === "hidden" ? "隐" : e.face === "visible" ? "显" : undefined,
                }))}
                tone="ink"
              />
            ) : (
              <Skeleton className="h-[180px] w-full" />
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Entry routings</CardTitle>
            <Badge tone="mono">TIME OF DAY</Badge>
          </CardHeader>
          <CardBody>
            {routings.data ? (
              <BarList
                rows={routings.data.entries.map((e) => ({
                  label: e.routing ?? "—",
                  value: e.count,
                }))}
                tone="develop"
              />
            ) : (
              <Skeleton className="h-[180px] w-full" />
            )}
          </CardBody>
        </Card>
      </section>
    </motion.div>
  );
}

function MetricSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-micro text-[color:var(--color-gray-500)]">
        {label}
      </span>
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

function FunnelRow({
  icon,
  label,
  value,
  base,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  base: number;
  tone: "develop" | "preview" | "ship";
}) {
  const pct = base > 0 ? Math.round((value / base) * 100) : 0;
  const toneClass = {
    develop: "bg-[color:var(--color-develop)]",
    preview: "bg-[color:var(--color-preview)]",
    ship: "bg-[color:var(--color-ship)]",
  }[tone];
  return (
    <li>
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 font-mono text-[color:var(--color-gray-700)]">
          <span className="text-[color:var(--color-gray-500)]">{icon}</span>
          {label}
        </span>
        <span className="tabular text-[color:var(--color-ink)] font-medium">
          {value.toLocaleString()}{" "}
          <span className="text-xs text-[color:var(--color-gray-500)] font-normal">
            {pct}%
          </span>
        </span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-sm bg-[color:var(--color-gray-100)]">
        <div className={`h-full ${toneClass}`} style={{ width: `${pct}%` }} />
      </div>
    </li>
  );
}
