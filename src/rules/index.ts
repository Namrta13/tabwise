import type { Finding, PageSnapshot, Rule } from "../types.js";
import { ariaRef } from "./aria-ref.js";
import { autocompleteValid } from "./autocomplete.js";
import { buttonName } from "./button-name.js";
import { formLabel } from "./form-label.js";
import { frameTitle } from "./frame-title.js";
import { emptyHeading, headingOrder } from "./headings.js";
import { imageAlt } from "./image-alt.js";
import { linkName } from "./link-name.js";
import { metaViewport } from "./meta-viewport.js";
import { pageLang, pageTitle } from "./page-meta.js";
import { textContrast } from "./text-contrast.js";

export const allRules: Rule[] = [
  imageAlt,
  formLabel,
  ariaRef,
  headingOrder,
  emptyHeading,
  autocompleteValid,
  textContrast,
  metaViewport,
  pageTitle,
  linkName,
  pageLang,
  buttonName,
  frameTitle,
];

/**
 * Picks rules by id. Throws on an unknown id so a typo on the command line
 * doesn't quietly turn a rule off.
 */
export function selectRules(only: string[] = [], skip: string[] = []): Rule[] {
  const known = new Set(allRules.map((r) => r.id));
  for (const id of [...only, ...skip]) {
    if (!known.has(id)) throw new Error(`Unknown rule "${id}". Known rules: ${[...known].join(", ")}.`);
  }
  return allRules.filter((r) => (only.length === 0 || only.includes(r.id)) && !skip.includes(r.id));
}

/** Runs the rules over a snapshot. Findings come back sorted by criterion. */
export function runRules(page: PageSnapshot, rules: Rule[] = allRules): Finding[] {
  return rules
    .flatMap((rule) => rule.check(page))
    .sort((a, b) =>
      (a.wcag[0] ?? "").localeCompare(b.wcag[0] ?? "", undefined, { numeric: true }) ||
      a.selector.localeCompare(b.selector) ||
      a.ruleId.localeCompare(b.ruleId),
    );
}
