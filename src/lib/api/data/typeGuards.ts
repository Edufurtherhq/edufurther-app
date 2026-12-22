/**
 * Both ways equal, or `never`: a closed list written by hand must be the
 * spec's. At a mapper: `const same: Same<Ours, Schemas['Theirs']> = true;`
 * fails to compile the day the spec adds or drops a value.
 */
export type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
