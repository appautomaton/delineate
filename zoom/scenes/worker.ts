// Builds the eighteen scenes on a thread of its own, for a host whose page must keep moving meanwhile (card.ts).

import { buildAllScenes } from "./index.ts";

postMessage(buildAllScenes());
