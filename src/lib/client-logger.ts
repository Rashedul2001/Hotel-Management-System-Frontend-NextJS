"use client";

import { reportClientError, CreateClientErrorInput } from "./audit-logs-api";

// Rate limiter state
let errorCountInWindow = 0;
let windowStartTime = Date.now();
const MAX_ERRORS_PER_MINUTE = 12;
const recentErrors = new Set<string>();

interface EarlyClientErrorEntry {
  message: string;
  stack?: string;
  component?: string;
  severity?: "Error" | "Warning" | "Critical";
}

declare global {
  interface Window {
    __CLIENT_LOGGER_INIT__?: boolean;
    __VELORA_EARLY_ERRORS__?: EarlyClientErrorEntry[];
  }
}

const SENSITIVE_PATTERNS = [
  /bearer\s+[A-Za-z0-9\-_.]+/gi,
  /password\s*[:=]\s*["']?[^"',\s]+/gi,
  /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, // Credit cards
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
];

const IGNORED_ERROR_PATTERNS = [
  "ResizeObserver loop completed with undelivered notifications",
  "ResizeObserver loop limit exceeded",
  "Script error.",
  "chrome-extension://",
  "moz-extension://",
  "safari-extension://",
  "Failed to fetch",
  "Load failed",
];

function sanitize(text: string): string {
  let cleaned = text;
  for (const pattern of SENSITIVE_PATTERNS) {
    cleaned = cleaned.replace(pattern, "[REDACTED]");
  }
  return cleaned;
}

function isHydrationIssue(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("hydrat") ||
    lower.includes("did not match") ||
    lower.includes("server rendered html") ||
    lower.includes("tree hydrated")
  );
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

  if (navigator.webdriver) {
    return;
  }

  for (const noise of IGNORED_ERROR_PATTERNS) {
    if (message.includes(noise) || (options.stack && options.stack.includes(noise))) {
      return;
    }
  }

  const now = Date.now();
  if (now - windowStartTime > 60000) {
    windowStartTime = now;
    errorCountInWindow = 0;
  }
  if (errorCountInWindow >= MAX_ERRORS_PER_MINUTE) {
    return;
  }
  errorCountInWindow++;

  const dedupKey = `${message.slice(0, 200)}:${options.component ?? ""}`;
  if (recentErrors.has(dedupKey)) {
    return;
  }
  recentErrors.add(dedupKey);
  setTimeout(() => recentErrors.delete(dedupKey), 45000);

  const payload: CreateClientErrorInput = {
    message: sanitize(message.slice(0, 1000)),
    stack: options.stack ? sanitize(options.stack.slice(0, 4000)) : undefined,
    url: window.location.href.slice(0, 500),
    component: (options.component ?? (isHydrationIssue(message) ? "Hydration" : undefined))?.slice(0, 100),
    severity: options.severity ?? (isHydrationIssue(message) ? "Warning" : "Error"),
  };

  reportClientError(payload).catch(() => {
    // Fail silently to avoid infinite error loops
  });
}

let isReportingConsoleError = false;

const IGNORED_CONSOLE_ERROR_PREFIXES = [
  "[HMR]",
  "[Fast Refresh]",
  "/api/logs/client-error",
];

function serializeConsoleArgs(args: unknown[]): string {
  return args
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
}

export function initClientErrorLogging() {
  if (typeof window === "undefined") return;

  // Flush any errors buffered before module evaluation (including SSR/hydration mismatch messages)
  if (Array.isArray(window.__VELORA_EARLY_ERRORS__) && window.__VELORA_EARLY_ERRORS__.length > 0) {
    const queued = window.__VELORA_EARLY_ERRORS__.splice(0, window.__VELORA_EARLY_ERRORS__.length);
    for (const item of queued) {
      logClientError(item.message, {
        stack: item.stack,
        component: item.component,
        severity: item.severity,
      });
    }
  }

  if (window.__CLIENT_LOGGER_INIT__) {
    return;
  }
  window.__CLIENT_LOGGER_INIT__ = true;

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
      const serialized = serializeConsoleArgs(args);
      if (!serialized) return;

      // Drop benign dev warnings UNLESS it's an actual hydration / tree mismatch
      if (serialized.startsWith("Warning:") && !isHydrationIssue(serialized)) {
        return;
      }

      if (!IGNORED_CONSOLE_ERROR_PREFIXES.some((prefix) => serialized.startsWith(prefix))) {
        const errArg = args.find((a): a is Error => a instanceof Error);
        const hydration = isHydrationIssue(serialized);
        logClientError(serialized, {
          stack: errArg?.stack,
          component: hydration ? "Hydration" : "console.error",
          severity: hydration ? "Warning" : "Error",
        });
      }
    } catch {
      // Never throw inside console.error wrapper
    } finally {
      isReportingConsoleError = false;
    }
  };
}

// Initialize immediately on module evaluation in the browser so pre-effect hydration errors are captured
if (typeof window !== "undefined") {
  initClientErrorLogging();
}
