import type { Finding, Rule } from "../types.js";

/** WCAG 1.1.1: every image that carries meaning has a text alternative. */
export const imageAlt: Rule = {
  id: "image-alt",
  wcag: ["1.1.1"],
  description: "Images have a text alternative, or are marked as decorative.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.isImage || el.hidden || el.presentational) continue;
      if (el.tag === "img") {
        // alt="" marks a decorative image, so only a missing attribute fails.
        if (el.alt === null && !el.name) {
          findings.push({
            ruleId: this.id,
            wcag: this.wcag,
            selector: el.selector,
            message: 'Image has no alt attribute. Add alt text, or alt="" if the image is decorative.',
            box: el.box,
          });
        }
      } else if (!el.name) {
        const what = el.tag === "input" ? "Image button" : 'Element with role="img"';
        findings.push({
          ruleId: this.id,
          wcag: this.wcag,
          selector: el.selector,
          message: `${what} has no text alternative. Add alt, aria-label or aria-labelledby.`,
          box: el.box,
        });
      }
    }
    return findings;
  },
};
