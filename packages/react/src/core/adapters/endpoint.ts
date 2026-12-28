import type { AIAdapter, AIRequest } from "../types";
import { assertOk, readSSE, readTextStream } from "../stream";

export interface EndpointAdapterOptions {
  /** Your server route, e.g. "/api/ai". It receives the AIRequest as JSON. */
  url: string;
  /** Extra headers (auth tokens, CSRF…). Can be a function for per-request values. */
  headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
  /** Reshape the request body. Defaults to sending the AIRequest as-is. */
  body?: (request: AIRequest) => unknown;
  /** Forwarded to fetch — e.g. "include" for cookie auth. */
  credentials?: RequestCredentials;
  name?: string;
}

/**
 * The recommended production adapter: POSTs the request to *your* backend,
 * which holds the API keys and talks to the model.
 *
 * The endpoint may respond with:
 * - a streamed `text/plain` body (every chunk is appended), or
 * - `text/event-stream` where each `data:` line is a text chunk (`[DONE]` is ignored), or
 * - `application/json` shaped like `{ "text": "..." }`.
 */
export function createEndpointAdapter(options: EndpointAdapterOptions): AIAdapter {
  const name = options.name ?? `endpoint:${options.url}`;
  return {
    name,
    async generate(request, { signal, onToken }) {
      const extraHeaders =
        typeof options.headers === "function" ? await options.headers() : options.headers ?? {};
      const response = await fetch(options.url, {
        method: "POST",
        headers: { "content-type": "application/json", ...extraHeaders },
        body: JSON.stringify(options.body ? options.body(request) : request),
        credentials: options.credentials,
        signal,
      });
      await assertOk(response, name);

      const type = response.headers.get("content-type") ?? "";
      if (type.includes("application/json")) {
        const json = (await response.json()) as { text?: string };
        const text = json.text ?? "";
        onToken?.(text);
        return text;
      }
      if (!response.body) return "";

      let out = "";
      const chunks = type.includes("text/event-stream")
        ? readSSE(response.body)
        : readTextStream(response.body);
      for await (const chunk of chunks) {
        if (chunk === "[DONE]") continue;
        out += chunk;
        onToken?.(chunk);
      }
      return out;
    },
  };
}
