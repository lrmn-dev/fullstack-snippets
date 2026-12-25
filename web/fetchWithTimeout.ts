export class HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly body: unknown;

  constructor(status: number, statusText: string, body: unknown) {
    super(`HTTP ${status}: ${statusText}`);
    this.name = "HttpError";
    this.status = status;
    this.statusText = statusText;
    this.body = body;
  }
}

export interface FetchTimeoutOptions extends RequestInit {
  /** Timeout in milliseconds (default: 8000) */
  timeoutMs?: number;
}

/**
 * Zero-dependency fetch wrapper with AbortController timeout and typed JSON parsing.
 * Works natively in modern browsers and Node.js 18+.
 */
export async function fetchWithTimeout<T = unknown>(
  url: string | URL,
  options: FetchTimeoutOptions = {}
): Promise<T> {
  const { timeoutMs = 8_000, signal: externalSignal, ...init } = options;
  const controller = new AbortController();

  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    controller.abort(new DOMException(`Request timed out after ${timeoutMs}ms`, "TimeoutError"));
  }, timeoutMs);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const payload =
      response.status === 204
        ? undefined
        : isJson
          ? await response.json().catch(() => null)
          : await response.text();

    if (!response.ok) {
      throw new HttpError(response.status, response.statusText, payload);
    }

    return payload as T;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}
