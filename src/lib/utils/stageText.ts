import type { ApplicationStage } from '@/types/sessionType';

/*
 * The stage words, apart from the session editor: a profile, the dashboard and
 * Admin Analytics read them without loading it. So this file imports neither
 * sessionTypeDraft.ts nor the session-type hooks.
 */

export type Stage = ApplicationStage;

/** "Best for mentees who are…": the design's six chips, in its order, and their words. */
export const STAGE_LABELS: Record<Stage, string> = {
  exploring: 'Exploring',
  researching: 'Researching schools & scholarships',
  preparing_documents: 'Preparing documents',
  applying: 'Applying',
  interview_prep: 'Preparing for interview',
  awaiting_decision: 'Waiting for a decision',
};
export const STAGE_CHIPS = Object.keys(STAGE_LABELS) as Stage[];

/** A stored old stage onto the six, exactly as the backend reads it (backend PR 1). `other` goes. */
const OLD_STAGE: Record<string, Stage> = {
  early_exploration: 'exploring',
  drafting_stage: 'preparing_documents',
  revisions: 'preparing_documents',
  post_submission: 'awaiting_decision',
  interviewing: 'interview_prep',
};
const SIX = new Set<string>(STAGE_CHIPS);

/**
 * The stages a session type is aimed at, in the mentor's order; `[]` = any
 * stage. An old slug reads as the one it became; two that became one stay once, at
 * the first one's place; `other` is dropped, so only `other` reads as any stage.
 */
export function stagesOf(r: { application_stages?: readonly string[] | null }): Stage[] {
  const out: Stage[] = [];
  for (const s of r.application_stages ?? []) {
    const six = SIX.has(s) ? (s as Stage) : OLD_STAGE[s];
    if (six && !out.includes(six)) out.push(six);
  }
  return out;
}

/**
 * "Exploring, Applying": the stages in order in the Session Types wizard's
 * words (product 2026-09-29), each once. Null for any stage.
 */
export function stageText(stages: Stage[]): string | null {
  return stages.length ? [...new Set(stages.map((s) => STAGE_LABELS[s]))].join(', ') : null;
}
