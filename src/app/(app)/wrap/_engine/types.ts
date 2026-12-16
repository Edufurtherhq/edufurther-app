import type { IconName } from '@/components/atoms/Icon/iconNames';
import { createElement, type ComponentType, type ReactNode } from 'react';
import type { CueName, CueOpts, SceneCueState, WrapSound } from '@/lib/wrap/sound';
import type { SceneMode, WipeDir } from './timeline';

/**
 * The ground a scene stands on. The scene says which; the shell turns it into
 * colours (background, ink, logo) from tokens, so no scene carries a colour of
 * its own for the frame. Names follow LetterV2's BG table.
 */
export type Ground =
  | 'blue' // --blue-500
  | 'blueDeep' // --blue-700
  | 'blueTint' // --blue-50
  | 'mint' // --mint-400
  | 'mintBright' // --wrap-mint-bright (PlatformWrap s4)
  | 'mintTint' // --mint-50
  | 'violet' // --violet-500
  | 'green' // --green-700
  | 'navy' // --navy-900
  | 'gold' // --gold-500
  | 'paper' // --wrap-paper
  | 'page'; // --wrap-page (PlatformWrap s9b)

/** What a scene may ask of the letter around it. */
export type SceneControls = {
  /** Change how the letter moves on; `restartMs` restarts the timeline (a quiz answered). */
  setMode: (mode: SceneMode, restartMs?: number) => void;
  /** Move on now. */
  next: () => void;
  /** Jump to a scene by key (the contents tiles). No-op if that scene isn't shown. */
  goTo: (sceneKey: string) => void;
  /** Play a sound cue (silent when sound is off, or before the first tap). */
  cue: (name: CueName, opts?: CueOpts) => void;
  /**
   * Where the scene stands for its timed sounds: `done` once its one action is
   * taken (envelope opened, guess made, card revealed, goals set, sealed);
   * `wrong` for a wrong guess. Set it before restarting the timeline.
   */
  cueState: (state: SceneCueState) => void;
  /** The first tap: unlocks sound (PRD: "First tap starts sound if music is on"). */
  firstTap: () => void;
  /** A short message in the letter's toast. */
  toast: (message: string) => void;
  /**
   * Record this scene's quiz answer (PRD 32: kept for metrics only). The
   * letter sends it for the scene on screen; a preview sends nothing. It is
   * also kept for this playback (`answered`); `{ send: false }` only keeps it
   * (a reveal, which is not a quiz answer). `correct`: whether the guess was
   * right, as the scene judges it (counted: wrap_quiz_answered).
   */
  answer: (answer: number | string, opts?: { send?: boolean; correct?: boolean }) => void;
  /**
   * The answer a scene was given earlier in this playback, if any: going back
   * to a quiz opens on its answer, as the design does, not on the question.
   */
  answered: (sceneKey: string) => number | string | undefined;
  /** Saves the mentor's goals for next year (the goals scene). */
  saveGoals: (goals: LetterGoals) => Promise<WriteOutcome>;
  /** Seals the letter (the final letter's seal). Idempotent. */
  seal: () => Promise<WriteOutcome>;
};

/** Next year's goals, as a scene sets them. */
export type LetterGoals = { mentees: number; hours: number; sessions: number };

/**
 * How a scene's write went, already read for the scene so it never sees an
 * HTTP error: `sealed` the letter is sealed, nothing changes any more (409);
 * `invalid` outside the limits (422); `off` that part is switched off (404);
 * `failed` anything else (offline, 5xx): worth trying again.
 */
export type WriteOutcome = 'ok' | 'sealed' | 'invalid' | 'off' | 'failed';

/**
 * Draws a node off screen, in the page's own React tree (a portal on
 * <body>), until the returned function takes it away: how a download draws
 * a scene to capture it, with no second React root.
 */
export type MountOffscreen = (node: ReactNode) => () => void;

/** The letter's writes, as the page provides them to the shell. */
export type LetterWrites = Pick<SceneControls, 'saveGoals' | 'seal'>;

/** No server: every write "succeeds" here (Storybook, tests). */
export const LOCAL_WRITES: LetterWrites = {
  saveGoals: async () => 'ok',
  seal: async () => 'ok',
};

