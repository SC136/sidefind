// Browser storage belongs to one address, so the old address passes these along in the link.
const savedKey = "sleeve-index:saved";
export const movedKeys = [savedKey, "sidefind:directory", "sidefind:optout"];
const doneKey = "sidefind:moved";

function list(value: string | null): unknown[] {
  const parsed: unknown = JSON.parse(value || "[]");
  return Array.isArray(parsed) ? parsed : [];
}

// Runs once per browser, so an old link cannot bring back apps that were removed later.
export function receiveMoved(hash: string, storage: Pick<Storage, "getItem" | "setItem">) {
  if (!hash.startsWith("#moved=") || storage.getItem(doneKey)) return;
  const values = JSON.parse(decodeURIComponent(hash.slice(7))) as Record<string, unknown> | null;
  for (const key of movedKeys) {
    const value = values?.[key];
    if (typeof value !== "string") continue;
    const current = storage.getItem(key);
    if (key === savedKey) storage.setItem(key, JSON.stringify([...new Set([...list(current), ...list(value)])]));
    else if (current === null) storage.setItem(key, value);
  }
  storage.setItem(doneKey, "1");
}
