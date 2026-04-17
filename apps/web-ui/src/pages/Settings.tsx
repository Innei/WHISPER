import { motion } from "motion/react";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card, CardBody, CardHeader, CardTitle } from "~/components/ui/Card";
import { Badge } from "~/components/ui/Badge";

const rows = [
  {
    key: "API base",
    value: "/api (proxied to apps/server)",
    hint: "Change VITE_API_URL in .env",
  },
  {
    key: "Server port",
    value: "8787",
    hint: "PORT env on apps/server",
  },
  {
    key: "Telemetry source",
    value: "telemetry.afilmory.art",
    hint: "TELEMETRY_BASE_URL env on apps/server",
  },
];

export function SettingsPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <PageHeader
        eyebrow="Settings"
        title="Wiring."
        description="Where this console reads from, and how to repoint it."
      />

      <Card>
        <CardHeader>
          <CardTitle>Environment</CardTitle>
          <Badge tone="mono">READ-ONLY</Badge>
        </CardHeader>
        <CardBody>
          <dl className="flex flex-col divide-y divide-[color:var(--color-gray-100)]">
            {rows.map((r) => (
              <div
                key={r.key}
                className="grid grid-cols-[160px_1fr] items-baseline gap-6 py-3"
              >
                <dt className="text-sm text-[color:var(--color-gray-500)]">
                  {r.key}
                </dt>
                <dd>
                  <span className="font-mono text-sm text-[color:var(--color-ink)]">
                    {r.value}
                  </span>
                  {r.hint && (
                    <span className="ml-3 text-xs text-[color:var(--color-gray-500)]">
                      {r.hint}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>
    </motion.div>
  );
}
