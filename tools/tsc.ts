// The TypeScript compiler, found as Node finds any package, so that a build also runs in a worktree, which has no
// node_modules of its own and uses the main checkout's.

import { fileURLToPath } from "node:url";

export const TSC = fileURLToPath(new URL("bin/tsc", import.meta.resolve("typescript/package.json")));
