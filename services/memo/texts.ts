import AsyncStorage from '@react-native-async-storage/async-storage';

/** A text the person added to memorize: a dua, a hadith, anything. */
export interface MemoText {
  id: string;
  title: string;
  /** The text to learn. Usually Arabic; any language works. */
  text: string;
  /** Meaning or translation, shown under it. Optional. */
  translation: string;
  /** Where it is from, e.g. "Сахих аль-Бухари, 1". Optional. */
  source: string;
  createdAt: number;
}

/** What a new text starts as, e.g. prefilled from a hadith. */
export type MemoTextDraft = Omit<MemoText, 'id' | 'createdAt'>;

const STORAGE_KEY = 'noorquran.memo.texts.v1';

function isMemoText(value: unknown): value is MemoText {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<MemoText>;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.text === 'string' &&
    typeof item.createdAt === 'number'
  );
}

export async function loadMemoTexts(): Promise<MemoText[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isMemoText).map((item) => ({
      ...item,
      translation: item.translation ?? '',
      source: item.source ?? '',
    }));
  } catch {
    return [];
  }
}

export async function saveMemoTexts(items: readonly MemoText[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Losing a save is better than a crash; the text is still on screen.
  }
}

/** Progress key for a text, alongside "113:1"-style ayah keys. */
export function textProgressId(id: string): string {
  return `text:${id}`;
}
