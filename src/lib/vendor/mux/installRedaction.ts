import { redactConsoleTokens } from './redactConsole';

// A module of its own, imported ahead of the player: mux-embed keeps its own
// copy of the console when it loads, so the redaction must be in place first.
if (typeof window !== 'undefined') redactConsoleTokens();
