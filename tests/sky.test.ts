import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SkyPhase } from '../services/prayer/sky.ts';
import { lightColors, nightColors, sepiaColors } from '../theme/colors.ts';
import { skyColors } from '../theme/sky.ts';

const PHASES: SkyPhase[] = ['night', 'dawn', 'morning', 'noon', 'golden', 'sunset', 'dusk'];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

test('words are read on every sky, in every light', () => {
  for (const phase of PHASES) {
    for (const [ink, isDark] of [
      [lightColors.textPrimary, false],
      [sepiaColors.textPrimary, false],
      [nightColors.textPrimary, true],
    ] as const) {
      const sky = skyColors(phase, isDark);
      for (const ground of [sky.top, sky.mid, sky.low]) {
        assert.ok(contrast(ink, ground) >= 4.5, `${phase} ${ground}`);
        assert.ok(contrast(sky.quiet, ground) >= 4.5, `quiet ${phase} ${ground}`);
      }
    }
  }
});

test('the sun, the moon and the times not to pray are seen on every sky', () => {
  const weak: string[] = [];
  for (const phase of PHASES)
    for (const [danger, isDark] of [
      [lightColors.danger, false],
      [sepiaColors.danger, false],
      [nightColors.danger, true],
    ] as const) {
      const { top, mid, low, sun, moon } = skyColors(phase, isDark);
      const see = (name: string, color: string, ground: string, least: number) => {
        const got = contrast(color, ground);
        if (got < least) weak.push(`${phase} ${isDark} ${name} ${ground} ${got.toFixed(2)}`);
      };
      for (const ground of [mid, low]) {
        see('red line', danger, ground, 3);
        see(
          phase === 'night' || phase === 'dawn' || phase === 'dusk' ? 'moon' : 'sun',
          phase === 'night' || phase === 'dawn' || phase === 'dusk' ? moon : sun,
          ground,
          2,
        );
      }
      // The small mark beside the words "no prayer until…".
      for (const ground of [top, mid]) see('red mark', danger, ground, 3);
    }
  assert.deepEqual(weak, []);
});
