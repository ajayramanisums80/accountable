// The deal form's stage logic (spec 1.3, rules 5 and 6). The backend stays the
// authority; this only previews what will be saved and says which fields the
// user typed after picking the stage, so those win.
import { isClosed, isOpen, usualProbability, type StageKey } from "../../lib/stages";

export type StageFields = {
  stage: StageKey;
  probability: string;
  close_date: string;
  // Typed by hand since the stage was last picked.
  probabilityTyped: boolean;
  closeDateTyped: boolean;
};

// Picking a stage fills in its usual probability and, for Won or Lost, today's
// close date. Anything typed before the pick is replaced.
export function pickStage(fields: StageFields, stage: StageKey, today: string): StageFields {
  return {
    stage,
    probability: String(usualProbability(stage)),
    close_date: isClosed(stage) ? today : fields.close_date,
    probabilityTyped: false,
    closeDateTyped: false,
  };
}

export function typeProbability(fields: StageFields, probability: string): StageFields {
  return { ...fields, probability, probabilityTyped: true };
}

export function typeCloseDate(fields: StageFields, closeDate: string): StageFields {
  return { ...fields, close_date: closeDate, closeDateTyped: true };
}

// The starting values for a new deal added at a stage.
export function newDealFields(stage: StageKey, today: string): StageFields {
  return pickStage(
    { stage, probability: "", close_date: "", probabilityTyped: false, closeDateTyped: false },
    stage,
    today,
  );
}

// Rule 6 in the form: setting a closed deal back to an open stage when its main
// contact no longer works at its organization means the contact must be cleared
// and picked again.
export function contactMustBeCleared(args: {
  savedStage: StageKey | undefined;
  newStage: StageKey;
  organizationId: number | null;
  contactOrganizationId: number | null | undefined;
}): boolean {
  const { savedStage, newStage, organizationId, contactOrganizationId } = args;
  if (savedStage === undefined || !isClosed(savedStage) || !isOpen(newStage)) return false;
  if (contactOrganizationId === undefined) return false;
  return contactOrganizationId !== organizationId;
}
