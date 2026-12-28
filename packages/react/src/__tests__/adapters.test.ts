import { afterEach, describe, expect, it, vi } from "vitest";
import { createAnthropicAdapter, createEndpointAdapter, createOpenAICompatibleAdapter } from "../index";

function streamResponse(chunks: string[], contentType: string): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": contentType } });
}

afterEach(() => vi.unstubAllGlobals());

describe("adapters", () => {
  it("endpoint adapter streams plain text", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => streamResponse(["Hel", "lo"], "text/plain")));
    const tokens: string[] = [];
    const adapter = createEndpointAdapter({ url: "/api/ai" });
    const out = await adapter.generate(
      { intent: "x" },
      { signal: new AbortController().signal, onToken: (t) => tokens.push(t) },
    );
    expect(out).toBe("Hello");
    expect(tokens.join("")).toBe("Hello");
  });

  it("endpoint adapter reads SSE and JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => streamResponse(["data: Hi\n\n", "data:  there\n\ndata: [DONE]\n\n"], "text/event-stream")),
    );
    const sse = await createEndpointAdapter({ url: "/a" }).generate({ intent: "x" }, { signal: new AbortController().signal });
    expect(sse).toBe("Hi there");

    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ text: "json!" })));
    const json = await createEndpointAdapter({ url: "/a" }).generate({ intent: "x" }, { signal: new AbortController().signal });
    expect(json).toBe("json!");
  });

  it("endpoint adapter surfaces HTTP errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    await expect(
      createEndpointAdapter({ url: "/a" }).generate({ intent: "x" }, { signal: new AbortController().signal }),
    ).rejects.toThrow(/500/);
  });

  it("openai-compatible adapter parses chat completion deltas", async () => {
    const fetchMock = vi.fn(async () =>
      streamResponse(
        [
          'data: {"choices":[{"delta":{"content":"Hey"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":" you"}}]}\n\n',
          "data: [DONE]\n\n",
        ],
        "text/event-stream",
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const adapter = createOpenAICompatibleAdapter({ model: "m", baseURL: "http://localhost:11434/v1" });
    const out = await adapter.generate({ intent: "greet" }, { signal: new AbortController().signal });
    expect(out).toBe("Hey you");
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:11434/v1/chat/completions", expect.anything());
  });

  it("anthropic adapter parses text deltas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        streamResponse(
          [
            'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}\n\n',
            'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"!"}}\n\n',
            'event: message_stop\ndata: {"type":"message_stop"}\n\n',
          ],
          "text/event-stream",
        ),
      ),
    );
    const out = await createAnthropicAdapter({ baseURL: "/proxy" }).generate(
      { intent: "x" },
      { signal: new AbortController().signal },
    );
    expect(out).toBe("Hi!");
  });

  it("provider adapters refuse API keys in the browser by default", () => {
    expect(() => createOpenAICompatibleAdapter({ model: "m", apiKey: "sk" })).toThrow(/browser/);
    expect(() => createAnthropicAdapter({ apiKey: "sk" })).toThrow(/browser/);
    expect(() => createAnthropicAdapter({ apiKey: "sk", dangerouslyAllowBrowser: true })).not.toThrow();
  });
});
