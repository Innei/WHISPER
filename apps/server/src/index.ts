import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { config } from "./config.js";
import { statsRouter } from "./routes/stats.js";
import { eventsRouter } from "./routes/events.js";
import { personalitiesRouter } from "./routes/personalities.js";

const app = new Hono();

app.use("*", async (c, next) => {
  c.header("access-control-allow-origin", config.corsOrigin);
  c.header("access-control-allow-methods", "GET, OPTIONS");
  c.header("access-control-allow-headers", "content-type");
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});

app.get("/health", (c) =>
  c.json({ ok: true, service: "whisper-server", ts: Date.now() }),
);

app.route("/api/stats", statsRouter);
app.route("/api/events", eventsRouter);
app.route("/api/personalities", personalitiesRouter);

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  console.error("[server]", err);
  return c.json({ error: "internal_error", message: err.message }, 500);
});

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`whisper-server listening on http://localhost:${info.port}`);
});
