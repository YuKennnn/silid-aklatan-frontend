import { describe, expect, it } from "vitest";
import {
  colorSchemeToMetaContent,
  DEFAULT_PREFERENCES,
  isDefaultPreferences,
  PREFERENCE_STORAGE_KEYS,
  readPreferences,
  resetPreferences,
  sanitizeColorScheme,
  sanitizeContrast,
  sanitizeMotion,
  sanitizeTextSize,
  savePreferences,
} from "@/lib/preferences";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    snapshot: () => Object.fromEntries(map.entries()),
  };
}

describe("display & accessibility preferences", () => {
  it("defaults to Light theme and standard accessibility settings", () => {
    const store = createMemoryStorage();
    const prefs = readPreferences(store);
    expect(prefs).toEqual(DEFAULT_PREFERENCES);
    expect(prefs.colorScheme).toBe("light");
    expect(isDefaultPreferences(prefs)).toBe(true);
  });

  it("sanitizes unknown or corrupt localStorage values safely", () => {
    expect(sanitizeColorScheme("neon")).toBe("light");
    expect(sanitizeColorScheme(null)).toBe("light");
    expect(sanitizeColorScheme("dark")).toBe("dark");
    expect(sanitizeColorScheme("system")).toBe("system");

    expect(sanitizeTextSize("huge")).toBe("standard");
    expect(sanitizeTextSize("large")).toBe("large");
    expect(sanitizeMotion("fast")).toBe("system");
    expect(sanitizeMotion("reduce")).toBe("reduce");
    expect(sanitizeContrast("ultra")).toBe("standard");
    expect(sanitizeContrast("high")).toBe("high");
  });

  it("maps color scheme preferences to valid <meta name='color-scheme'> values", () => {
    expect(colorSchemeToMetaContent("light")).toBe("light");
    expect(colorSchemeToMetaContent("dark")).toBe("dark");
    expect(colorSchemeToMetaContent("system")).toBe("light dark");
  });

  it("persists non-default preferences and removes keys on reset", () => {
    const store = createMemoryStorage();
    savePreferences(
      {
        colorScheme: "dark",
        textSize: "large",
        motion: "reduce",
        contrast: "high",
      },
      store,
    );

    expect(store.snapshot()).toEqual({
      [PREFERENCE_STORAGE_KEYS.colorScheme]: "dark",
      [PREFERENCE_STORAGE_KEYS.textSize]: "large",
      [PREFERENCE_STORAGE_KEYS.motion]: "reduce",
      [PREFERENCE_STORAGE_KEYS.contrast]: "high",
    });

    const loaded = readPreferences(store);
    expect(loaded).toEqual({
      colorScheme: "dark",
      textSize: "large",
      motion: "reduce",
      contrast: "high",
    });
    expect(isDefaultPreferences(loaded)).toBe(false);

    const afterReset = resetPreferences(store);
    expect(afterReset).toEqual(DEFAULT_PREFERENCES);
    expect(store.snapshot()).toEqual({});
  });

  it("falls back safely when storage throws (blocked browser storage)", () => {
    const throwingStore = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("SecurityError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };

    expect(readPreferences(throwingStore)).toEqual(DEFAULT_PREFERENCES);
    expect(() =>
      savePreferences({ ...DEFAULT_PREFERENCES, colorScheme: "dark" }, throwingStore),
    ).not.toThrow();
  });
});
