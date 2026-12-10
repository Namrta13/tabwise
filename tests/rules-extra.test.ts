import { describe, expect, it } from "vitest";
import { ariaRef } from "../src/rules/aria-ref.js";
import { autocompleteProblem, autocompleteValid } from "../src/rules/autocomplete.js";
import { buttonName } from "../src/rules/button-name.js";
import { frameTitle } from "../src/rules/frame-title.js";
import { emptyHeading, headingOrder } from "../src/rules/headings.js";
import { allRules, selectRules } from "../src/rules/index.js";
import { linkName } from "../src/rules/link-name.js";
import { metaViewport, parseViewport } from "../src/rules/meta-viewport.js";
import { el, page } from "./helpers.js";

const selectors = (findings: { selector: string }[]) => findings.map((f) => f.selector);

describe("link-name", () => {
  it("flags visible links with no name only", () => {
    const findings = linkName.check(page([
      el({ selector: "#a", tag: "a", isLink: true }),
      el({ selector: "#b", tag: "a", isLink: true, name: "Events", nameSource: "content" }),
      el({ selector: "#c", tag: "a", isLink: true, hidden: true }),
      el({ selector: "#d", tag: "a" }),
    ]));
    expect(selectors(findings)).toEqual(["#a"]);
    expect(findings[0]!.wcag).toEqual(["2.4.4", "4.1.2"]);
  });
});

describe("button-name", () => {
  it("names the kind of button in the message", () => {
    const findings = buttonName.check(page([
      el({ selector: "#a", tag: "button", isButton: true }),
      el({ selector: "#b", tag: "input", inputType: "button", isButton: true }),
      el({ selector: "#c", tag: "div", role: "button", isButton: true }),
      el({ selector: "#d", tag: "button", isButton: true, name: "Save", nameSource: "content" }),
    ]));
    expect(findings.map((f) => f.message)).toEqual([
      expect.stringContaining("<button>"),
      expect.stringContaining('<input type="button">'),
      expect.stringContaining('role="button"'),
    ]);
  });
});

describe("heading-order", () => {
  const h = (selector: string, level: number, over = {}) =>
    el({ selector, tag: `h${level}`, headingLevel: level, name: "Text", ...over });

  it("flags a skip when going deeper", () => {
    const findings = headingOrder.check(page([h("#1", 1), h("#2", 2), h("#4", 4)]));
    expect(selectors(findings)).toEqual(["#4"]);
    expect(findings[0]!.message).toBe("Heading level 4 comes after level 2, skipping level 3.");
  });

  it("allows going back up by any amount and not starting at h1", () => {
    expect(headingOrder.check(page([h("#a", 2), h("#b", 3), h("#c", 4), h("#d", 2), h("#e", 1)]))).toEqual([]);
  });

  it("ignores hidden headings", () => {
    expect(headingOrder.check(page([h("#a", 1), h("#b", 3, { hidden: true }), h("#c", 2)]))).toEqual([]);
  });
});

describe("empty-heading", () => {
  it("flags visible headings with no name", () => {
    const findings = emptyHeading.check(page([
      el({ selector: "#a", headingLevel: 2 }),
      el({ selector: "#b", headingLevel: 2, hidden: true }),
      el({ selector: "#c", headingLevel: 3, name: "Picks" }),
    ]));
    expect(selectors(findings)).toEqual(["#a"]);
  });
});

describe("frame-title", () => {
  it("flags frames with no title", () => {
    const findings = frameTitle.check(page([
      el({ selector: "#a", tag: "iframe", isFrame: true }),
      el({ selector: "#b", tag: "iframe", isFrame: true, name: "Map", nameSource: "title" }),
      el({ selector: "#c", tag: "iframe", isFrame: true, hidden: true }),
    ]));
    expect(selectors(findings)).toEqual(["#a"]);
  });
});

