# Wrap letter sound

The Mentor Wrap letter's sound layer: one looping music bed plus short named
cues, played from a swappable **sound pack** of audio files. Any cue (or the
music) without a file plays the design prototype's synth instead, so the letter
always has sound. Today the pack is empty and everything is synthesized.

The letter dialog loads this folder dynamically; no other page imports it, and
no AudioContext exists until the mentor taps "Open my envelope".

## Supplying a sound pack

1. Put the files in `public/wrap/sound/airmail/` (a new pack: `public/wrap/sound/<pack>/`).
2. List them in `packs/airmail.ts`. Nothing else changes; a cue you leave out
   keeps its synth sound.

```ts
export const AIRMAIL_PACK: SoundPackManifest = {
  id: 'airmail',
  music: { src: ['/wrap/sound/airmail/music.webm', '/wrap/sound/airmail/music.m4a'] },
  cues: {
    sealCrack: { src: ['/wrap/sound/airmail/sealCrack.webm', '/wrap/sound/airmail/sealCrack.m4a'] },
    stampThump: {
      src: ['/wrap/sound/airmail/stampThump.webm', '/wrap/sound/airmail/stampThump.m4a'],
      gain: 0.8,
    },
  },
};
```

- `src`: the same sound in more than one format. The browser's playable
  formats are tried first, then the rest. Paths must be under `/wrap/sound/`
  on this site; anything else is ignored.
- `gain`: optional linear volume for that sound (1 = as delivered).

### Cue names

Name each file after its cue: `envelopeArrive`, `sealCrack`, `flapLift`,
`paperGlide`, `paperRustle`, `pageFlip`, `penScratch`, `penStrike`, `keyClack`,
`stampThump`, `pencilCircle`, `revealTear`, `paperFlutter`, `softTap`, `typing`,
`whoosh`, `drumroll`, `cymbal`, `fanfareHit`, `trophyShimmer`, `crowdCheer`,
`confettiPop`, `paperFold`, `sealPress`, `waxPress`, `twineSlip`. The music
bed is `music`.

The celebration cues: `trophyShimmer` (bells after each stat stamp),
`fanfareHit` (brass and timpani at the archetype reveal) and `crowdCheer` (the
recap, about 2.6 seconds). Their synth versions ring in a small room; a file
should carry its own reverb.

`typing` and `keyClack` play as one file: record the whole burst (about half a
second of typing; two key clacks) rather than a single keystroke.

### Formats

Deliver every sound twice:

| Format  | Container / codec                    | For                              |
| ------- | ------------------------------------ | -------------------------------- |
| `.webm` | WebM, Opus, 96 kbps (music 128 kbps) | Chrome, Firefox, Edge, Android   |
| `.m4a`  | MP4, AAC-LC, 128 kbps                | Safari / iOS (`.mp3` also works) |

48 kHz, stereo for music, mono is fine for cues.

### Loudness

- Cues: about **-16 LUFS** integrated, true peak below -1 dBTP. Trim silence at
  the start so the sound lands on the frame it is cued for.
- Music: about **-20 LUFS**; the player mixes it low under the cues.
- Music bed: **about 60 seconds, a seamless loop** (no fade in or out; the
  player fades). Without a music file the synth plays: the designer's afro groove (104 bpm)
  by default, or the groove or ambient styles. A music file always wins. The
  quiet scenes (rating, goals, letter) play the bed at a lower level.

Keep cues small (under 50 KB each); the whole pack loads when the envelope
opens.

## Behaviour that does not change with the pack

- Sound is on from the first tap and off from the speaker button; the choice
  lasts the browser session (`sessionStorage` key `efSound`).
- The iOS silent switch is respected (`navigator.audioSession.type = 'ambient'`).
- A hidden tab suspends audio.
- Under reduced motion: no music and no vibration; cues still play.
- A file that fails to load or decode falls back to the synth, silently.

## Code

| File                        | What                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `engine.ts`                 | Public API: `unlock`, `firstTap`, `setEnabled`, `isOn`, `music`, `style`, `intensity`, `duck`, `play`, `loadPack`, `release` |
| `useWrapSound.ts`           | The hook for the letter shell and its speaker button                                                                         |
| `cueTimeline.ts`            | Which cue fires as each scene's progress crosses a point                                                                     |
| `context.ts`                | The audio graph (buses, compressor), built on the first gesture                                                              |
| `pack.ts`                   | Manifest types, URL check, lazy fetch + decode cache                                                                         |
| `music.ts`, `synthMusic.ts` | The music bed: file loop or synth fallback                                                                                   |
| `synthCues.ts`              | The prototype's synthesized cues (fallback only)                                                                             |
