// Names the packages this checkout asks for that another package.json, given on standard input, does not. The pre-push
// hook compares the checkout with main as it stands on GitHub, so that no package comes in unnoticed.
//
//   git show origin/main:package.json | node tools/packages.ts

import { readFileSync } from "node:fs";

const KINDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"] as const;
type Manifest = Partial<Record<(typeof KINDS)[number], Record<string, string>>>;

const names = (text: string) => {
  const manifest = JSON.parse(text) as Manifest;
  return KINDS.flatMap((kind) => Object.keys(manifest[kind] ?? {}));
};

const had = new Set(names(readFileSync(0, "utf8")));
console.log(names(readFileSync(new URL("../package.json", import.meta.url), "utf8")).filter((name) => !had.has(name)).join(" "));
