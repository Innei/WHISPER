import { config } from "../config.js";

export interface TelemetryStats {
  days: number;
  totals: Array<{ event: string; count: number }>;
  daily: Array<{ day_epoch: number; event: string; count: number }>;
  topCodes: Array<{ code: string | null; count: number }>;
  topRouting: Array<{ routing: string | null; count: number }>;
  uniqueSessions: number;
}

export interface TelemetryEvent {
  id: number;
  event: string;
  properties: string;
  session_id: string | null;
  url: string | null;
  user_agent: string | null;
  ip: string | null;
  created_at: number;
}

export async function fetchStats(days: number): Promise<TelemetryStats> {
  const url = new URL("/api/stats", config.telemetryBase);
  url.searchParams.set("days", String(days));
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`telemetry stats ${res.status}`);
  }
  return (await res.json()) as TelemetryStats;
}

export async function fetchEvents(
  limit: number,
  event?: string,
): Promise<TelemetryEvent[]> {
  const url = new URL("/api/events", config.telemetryBase);
  url.searchParams.set("limit", String(limit));
  if (event) url.searchParams.set("event", event);
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`telemetry events ${res.status}`);
  }
  const data = (await res.json()) as { results: TelemetryEvent[] };
  return data.results ?? [];
}
