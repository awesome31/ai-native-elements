import type { AIRequest } from "./types";

export interface AIResultCache {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
  clear(): void;
}

/** A small in-memory LRU cache for completed generations. */
export function createResultCache(maxEntries = 100): AIResultCache {
  const map = new Map<string, string>();
  return {
    get(key) {
      const value = map.get(key);
      if (value !== undefined) {
        map.delete(key);
        map.set(key, value);
      }
      return value;
    },
    set(key, value) {
      map.delete(key);
      map.set(key, value);
      while (map.size > maxEntries) {
        const oldest = map.keys().next().value;
        if (oldest === undefined) break;
        map.delete(oldest);
      }
    },
    delete: (key) => void map.delete(key),
    clear: () => map.clear(),
  };
}

/** Fast, stable, non-cryptographic hash (FNV-1a, 32-bit). */
export function hashString(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function requestKey(adapterName: string, request: AIRequest): string {
  return [
    adapterName,
    request.element ?? "",
    hashString(request.system ?? ""),
    hashString(request.intent),
    hashString(request.context ?? ""),
  ].join(":");
}
