import { useCallback, useEffect, useRef, useState } from "react";
import type { AIAdapter, AIRequest } from "./types";
import { useAIContext } from "./provider";
import { requestKey } from "./cache";

/** The shared lifecycle of every AI-native element. */
export type AIActionStatus = "idle" | "thinking" | "streaming" | "review" | "applied" | "error";

/** Context can be a value, or a function resolved at trigger time (so it is always fresh). */
export type AIContextInput = string | (() => string | undefined | Promise<string | undefined>);

export type UndoFn = () => void | Promise<void>;

/** Feedback signals — wire these to analytics or evals to learn whether the AI helps. */
export type AISignal =
  | { type: "generated"; text: string; cached: boolean; durationMs: number }
  | { type: "accepted"; text: string; edited: boolean }
  | { type: "discarded"; text: string }
  | { type: "regenerated"; previous: string }
  | { type: "undone"; text: string }
  | { type: "stopped" }
  | { type: "error"; error: Error };

export interface UseAIActionOptions {
  /** What should happen, in plain language. */
  intent: string;
  /** What the model operates on. Functions are called when the action triggers. */
  context?: AIContextInput;
  /** Overrides the provider's system instruction. */
  system?: string;
  /** Overrides the provider's adapter. */
  adapter?: AIAdapter;
  /** Name sent with the request, for routing and logs. */
  element?: string;
  metadata?: Record<string, unknown>;
  /** Show the result for review before applying it. Default true. When false, results apply immediately. */
  preview?: boolean;
  /** Reuse results for identical intent + context. Default true (needs a provider cache). */
  cache?: boolean;
  /** How long undo stays available after applying, in ms. Default 6000. */
  undoTimeout?: number;
  /** Fired when a generation completes (before review/apply). */
  onResult?: (text: string) => void;
  /** Apply the result. Return a function to make it undoable. */
  onApply?: (text: string) => void | UndoFn | Promise<void | UndoFn>;
  onDiscard?: (text: string) => void;
  onUndo?: (text: string) => void;
  onError?: (error: Error) => void;
  onSignal?: (signal: AISignal) => void;
}

export interface AIActionController {
  status: AIActionStatus;
  /** The streamed / final text. */
  text: string;
  error: Error | null;
  /** True while thinking or streaming. */
  isBusy: boolean;
  /** True while an applied result can still be undone. */
  canUndo: boolean;
  /** False when no adapter is available from props or a provider. */
  hasAdapter: boolean;
  run: () => Promise<void>;
  stop: () => void;
  regenerate: () => Promise<void>;
  /** Apply the current text, or an edited version of it. */
  apply: (editedText?: string) => Promise<void>;
  discard: () => void;
  undo: () => Promise<void>;
  /** Start generating in the background (e.g. on hover) so a later `run` resolves faster. */
  prefetch: () => Promise<void>;
  reset: () => void;
}

interface Job {
  key: string;
  controller: AbortController;
  text: string;
  failed: boolean;
  promise: Promise<string>;
  listeners: Set<(text: string) => void>;
}

const APPLIED_DISPLAY_MS = 1500;

