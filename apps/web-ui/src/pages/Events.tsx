import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "motion/react";
import { RefreshCw } from "lucide-react";
import { api, type EventRecord } from "~/lib/api";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card, CardBody, CardHeader, CardTitle } from "~/components/ui/Card";
import { Badge } from "~/components/ui/Badge";
import { Skeleton } from "~/components/ui/Skeleton";
import { Button } from "~/components/ui/Button";

const FILTERS = ["all", "quiz_start", "quiz_complete", "result_view"] as const;
type Filter = (typeof FILTERS)[number];

export function EventsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const events = useQuery({
    queryKey: ["events", filter],
    queryFn: () =>
      api.events(100, filter === "all" ? undefined : filter),
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <PageHeader
        eyebrow="Stream"
        title="Event stream."
        description="Latest 100 tracked events. Updated on demand."
        actions={
          <Button onClick={() => events.refetch()} variant="ghost">
            <RefreshCw size={14} strokeWidth={1.75} />
            Refresh
          </Button>
        }
      />

      <div className="flex items-center gap-1.5 pb-5">
        {FILTERS.map((f) => (
          <button
            key={f}
            data-active={filter === f}
            onClick={() => setFilter(f)}
            className="rounded-full px-3 py-1 text-xs font-medium text-[color:var(--color-gray-600)] shadow-ring-soft data-[active=true]:bg-[color:var(--color-ink)] data-[active=true]:text-white data-[active=true]:shadow-none"
          >
            {f}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent events</CardTitle>
          <Badge tone="mono">{events.data?.results.length ?? 0} ROWS</Badge>
        </CardHeader>
        <CardBody>
          {events.isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : events.data ? (
            <EventsTable rows={events.data.results} />
          ) : (
            <p className="text-sm text-[color:var(--color-gray-500)] py-6">
              No events.
            </p>
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
}

function EventsTable({ rows }: { rows: EventRecord[] }) {
  if (!rows.length) {
    return (
      <p className="text-sm text-[color:var(--color-gray-500)] py-6">
        No events in this filter.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[color:var(--color-gray-500)]">
            <th className="text-micro pb-2 pr-4 font-normal">Event</th>
            <th className="text-micro pb-2 pr-4 font-normal">Properties</th>
            <th className="text-micro pb-2 pr-4 font-normal">Session</th>
            <th className="text-micro pb-2 font-normal text-right">Time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.id}
              className="border-t border-[color:var(--color-gray-100)]"
            >
              <td className="py-2 pr-4 align-top">
                <span className="font-mono text-[color:var(--color-ink)]">
                  {r.event}
                </span>
              </td>
              <td className="py-2 pr-4 align-top max-w-[320px]">
                <span className="block truncate font-mono text-xs text-[color:var(--color-gray-600)]">
                  {typeof r.properties === "string"
                    ? r.properties
                    : JSON.stringify(r.properties ?? {})}
                </span>
              </td>
              <td className="py-2 pr-4 align-top">
                <span className="font-mono text-xs text-[color:var(--color-gray-500)]">
                  {r.sessionId ? r.sessionId.slice(0, 8) : "—"}
                </span>
              </td>
              <td className="tabular py-2 text-right text-xs text-[color:var(--color-gray-500)]">
                {formatTime(r.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatTime(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
