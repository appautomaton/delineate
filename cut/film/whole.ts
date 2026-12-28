// The whole film as a scene, for look.ts.
import { Film } from "./film.ts";
export default async (gl: WebGL2RenderingContext) => {
  const film = new Film(gl);
  await film.ready(() => {});
  return film;
};
