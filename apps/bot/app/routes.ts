import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/_index.tsx"),
  route("quiz", "routes/quiz.tsx"),
  route("result-shell", "routes/result-shell.tsx"),
  route("result/:hash", "routes/result.$hash.tsx"),
  route("result/:hash/breakdown", "routes/result.$hash.breakdown.tsx"),
] satisfies RouteConfig;
