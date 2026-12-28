// Gives every script and stylesheet of a built site the build's version, `main.js?1f3a9c2e`, wherever another file names
// it. GitHub Pages lets a browser keep a file for ten minutes, so after a release a reader could be given this build's
// main.js with the last one's renderer.js, and a page whose parts do not fit does not start. With the version in the
// name, a page brings all of its own parts or none.
//
// There is one version for the whole site: works borrow each other's modules, and a module named in two ways would be
// loaded twice.

import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Names in a script of what lies beside it: import "./a.js", from "../b.js", import("./c.js"), new URL("./d.html", import.meta.url). */
const IN_SCRIPT = /((?:\bfrom|\bimport|\bnew URL)\s*\(?\s*)(["'])(\.{0,2}\/[^"'?#\s]+\.(?:js|html))\2/g;
/** A stylesheet beside it, wherever the script names one. */
const STYLES = /()(["'])(\.{1,2}\/[^"'?#\s]+\.css)\2/g;
/** A stylesheet a page calls for later: loadStyle("a.css"). */
const LATER = /(\bloadStyle\(\s*)(["'])([^"'?#\s:]+\.css)\2/g;
/** Names of scripts and stylesheets in a page's own tags; what lies at another address is left as it is. */
const IN_PAGE = /(<(?:script|link)\b[^>]*?\b(?:src|href)=)(["'])((?![a-z]+:|\/\/)[^"'?#\s]+\.(?:js|css))\2/g;

/** Stamps the site in `dist` and returns the version. */
export function stamp(dist: string): string {
  const files = readdirSync(dist, { recursive: true, encoding: "utf8" }).filter((file) => /\.(js|css|html)$/.test(file)).sort();
  const text = new Map(files.map((file) => [file, readFileSync(join(dist, file), "utf8")]));
  const sum = createHash("sha256");
  for (const [file, code] of text) sum.update(file).update(code);
  const version = sum.digest("hex").slice(0, 8);
  for (const [file, code] of text) {
    if (file.endsWith(".css")) continue;
    let out = code.replace(IN_SCRIPT, `$1$2$3?${version}$2`);
    if (file.endsWith(".js")) out = out.replace(STYLES, `$1$2$3?${version}$2`);
    if (file.endsWith(".html")) out = out.replace(IN_PAGE, `$1$2$3?${version}$2`).replace(LATER, `$1$2$3?${version}$2`);
    if (out !== code) writeFileSync(join(dist, file), out);
  }
  return version;
}
