import type { AIRequest } from "./types";

export const DEFAULT_SYSTEM_PROMPT =
  "You are an assistant embedded inside a UI element. Carry out the user's intent on the provided context. " +
  "Respond with the output only: no preamble, no explanations, no surrounding quotes, no markdown fences unless the intent asks for them.";

/** Turn an {@link AIRequest} into a system + user message pair for chat-style models. */
export function buildMessages(request: AIRequest): { system: string; user: string } {
  const system = request.system ?? DEFAULT_SYSTEM_PROMPT;
  const user = request.context?.trim()
    ? `Intent: ${request.intent}\n\nContext:\n"""\n${request.context}\n"""`
    : `Intent: ${request.intent}`;
  return { system, user };
}
