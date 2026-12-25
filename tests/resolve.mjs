// Lets node load the app's own modules in tests: imports without extensions,
// and the bundled Quran, which the app reads with require().
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, resolve as join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const QURAN = `
import { readFileSync } from 'node:fs';
const read = new Map();
export const BUNDLED_QURAN_TEXT = true;
export function bundledSurahText(number) {
  if (!read.has(number)) {
    const file = new URL('./s/' + number + '.json', import.meta.url);
    read.set(number, JSON.parse(readFileSync(file, 'utf8')));
  }
  return read.get(number);
}`;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
      const base = join(dirname(fileURLToPath(context.parentURL)), specifier);
      for (const path of [`${base}.ts`, join(base, 'index.ts')])
        if (existsSync(path)) return next(pathToFileURL(path).href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith('/data/quran/index.ts'))
      return { format: 'module', shortCircuit: true, source: QURAN };
    return next(url, context);
  },
});
