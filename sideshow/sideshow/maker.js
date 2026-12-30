// The maker's thread: whatever takes long to work out for a page is worked out here, once, away from the reader.
import { sand } from "./works/freight.make.js?316b76f7";
import { moth } from "./works/moth.make.js?316b76f7";
import { filings } from "./works/north.make.js?316b76f7";
import { clutch } from "./works/notyet.make.js?316b76f7";
import { rings } from "./works/old.make.js?316b76f7";
import { corona } from "./works/totality.make.js?316b76f7";
import { hang } from "./works/wind.make.js?316b76f7";
export const JOBS = { clutch, corona, filings, hang, moth, rings, sand };
const buffers = (v) => ArrayBuffer.isView(v) ? [v.buffer] : v && typeof v === "object" ? Object.values(v).flatMap(buffers) : [];
if (typeof document === "undefined") {
    const thread = self;
    thread.onmessage = ({ data: { id, job, args } }) => {
        try {
            const made = JOBS[job](...args);
            thread.postMessage({ id, made }, buffers(made));
        }
        catch (e) {
            thread.postMessage({ id, error: String(e) });
        }
    };
}