describe("meta-viewport", () => {
  it("parses the content attribute", () => {
    const v = parseViewport("width=device-width, Initial-Scale=1 ; user-scalable=NO");
    expect(Object.fromEntries(v)).toEqual({ width: "device-width", "initial-scale": "1", "user-scalable": "no" });
  });

  it.each([
    ["width=device-width, initial-scale=1", 0],
    ["width=device-width, maximum-scale=2", 0],
    ["width=device-width, maximum-scale=5, user-scalable=yes", 0],
    ["width=device-width, user-scalable=no", 1],
    ["width=device-width, user-scalable=0", 1],
    ["width=device-width, maximum-scale=1.5", 1],
    ["maximum-scale=1, user-scalable=no", 1],
  ])("%s gives %i finding(s)", (content, count) => {
    expect(metaViewport.check(page([], { viewportMeta: content }))).toHaveLength(count);
  });

  it("explains both problems in one finding", () => {
    const [f] = metaViewport.check(page([], { viewportMeta: "maximum-scale=1, user-scalable=no" }));
    expect(f!.message).toContain("user-scalable=no turns zoom off");
    expect(f!.message).toContain("maximum-scale=1 stops zoom below 200%");
  });

  it("says nothing when there is no viewport tag", () => {
    expect(metaViewport.check(page([]))).toEqual([]);
  });
});

describe("autocomplete grammar", () => {
  it.each([
    "on",
    "off",
    "",
    "name",
    "email",
    "shipping street-address",
    "section-blue billing postal-code",
    "work email",
    "mobile tel",
    "home tel-national",
    "username webauthn",
    "CC-NUMBER",
  ])("accepts %j", (value) => {
    expect(autocompleteProblem(value)).toBeNull();
  });

  it.each([
    ["mail", '"mail" is not an autofill field name'],
    ["work name", '"work" can only come before phone, email or impp fields'],
    ["email work", '"work" is not allowed here'],
    ["shipping", "it has no field name"],
    ["section- name", '"section-" is not an autofill field name'],
    ["billing shipping name", '"shipping" is not an autofill field name'],
    ["on off", '"on" must be used on its own'],
    ["name off", '"off" must be used on its own'],
  ])("rejects %j", (value, reason) => {
    expect(autocompleteProblem(value)).toBe(reason);
  });

  it("only checks visible fields that have the attribute", () => {
    const findings = autocompleteValid.check(page([
      el({ selector: "#a", isField: true, autocomplete: "mail" }),
      el({ selector: "#b", isField: true, autocomplete: "mail", hidden: true }),
      el({ selector: "#c", isField: true }),
      el({ selector: "#d", isField: true, autocomplete: "email" }),
    ]));
    expect(selectors(findings)).toEqual(["#a"]);
  });
});

describe("aria-ref", () => {
  it("reports each broken reference with the missing ids", () => {
    const findings = ariaRef.check(page([], {
      brokenRefs: [
        { selector: "#a", attribute: "aria-labelledby", missing: ["x"] },
        { selector: "#b", attribute: "aria-describedby", missing: ["y", "z"] },
      ],
    }));
    expect(findings.map((f) => f.message)).toEqual([
      'aria-labelledby points at "x", which isn\'t on the page.',
      'aria-describedby points at "y", "z", which aren\'t on the page.',
    ]);
  });
});

describe("selectRules", () => {
  it("returns every rule by default", () => {
    expect(selectRules()).toEqual(allRules);
  });

  it("keeps only the rules asked for, minus the skipped ones", () => {
    expect(selectRules(["link-name", "button-name"]).map((r) => r.id)).toEqual(["link-name", "button-name"]);
    expect(selectRules([], ["text-contrast"]).map((r) => r.id)).not.toContain("text-contrast");
  });

  it("throws on an unknown rule id", () => {
    expect(() => selectRules(["link-nmae"])).toThrow('Unknown rule "link-nmae"');
  });

  it("has unique rule ids and a WCAG criterion for each", () => {
    const ids = allRules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of allRules) expect(r.wcag.length).toBeGreaterThan(0);
  });
});
