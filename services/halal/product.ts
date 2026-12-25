/**
 * What a product is made of, by its barcode, from Open Food Facts — an open base
 * filled in by volunteers (ODbL). Only the digits of the barcode are sent. It
 * may be old or wrong, so the screen asks to compare it with the package.
 *
 * `read` is pure, so tests can load it directly.
 */
import type { Known } from './check';

/** The languages the list of words can read. */
const READ = ['ru', 'ky', 'en', 'ja'] as const;
const FIELDS = [
  'product_name',
  ...READ.map((language) => `product_name_${language}`),
  'brands',
  'lang',
  'ingredients_lc',
  'ingredients_text',
  ...READ.map((language) => `ingredients_text_${language}`),
  'ingredients_tags',
  'labels_tags',
  'categories_tags',
].join(',');
const TIMEOUT_MS = 12_000;
/** The base asks every app to name itself. */
const HEADERS = { 'User-Agent': 'QuranApp - Mobile - Version 1.0' };

export interface Product {
  name: string;
  brand: string;
  /** Empty when nobody has written them down, and the base knows enough without them. */
  ingredients: string;
  known: Known;
}

export type ProductAnswer =
  | { kind: 'found'; product: Product }
  /** The product is known, but nobody has written its ingredients down. */
  | { kind: 'noIngredients'; name: string }
  | { kind: 'unknown' }
  | { kind: 'offline' };

type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const tags = (value: unknown) =>
  Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === 'string') : [];

/** What the base wrote about a product, turned into words the list can read. */
export function read(row: Row, language: string): ProductAnswer {
  const name = text(row[`product_name_${language}`]) || text(row.product_name);
  const labels = tags(row.labels_tags);
  const categories = tags(row.categories_tags);
  const known: Known = {
    complete: true,
    marked: labels.some((tag) => /^\w+:halal/.test(tag)),
    vegan: labels.includes('en:vegan'),
    alcoholic:
      categories.includes('en:alcoholic-beverages') &&
      !categories.includes('en:non-alcoholic-beverages'),
  };

  // Every language the list can read: what one leaves out another may name.
  const own = text(row.ingredients_lc) || text(row.lang);
  const texts = [
    ...(READ.some((item) => item === own) ? [text(row.ingredients_text)] : []),
    ...READ.map((item) => text(row[`ingredients_text_${item}`])),
  ];
  let ingredients = [...new Set(texts)].filter(Boolean).join('\n');
  if (!ingredients) {
    // Written in French or Thai: the base knows most ingredients by an English name.
    const named = tags(row.ingredients_tags);
    ingredients = named
      .filter((tag) => tag.startsWith('en:'))
      .map((tag) => tag.slice(3).replace(/-/g, ' '))
      .join(', ');
    known.foreign =
      !!text(row.ingredients_text) && (!ingredients || named.some((tag) => !tag.startsWith('en:')));
    if (!ingredients) ingredients = text(row.ingredients_text);
  }
  if (!ingredients && !known.marked && !known.alcoholic) return { kind: 'noIngredients', name };
  return { kind: 'found', product: { name, brand: text(row.brands), ingredients, known } };
}

export async function productByBarcode(code: string, language: string): Promise<ProductAnswer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`,
      { signal: controller.signal, headers: HEADERS },
    );
    if (response.status === 404) return { kind: 'unknown' };
    if (!response.ok) return { kind: 'offline' };
    const { product } = (await response.json()) as { product?: Row };
    return product ? read(product, language) : { kind: 'unknown' };
  } catch {
    return { kind: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
