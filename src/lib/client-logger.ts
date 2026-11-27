"use client";

import { reportClientError, CreateClientErrorInput } from "./audit-logs-api";

// Rate limiter state
let errorCountInWindow = 0;
let windowStartTime = Date.now();
const MAX_ERRORS_PER_MINUTE = 8;
const recentErrors = new Set<string>();

const SENSITIVE_PATTERNS = [
  /bearer\s+[A-Za-z0-9\-_.]+/gi,
  /password\s*[:=]\s*["']?[^"',\s]+/gi,
  /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, // Credit cards
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // We mask specific emails in stacks
];

const IGNORED_ERROR_PATTERNS = [
  "ResizeObserver loop completed with undelivered notifications",
  "ResizeObserver loop limit exceeded",
  "Script error.",
  "chrome-extension://",
  "moz-extension://",
  "safari-extension://",
  "Failed to fetch", // Generic network blips handled by UI
  "Load failed",
];

function sanitize(text: string): string {
  let cleaned = text;
  for (const pattern of SENSITIVE_PATTERNS) {
    cleaned = cleaned.replace(pattern, "[REDACTED]");
  }
  return cleaned;
}

export function logClientError(
  message: string,
  options: {
    stack?: string;
    component?: string;
    severity?: "Error" | "Warning" | "Critical";
  } = {}
) {
  if (typeof window === "undefined") return;

  // Ignore bot environments
  if (navigator.webdriver) {
    return;
  }

  // Filter known noise & extension errors
  for (const noise of IGNORED_ERROR_PATTERNS) {
    if (message.includes(noise) || (options.stack && options.stack.includes(noise))) {
      return;
    }
  }

  // Rate limit
  const now = Date.now();
  if (now - windowStartTime > 60000) {
    windowStartTime = now;
    errorCountInWindow = 0;
  }
  if (errorCountInWindow >= MAX_ERRORS_PER_MINUTE) {
    return;
  }
  errorCountInWindow++;

  // In-browser deduplication
  const dedupKey = `${message}:${options.component ?? ""}`;
  if (recentErrors.has(dedupKey)) {
    return;
  }
  recentErrors.add(dedupKey);
  setTimeout(() => recentErrors.delete(dedupKey), 45000);

  const payload: CreateClientErrorInput = {
    message: sanitize(message.slice(0, 1000)),
    stack: options.stack ? sanitize(options.stack.slice(0, 4000)) : undefined,
    url: window.location.href.slice(0, 500),
    component: options.component?.slice(0, 100),
    severity: options.severity ?? "Error",
  };

  // Dispatch asynchronously without blocking UI
  reportClientError(payload).catch(() => {
    // Fail silently to avoid infinite error loops
  });
}

let isReportingConsoleError = false;

const IGNORED_CONSOLE_ERROR_PREFIXES = [
  "Warning:",
  "[HMR]",
  "[Fast Refresh]",
  "/api/logs/client-error",
];

/**
 * Initializes global client error listeners for uncaught exceptions, rejections, and console errors.
 */
export function initClientErrorLogging() {
  if (typeof window === "undefined" || (window as unknown as { __CLIENT_LOGGER_INIT__?: boolean }).__CLIENT_LOGGER_INIT__) {
    return;
  }

  (window as unknown as { __CLIENT_LOGGER_INIT__?: boolean }).__CLIENT_LOGGER_INIT__ = true;

  window.addEventListener("error", (event: ErrorEvent) => {
    if (!event.error && !event.message) return;
    const msg = event.message || event.error?.message || "Uncaught window error";
    logClientError(msg, {
      stack: event.error?.stack,
      component: event.filename ? `${event.filename}:${event.lineno}` : undefined,
      severity: "Error",
    });
  });

  window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
    let msg = "Unhandled Promise Rejection";
    let stack: string | undefined;

    if (event.reason instanceof Error) {
      msg = event.reason.message;
      stack = event.reason.stack;
    } else if (typeof event.reason === "string") {
      msg = event.reason;
    }

    logClientError(msg, {
      stack,
      component: "Promise",
      severity: "Error",
    });
  });

  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    originalConsoleError(...args);
    if (isReportingConsoleError) return;
    isReportingConsoleError = true;
    try {
      const serialized = args
        .map((arg) => {
          if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
          if (typeof arg === "string") return arg;
          try {
            return JSON.stringify(arg);
          } catch {
            return String(arg);
          }
        })
        .join(" ")
        .trim();

      if (
        serialized &&
        !IGNORED_CONSOLE_ERROR_PREFIXES.some((prefix) => serialized.startsWith(prefix))
      ) {
        const errArg = args.find((a): a is Error => a instanceof Error);
        logClientError(serialized, {
          stack: errArg?.stack,
          component: "console.error",
          severity: "Error",
        });
      }
    } catch {
      // Never throw inside console.error wrapper
    } finally {
      isReportingConsoleError = false;
    }
  };
}
