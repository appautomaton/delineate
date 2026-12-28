// Paints worlds on a thread of its own: asked for one by name, it answers with the strokes.

import { PAINT } from "./index.ts";

type Port = { onmessage: ((e: MessageEvent<string>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
const port = globalThis as unknown as Port;

port.onmessage = ({ data: id }) => {
  const painting = PAINT[id]();
  port.postMessage({ id, painting }, [painting.data]);
};
