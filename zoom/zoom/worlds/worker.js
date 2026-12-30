// Paints worlds on a thread of its own: asked for one by name, it answers with the strokes.
import { PAINT } from "./index.js?316b76f7";
const port = globalThis;
port.onmessage = ({ data: id }) => {
    const painting = PAINT[id]();
    port.postMessage({ id, painting }, [painting.data]);
};
