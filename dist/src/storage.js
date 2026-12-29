import { MAX_STORAGE_BYTES, emptyStore, normalizeStore, rememberRun } from "./session.js";

export const SESSION_KEY = "light-route-session-v1";
// Reuse the last validated replay set only while its serialized value is identical.
export function openSession(device) {
  let baseline, cache;
  function latest() {
    const storage = device ?? globalThis.localStorage;
    const raw = storage.getItem(SESSION_KEY);
    if (raw === baseline && cache) return cache;
    let next;
    if (raw === null) next = emptyStore();
    else {
      if (raw.length > MAX_STORAGE_BYTES || new TextEncoder().encode(raw).length > MAX_STORAGE_BYTES) return null;
      const parsed = JSON.parse(raw), expected = emptyStore();
      if (parsed?.schema !== expected.schema || parsed.version !== expected.version ||
          parsed.rulesVersion !== expected.rulesVersion || !Array.isArray(parsed.recent) ||
          !Array.isArray(parsed.records)) return null;
      next = normalizeStore(parsed);
    }
    baseline = raw;
    cache = next;
    return cache;
  }
  return {
    read() {
      try { return latest() ?? emptyStore(); } catch { return emptyStore(); }
    },
    save(run, expected) {
      try {
        const current = latest();
        if (!current) return null;
        if (expected !== undefined && JSON.stringify(expected) !== JSON.stringify(current.last)) {
          return { conflict: true, last: current.last };
        }
        const next = rememberRun(current, run);
        if (!writeStore(next, device)) return null;
        baseline = JSON.stringify(next);
        cache = next;
        return next;
      } catch { return null; }
    },
  };
}
export function readStore(storage) { return openSession(storage).read(); }
export function writeStore(store, storage) {
  try {
    storage ??= globalThis.localStorage;
    const raw = JSON.stringify(store);
    if (new TextEncoder().encode(raw).length > MAX_STORAGE_BYTES) return false;
    storage.setItem(SESSION_KEY, raw);
    return storage.getItem(SESSION_KEY) === raw;
  } catch { return false; }
}
export function removalSnapshot(storage = globalThis.localStorage) {
  return [storage.getItem(SESSION_KEY), storage.getItem("light-route-v1")];
}
export function clearStore(storage) {
  try {
    storage ??= globalThis.localStorage;
    storage.removeItem(SESSION_KEY);
    storage.removeItem("light-route-v1");
    return storage.getItem(SESSION_KEY) === null && storage.getItem("light-route-v1") === null;
  } catch { return false; }
}
