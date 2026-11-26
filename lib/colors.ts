/**
 * Semantic category color definitions and runtime backward-compatibility adapter.
 * Maps legacy hex codes to unified CSS variables without mutating stored state.
 */

// Mapping legacy hex codes to semantic category CSS variables
const LEGACY_HEX_MAP: Record<string, string> = {
  "#67E8F9": "var(--cat-1)", // legacy cyan -> cat-1 (blue)
  "#86EFAC": "var(--cat-2)", // legacy green -> cat-2 (sage)
  "#FFD7AA": "var(--cat-3)", // legacy orange -> cat-3 (peach)
  "#FED7AA": "var(--cat-3)", // legacy light orange -> cat-3 (peach)
  "#FDE047": "var(--cat-4)", // legacy yellow -> cat-4 (lilac)
  "#F9A8D4": "var(--cat-5)", // legacy pink -> cat-5 (rose)
  "#FCA5A5": "var(--cat-5)", // legacy red-light -> cat-5 (rose)
  "#C4B5FD": "var(--cat-4)", // legacy violet -> cat-4 (lilac)
  "#6EE7B7": "var(--cat-2)", // legacy emerald -> cat-2 (sage)
  "#BAE6FD": "var(--cat-1)", // legacy sky -> cat-1 (blue)
  "#A7F3D0": "var(--cat-2)", // legacy teal -> cat-2 (sage)
  "#DDD6FE": "var(--cat-4)", // legacy purple -> cat-4 (lilac)
  "#FBB6CE": "var(--cat-5)", // legacy rose -> cat-5 (rose)
};

/**
 * Normalizes any category color string (stored hex, tailwind class, or variable)
 * into a safe, semantic category CSS variable without altering localStorage.
 */
export function normalizeCategoryColor(storedColor?: string): string {
  if (!storedColor) return "var(--cat-1)";
  const trimmed = storedColor.trim();
  if (trimmed.startsWith("var(--cat-")) return trimmed;
  const upper = trimmed.toUpperCase();
  if (LEGACY_HEX_MAP[upper]) return LEGACY_HEX_MAP[upper];
  return "var(--cat-1)";
}

export const SEMANTIC_CATEGORY_OPTIONS = [
  { id: "cat-1", name: "Blue", token: "var(--cat-1)", hexLight: "#CFE0FF", hexDark: "#243468" },
  { id: "cat-2", name: "Sage", token: "var(--cat-2)", hexLight: "#D5EFD2", hexDark: "#26402F" },
  { id: "cat-3", name: "Peach", token: "var(--cat-3)", hexLight: "#FFDCC2", hexDark: "#5A3A2A" },
  { id: "cat-4", name: "Lilac", token: "var(--cat-4)", hexLight: "#E3D9FF", hexDark: "#3B2F66" },
  { id: "cat-5", name: "Rose", token: "var(--cat-5)", hexLight: "#F9D6E5", hexDark: "#5A2F46" },
] as const;
