import { Hono } from "hono";
import { fetchStats } from "../lib/telemetry-client.js";
import { CODE_LOOKUP } from "../lib/personalities.js";

export const statsRouter = new Hono();

statsRouter.get("/overview", async (c) => {
  const days = Number(c.req.query("days") ?? 7);
  const stats = await fetchStats(days);
  const totalsByEvent = new Map(stats.totals.map((t) => [t.event, t.count]));
  const quizStart = totalsByEvent.get("quiz_start") ?? 0;
  const quizComplete = totalsByEvent.get("quiz_complete") ?? 0;
  const resultView = totalsByEvent.get("result_view") ?? 0;
  const totalEvents = stats.totals.reduce((sum, t) => sum + t.count, 0);
  const completionRate =
    quizStart > 0 ? Math.round((quizComplete / quizStart) * 100) : 0;

  return c.json({
    days,
    uniqueSessions: stats.uniqueSessions,
    totalEvents,
    quizStart,
    quizComplete,
    resultView,
    completionRate,
  });
});

statsRouter.get("/daily", async (c) => {
  const days = Number(c.req.query("days") ?? 30);
  const stats = await fetchStats(days);
  const byDay = new Map<number, Record<string, number>>();
  for (const row of stats.daily) {
    const key = row.day_epoch;
    const bucket = byDay.get(key) ?? {};
    bucket[row.event] = (bucket[row.event] ?? 0) + row.count;
    byDay.set(key, bucket);
  }
  const series = Array.from(byDay.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([day, counts]) => ({
      date: new Date(day * 86400000).toISOString().slice(0, 10),
      ...counts,
      total: Object.values(counts).reduce((a, b) => a + b, 0),
    }));
  return c.json({ days, series });
});

statsRouter.get("/types", async (c) => {
  const days = Number(c.req.query("days") ?? 30);
  const stats = await fetchStats(days);
  const entries = stats.topCodes.map((row) => {
    const meta = row.code ? CODE_LOOKUP.get(row.code) : undefined;
    return {
      code: row.code,
      count: row.count,
      name: meta?.name ?? null,
      face: meta?.face ?? null,
    };
  });
  return c.json({ days, entries });
});

statsRouter.get("/routings", async (c) => {
  const days = Number(c.req.query("days") ?? 30);
  const stats = await fetchStats(days);
  return c.json({ days, entries: stats.topRouting });
});

statsRouter.get("/distribution", async (c) => {
  const days = Number(c.req.query("days") ?? 30);
  const stats = await fetchStats(days);
  return c.json({ days, entries: stats.totals });
});
