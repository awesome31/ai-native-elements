import { Callout, Code, PropsTable } from "../components/Doc";

export function Adapters() {
  return (
    <>
      <h1>Adapters</h1>
      <p className="lead">
        An adapter is the only thing that knows how to reach a model. Elements describe what they want. Adapters
        decide how to get it.
      </p>

      <h2>The contract</h2>
      <Code>{`
interface AIAdapter {
  name: string; // also namespaces the cache
  generate(
    request: {
      intent: string;
      context?: string;
      system?: string;
      element?: string;              // e.g. "ai-button"
      metadata?: Record<string, unknown>;
    },
    options: {
      signal: AbortSignal;           // aborted on stop / unmount
      onToken?: (token: string) => void;
    },
  ): Promise<string>;
}
`}</Code>
      <p>Implement those two members and every element in the library works with your stack.</p>

      <h2>Endpoint adapter (recommended)</h2>
      <p>
        POSTs the request as JSON to your backend. Your server talks to the model and keeps the API key secret. The
        response may be a streamed <code>text/plain</code> body, <code>text/event-stream</code>, or JSON shaped like{" "}
        <code>{'{ "text": "…" }'}</code>.
      </p>
      <Code>{`
import { createEndpointAdapter } from "@ai-native-elements/react";

const adapter = createEndpointAdapter({
  url: "/api/ai",
  headers: async () => ({ authorization: \`Bearer \${await getSessionToken()}\` }),
});
`}</Code>
      <h3>Example server route (Next.js App Router + Anthropic SDK)</h3>
      <Code>{`
// app/api/ai/route.ts
import Anthropic from "@anthropic-ai/sdk";
import { buildMessages, type AIRequest } from "@ai-native-elements/react";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

export async function POST(req: Request) {
  const request = (await req.json()) as AIRequest;
  // Authorize the user, rate-limit, and validate the request here.
  const { system, user } = buildMessages(request);

  const stream = client.messages.stream({
    model: "claude-sonnet-5-5",
    max_tokens: 1024,
    system,
    messages: [{ role: "user", content: user }],
  });

  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(controller) {
        stream.on("text", (text) => controller.enqueue(encoder.encode(text)));
        await stream.finalMessage();
        controller.close();
      },
    }),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
}
`}</Code>
      <PropsTable
        rows={[
          { name: "url", type: "string", description: "Your server route." },
          {
            name: "headers",
            type: "Record<string,string> | () => … | Promise<…>",
            description: "Extra headers, resolved per request.",
          },
          { name: "body", type: "(request) => unknown", description: "Reshape the JSON body." },
          { name: "credentials", type: "RequestCredentials", description: 'e.g. "include" for cookie auth.' },
        ]}
      />

      <h2>Mock adapter</h2>
      <p>No network, no key. Streams scripted text word by word, which makes it ideal for building UI, docs and tests.</p>
      <Code>{`
createMockAdapter({
  respond: (req) => \`Answer for \${req.intent}\`,
  latency: 400,   // ms before the first token
  tokenDelay: 35, // ms between words (use 0 in tests)
  fail: undefined // set a message to simulate errors
});
`}</Code>

      <h2>OpenAI-compatible adapter</h2>
      <p>Works with any server that implements Chat Completions streaming: OpenAI, Ollama, vLLM, LM Studio, OpenRouter, and others.</p>
      <Code>{`
// Local model via Ollama: no key involved.
createOpenAICompatibleAdapter({
  baseURL: "http://localhost:11434/v1",
  model: "llama3.2",
});
`}</Code>

      <h2>Anthropic adapter</h2>
      <p>
        Streams from the Messages API. Defaults to <code>claude-sonnet-5-5</code>. Point <code>baseURL</code> at a
        proxy to keep the key on your server.
      </p>
      <Code>{`
createAnthropicAdapter({ baseURL: "/api/anthropic", model: "claude-haiku-5-5" });
`}</Code>

      <Callout kind="warn">
        Provider adapters <strong>refuse to use an API key in the browser</strong> unless you pass{" "}
        <code>dangerouslyAllowBrowser: true</code>. Anyone can read a key shipped to the client. Only do this for
        local prototypes.
      </Callout>

      <h2>Writing your own</h2>
      <Code>{`
const myAdapter: AIAdapter = {
  name: "my-backend",
  async generate(request, { signal, onToken }) {
    const res = await fetch("/my/ai", { method: "POST", body: JSON.stringify(request), signal });
    const text = await res.text();
    onToken?.(text); // stream if you can, or emit once
    return text;
  },
};
`}</Code>
    </>
  );
}
