const PREFIX = "cornychicken:";
const KEY_UNLOCKED = PREFIX + "unlocked"; // highest unlocked index
const KEY_MUTED = PREFIX + "muted";
const bestKey = (i) => `${PREFIX}best:${i}`;

export function createStorage(backend) {
  const read = (k) => {
    try { return backend.getItem(k); } catch { return null; }
  };
  const write = (k, v) => {
    try { backend.setItem(k, v); } catch { /* storage unavailable: ignore */ }
  };

  const highestUnlocked = () => {
    const raw = read(KEY_UNLOCKED);
    const n = raw == null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  };

  return {
    isUnlocked(index) { return index <= highestUnlocked(); },
    unlock(index) {
      if (index > highestUnlocked()) write(KEY_UNLOCKED, index);
    },
    getBest(index) {
      const raw = read(bestKey(index));
      if (raw == null) return null;
      const n = parseFloat(raw);
      return Number.isFinite(n) ? n : null;
    },
    recordTime(index, seconds) {
      const best = this.getBest(index);
      if (best == null || seconds < best) {
        write(bestKey(index), seconds);
        return true;
      }
      return false;
    },
    isMuted() { return read(KEY_MUTED) === "1"; },
    setMuted(muted) { write(KEY_MUTED, muted ? "1" : "0"); },
  };
}

// Browser default; safe even when localStorage access throws.
export function defaultStorage() {
  let backend;
  try { backend = window.localStorage; } catch { backend = null; }
  if (!backend) backend = { getItem: () => null, setItem: () => {} };
  return createStorage(backend);
}
