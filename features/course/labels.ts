import type { AppLanguage } from '../../locales/types';
import { LETTERS, MARKS, RULES, type Lesson } from '../../services/course/content';
import type { Target } from '../../services/course/engine';

export function letterInfo(char: string) {
  return LETTERS.find((letter) => letter.char === char);
}

/** "ب Ба", "Фатха", "Гунна" — what an exercise is about. */
export function targetName(target: Target, lang: AppLanguage): string {
  if (target.type === 'letter') return letterInfo(target.id)?.name[lang] ?? target.id;
  if (target.type === 'mark')
    return MARKS.find((mark) => mark.id === target.id)?.name[lang] ?? target.id;
  return RULES.find((rule) => rule.id === target.id)?.name[lang] ?? target.id;
}

export function targetFromKey(key: string): Target | null {
  const [type, id] = key.split(/:(.*)/s);
  if (type === 'letter' || type === 'mark' || type === 'rule') return { type, id };
  return null;
}

/** A lesson's title in the course map. */
export function lessonTitle(
  lesson: Lesson,
  lang: AppLanguage,
  surahName: (n: number) => string,
): string {
  switch (lesson.kind) {
    case 'letters':
      return lesson.letters.join('  ');
    case 'mark':
      return targetName({ type: 'mark', id: lesson.mark }, lang);
    case 'rule':
      return lesson.rules.map((rule) => targetName({ type: 'rule', id: rule }, lang)).join(' · ');
    case 'read':
      return `${surahName(lesson.surah)} ${lesson.from}–${lesson.to}`;
  }
}

export function ruleColor(rule: string): string {
  return RULES.find((item) => item.id === rule)?.color ?? '#8A8A8A';
}
