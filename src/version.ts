import { readFileSync } from "node:fs";

// package.json is one level up from both src/ and dist/.
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string;
};

export const VERSION = pkg.version;
