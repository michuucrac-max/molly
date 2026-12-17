const recentByAction = new Map();
const RECENT_WINDOW = 2;

function identity(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.origin + url.pathname;
  } catch {
    return String(rawUrl);
  }
}

export function pickNonRepeatingGif(action, sourceUrls = []) {
  const unique = new Map();
  for (const rawUrl of sourceUrls) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) continue;
    const key = identity(rawUrl);
    if (!unique.has(key)) unique.set(key, { key, url: rawUrl });
  }

  const entries = [...unique.values()];
  if (!entries.length) return null;

  const actionKey = String(action || "default");
  const history = recentByAction.get(actionKey) || [];
  const blockedCount = Math.min(RECENT_WINDOW, Math.max(0, entries.length - 1));
  const blocked = new Set(history.slice(-blockedCount));
  let candidates = entries.filter(entry => !blocked.has(entry.key));

  if (!candidates.length) {
    const last = history.at(-1);
    candidates = entries.filter(entry => entry.key !== last);
  }
  if (!candidates.length) candidates = entries;

  const selected = candidates[Math.floor(Math.random() * candidates.length)];
  recentByAction.set(actionKey, [...history, selected.key].slice(-RECENT_WINDOW));
  return selected.url;
}

export function resetGifSelectionHistory() {
  recentByAction.clear();
}
