import { cleanTerm, type Event } from "../lib/analytics/events";

export function privacySignal() {
  return navigator.doNotTrack === "1" ||
    !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}

export function enabled() {
  if (process.env.NEXT_PUBLIC_SIDEFIND_ANALYTICS !== "1" || privacySignal()) return false;
  try { return localStorage.getItem("sidefind:optout") !== "1"; } catch { return false; }
}

export function track(event: Event) {
  if (!enabled()) return;
  // Stripped terms still count toward the search total.
  const payload = event.kind === "search" ? { ...event, term: cleanTerm(event.term) } : event;
  // No JSON header: it would make browsers send a second request first when the API is on another address.
  void fetch(process.env.SIDEFIND_API + "/api/activity", {
    method: "POST", body: JSON.stringify(payload),
    mode: "no-cors", keepalive: true, credentials: "omit", referrerPolicy: "origin",
  }).catch(() => { /* Telemetry must never interrupt navigation. */ });
}

let entered = false;
export function trackPage() {
  // Production traffic already comes from Vercel through Analytics Hub.
  if (process.env.NODE_ENV !== "development" || !enabled()) return;
  let bucket: number | null = null;
  try {
    const key = "sidefind:audience";
    const [expires, value] = (localStorage.getItem(key) || "").split(",").map(Number);
    if (expires > Date.now() && Number.isInteger(value) && value >= 0 && value < 65536) {
      bucket = value;
    } else {
      const random = crypto.getRandomValues(new Uint16Array(1))[0];
      localStorage.setItem(key, [Date.now() + 30 * 86400000, random].join(","));
      bucket = random;
    }
  } catch { /* A page view is still counted when storage is unavailable. */ }
  let source = entered ? "internal" : "";
  if (!entered && document.referrer) {
    try {
      const from = new URL(document.referrer);
      source = from.origin === location.origin ? "internal" : from.hostname;
    } catch { /* No referring site. */ }
  }
  entered = true;
  track({ kind: "page", source, bucket });
}
