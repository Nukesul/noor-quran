import type { TranslationKey } from '../locales';

/** How a Quran translation is named in the interface: by its language. */
export const TRANSLATION_LABEL_KEY: Readonly<Record<string, TranslationKey>> = {
  ru: 'settings.translationRussian',
  en: 'settings.translationEnglish',
  ky: 'settings.translationKyrgyz',
};
