// The maker's thread: whatever takes long to work out for a page is worked out here, once, away from the reader.

import { sand } from "./works/freight.make.ts";
import { moth } from "./works/moth.make.ts";
import { filings } from "./works/north.make.ts";
import { clutch } from "./works/notyet.make.ts";
import { rings } from "./works/old.make.ts";
import { corona } from "./works/totality.make.ts";
import { hang } from "./works/wind.make.ts";

export const JOBS = { clutch, corona, filings, hang, moth, rings, sand };
export type Jobs = typeof JOBS;
export type Ask = { id: number; job: keyof Jobs; args: unknown[] };
export type Reply = { id: number; made?: unknown; error?: string };

const buffers = (v: unknown): ArrayBuffer[] =>
  ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : v && typeof v === "object" ? Object.values(v).flatMap(buffers) : [];

if (typeof document === "undefined") {
  const thread = self as unknown as { onmessage: (e: MessageEvent<Ask>) => void; postMessage(v: Reply, transfer?: Transferable[]): void };
  thread.onmessage = ({ data: { id, job, args } }) => {
    try {
      const made = (JOBS[job] as (...a: unknown[]) => unknown)(...args);
      thread.postMessage({ id, made }, buffers(made));
    } catch (e) {
      thread.postMessage({ id, error: String(e) });
    }
  };
}
