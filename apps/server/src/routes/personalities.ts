import { Hono } from "hono";
import {
  ALL_CODES,
  CODE_LOOKUP,
  HIDDEN_CODES,
  VISIBLE_CODES,
} from "../lib/personalities.js";

export const personalitiesRouter = new Hono();

personalitiesRouter.get("/", (c) => {
  const face = c.req.query("face");
  if (face === "visible") return c.json({ codes: VISIBLE_CODES });
  if (face === "hidden") return c.json({ codes: HIDDEN_CODES });
  return c.json({ codes: ALL_CODES });
});

personalitiesRouter.get("/:code", (c) => {
  const code = c.req.param("code").toUpperCase();
  const meta = CODE_LOOKUP.get(code);
  if (!meta) return c.json({ error: "not_found" }, 404);
  return c.json(meta);
});
