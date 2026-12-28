/** Read a fetch body as text chunks. */
export async function* readTextStream(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) yield chunk;
    }
    const rest = decoder.decode();
    if (rest) yield rest;
  } finally {
    reader.releaseLock();
  }
}

/** Parse a Server-Sent Events body and yield the `data:` payload of every event. */
export async function* readSSE(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  let buffer = "";
  for await (const chunk of readTextStream(body)) {
    buffer += chunk.replace(/\r\n/g, "\n");
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const rawEvent = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const data = rawEvent
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).replace(/^ /, ""))
        .join("\n");
      if (data) yield data;
      boundary = buffer.indexOf("\n\n");
    }
  }
}

export class AIAdapterError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AIAdapterError";
    this.status = status;
  }
}

export async function assertOk(response: Response, adapter: string): Promise<void> {
  if (response.ok) return;
  let detail = "";
  try {
    detail = (await response.text()).slice(0, 300);
  } catch {
    // ignore body read failures
  }
  throw new AIAdapterError(
    `[${adapter}] Request failed with ${response.status}${detail ? `: ${detail}` : ""}`,
    response.status,
  );
}
