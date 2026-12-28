// A worker: fetches the reels and unpacks them, in the order the film needs them, handing on each beat as it is done.

import { type Packed, unpack } from "./reel.ts";

export type Order = { name: string; url: string }[];
export type Done = { name: string; from: number; frames: Packed[] } | { name: string; failed: true };

const here = self as unknown as { onmessage: (e: MessageEvent<Order>) => void; postMessage: (m: Done, hand?: Transferable[]) => void };

here.onmessage = async ({ data }) => {
  // One comes after another, so that the first is here soonest and the music, which is wanted before them all, has the
  // line to itself; the next is on its way while this one is unpacked.
  const get = (k: number) => {
    const bytes = data[k] && fetch(data[k].url, { priority: "low" }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
    bytes?.catch(() => {});
    return bytes;
  };
  let next = get(0);
  for (const [k, { name }] of data.entries())
    try {
      const bytes = await next.finally(() => (next = get(k + 1)));
      for (const { from, frames } of unpack(new Uint8Array(bytes))) here.postMessage({ name, from, frames }, frames.map((f) => f.at.buffer as ArrayBuffer));
    } catch {
      here.postMessage({ name, failed: true });
    }
};
