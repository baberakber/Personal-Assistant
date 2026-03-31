"use client";

const STALE_MS = 120_000; // Data older than 2 min is revalidated in background

const jsonCache = new Map<string, unknown>();
const jsonTimestamps = new Map<string, number>();
const jsonPromiseCache = new Map<string, Promise<unknown>>();

export function getCachedJson<T>(key: string): T | undefined {
  return jsonCache.get(key) as T | undefined;
}

export function setCachedJson<T>(key: string, value: T) {
  jsonCache.set(key, value as unknown);
  jsonTimestamps.set(key, Date.now());
}

async function safeParseJson(text: string) {
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function doFetch<T>(key: string, url: string): Promise<T | null> {
  const existingPromise = jsonPromiseCache.get(key);
  if (existingPromise) return existingPromise as Promise<T | null>;

  const p = (async () => {
    const res = await fetch(url, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    const text = await res.text();
    const parsed = await safeParseJson(text);
    if (res.ok && parsed !== null) {
      jsonCache.set(key, parsed as unknown);
      jsonTimestamps.set(key, Date.now());
    }
    return (parsed as T | null) ?? null;
  })();

  jsonPromiseCache.set(key, p as Promise<unknown>);
  p.finally(() => jsonPromiseCache.delete(key));
  return p;
}

export async function fetchJsonCached<T>(key: string, url: string): Promise<T | null> {
  const cached = jsonCache.get(key);
  const ts = jsonTimestamps.get(key) ?? 0;
  const age = Date.now() - ts;

  if (cached !== undefined && age < STALE_MS) {
    return cached as T;
  }

  if (cached !== undefined) {
    doFetch<T>(key, url);
    return cached as T;
  }

  return doFetch<T>(key, url);
}

export async function refetchJson<T>(key: string, url: string): Promise<T | null> {
  jsonTimestamps.delete(key);
  return doFetch<T>(key, url);
}

export function invalidateCachedJson(keyPrefix?: string) {
  if (!keyPrefix) {
    jsonCache.clear();
    jsonTimestamps.clear();
    return;
  }
  Array.from(jsonCache.keys()).forEach((k) => {
    if (k.startsWith(keyPrefix)) {
      jsonCache.delete(k);
      jsonTimestamps.delete(k);
    }
  });
}
