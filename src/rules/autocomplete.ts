import type { Finding, Rule } from "../types.js";

// Field names from the HTML standard's autofill section.
const FIELD_NAMES = new Set([
  "name", "honorific-prefix", "given-name", "additional-name", "family-name", "honorific-suffix",
  "nickname", "username", "new-password", "current-password", "one-time-code",
  "organization-title", "organization", "street-address", "address-line1", "address-line2",
  "address-line3", "address-level4", "address-level3", "address-level2", "address-level1",
  "country", "country-name", "postal-code", "cc-name", "cc-given-name", "cc-additional-name",
  "cc-family-name", "cc-number", "cc-exp", "cc-exp-month", "cc-exp-year", "cc-csc", "cc-type",
  "transaction-currency", "transaction-amount", "language", "bday", "bday-day", "bday-month",
  "bday-year", "sex", "url", "photo",
  // These can follow a contact type such as "work".
  "tel", "tel-country-code", "tel-national", "tel-area-code", "tel-local", "tel-local-prefix",
  "tel-local-suffix", "tel-extension", "email", "impp",
]);
const CONTACT_FIELDS = new Set([
  "tel", "tel-country-code", "tel-national", "tel-area-code", "tel-local", "tel-local-prefix",
  "tel-local-suffix", "tel-extension", "email", "impp",
]);
const CONTACT_TYPES = new Set(["home", "work", "mobile", "fax", "pager"]);
const ADDRESS_TYPES = new Set(["shipping", "billing"]);

/**
 * Checks an autocomplete value against the HTML grammar:
 * [section-*] [shipping|billing] [home|work|mobile|fax|pager] field-name [webauthn].
 * Returns null when it is valid, or the reason it isn't.
 */
export function autocompleteProblem(value: string): string | null {
  const tokens = value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  const onOff = tokens.find((t) => t === "on" || t === "off");
  if (onOff) return tokens.length === 1 ? null : `"${onOff}" must be used on its own`;

  let i = 0;
  if (tokens[i]?.startsWith("section-") && tokens[i]!.length > "section-".length) i++;
  if (tokens[i] && ADDRESS_TYPES.has(tokens[i]!)) i++;
  let contact: string | null = null;
  if (tokens[i] && CONTACT_TYPES.has(tokens[i]!)) contact = tokens[i++]!;

  const field = tokens[i];
  if (field === undefined) return "it has no field name";
  if (!FIELD_NAMES.has(field)) return `"${field}" is not an autofill field name`;
  if (contact && !CONTACT_FIELDS.has(field)) return `"${contact}" can only come before phone, email or impp fields`;
  i++;
  if (tokens[i] === "webauthn") i++;
  if (i < tokens.length) return `"${tokens[i]}" is not allowed here`;
  return null;
}

/**
 * WCAG 1.3.5: fields that ask for the user's own details say so with a
 * valid autocomplete value, so browsers and tools can fill or label them.
 * This rule only checks that values present are valid; it can't know which
 * fields ask for the user's own details.
 */
export const autocompleteValid: Rule = {
  id: "autocomplete-valid",
  wcag: ["1.3.5"],
  description: "autocomplete values are valid.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.isField || el.hidden || el.autocomplete === null) continue;
      const problem = autocompleteProblem(el.autocomplete);
      if (!problem) continue;
      findings.push({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: `autocomplete="${el.autocomplete}" is not valid: ${problem}.`,
        box: el.box,
      });
    }
    return findings;
  },
};
