import type { AIAdapter, AIRequest } from "../types";

export interface MockAdapterOptions {
  /** Produce the response for a request. Defaults to echoing the intent. */
  respond?: (request: AIRequest) => string | Promise<string>;
  /** Delay before the first token, in ms. Default 400. */
  latency?: number;
  /** Delay between streamed words, in ms. Default 35. Use 0 in tests. */
  tokenDelay?: number;
  /** Reject every request with this error — handy for demoing error states. */
  fail?: string;
  name?: string;
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    if (ms <= 0) return resolve();
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * An adapter that needs no network or API key. It streams a scripted response
 * word by word, so you can build and demo AI-native UI before wiring a model.
 */
export function createMockAdapter(options: MockAdapterOptions = {}): AIAdapter {
  const {
    respond = (req) => `Mock response for: ${req.intent}`,
    latency = 400,
    tokenDelay = 35,
    fail,
    name = "mock",
  } = options;

  return {
    name,
    async generate(request, { signal, onToken }) {
      await wait(latency, signal);
      if (fail) throw new Error(fail);
      const full = await respond(request);
      const tokens = full.match(/\S+\s*|\s+/g) ?? [full];
      let out = "";
      for (const token of tokens) {
        await wait(tokenDelay, signal);
        out += token;
        onToken?.(token);
      }
      return out;
    },
  };
}
