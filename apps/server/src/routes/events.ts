import { Hono } from "hono";
import { fetchEvents } from "../lib/telemetry-client.js";

export const eventsRouter = new Hono();

eventsRouter.get("/", async (c) => {
  const limit = Math.min(Number(c.req.query("limit") ?? 100), 1000);
  const event = c.req.query("event") ?? undefined;
  const rows = await fetchEvents(limit, event);

  const shaped = rows.map((r) => {
    let props: unknown = null;
    try {
      props = r.properties ? JSON.parse(r.properties) : null;
    } catch {
      props = r.properties;
    }
    return {
      id: r.id,
      event: r.event,
      properties: props,
      sessionId: r.session_id,
      url: r.url,
      userAgent: r.user_agent,
      createdAt: r.created_at,
    };
  });

  return c.json({ limit, event: event ?? null, results: shaped });
});
