export type LanguageOption = { id: string; label: string };

/** What a language field needs from the page: the common chips and the catalog search. */
export type LanguageSearch = {
  common: LanguageOption[];
  query: string;
  onQueryChange: (q: string) => void;
  results: LanguageOption[];
  status: 'loading' | 'error' | 'ready';
  /** The common languages are on their way, and none are here yet. */
  commonLoading?: boolean;
  /** The common languages didn't load: Try again (`at`: when, so a repeat is heard). */
  commonFailed?: { retry: () => void; at: number };
};
