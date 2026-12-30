// How often the page may draw. Everything that answers the reader draws at 60 a second, whatever the screen can do;
// a reader who switches on high performance in the bar (data-pace="full" on the root) has it drawn on every refresh.
// The works on the page keep the same rule for themselves, by the same attribute. Scrolling is the browser's own and
// is never held back.
// What a vsync may come early by, in ms, without its frame being skipped.
const SLACK = 3.5;
const step = () => (document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60);
/** One loop's beat: called on each animation frame, it says whether this one is to be drawn. */
export function beat() {
    let due = 0;
    return (now) => {
        const ms = step();
        if (ms && now + SLACK < due)
            return false;
        due = due > now - ms ? due + ms : now + ms;
        return true;
    };
}
