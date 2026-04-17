const BASE = "/api";

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return (await res.json()) as T;
}

export interface Overview {
  days: number;
  uniqueSessions: number;
  totalEvents: number;
  quizStart: number;
  quizComplete: number;
  resultView: number;
  completionRate: number;
}

export interface DailyPoint {
  date: string;
  total: number;
  [event: string]: number | string;
}

export interface DailySeries {
  days: number;
  series: DailyPoint[];
}

export interface TypeEntry {
  code: string | null;
  count: number;
  name: string | null;
  face: "visible" | "hidden" | null;
}

export interface TypeBreakdown {
  days: number;
  entries: TypeEntry[];
}

export interface RoutingEntry {
  routing: string | null;
  count: number;
}

export interface RoutingBreakdown {
  days: number;
  entries: RoutingEntry[];
}

export interface EventRecord {
  id: number;
  event: string;
  properties: Record<string, unknown> | null | string;
  sessionId: string | null;
  url: string | null;
  userAgent: string | null;
  createdAt: number;
}

export interface EventsPayload {
  limit: number;
  event: string | null;
  results: EventRecord[];
}

export interface PersonalityMeta {
  code: string;
  name: string;
  face: "visible" | "hidden";
}

export interface PersonalitiesPayload {
  codes: PersonalityMeta[];
}

export const api = {
  overview: (days: number) => request<Overview>(`/stats/overview?days=${days}`),
  daily: (days: number) => request<DailySeries>(`/stats/daily?days=${days}`),
  types: (days: number) => request<TypeBreakdown>(`/stats/types?days=${days}`),
  routings: (days: number) =>
    request<RoutingBreakdown>(`/stats/routings?days=${days}`),
  events: (limit: number, event?: string) => {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (event) qs.set("event", event);
    return request<EventsPayload>(`/events?${qs}`);
  },
  personalities: (face?: "visible" | "hidden") => {
    const qs = face ? `?face=${face}` : "";
    return request<PersonalitiesPayload>(`/personalities${qs}`);
  },
};
