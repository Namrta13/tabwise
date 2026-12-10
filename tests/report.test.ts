import { expect, it } from "vitest";
import { formatText, renderHtml } from "../src/report.js";
import type { Report } from "../src/types.js";

const base: Report = {
  tool: "tabwise",
  version: "0.1.0",
  target: "page.html",
  url: "file:///page.html",
  auditedAt: "2026-12-10T10:00:00.000Z",
  findings: [],
  screenshot: null,
};

it("says when there are no problems", () => {
  expect(renderHtml(base)).toContain("No problems found.");
});

it("groups findings by criterion and escapes page content", () => {
  const html = renderHtml({
    ...base,
    findings: [
      { ruleId: "image-alt", wcag: ["1.1.1"], selector: "#a", message: "<script>x</script>", box: null },
      { ruleId: "image-alt", wcag: ["1.1.1"], selector: "#b", message: "second", box: null },
    ],
  });
  expect(html).toContain("2 problems found.");
  expect(html.match(/<h2>WCAG 1\.1\.1<\/h2>/g)).toHaveLength(1);
  expect(html).toContain("&lt;script&gt;x&lt;/script&gt;");
  expect(html).not.toContain("<script>x</script>");
  expect(html).toContain('<html lang="en">');
});

it("prints a text summary with one finding per two lines", () => {
  const text = formatText(
    {
      ...base,
      findings: [{ ruleId: "link-name", wcag: ["2.4.4", "4.1.2"], selector: "#a", message: "Link has no name.", box: null }],
    },
    "/tmp/report.html",
  );
  const lines = text.split("\n");
  expect(lines[0]).toMatch(/^2\.4\.4, 4\.1\.2\s+link-name\s+#a$/);
  expect(lines[1]!.trim()).toBe("Link has no name.");
  expect(lines.at(-1)).toBe("1 problem found. Report: /tmp/report.html");
});
