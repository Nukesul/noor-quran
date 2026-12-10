/** What the supplication and text lists open: an id to study, with what the list shows. */
export interface ChainItem {
  /** Progress key. */
  id: string;
  title: string;
  subtitle?: string;
  text: string;
  translation?: string;
  /**
   * Natural units of the text, e.g. ayahs with their translations. When
   * given, parts never cross them and each part shows only its own meaning.
   */
  segments?: { text: string; translation: string }[];
}
