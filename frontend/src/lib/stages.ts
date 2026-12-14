// Stage names and usual probabilities come from shared/stages.json, the same
// file the backend reads. This adds each stage's colours (spec 2.5 and 2.6).
import stageData from "../../../shared/stages.json";

export type StageKey = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";

export type Stage = {
  key: StageKey;
  name: string;
  probability: number;
  open: boolean;
  // The brand colour, for chart marks, dots, bars and the pipeline band.
  color: string;
  // The fill behind text, such as a column header. Negotiation uses the
  // darker Cerulean so white text on it is readable.
  fill: string;
  // The text colour on `fill`.
  textOn: string;
  // The text colour for the stage on a light background.
  text: string;
  // A pale tint for badges, with Midnight text.
  tint: string;
};

const MIDNIGHT = "#073B4C";
const WHITE = "#FFFFFF";

const COLOURS: Record<StageKey, Pick<Stage, "color" | "fill" | "textOn" | "text" | "tint">> = {
  new: { color: "#06D6A0", fill: "#06D6A0", textOn: MIDNIGHT, text: "#05775A", tint: "#D5F7EE" },
  qualified: { color: "#FFC145", fill: "#FFC145", textOn: MIDNIGHT, text: "#8A5A00", tint: "#FFF0CF" },
  proposal: { color: "#F78C6B", fill: "#F78C6B", textOn: MIDNIGHT, text: "#A4471F", tint: "#FDE3DA" },
  negotiation: { color: "#118AB2", fill: "#0C6E8F", textOn: WHITE, text: "#0C6E8F", tint: "#D6EDF5" },
  won: { color: MIDNIGHT, fill: MIDNIGHT, textOn: WHITE, text: MIDNIGHT, tint: "#D3E0E4" },
  lost: { color: "#9AABB1", fill: "#9AABB1", textOn: MIDNIGHT, text: "#56737D", tint: "#E6ECEE" },
};

export const STAGES: Stage[] = (stageData as { key: StageKey; name: string; probability: number; open: boolean }[]).map(
  (s) => ({ ...s, ...COLOURS[s.key] }),
);

export const STAGE_KEYS = STAGES.map((s) => s.key);
export const OPEN_STAGES = STAGES.filter((s) => s.open);
export const OPEN_STAGE_KEYS = OPEN_STAGES.map((s) => s.key);

const BY_KEY = Object.fromEntries(STAGES.map((s) => [s.key, s])) as Record<StageKey, Stage>;

export function stage(key: StageKey): Stage {
  return BY_KEY[key];
}

export function stageName(key: StageKey): string {
  return BY_KEY[key].name;
}

export function usualProbability(key: StageKey): number {
  return BY_KEY[key].probability;
}

export function isOpen(key: StageKey): boolean {
  return BY_KEY[key].open;
}

export function isClosed(key: StageKey): boolean {
  return !BY_KEY[key].open;
}
