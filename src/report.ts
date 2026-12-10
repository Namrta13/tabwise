import type { Finding, Report } from "./types.js";

function escape(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function byCriterion(findings: Finding[]): Map<string, Finding[]> {
  const groups = new Map<string, Finding[]>();
  for (const f of findings) {
    const key = f.wcag.join(", ");
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  return groups;
}

/**
 * A plain static report page. It is kept accessible itself: a lang, a
 * title, real headings and lists, and colours well above 4.5:1.
 */
export function renderHtml(report: Report): string {
  const groups = byCriterion(report.findings);
  const count = report.findings.length;
  const summary = count === 0 ? "No problems found." : `${count} problem${count === 1 ? "" : "s"} found.`;

  const sections = [...groups]
    .map(([criteria, items]) => `
    <section>
      <h2>WCAG ${escape(criteria)}</h2>
      <ul>
${items.map((f) => `        <li><code>${escape(f.selector)}</code> <span class="rule">${escape(f.ruleId)}</span><br>${escape(f.message)}</li>`).join("\n")}
      </ul>
    </section>`)
    .join("\n");

  const shot = report.screenshot
    ? `
    <section>
      <h2>Screenshot</h2>
      <img src="${escape(report.screenshot)}" alt="Full-page screenshot of the audited page">
    </section>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>tabwise report: ${escape(report.target)}</title>
  <style>
    body { font-family: system-ui, sans-serif; color: #1a1a1a; background: #fff; margin: 2rem auto; max-width: 60rem; padding: 0 1rem; line-height: 1.5; }
    code { background: #f2f2f2; padding: 0 0.25rem; }
    .rule { color: #4a4a4a; font-size: 0.875rem; }
    li { margin-bottom: 0.75rem; }
    img { max-width: 100%; border: 1px solid #767676; }
    :focus-visible { outline: 3px solid #0b57d0; outline-offset: 2px; }
  </style>
</head>
<body>
  <main>
    <h1>tabwise report</h1>
    <p><strong>Page:</strong> ${escape(report.url)}<br>
       <strong>Checked:</strong> ${escape(report.auditedAt)} with tabwise ${escape(report.version)}</p>
    <p>${summary}</p>
${sections}
${shot}
  </main>
</body>
</html>
`;
}

/** The short text summary the CLI prints: one finding per two lines. */
export function formatText(report: Report, reportPath: string): string {
  const lines: string[] = [];
  for (const f of report.findings) {
    lines.push(`${f.wcag.join(", ").padEnd(12)} ${f.ruleId.padEnd(18)} ${f.selector}`);
    lines.push(`${" ".repeat(32)}${f.message}`);
  }
  const n = report.findings.length;
  lines.push("");
  lines.push(`${n === 0 ? "No problems found" : `${n} problem${n === 1 ? "" : "s"} found`}. Report: ${reportPath}`);
  return lines.join("\n");
}
