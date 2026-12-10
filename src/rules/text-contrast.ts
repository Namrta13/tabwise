import { blend, contrastRatio, flattenBackground, formatColor, requiredRatio } from "../contrast.js";
import type { Finding, Rule } from "../types.js";

/**
 * WCAG 1.4.3 for text over a plain colour. Text over images, gradients,
 * see-through layers or with a text shadow is skipped: judging it needs the
 * pixels behind the text, which is milestone 2.
 */
export const textContrast: Rule = {
  id: "text-contrast",
  wcag: ["1.4.3"],
  description: "Text over a plain background has enough contrast.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.hasOwnText || el.hidden || el.disabled) continue;
      // Visually hidden text (the 1px "sr-only" pattern) is never seen.
      if (el.box.width <= 1 || el.box.height <= 1) continue;
      if (el.backgroundComplex || el.color === null) continue;

      const bg = flattenBackground(el.backgroundLayers);
      const fg = el.color.a < 1 ? blend(el.color, bg) : el.color;
      const ratio = contrastRatio(fg, bg);
      const needed = requiredRatio(el.fontSizePx, el.fontWeight);
      if (ratio >= needed) continue;

      // Round down so a ratio of 4.499 never shows as 4.5.
      const shown = (Math.floor(ratio * 100) / 100).toFixed(2);
      findings.push({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: `Text contrast is ${shown}:1 (${formatColor(fg)} on ${formatColor(bg)}). It needs at least ${needed}:1.`,
        box: el.box,
      });
    }
    return findings;
  },
};
