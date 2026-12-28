import type { AIAdapter } from "../types";
import { buildMessages } from "../prompt";
import { assertOk, readSSE } from "../stream";

export interface AnthropicAdapterOptions {
  /** Defaults to "claude-sonnet-5-5". */
  model?: string;
  /** Defaults to https://api.anthropic.com/v1. Point at your proxy to keep keys server-side. */
  baseURL?: string;
  apiKey?: string;
  /**
   * Calling Anthropic straight from the browser exposes your key.
   * Must be `true` to pass an `apiKey` in a browser environment.
   */
  dangerouslyAllowBrowser?: boolean;
  maxTokens?: number;
  temperature?: number;
  headers?: Record<string, string>;
  name?: string;
}

/** Streams from the Anthropic Messages API (or a proxy that mirrors it). */
export function createAnthropicAdapter(options: AnthropicAdapterOptions = {}): AIAdapter {
  const model = options.model ?? "claude-sonnet-5-5";
  const baseURL = (options.baseURL ?? "https://api.anthropic.com/v1").replace(/\/$/, "");
  const name = options.name ?? `anthropic:${model}`;
  const inBrowser = typeof window !== "undefined";

  if (options.apiKey && inBrowser && !options.dangerouslyAllowBrowser) {
    throw new Error(
      `[${name}] Refusing to use an API key in the browser. Proxy requests through your backend ` +
        "with createEndpointAdapter, or set dangerouslyAllowBrowser: true for local prototypes.",
    );
  }

  return {
    name,
    async generate(request, { signal, onToken }) {
      const { system, user } = buildMessages(request);
      const response = await fetch(`${baseURL}/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "anthropic-version": "2023-06-01",
          ...(options.apiKey ? { "x-api-key": options.apiKey } : {}),
          ...(options.apiKey && inBrowser ? { "anthropic-dangerous-direct-browser-access": "true" } : {}),
          ...options.headers,
        },
        body: JSON.stringify({
          model,
          system,
          stream: true,
          max_tokens: options.maxTokens ?? 1024,
          temperature: options.temperature,
          messages: [{ role: "user", content: user }],
        }),
        signal,
      });
      await assertOk(response, name);
      if (!response.body) return "";

      let out = "";
      for await (const data of readSSE(response.body)) {
        const event = JSON.parse(data) as {
          type: string;
          delta?: { type?: string; text?: string };
          error?: { message?: string };
        };
        if (event.type === "error") throw new Error(`[${name}] ${event.error?.message ?? "Stream error"}`);
        if (event.type === "content_block_delta" && event.delta?.type === "text_delta" && event.delta.text) {
          out += event.delta.text;
          onToken?.(event.delta.text);
        }
        if (event.type === "message_stop") break;
      }
      return out;
    },
  };
}
