/**
 * A line's last word apart, for the italic the design sets it in ("Document "
 * + "review", "Mentees from across " + "Africa…"). Used by every scene that
 * draws a team's or a topic's words with an italic end.
 */
export function lastWord(line: string): [string, string] {
  const s = line.trim();
  const i = s.lastIndexOf(' ');
  return i < 0 ? ['', s] : [s.slice(0, i + 1), s.slice(i + 1)];
}
