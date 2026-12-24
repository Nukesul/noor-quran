/**
 * A product's ingredients by its barcode, from Open Food Facts — an open base
 * filled in by volunteers (ODbL). Only the digits of the barcode are sent. It
 * may be old or wrong, so the screen asks to compare it with the package.
 */
const FIELDS =
  'product_name,ingredients_text,ingredients_text_ru,ingredients_text_en,ingredients_text_ja';
const TIMEOUT_MS = 12_000;
/** The base asks every app to name itself. */
const HEADERS = { 'User-Agent': 'QuranApp - Mobile - Version 1.0' };

export type ProductAnswer =
  | { kind: 'found'; name: string; ingredients: string }
  /** The product is known, but nobody has written its ingredients down. */
  | { kind: 'noIngredients'; name: string }
  | { kind: 'unknown' }
  | { kind: 'offline' };

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function productByBarcode(code: string): Promise<ProductAnswer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`,
      { signal: controller.signal, headers: HEADERS },
    );
    if (response.status === 404) return { kind: 'unknown' };
    if (!response.ok) return { kind: 'offline' };
    const { product } = (await response.json()) as { product?: Record<string, unknown> };
    if (!product) return { kind: 'unknown' };
    const name = text(product.product_name);
    // Every language it is written in: what one leaves out another may name.
    const ingredients = [
      ...new Set(
        FIELDS.split(',')
          .slice(1)
          .map((field) => text(product[field])),
      ),
    ].filter(Boolean);
    return ingredients.length > 0
      ? { kind: 'found', name, ingredients: ingredients.join('\n') }
      : { kind: 'noIngredients', name };
  } catch {
    return { kind: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
