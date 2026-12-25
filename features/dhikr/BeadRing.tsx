import { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { ROUND } from '../../services/dhikr/tasbihLogic';
import { useColors } from '../../theme';

interface BeadRingProps {
  /** Today's count; the ring shows where it stands in the current round. */
  count: number;
  size: number;
  reduceMotion?: boolean;
}

/**
 * Thirty-three beads on a thread. Beads already passed in this round are
 * filled; the one just moved swells for a moment.
 *
 * The one place the app allows a little depth: each bead has a soft highlight,
 * so it reads as a bead rather than a dot. Everything else stays flat.
 */
export const BeadRing = memo(function BeadRing({ count, size, reduceMotion }: BeadRingProps) {
  const colors = useColors();
  const inRound = count === 0 ? 0 : ((count - 1) % ROUND) + 1;
  const radius = size / 2 - 12;
  const bead = Math.min(14, ((2 * Math.PI * radius) / ROUND) * 0.6);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (count === 0 || reduceMotion) return;
    pulse.setValue(1.45);
    Animated.spring(pulse, {
      toValue: 1,
      friction: 5,
      tension: 140,
      useNativeDriver: true,
    }).start();
  }, [count, pulse, reduceMotion]);

  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <View
        style={[
          styles.thread,
          {
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            left: size / 2 - radius,
            top: size / 2 - radius,
            borderColor: colors.divider,
          },
        ]}
      />
      {Array.from({ length: ROUND }, (_, index) => {
        // Starts at the top and runs clockwise, like the hand moving beads.
        const angle = -Math.PI / 2 + (2 * Math.PI * index) / ROUND;
        const filled = index < inRound;
        const current = index === inRound - 1;
        const x = size / 2 + radius * Math.cos(angle) - bead / 2;
        const y = size / 2 + radius * Math.sin(angle) - bead / 2;
        const Bead = current ? Animated.View : View;
        return (
          <Bead
            key={index}
            style={[
              styles.bead,
              {
                width: bead,
                height: bead,
                borderRadius: bead / 2,
                left: x,
                top: y,
                backgroundColor: filled ? colors.accent : colors.accentSoft,
                borderColor: filled ? colors.accent : colors.accentSoft,
              },
              current && { transform: [{ scale: pulse }] },
            ]}
          >
            <View
              style={[
                styles.shine,
                {
                  width: bead * 0.34,
                  height: bead * 0.34,
                  borderRadius: bead,
                  left: bead * 0.2,
                  top: bead * 0.16,
                  opacity: filled ? 0.35 : 0.6,
                  backgroundColor: filled ? colors.onAccent : colors.background,
                },
              ]}
            />
          </Bead>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  thread: { position: 'absolute', borderWidth: StyleSheet.hairlineWidth },
  bead: { position: 'absolute', borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  shine: { position: 'absolute' },
});
