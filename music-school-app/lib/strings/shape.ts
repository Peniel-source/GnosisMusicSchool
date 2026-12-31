import { SHAPES } from "./format";

/** "wave", "string", "stave", or an instrument from SHAPES. */
export type StringsShape = "wave" | "string" | "stave" | (typeof SHAPES)[number];

/** The drawing for an instrument, roadmap or form choice, whatever wording it uses. */
export function shapeFor(name: string): StringsShape {
  if (/bass/i.test(name)) return "Bass Guitar";
  if (/guitar|ukulele/i.test(name)) return "Lead Guitar";
  if (/piano|key/i.test(name)) return "Piano";
  if (/drum|percussion/i.test(name)) return "Drums";
  if (/sax|trumpet|brass/i.test(name)) return "Saxophone";
  if (/vo(cal|ic)/i.test(name)) return "Voicing";
  return "wave";
}
