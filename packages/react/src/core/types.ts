/**
 * A single request from an AI-native element to a model.
 *
 * Elements describe *what* they want (intent + context); adapters decide
 * *how* to talk to a model (endpoint, provider, on-device, mock…).
 */
export interface AIRequest {
  /** Plain-language description of what should happen, e.g. "Reply politely declining". */
  intent: string;
  /** The material the intent operates on (selected text, a document, form values…). */
  context?: string;
  /** Optional system / style instruction that overrides the adapter default. */
  system?: string;
  /** Which element issued the request — useful for logging, routing and evals. */
  element?: string;
  /** Free-form metadata forwarded to the adapter untouched. */
  metadata?: Record<string, unknown>;
}

export interface AIGenerateOptions {
  /** Aborted when the user stops generation or the element unmounts. */
  signal: AbortSignal;
  /** Called with each streamed chunk of text. Adapters that cannot stream may skip it. */
  onToken?: (token: string) => void;
}

/**
 * The single contract between elements and models.
 * Implement `generate` and every AI-native element works with your backend.
 */
export interface AIAdapter {
  /** Stable identifier, also used to namespace the result cache. */
  name: string;
  /** Resolve with the full text. Stream partial text through `options.onToken` when possible. */
  generate(request: AIRequest, options: AIGenerateOptions): Promise<string>;
}
