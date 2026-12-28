export type { AIAdapter, AIRequest, AIGenerateOptions } from "./core/types";
export { buildMessages, DEFAULT_SYSTEM_PROMPT } from "./core/prompt";
export { AIAdapterError } from "./core/stream";

export { createMockAdapter, type MockAdapterOptions } from "./core/adapters/mock";
export { createEndpointAdapter, type EndpointAdapterOptions } from "./core/adapters/endpoint";
export {
  createOpenAICompatibleAdapter,
  type OpenAICompatibleAdapterOptions,
} from "./core/adapters/openai";
export { createAnthropicAdapter, type AnthropicAdapterOptions } from "./core/adapters/anthropic";
