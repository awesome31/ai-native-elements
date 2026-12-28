import type { AIAdapter } from "../types";
import { buildMessages } from "../prompt";
import { assertOk, readSSE } from "../stream";

export interface OpenAICompatibleAdapterOptions {
  /** Model id, e.g. the one your provider documents. Required — no default is guessed. */
  model: string;
  /** Defaults to https://api.openai.com/v1. Point at any OpenAI-compatible server (Ollama, vLLM, OpenRouter…). */
  baseURL?: string;
  /** Sent as a Bearer token. Omit when calling a local or proxied server. */
  apiKey?: string;
  /**
   * Calling a hosted provider straight from the browser exposes your key.
   * Must be set to `true` to pass an `apiKey` in a browser environment.
   */
  dangerouslyAllowBrowser?: boolean;
  temperature?: number;
  maxTokens?: number;
  headers?: Record<string, string>;
  name?: string;
}

/** Streams from any server implementing the OpenAI Chat Completions API. */
export function createOpenAICompatibleAdapter(options: OpenAICompatibleAdapterOptions): AIAdapter {
  const baseURL = (options.baseURL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const name = options.name ?? `openai-compatible:${options.model}`;

  if (options.apiKey && typeof window !== "undefined" && !options.dangerouslyAllowBrowser) {
    throw new Error(
      `[${name}] Refusing to use an API key in the browser. Proxy requests through your backend ` +
        "with createEndpointAdapter, or set dangerouslyAllowBrowser: true for local prototypes.",
    );
  }

  return {
    name,
    async generate(request, { signal, onToken }) {
      const { system, user } = buildMessages(request);
      const response = await fetch(`${baseURL}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(options.apiKey ? { authorization: `Bearer ${options.apiKey}` } : {}),
          ...options.headers,
        },
        body: JSON.stringify({
          model: options.model,
          stream: true,
          temperature: options.temperature,
          max_tokens: options.maxTokens,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        signal,
      });
      await assertOk(response, name);
      if (!response.body) return "";

      let out = "";
      for await (const data of readSSE(response.body)) {
        if (data === "[DONE]") break;
        const json = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
        const token = json.choices?.[0]?.delta?.content;
        if (token) {
          out += token;
          onToken?.(token);
        }
      }
      return out;
    },
  };
}
