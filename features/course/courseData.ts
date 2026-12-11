import raw from '../../data/course/ayahs.json';
import type { CourseAyah, CourseData } from '../../services/course/engine';

/** The course ayahs, built by scripts/course/build.ts from the Tanzil 2017 text. */
export const COURSE_DATA = raw as unknown as CourseData;

const byKey = new Map(COURSE_DATA.ayahs.map((ayah) => [`${ayah.surah}:${ayah.ayah}`, ayah]));

export function courseAyah(surah: number, ayah: number): CourseAyah | undefined {
  return byKey.get(`${surah}:${ayah}`);
}
