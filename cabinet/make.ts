// Draws the flat drawings on a thread of its own: the map alone is a quarter of a million sums.

import { PRINTS } from "./prints.ts";

const scope = self as unknown as { onmessage: (e: MessageEvent<string[]>) => void; postMessage(message: unknown, transfer: Transferable[]): void };

scope.onmessage = ({ data: names }) => {
  for (const name of names) {
    const image = PRINTS[name]().transferToImageBitmap();
    scope.postMessage({ name, image }, [image]);
  }
};
