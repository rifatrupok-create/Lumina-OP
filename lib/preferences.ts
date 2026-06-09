/**
 * Simple client-side reading preferences for better news consumption UX.
 * Stored in localStorage so they persist across visits.
 */

export type FontFamily =
  | 'system'
  | 'inter'
  | 'serif'
  | 'mono';

export interface ReadingPreferences {
  fontFamily: FontFamily;
  fontSize: number; // 1 = default, 0.9 = smaller, 1.15 = larger, etc.
}

const STORAGE_KEY = 'lumina_reading_prefs';

const DEFAULTS: ReadingPreferences = {
  fontFamily: 'system',
  fontSize: 1.0,
};

export function loadReadingPreferences(): ReadingPreferences {
  if (typeof window === 'undefined') return DEFAULTS;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw);
    return {
      fontFamily: parsed.fontFamily || DEFAULTS.fontFamily,
      fontSize: typeof parsed.fontSize === 'number' ? parsed.fontSize : DEFAULTS.fontSize,
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveReadingPreferences(prefs: Partial<ReadingPreferences>) {
  if (typeof window === 'undefined') return;

  const current = loadReadingPreferences();
  const next = { ...current, ...prefs };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

  applyReadingPreferences(next);
}

export function applyReadingPreferences(prefs: ReadingPreferences) {
  const root = document.documentElement;

  // Font family mapping
  const fontMap: Record<FontFamily, string> = {
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    inter: 'var(--font-inter), system-ui, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  };

  root.style.setProperty('--user-font-family', fontMap[prefs.fontFamily] || fontMap.system);
  root.style.setProperty('--user-font-size', `${15 * prefs.fontSize}px`);

  // Slightly tighter line-height on larger sizes for ticker readability
  const lineHeight = prefs.fontSize > 1.1 ? 1.55 : 1.65;
  root.style.setProperty('--user-line-height', String(lineHeight));
}

// Helper for components that want the current value
export function getCurrentReadingPreferences(): ReadingPreferences {
  return loadReadingPreferences();
}
