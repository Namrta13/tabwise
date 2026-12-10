import { describe, expect, it } from "vitest";
import { formLabel } from "../src/rules/form-label.js";
import { imageAlt } from "../src/rules/image-alt.js";
import { runRules } from "../src/rules/index.js";
import { pageLang, pageTitle } from "../src/rules/page-meta.js";
import { textContrast } from "../src/rules/text-contrast.js";
import type { ElementSnapshot } from "../src/types.js";
import { el, page } from "./helpers.js";

const text = (color: [number, number, number, number?], over: Partial<ElementSnapshot> = {}) =>
  el({
    hasOwnText: true,
    text: "Hello",
    color: { r: color[0], g: color[1], b: color[2], a: color[3] ?? 1 },
    ...over,
  });

describe("image-alt", () => {
  const img = (over: Partial<ElementSnapshot>) => el({ tag: "img", isImage: true, ...over });

  it("flags an img with no alt attribute", () => {
    expect(imageAlt.check(page([img({})]))).toHaveLength(1);
  });

  it("accepts alt text, empty alt, aria names and presentational images", () => {
    const ok = [
      img({ alt: "Logo", name: "Logo", nameSource: "alt" }),
      img({ alt: "" }),
      img({ name: "Chart", nameSource: "aria-label" }),
      img({ presentational: true }),
      img({ hidden: true }),
    ];
    expect(imageAlt.check(page(ok))).toEqual([]);
  });

  it('flags role="img" and image buttons with no name', () => {
    const findings = imageAlt.check(page([
      el({ tag: "div", role: "img", isImage: true }),
      el({ tag: "input", isImage: true }),
    ]));
    expect(findings.map((f) => f.message)).toEqual([
      expect.stringContaining('role="img"'),
      expect.stringContaining("Image button"),
    ]);
  });
});

describe("form-label", () => {
  it("flags fields with no name and skips hidden ones", () => {
    const findings = formLabel.check(page([
      el({ tag: "input", isField: true, selector: "#a" }),
      el({ tag: "input", isField: true, selector: "#b", hidden: true }),
      el({ tag: "input", isField: true, selector: "#c", name: "Email", nameSource: "label" }),
    ]));
    expect(findings.map((f) => f.selector)).toEqual(["#a"]);
    expect(findings[0]!.wcag).toEqual(["1.3.1", "4.1.2"]);
  });
});

describe("text-contrast", () => {
  it("flags #777777 on white and gives the ratio rounded down", () => {
    const [f] = textContrast.check(page([text([0x77, 0x77, 0x77])]));
    expect(f?.message).toBe("Text contrast is 4.47:1 (#777777 on #ffffff). It needs at least 4.5:1.");
  });

  it("passes #767676 on white", () => {
    expect(textContrast.check(page([text([0x76, 0x76, 0x76])]))).toEqual([]);
  });

  it("uses 3:1 for large text", () => {
    expect(textContrast.check(page([text([0x88, 0x88, 0x88], { fontSizePx: 24 })]))).toEqual([]);
    expect(textContrast.check(page([text([0x88, 0x88, 0x88])]))).toHaveLength(1);
  });

  it("blends see-through text over the background", () => {
    const [f] = textContrast.check(page([text([0, 0, 0, 0.3])]));
    expect(f?.message).toContain("#b3b3b3 on #ffffff");
  });

  it("blends see-through background layers", () => {
    const layered = text([0x55, 0x55, 0x55], {
      backgroundLayers: [{ r: 0, g: 0, b: 128, a: 0.5 }],
    });
    expect(textContrast.check(page([layered]))).toHaveLength(1);
  });

  it("skips complex backgrounds, hidden, disabled and 1px text", () => {
    const grey: [number, number, number] = [0xcc, 0xcc, 0xcc];
    const skipped = [
      text(grey, { backgroundComplex: true }),
      text(grey, { hidden: true }),
      text(grey, { disabled: true }),
      text(grey, { box: { x: 0, y: 0, width: 1, height: 1 } }),
      el({ hasOwnText: true, color: null }),
    ];
    expect(textContrast.check(page(skipped))).toEqual([]);
  });
});

describe("page title and language", () => {
  it("flags a missing title and lang", () => {
    const p = page([], { title: null, lang: null });
    expect(pageTitle.check(p)).toHaveLength(1);
    expect(pageLang.check(p)).toHaveLength(1);
  });

  it("checks that lang looks like a language tag", () => {
    for (const ok of ["en", "en-GB", "hi-IN", "zh-Hant-TW"]) {
      expect(pageLang.check(page([], { lang: ok }))).toEqual([]);
    }
    for (const bad of ["english", "e", "en_GB", "en-"]) {
      expect(pageLang.check(page([], { lang: bad }))).toHaveLength(1);
    }
  });
});

it("runRules sorts findings by criterion, numbers compared as numbers", () => {
  const findings = runRules(page(
    [text([0xcc, 0xcc, 0xcc]), el({ tag: "img", isImage: true, selector: "#img" })],
    { title: null },
  ));
  expect(findings.map((f) => f.wcag[0])).toEqual(["1.1.1", "1.4.3", "2.4.2"]);
});
