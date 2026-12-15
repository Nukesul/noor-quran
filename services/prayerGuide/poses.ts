/**
 * Faceless figures for the prayer guide, drawn from joint points in a
 * 100 × 120 box, side view, facing the qibla on the left. Men's positions
 * in the Hanafi school. Lines are limbs; the head is a plain circle.
 */

export type Pose =
  'stand' | 'takbir' | 'fold' | 'ruku' | 'qawma' | 'sajda' | 'sit' | 'salamRight' | 'salamLeft';

type P = [number, number];

export interface Figure {
  head: P;
  torso: P[];
  legs: P[];
  /** The near arm, drawn over the body in a lighter tone so it reads. */
  arm: P[];
  /** For the greeting: which way the head turns (an arrow over the head). */
  turn?: 'right' | 'left';
}

export const GROUND = 112;
export const HEAD_R = 9;
export const WIDTH = { torso: 20, legs: 12, arm: 8 } as const;

const upright = (arm: P[]): Figure => ({
  head: [50, 14],
  torso: [
    [50, 30],
    [50, 62],
  ],
  legs: [
    [50, 64],
    [50, 88],
    [50, 108],
    [40, 109],
  ],
  arm,
});

const sitting = (): Figure => ({
  head: [64, 46],
  torso: [
    [63, 62],
    [66, 94],
  ],
  // Thigh forward to the knee, shin back along the mat, sitting on the left foot.
  legs: [
    [66, 98],
    [38, 104],
    [72, 109],
    [80, 109],
  ],
  // Hand resting on the thigh near the knee.
  arm: [
    [62, 66],
    [58, 86],
    [42, 98],
  ],
});

export const FIGURES: Record<Pose, Figure> = {
  stand: upright([
    [50, 34],
    [50, 52],
    [50, 70],
  ]),
  qawma: upright([
    [50, 34],
    [50, 52],
    [50, 70],
  ]),
  // Hands up, thumbs by the earlobes, palms to the qibla.
  takbir: upright([
    [50, 36],
    [38, 40],
    [38, 18],
  ]),
  // Right hand over the left, below the navel.
  fold: upright([
    [50, 36],
    [55, 52],
    [40, 62],
  ]),
  ruku: {
    head: [20, 58],
    // Back level, head in line with it.
    torso: [
      [32, 60],
      [62, 60],
    ],
    legs: [
      [62, 62],
      [62, 88],
      [62, 108],
      [52, 109],
    ],
    // Hands grasp the knees.
    arm: [
      [38, 62],
      [48, 74],
      [60, 86],
    ],
  },
  sajda: {
    head: [24, 101],
    // Hips above the head.
    torso: [
      [36, 96],
      [68, 80],
    ],
    // Knees down, toes bent toward the qibla.
    legs: [
      [70, 82],
      [68, 108],
      [88, 108],
      [92, 101],
    ],
    // Elbows off the mat, palms beside the face.
    arm: [
      [42, 94],
      [50, 102],
      [36, 109],
    ],
  },
  sit: sitting(),
  salamRight: { ...sitting(), turn: 'right' },
  salamLeft: { ...sitting(), turn: 'left' },
};
