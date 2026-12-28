// Core
export type { AIAdapter, AIRequest, AIGenerateOptions } from "./core/types";
export { AIProvider, useAIContext, type AIProviderProps, type AIContextValue } from "./core/provider";
export { createResultCache, hashString, requestKey, type AIResultCache } from "./core/cache";
export { buildMessages, DEFAULT_SYSTEM_PROMPT } from "./core/prompt";
export { AIAdapterError } from "./core/stream";

// Headless engine
export {
  useAIAction,
  type AIActionController,
  type AIActionStatus,
  type AIContextInput,
  type AISignal,
  type UndoFn,
  type UseAIActionOptions,
} from "./core/useAIAction";

// Adapters
export { createMockAdapter, type MockAdapterOptions } from "./core/adapters/mock";
export { createEndpointAdapter, type EndpointAdapterOptions } from "./core/adapters/endpoint";
export {
  createOpenAICompatibleAdapter,
  type OpenAICompatibleAdapterOptions,
} from "./core/adapters/openai";
export { createAnthropicAdapter, type AnthropicAdapterOptions } from "./core/adapters/anthropic";

// Components
export {
  AIButton,
  defaultAIButtonLabels,
  type AIButtonProps,
  type AIButtonHandle,
  type AIButtonLabels,
  type AIButtonPreviewProps,
} from "./button/AIButton";
