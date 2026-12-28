import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { AIAdapter } from "./types";
import { createResultCache, type AIResultCache } from "./cache";

export interface AIProviderProps {
  /** The adapter every AI-native element below uses unless it receives its own. */
  adapter?: AIAdapter;
  /** Share results across elements with the same intent + context. Default true. */
  cache?: boolean | AIResultCache;
  /** Default system instruction for every request in this subtree. */
  system?: string;
  children: ReactNode;
}

export interface AIContextValue {
  adapter?: AIAdapter;
  cache?: AIResultCache;
  system?: string;
}

const AIContext = createContext<AIContextValue>({});

/** Configure the model adapter, cache and defaults for every AI-native element inside it. */
export function AIProvider({ adapter, cache = true, system, children }: AIProviderProps) {
  const resolvedCache = useMemo(
    () => (cache === true ? createResultCache() : cache === false ? undefined : cache),
    [cache],
  );
  const value = useMemo(
    () => ({ adapter, cache: resolvedCache, system }),
    [adapter, resolvedCache, system],
  );
  return <AIContext.Provider value={value}>{children}</AIContext.Provider>;
}

export function useAIContext(): AIContextValue {
  return useContext(AIContext);
}
