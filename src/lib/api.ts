const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured.");
}

function reportApiError(
  message: string,
  severity: "Error" | "Critical",
  stack?: string,
) {
  void import("@/lib/client-logger")
    .then(({ logClientError }) => {
      logClientError(message, {
        stack,
        component: "apiFetch",
        severity,
      });
    })
    .catch(() => {});
}

export async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
) {
  const isFormData =
    (typeof FormData !== "undefined" && options.body instanceof FormData) ||
    Boolean(
      options.body &&
        typeof options.body === "object" &&
        typeof (options.body as FormData).append === "function",
    );

  const headers = new Headers(options.headers);

  if (isFormData) {
    // IMPORTANT: For multipart/form-data, NEVER set or keep the Content-Type header.
    // Fetch automatically generates multipart/form-data WITH the cryptographic boundary string.
    headers.delete("Content-Type");
    headers.delete("content-type");
  } else if (
    !headers.has("Content-Type") &&
    options.body &&
    typeof options.body === "string"
  ) {
    headers.set("Content-Type", "application/json");
  }

  const isClientLogEndpoint = endpoint.startsWith("/api/logs/client-error");
  const method = (options.method || "GET").toUpperCase();

  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers,
    });

    if (!isClientLogEndpoint && res.status >= 500) {
      reportApiError(`HTTP ${res.status} ${res.statusText} on ${method} ${endpoint}`, "Error");
    }

    return res;
  } catch (err) {
    if (!isClientLogEndpoint && !(err instanceof DOMException && err.name === "AbortError")) {
      const msg = err instanceof Error ? err.message : "Network request failed";
      reportApiError(
        `API request failed on ${method} ${endpoint}: ${msg}`,
        "Critical",
        err instanceof Error ? err.stack : undefined,
      );
    }
    throw err;
  }
}
