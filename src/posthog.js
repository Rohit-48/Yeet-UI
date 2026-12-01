import posthog from "posthog-js";

const token = import.meta.env.VITE_POSTHOG_KEY;
const host = import.meta.env.VITE_POSTHOG_HOST;
const isPosthogConfigured = Boolean(token && host);

if (isPosthogConfigured) {
  posthog.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    capture_exceptions: {
      capture_unhandled_errors: true,
      capture_unhandled_rejections: true,
      capture_console_errors: false,
    },
    logs: {
      serviceName: "yeet-ui-web",
      environment: import.meta.env.MODE,
      serviceVersion: "0.1.0",
    },
  });
} else if (import.meta.env.DEV) {
  if (!token) {
    console.error(new Error("VITE_POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_KEY is configured"));
  }
  if (!host) {
    console.error(new Error("VITE_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_HOST is configured"));
  }
}

export function capture(event, properties) {
  if (isPosthogConfigured) posthog.capture(event, properties);
}

export function logInfo(message, attributes) {
  if (isPosthogConfigured) posthog.logger.info(message, attributes);
}

export default posthog;