/** What every scene is rendered with. `V` is the scene's own view of the letter. */
export type SceneProps<V> = {
  /** 0..1 along the scene's timeline. */
  t: number;
  /** prefers-reduced-motion: no count-ups, wipes or typing; text in full. */
  reduced: boolean;
  /**
   * 0..1 of the page's reading time while it dwells (under reduced motion,
   * every timeline does). A scene drawn in phases cuts between them on it,
   * still, rather than show only its last frame. Absent: 0.
   */
  dwell?: number;
  view: V;
  ctl: SceneControls;
};

/**
 * One scene of a design, registered under its PRD scene_key. The engine knows
 * nothing about what a scene draws: only how long it runs, how it moves on,
 * and the ground it stands on at a given moment.
 */
export type SceneDef<L, V = unknown> = {
  key: string;
  /** Its timeline length (LetterV2 DUR). */
  durationMs: number;
  /** How it starts: `wait` for a scene that asks first. */
  initialMode: SceneMode;
  /** Reading-time floor in `dwell` mode (LetterV2 SEC). */
  minDwellSeconds?: number;
  /**
   * The point (0..1 of its own timeline) where its content is all on screen
   * and still: the reading time is held there. A scene whose timeline ends
   * on a hand-off into the next (contents' tile growing full-screen) sets it
   * before that, so nobody reads a blank exit frame. Default 1.
   */
  restT?: number;
  /** The frame's ground at `t` (some scenes change it mid-way). */
  ground: (t: number) => Ground;
  /** The wipe this scene comes in with (PlatformWrap's own per scene); else the letter's rotation. */
  wipe?: WipeDir;
  /** The bottom bar (Download / Share) is hidden on this scene while it waits for an answer. */
  asks?: boolean;
  /**
   * A gate (the envelope): until it is first opened, its own button is the only
   * way in. The side arrows are hidden, and taps and arrow keys don't turn the
   * page (owner, 15 Dec). Once the story has gone past it, it's a page like any other.
   */
  gate?: boolean;
  /**
   * It has a two-column arrangement for the wide page (its CSS, by container
   * query): drawn on the wide canvas. Else its phone drawing, centred.
   */
  wide?: boolean;
  /** Shown in the contents grid; the scene's tile label and icon. */
  tile?: { label: string; icon: IconName };
  /** The scene's slice of the letter. Pure, so it's tested without rendering. */
  select: (letter: L) => V;
  Component: ComponentType<SceneProps<V>>;
};

/**
 * A scene as the engine holds it: its timing and a `render` that closes over
 * the scene's own view type, so one list can hold scenes of different views.
 */
export type SceneEntry<L> = Omit<SceneDef<L>, 'select' | 'Component'> & {
  render: (args: {
    t: number;
    reduced: boolean;
    dwell?: number;
    letter: L;
    ctl: SceneControls;
  }) => ReactNode;
};

/** Register a scene. Its view is selected once per letter, not every frame. */
export function defineScene<L extends object, V>(def: SceneDef<L, V>): SceneEntry<L> {
  const { select, Component, ...timing } = def;
  const views = new WeakMap<L, V>();
  const viewOf = (letter: L) => {
    let v = views.get(letter);
    if (v === undefined) {
      v = select(letter);
      views.set(letter, v);
    }
    return v;
  };
  return {
    ...timing,
    render: ({ t, reduced, dwell, letter, ctl }) =>
      createElement(Component, { t, reduced, dwell, view: viewOf(letter), ctl }),
  };
}

/** A design's scenes by key (one registry per design_version). */
export type SceneRegistry<L> = Readonly<Record<string, SceneEntry<L>>>;

/**
 * What the letter needs from the sound layer: the slice of lib/wrap/sound's
 * WrapSound it uses, so the shell renders and tests without audio.
 */
export type SoundPort = Pick<
  WrapSound,
  'on' | 'toggle' | 'firstTap' | 'play' | 'music' | 'intensity' | 'release'
>;

/** Silent: Storybook and tests. */
export const SILENT: SoundPort = {
  on: false,
  toggle: () => {},
  firstTap: () => {},
  play: () => {},
  music: () => {},
  intensity: () => {},
  release: () => {},
};
