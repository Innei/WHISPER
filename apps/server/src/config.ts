export const config = {
  port: Number(process.env.PORT ?? 8787),
  telemetryBase:
    process.env.TELEMETRY_BASE_URL ?? "https://telemetry.afilmory.art",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
};

export type Config = typeof config;
