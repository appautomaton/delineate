// Draws the flat drawings on a thread of its own: the map alone is a quarter of a million sums.
import { PRINTS } from "./prints.js?316b76f7";
const scope = self;
scope.onmessage = ({ data: names }) => {
    for (const name of names) {
        const image = PRINTS[name]().transferToImageBitmap();
        scope.postMessage({ name, image }, [image]);
    }
};
