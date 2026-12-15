/** Shared by the synth cues and the synth music (the prototype's R and mtof). */

/** A random value between a and b: the prototype's humanising jitter. */
export const R = (a: number, b: number) => a + Math.random() * (b - a);

/** MIDI note number to frequency (A4 = 69 = 440 Hz). */
export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
