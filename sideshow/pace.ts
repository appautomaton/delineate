// How often a page may draw: 60 times a second whatever the screen can do, or on every refresh where the reader
// has switched on high performance on delineate's page (data-pace="full" on the root). As site/live/pace.ts has it.

// What a refresh may come early by, in ms, without its frame being skipped.
const SLACK = 3.5;
const step = () => (document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60);

let due = 0;
/** On each refresh: whether this one is to be drawn. */
export function beat(now: number): boolean {
  const ms = step();
  if (ms && now + SLACK < due) return false;
  due = due > now - ms ? due + ms : now + ms;
  return true;
}
