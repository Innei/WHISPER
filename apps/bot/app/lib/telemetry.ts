const ENDPOINT = "https://telemetry.afilmory.art/track";

let sessionId: string | null = null;

function getSessionId(): string {
  if (!sessionId) {
    sessionId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  return sessionId;
}

export function track(
  event: string,
  properties?: Record<string, unknown>,
): void {
  if (typeof navigator === "undefined") return;

  const payload = {
    event,
    properties: properties ?? {},
    sessionId: getSessionId(),
    url: location.href,
  };

  if (navigator.sendBeacon) {
    navigator.sendBeacon(ENDPOINT, JSON.stringify(payload));
  } else {
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }
}
