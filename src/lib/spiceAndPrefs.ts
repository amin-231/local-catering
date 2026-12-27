/**
 * @fileoverview Spice/hotness level metadata and lightweight localStorage
 * persistence for customer dietary & spice preferences (synced to Firestore
 * for signed-in customers).
 */

export interface SpiceLevelOption {
  index: number;
  label: string;
  description: string;
  badgeClass: string;
  flameCount: number;
}

export const SPICE_LEVELS: readonly SpiceLevelOption[] = [
  {
    index: 0,
    label: "Mild",
    description: "Very gentle warmth, family- & kid-friendly",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    flameCount: 1,
  },
  {
    index: 1,
    label: "Medium",
    description: "Balanced everyday savory seasoning",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    flameCount: 2,
  },
  {
    index: 2,
    label: "Medium-Hot",
    description: "Noticeable kick with rich flavor",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
    flameCount: 3,
  },
  {
    index: 3,
    label: "Hot",
    description: "Bold heat for spice lovers",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    flameCount: 4,
  },
  {
    index: 4,
    label: "Extra Hot",
    description: "Intense heat — very spicy",
    badgeClass: "bg-rose-100 text-rose-900 border-rose-300",
    flameCount: 5,
  },
];

export const getSpiceLevelByLabel = (label?: string): SpiceLevelOption => {
  if (!label) return SPICE_LEVELS[1]; // Default: Medium
  const found = SPICE_LEVELS.find(
    (s) => s.label.toLowerCase() === label.trim().toLowerCase(),
  );
  return found || SPICE_LEVELS[1];
};

const PREFS_STORAGE_KEY = "lc_customer_prefs_v1";

export interface LocalCustomerPrefs {
  dietaryTags: string[];
  spiceLevel: string;
}

export function loadLocalCustomerPrefs(): LocalCustomerPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { dietaryTags: [], spiceLevel: "" };
    const parsed = JSON.parse(raw) as Partial<LocalCustomerPrefs>;
    return {
      dietaryTags: Array.isArray(parsed.dietaryTags)
        ? parsed.dietaryTags.filter(
            (t): t is string => typeof t === "string" && t.trim().length > 0,
          )
        : [],
      spiceLevel:
        typeof parsed.spiceLevel === "string" ? parsed.spiceLevel : "",
    };
  } catch {
    return { dietaryTags: [], spiceLevel: "" };
  }
}

export function saveLocalCustomerPrefs(prefs: LocalCustomerPrefs): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function clearLocalCustomerPrefs(): void {
  try {
    localStorage.removeItem(PREFS_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
