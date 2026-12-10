import { describe, expect, it } from "vitest";
import {
  blend,
  contrastRatio,
  flattenBackground,
  formatColor,
  isLargeText,
  parseColor,
  relativeLuminance,
  requiredRatio,
} from "../src/contrast.js";

const white = { r: 255, g: 255, b: 255, a: 1 };
const black = { r: 0, g: 0, b: 0, a: 1 };
const grey = (v: number) => ({ r: v, g: v, b: v, a: 1 });

describe("parseColor", () => {
  it("reads rgb and rgba in both syntaxes", () => {
    expect(parseColor("rgb(10, 20, 30)")).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor("rgba(10, 20, 30, 0.5)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor("rgb(10 20 30 / 0.25)")).toEqual({ r: 10, g: 20, b: 30, a: 0.25 });
    expect(parseColor("rgb(10 20 30 / 50%)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it("returns null for formats it doesn't read yet", () => {
    expect(parseColor("oklch(0.5 0.1 200)")).toBeNull();
    expect(parseColor("color(srgb 1 0 0)")).toBeNull();
    expect(parseColor("rgb(a, b, c)")).toBeNull();
  });
});

describe("luminance and contrast ratio", () => {
  it("gives the WCAG end points", () => {
    expect(relativeLuminance(black)).toBe(0);
    expect(relativeLuminance(white)).toBeCloseTo(1, 10);
    expect(contrastRatio(black, white)).toBeCloseTo(21, 10);
    expect(contrastRatio(white, white)).toBe(1);
  });

  it("is the same in both directions", () => {
    expect(contrastRatio(grey(0x77), white)).toBe(contrastRatio(white, grey(0x77)));
  });

  it("puts #767676 just above 4.5:1 and #777777 just below", () => {
    expect(contrastRatio(grey(0x76), white)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(grey(0x77), white)).toBeLessThan(4.5);
  });
});

describe("blending backgrounds", () => {
  it("blends half-transparent black over white to mid grey", () => {
    expect(blend({ ...black, a: 0.5 }, white)).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
  });

  it("uses white when nothing is opaque", () => {
    expect(flattenBackground([])).toEqual(white);
    expect(flattenBackground([{ r: 0, g: 0, b: 0, a: 0.5 }])).toEqual(grey(127.5));
  });

  it("stops at the first opaque layer", () => {
    const red = { r: 255, g: 0, b: 0, a: 1 };
    expect(flattenBackground([{ ...black, a: 0.5 }, red, white])).toEqual({ r: 127.5, g: 0, b: 0, a: 1 });
  });
});

describe("large text", () => {
  it("follows the 18pt and 14pt bold limits", () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(23.9, 400)).toBe(false);
    expect(isLargeText(18.67, 700)).toBe(true);
    expect(isLargeText(18.67, 600)).toBe(false);
    expect(isLargeText(18, 700)).toBe(false);
    expect(requiredRatio(16, 400)).toBe(4.5);
    expect(requiredRatio(24, 400)).toBe(3);
  });
});

it("formats colours as hex", () => {
  expect(formatColor({ r: 119, g: 119, b: 119, a: 1 })).toBe("#777777");
  expect(formatColor({ r: 127.5, g: 0, b: 255, a: 1 })).toBe("#8000ff");
});
