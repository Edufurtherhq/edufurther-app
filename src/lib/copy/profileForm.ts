/**
 * The profile form's words that Mentee Settings and Mentor Settings (and
 * mentor onboarding's About step) say the same way. Each screen's own lines
 * stay in its copy file; this holds only the shared ones, so either screen
 * can read it without loading the other's copy.
 */
export const PROFILE_FORM_COPY = {
  photo: 'Profile photo',
  photoLabel: 'Your profile photo',
  aboutSection: 'About you',
  name: 'Full name',
  nameMissing: 'Add your full name.',
  draftNote: 'We drafted this from your profile information. Edit it in your own words.',
  saveBar: 'Unsaved changes to your profile',
  saved: 'Profile saved',
  educationEmptyTitle: 'Add where you’ve studied',
} as const;

/** The chips each role's design offers first, in its order (Mentor and Mentee Settings.dc.html). */
export const COMMON_LANGUAGES = {
  mentor: ['English', 'French', 'Yoruba', 'Swahili', 'Hausa', 'Igbo', 'Arabic', 'Portuguese'],
  mentee: ['English', 'French', 'Yoruba', 'Igbo', 'Hausa', 'Swahili', 'Arabic', 'Portuguese'],
} as const;

/** An "Add another …" catalog search: the button, its field and its states. */
export const ADD_ANOTHER_COPY = {
  add: 'Add',
  cancel: 'Cancel',
  searching: 'Searching…',
  addLanguage: 'Add another language',
  addLanguagePlaceholder: 'For example, Twi',
  languageSearchFailed: 'We couldn’t search languages. Try again.',
  commonLanguagesLoading: 'Loading languages…',
  commonLanguagesFailed: 'We couldn’t load the language list.',
  retry: 'Try again',
  noLanguageMatch: (q: string) => `No languages match “${q}”.`,
  addCountry: 'Add another country',
  noCountryMatch: (q: string) => `No countries match “${q}”.`,
} as const;
