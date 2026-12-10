/* ============================================
   Showcase-site analytics (PostHog). Site only: never imported by the
   copy-paste library files. It listens to the events the components already
   fire, so the library stays free of tracking code.

   · Off unless VITE_POSTHOG_KEY and VITE_POSTHOG_HOST are set (.env, see .env.example)
   · posthog-js is lazy-loaded after the page is idle, so it doesn't weigh down first paint
   · Stores nothing in the browser by default (persistence: "memory").
     For proper unique-visitor counts without cookies, enable "Cookieless tracking"
     in your PostHog project settings, then set VITE_POSTHOG_COOKIELESS=true.
     (Without that project setting, cookieless events are dropped by PostHog.)
   ============================================ */
import { version } from "../package.json";

const env = import.meta.env;
const token = env.VITE_POSTHOG_KEY;
const host = env.VITE_POSTHOG_HOST;
const enabled = Boolean(token && host);

let ph = null;
const queue = [];

/** Send an event (queued until PostHog has loaded; a no-op when analytics is off). */
export function track(event, properties) {
  if (!enabled) return;
  if (ph) ph.capture(event, properties);
  else if (queue.length < 50) queue.push([event, properties]);
}

const logQueue = [];

/** Send a structured log line to PostHog Logs (queued until PostHog has loaded; a no-op when analytics is off).
 *  Only lines emitted through this helper are exported. Console output is not captured. */
export function log(level, body, attributes) {
  if (!enabled) return;
  if (ph) ph.logger[level]?.(body, attributes);
  else if (logQueue.length < 50) logQueue.push([level, body, attributes]);
}

function load() {
  import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(token, {
        api_host: host,
        defaults: "2026-08-30",
        logs: { serviceName: "yeet-ui-web", environment: env.MODE, serviceVersion: version },
        ...(env.VITE_POSTHOG_COOKIELESS === "true" ? { cookieless_mode: "always" } : { persistence: "memory" }),
        capture_exceptions: {
          capture_unhandled_errors: true,
          capture_unhandled_rejections: true,
          capture_console_errors: false,
        },
      });
      posthog.register({ app_version: version });
      ph = posthog;
      queue.splice(0).forEach(([e, p]) => ph.capture(e, p));
      log("info", "analytics_ready", { mode: env.MODE });
      logQueue.splice(0).forEach(([l, b, a]) => ph.logger[l]?.(b, a));
    })
    .catch(() => { /* blocked by an ad blocker or offline: analytics just stays off */ });
}

/* component events → product events (capture phase, so non-bubbling events are seen too) */
const on = (type, fn) => document.addEventListener(type, fn, true);
on("kbd:result", (e) => track("typing_test_completed", e.detail));
on("recorder:saved", (e) => track("recording_saved", { duration_seconds: Math.round(e.detail.duration * 10) / 10 }));
on("pos:printed", (e) => {
  const r = e.detail.receipt;
  track("demo_checkout_completed", {
    item_count: r.items.reduce((n, it) => n + (it.qty || 1), 0),
    total_amount: r.total,
    currency: r.currency,
    has_tip: Boolean(r.tipRate),
  });
});

if (enabled) {
  const start = () => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 4000 }) : setTimeout(load, 1500));
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
} else if (env.DEV) {
  for (const [name, value] of [["VITE_POSTHOG_KEY", token], ["VITE_POSTHOG_HOST", host]]) {
    if (!value) console.error(`${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`);
  }
}