function isAbort(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * Headless engine behind AI-native elements: lifecycle, streaming, cancellation,
 * caching, prefetch, preview, apply and undo. Bring your own UI.
 */
export function useAIAction(options: UseAIActionOptions): AIActionController {
  const ctx = useAIContext();
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const [status, setStatusState] = useState<AIActionStatus>("idle");
  const [text, setTextState] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  const statusRef = useRef<AIActionStatus>("idle");
  const textRef = useRef("");
  const jobRef = useRef<Job | null>(null);
  const runIdRef = useRef(0);
  const undoRef = useRef<{ fn: UndoFn; text: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const setStatus = useCallback((next: AIActionStatus) => {
    statusRef.current = next;
    if (mountedRef.current) setStatusState(next);
  }, []);
  const setText = useCallback((next: string) => {
    textRef.current = next;
    if (mountedRef.current) setTextState(next);
  }, []);
  const signal = useCallback((s: AISignal) => optionsRef.current.onSignal?.(s), []);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      jobRef.current?.controller.abort();
      clearTimer();
    };
  }, []);

  const getAdapter = () => optionsRef.current.adapter ?? ctxRef.current.adapter;
  const getCache = () => (optionsRef.current.cache === false ? undefined : ctxRef.current.cache);

  const buildRequest = async (): Promise<AIRequest> => {
    const o = optionsRef.current;
    const context = typeof o.context === "function" ? await o.context() : o.context;
    return {
      intent: o.intent,
      context: context ?? undefined,
      system: o.system ?? ctxRef.current.system,
      element: o.element ?? "ai-action",
      metadata: o.metadata,
    };
  };

  const startJob = (adapter: AIAdapter, request: AIRequest, key: string): Job => {
    const controller = new AbortController();
    const job: Job = {
      key,
      controller,
      text: "",
      failed: false,
      listeners: new Set(),
      promise: Promise.resolve(""),
    };
    job.promise = adapter
      .generate(request, {
        signal: controller.signal,
        onToken: (token) => {
          job.text += token;
          job.listeners.forEach((listener) => listener(job.text));
        },
      })
      .then((full) => {
        job.text = full || job.text;
        getCache()?.set(key, job.text);
        return job.text;
      })
      .catch((err: unknown) => {
        job.failed = true;
        throw err;
      });
    // Prefetched jobs may never be awaited; avoid unhandled rejections.
    job.promise.catch(() => undefined);
    return job;
  };

  const apply = useCallback(
    async (editedText?: string) => {
      const o = optionsRef.current;
      const finalText = editedText ?? textRef.current;
      const edited = editedText !== undefined && editedText !== textRef.current;
      clearTimer();
      setText(finalText);
      setStatus("applied");
      signal({ type: "accepted", text: finalText, edited });
      try {
        const maybeUndo = await o.onApply?.(finalText);
        if (typeof maybeUndo === "function") {
          undoRef.current = { fn: maybeUndo, text: finalText };
          if (mountedRef.current) setCanUndo(true);
        }
      } catch (err) {
        const e = toError(err);
        setError(e);
        setStatus("error");
        o.onError?.(e);
        signal({ type: "error", error: e });
        return;
      }
      const hold = undoRef.current ? (o.undoTimeout ?? 6000) : APPLIED_DISPLAY_MS;
      timerRef.current = setTimeout(() => {
        undoRef.current = null;
        if (mountedRef.current) setCanUndo(false);
        if (statusRef.current === "applied") setStatus("idle");
      }, hold);
    },
    [setStatus, setText, signal],
  );

  const execute = useCallback(
    async (force: boolean) => {
      const o = optionsRef.current;
      const adapter = getAdapter();
      clearTimer();
      undoRef.current = null;
      setCanUndo(false);
      setError(null);

      if (!adapter) {
        const e = new Error(
          "No AIAdapter available. Wrap your app in <AIProvider adapter={…}> or pass the `adapter` prop.",
        );
        setError(e);
        setStatus("error");
        o.onError?.(e);
        signal({ type: "error", error: e });
        return;
      }

      const runId = ++runIdRef.current;
      const startedAt = Date.now();
      setText("");
      setStatus("thinking");

      try {
        const request = await buildRequest();
        if (runId !== runIdRef.current) return;
        const key = requestKey(adapter.name, request);
        const cache = getCache();

        let result: string;
        let cached = false;
        const hit = force ? undefined : cache?.get(key);
        if (hit !== undefined) {
          cached = true;
          result = hit;
        } else {
          if (force) cache?.delete(key);
          let job = jobRef.current;
          const reusable =
            !force && job && job.key === key && !job.failed && !job.controller.signal.aborted;
          if (!reusable || !job) {
            jobRef.current?.controller.abort();
            job = startJob(adapter, request, key);
            jobRef.current = job;
          }
          const onUpdate = (partial: string) => {
            if (runId !== runIdRef.current) return;
            setText(partial);
            if (statusRef.current === "thinking") setStatus("streaming");
          };
          if (job.text) onUpdate(job.text);
          job.listeners.add(onUpdate);
          try {
            result = await job.promise;
          } finally {
            job.listeners.delete(onUpdate);
          }
        }

        if (runId !== runIdRef.current) return;
        jobRef.current = null;
        setText(result);
        o.onResult?.(result);
        signal({ type: "generated", text: result, cached, durationMs: Date.now() - startedAt });

        if (o.preview === false) {
          await apply(result);
        } else {
          setStatus("review");
        }
      } catch (err) {
        if (runId !== runIdRef.current || isAbort(err)) return;
        jobRef.current = null;
        const e = toError(err);
        setError(e);
        setStatus("error");
        o.onError?.(e);
        signal({ type: "error", error: e });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apply, setStatus, setText, signal],
  );

  const run = useCallback(async () => {
    if (statusRef.current === "thinking" || statusRef.current === "streaming") return;
    await execute(false);
  }, [execute]);

  const regenerate = useCallback(async () => {
    signal({ type: "regenerated", previous: textRef.current });
    jobRef.current?.controller.abort();
    jobRef.current = null;
    await execute(true);
  }, [execute, signal]);

  const stop = useCallback(() => {
    runIdRef.current++;
    jobRef.current?.controller.abort();
    jobRef.current = null;
    clearTimer();
    setText("");
    setStatus("idle");
    signal({ type: "stopped" });
  }, [setStatus, setText, signal]);

  const discard = useCallback(() => {
    const current = textRef.current;
    clearTimer();
    setText("");
    setStatus("idle");
    optionsRef.current.onDiscard?.(current);
    signal({ type: "discarded", text: current });
  }, [setStatus, setText, signal]);

  const undo = useCallback(async () => {
    const entry = undoRef.current;
    if (!entry) return;
    undoRef.current = null;
    clearTimer();
    setCanUndo(false);
    try {
      await entry.fn();
    } finally {
      setText("");
      setStatus("idle");
      optionsRef.current.onUndo?.(entry.text);
      signal({ type: "undone", text: entry.text });
    }
  }, [setStatus, setText, signal]);

  const prefetch = useCallback(async () => {
    if (statusRef.current !== "idle") return;
    const adapter = getAdapter();
    if (!adapter) return;
    try {
      const request = await buildRequest();
      const key = requestKey(adapter.name, request);
      if (getCache()?.get(key) !== undefined) return;
      const existing = jobRef.current;
      if (existing && existing.key === key && !existing.failed && !existing.controller.signal.aborted) return;
      existing?.controller.abort();
      jobRef.current = startJob(adapter, request, key);
    } catch {
      // Prefetch is best-effort; a later run() surfaces real errors.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = useCallback(() => {
    runIdRef.current++;
    jobRef.current?.controller.abort();
    jobRef.current = null;
    undoRef.current = null;
    clearTimer();
    setCanUndo(false);
    setError(null);
    setText("");
    setStatus("idle");
  }, [setStatus, setText]);

  return {
    status,
    text,
    error,
    isBusy: status === "thinking" || status === "streaming",
    canUndo,
    hasAdapter: Boolean(options.adapter ?? ctx.adapter),
    run,
    stop,
    regenerate,
    apply,
    discard,
    undo,
    prefetch,
    reset,
  };
}
