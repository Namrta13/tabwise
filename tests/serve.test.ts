import { request } from "node:http";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { audit } from "../src/audit.js";
import { serveFolder, type StaticServer } from "../src/serve.js";

const fixtures = fileURLToPath(new URL("../fixtures/", import.meta.url));

// fetch() cleans up "../" in paths, so a raw request is needed to test
// that the server refuses to leave its folder.
function rawGet(base: string, path: string): Promise<number> {
  const { hostname, port } = new URL(base);
  return new Promise((done, fail) => {
    const req = request({ hostname, port, path, method: "GET" }, (res) => {
      res.resume();
      done(res.statusCode ?? 0);
    });
    req.on("error", fail);
    req.end();
  });
}

let server: StaticServer;
beforeAll(async () => {
  server = await serveFolder(fixtures);
});
afterAll(async () => {
  await server?.close();
});

describe("serveFolder", () => {
  it("serves HTML with the right content type", async () => {
    const res = await fetch(`${server.url}/clean.html`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await res.text()).toContain("Fixture: clean page");
  });

  it("serves JSON", async () => {
    const res = await fetch(`${server.url}/clean.expected.json`);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual([]);
  });

  it("gives 404 for missing files", async () => {
    expect((await fetch(`${server.url}/nope.html`)).status).toBe(404);
  });

  it("refuses paths outside the folder", async () => {
    expect(await rawGet(server.url, "/..%2f..%2fpackage.json")).toBe(403);
  });

  it("lets tabwise audit a page over http", async () => {
    const { report } = await audit(`${server.url}/clean.html`);
    expect(report.url).toBe(`${server.url}/clean.html`);
    expect(report.findings).toEqual([]);
  });
});
