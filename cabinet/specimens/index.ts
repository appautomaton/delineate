import type { SpecimenSpec } from "../types.ts";
import { blueprintSpecimen } from "./blueprint.ts";
import { contourStaveSpecimen } from "./contour-stave.ts";
import { daylightBlindsSpecimen } from "./daylight-blinds.ts";
import { ditherConsoleSpecimen } from "./dither-console.ts";
import { holoPeelSpecimen } from "./holo-peel.ts";
import { splitFlapSpecimen } from "./split-flap.ts";
import { tunerSpecimen } from "./tuner.ts";
import { washiFolioSpecimen } from "./washi-folio.ts";

/**
 * Ordered extensible Cabinet registry.
 * Adjacent tiles contrast in value, palette, material, and interaction verb;
 * their spans lock cleanly across the 12-column desktop bento grid (7+5, 5(2r)+7+7, 5+7, 8+open4).
 */
export const SPECIMENS: ReadonlyArray<SpecimenSpec> = [
  blueprintSpecimen,
  tunerSpecimen,
  washiFolioSpecimen,
  holoPeelSpecimen,
  daylightBlindsSpecimen,
  ditherConsoleSpecimen,
  splitFlapSpecimen,
  contourStaveSpecimen,
];
