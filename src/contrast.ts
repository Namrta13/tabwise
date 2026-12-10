import type { Rgba } from "./types.js";

/**
 * Reads a computed CSS colour. Chrome gives computed colours as rgb() or
 * rgba() for most pages, but colours written as color(), oklch() and so on
 * can come back in those forms. Those return null and the caller treats the
 * element as one plain-colour contrast can't judge.
 */
export function parseColor(value: string): Rgba | null {
  const v = value.trim().toLowerCase();
  if (v === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const m = v.match(/^rgba?\(([^)]+)\)$/);
  if (!m || m[1] === undefined) return null;
  // Both "rgb(1, 2, 3)" and the newer "rgb(1 2 3 / 0.5)" forms.
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const nums = parts.map((p) =>
    p.endsWith("%") ? Number(p.slice(0, -1)) / 100 : Number(p),
  );
  if (nums.some((n) => Number.isNaN(n))) return null;
  const [r, g, b, a = 1] = nums as [number, number, number, number?];
  return { r, g, b, a };
}

/** Puts a colour with alpha over an opaque one (simple "over" compositing). */
export function blend(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a;
  return {
    r: top.r * a + bottom.r * (1 - a),
    g: top.g * a + bottom.g * (1 - a),
    b: top.b * a + bottom.b * (1 - a),
    a: 1,
  };
}

/**
 * Flattens background layers (nearest first) into one opaque colour.
 * The page canvas is white when nothing is opaque.
 */
export function flattenBackground(layers: Rgba[]): Rgba {
  let result: Rgba = { r: 255, g: 255, b: 255, a: 1 };
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i]!;
    result = layer.a >= 1 ? { ...layer, a: 1 } : blend(layer, result);
  }
  return result;
}

function channel(c: number): number {
  const s = c / 255;
  // WCAG 2.2 uses 0.04045 (the sRGB value); older texts said 0.03928.
  // The two give the same result for 8-bit colours.
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance(c: Rgba): number {
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

/** WCAG contrast ratio between two opaque colours, 1 to 21. */
export function contrastRatio(a: Rgba, b: Rgba): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Large text under WCAG: at least 18pt (24px), or at least 14pt (about
 * 18.66px) and bold. CSS px are 0.75pt.
 */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  const pt = fontSizePx * 0.75;
  return pt >= 18 || (pt >= 14 && fontWeight >= 700);
}

/** The minimum ratio for 1.4.3 (level AA). */
export function requiredRatio(fontSizePx: number, fontWeight: number): number {
  return isLargeText(fontSizePx, fontWeight) ? 3 : 4.5;
}

export function formatColor(c: Rgba): string {
  const hex = [c.r, c.g, c.b]
    .map((n) => Math.round(n).toString(16).padStart(2, "0"))
    .join("");
  return `#${hex}`;
}
