export type ColorSchemePreference = "light" | "dark" | "system";
export type TextSizePreference = "standard" | "large";
export type MotionPreference = "system" | "reduce";
export type ContrastPreference = "standard" | "high";

export interface DisplayPreferences {
  colorScheme: ColorSchemePreference;
  textSize: TextSizePreference;
  motion: MotionPreference;
  contrast: ContrastPreference;
}

export const DEFAULT_PREFERENCES: DisplayPreferences = {
  colorScheme: "light",
  textSize: "standard",
  motion: "system",
  contrast: "standard",
};

export const PREFERENCE_STORAGE_KEYS = {
  colorScheme: "sa-color-scheme",
  textSize: "sa-text-size",
  motion: "sa-motion",
  contrast: "sa-contrast",
} as const;

export function sanitizeColorScheme(value: string | null | undefined): ColorSchemePreference {
  if (value === "dark" || value === "system" || value === "light") {
    return value;
  }
  return "light";
}

export function sanitizeTextSize(value: string | null | undefined): TextSizePreference {
  return value === "large" ? "large" : "standard";
}

export function sanitizeMotion(value: string | null | undefined): MotionPreference {
  return value === "reduce" ? "reduce" : "system";
}

export function sanitizeContrast(value: string | null | undefined): ContrastPreference {
  return value === "high" ? "high" : "standard";
}

export function colorSchemeToMetaContent(scheme: ColorSchemePreference): "light" | "dark" | "light dark" {
  if (scheme === "dark") return "dark";
  if (scheme === "system") return "light dark";
  return "light";
}

export function isDefaultPreferences(prefs: DisplayPreferences): boolean {
  return (
    prefs.colorScheme === DEFAULT_PREFERENCES.colorScheme &&
    prefs.textSize === DEFAULT_PREFERENCES.textSize &&
    prefs.motion === DEFAULT_PREFERENCES.motion &&
    prefs.contrast === DEFAULT_PREFERENCES.contrast
  );
}

export function readPreferences(storage?: Pick<Storage, "getItem"> | null): DisplayPreferences {
  const store = storage === undefined ? getBrowserStorage() : storage;
  if (!store) {
    return { ...DEFAULT_PREFERENCES };
  }
  try {
    return {
      colorScheme: sanitizeColorScheme(store.getItem(PREFERENCE_STORAGE_KEYS.colorScheme)),
      textSize: sanitizeTextSize(store.getItem(PREFERENCE_STORAGE_KEYS.textSize)),
      motion: sanitizeMotion(store.getItem(PREFERENCE_STORAGE_KEYS.motion)),
      contrast: sanitizeContrast(store.getItem(PREFERENCE_STORAGE_KEYS.contrast)),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function applyPreferences(prefs: DisplayPreferences): void {
  if (typeof document === "undefined") return;

  const metaContent = colorSchemeToMetaContent(prefs.colorScheme);
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = metaContent;

  const root = document.documentElement;
  if (prefs.textSize === "large") {
    root.dataset.textSize = "large";
  } else {
    delete root.dataset.textSize;
  }

  if (prefs.motion === "reduce") {
    root.dataset.motion = "reduce";
  } else {
    delete root.dataset.motion;
  }

  if (prefs.contrast === "high") {
    root.dataset.contrast = "high";
  } else {
    delete root.dataset.contrast;
  }
}

const preferenceListeners = new Set<() => void>();
let cachedSnapshot: DisplayPreferences = DEFAULT_PREFERENCES;
let hasReadSnapshot = false;

function samePreferences(a: DisplayPreferences, b: DisplayPreferences): boolean {
  return (
    a.colorScheme === b.colorScheme &&
    a.textSize === b.textSize &&
    a.motion === b.motion &&
    a.contrast === b.contrast
  );
}

function notifyPreferenceListeners() {
  for (const listener of preferenceListeners) {
    listener();
  }
}

export function getPreferencesSnapshot(): DisplayPreferences {
  if (typeof window === "undefined") {
    return DEFAULT_PREFERENCES;
  }
  const latest = readPreferences();
  if (!hasReadSnapshot || !samePreferences(cachedSnapshot, latest)) {
    cachedSnapshot = latest;
    hasReadSnapshot = true;
  }
  return cachedSnapshot;
}

export function getServerPreferencesSnapshot(): DisplayPreferences {
  return DEFAULT_PREFERENCES;
}

export function subscribePreferences(listener: () => void): () => void {
  preferenceListeners.add(listener);

  if (typeof window === "undefined") {
    return () => {
      preferenceListeners.delete(listener);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      Object.values(PREFERENCE_STORAGE_KEYS).includes(
        event.key as (typeof PREFERENCE_STORAGE_KEYS)[keyof typeof PREFERENCE_STORAGE_KEYS],
      )
    ) {
      const next = readPreferences();
      cachedSnapshot = next;
      hasReadSnapshot = true;
      applyPreferences(next);
      listener();
    }
  };

  window.addEventListener("storage", onStorage);
  return () => {
    preferenceListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function savePreferences(
  prefs: DisplayPreferences,
  storage?: Pick<Storage, "setItem" | "removeItem"> | null,
): void {
  cachedSnapshot = prefs;
  hasReadSnapshot = true;
  applyPreferences(prefs);
  const store = storage === undefined ? getBrowserStorage() : storage;
  if (store) {
    try {
      if (prefs.colorScheme === "light") {
        store.removeItem(PREFERENCE_STORAGE_KEYS.colorScheme);
      } else {
        store.setItem(PREFERENCE_STORAGE_KEYS.colorScheme, prefs.colorScheme);
      }

      if (prefs.textSize === "standard") {
        store.removeItem(PREFERENCE_STORAGE_KEYS.textSize);
      } else {
        store.setItem(PREFERENCE_STORAGE_KEYS.textSize, prefs.textSize);
      }

      if (prefs.motion === "system") {
        store.removeItem(PREFERENCE_STORAGE_KEYS.motion);
      } else {
        store.setItem(PREFERENCE_STORAGE_KEYS.motion, prefs.motion);
      }

      if (prefs.contrast === "standard") {
        store.removeItem(PREFERENCE_STORAGE_KEYS.contrast);
      } else {
        store.setItem(PREFERENCE_STORAGE_KEYS.contrast, prefs.contrast);
      }
    } catch {
      // Preference still applies for the active session even when browser storage is blocked.
    }
  }
  notifyPreferenceListeners();
}

export function resetPreferences(
  storage?: Pick<Storage, "setItem" | "removeItem"> | null,
): DisplayPreferences {
  const defaults = { ...DEFAULT_PREFERENCES };
  savePreferences(defaults, storage);
  return defaults;
}

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Static pre-paint FOUC-prevention script. Contains zero user input.
 * Reads only allowlisted UI preference keys and reflects them before first paint.
 */
export const PREFERENCES_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("sa-color-scheme");var m=document.querySelector('meta[name="color-scheme"]');if(m){m.content=s==="dark"?"dark":s==="system"?"light dark":"light";}var r=document.documentElement;if(localStorage.getItem("sa-text-size")==="large")r.dataset.textSize="large";if(localStorage.getItem("sa-motion")==="reduce")r.dataset.motion="reduce";if(localStorage.getItem("sa-contrast")==="high")r.dataset.contrast="high";}catch(e){}})();`;
