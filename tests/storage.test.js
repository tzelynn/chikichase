import { describe, it, expect, beforeEach } from "vitest";
import { createStorage } from "../js/storage.js";

function memoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

describe("storage", () => {
  let s;
  beforeEach(() => { s = createStorage(memoryBackend()); });

  it("level 0 unlocked by default, others locked", () => {
    expect(s.isUnlocked(0)).toBe(true);
    expect(s.isUnlocked(1)).toBe(false);
  });

  it("unlocking a level persists", () => {
    s.unlock(1);
    expect(s.isUnlocked(1)).toBe(true);
  });

  it("records a best time and reports whether it improved", () => {
    expect(s.recordTime(0, 12.5)).toBe(true); // first time is a best
    expect(s.getBest(0)).toBe(12.5);
    expect(s.recordTime(0, 15.0)).toBe(false); // slower, not a best
    expect(s.getBest(0)).toBe(12.5);
    expect(s.recordTime(0, 9.0)).toBe(true); // faster
    expect(s.getBest(0)).toBe(9.0);
  });

  it("mute defaults to false and toggles persistently", () => {
    expect(s.isMuted()).toBe(false);
    s.setMuted(true);
    expect(s.isMuted()).toBe(true);
  });

  it("degrades gracefully with a throwing backend", () => {
    const bad = { getItem: () => { throw new Error("blocked"); },
                  setItem: () => { throw new Error("blocked"); } };
    const g = createStorage(bad);
    expect(g.isUnlocked(0)).toBe(true);
    expect(() => g.unlock(1)).not.toThrow();
    expect(g.getBest(0)).toBe(null);
  });
});
