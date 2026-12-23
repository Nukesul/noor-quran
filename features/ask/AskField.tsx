import Feather from '@expo/vector-icons/Feather';
import { useEffect, type RefObject } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { Tap, useReduceMotion } from '../../components/motion';
import { useTranslation } from '../../locales';
import { PRAYERS } from '../../services/prayer/prayerTimes';
import { prayerColors, useTheme } from '../../theme';

export const FIELD = 56;
const WHEEL = 460;

/** Five wedges of the five prayers' colours on half a wheel; the other half is empty. */
function wedge(index: number): string {
  const c = WHEEL / 2;
  const from = (index * Math.PI) / 5;
  const to = ((index + 1) * Math.PI) / 5;
  const at = (a: number) => `${c + c * Math.cos(a)} ${c + c * Math.sin(a)}`;
  return `M${c} ${c}L${at(from)}A${c} ${c} 0 0 1 ${at(to)}Z`;
}

/**
 * The one field. While the books are being searched, the colours of the five
 * prayers run round its edge: a wheel turns under it, and only its rim shows.
 * Nothing is redrawn — one picture turns — and it stops with the answer.
 */
export function AskField({
  value,
  onChange,
  onSend,
  onFocus,
  busy,
  input,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onFocus?: () => void;
  busy: boolean;
  input: RefObject<TextInput | null>;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const tint = prayerColors(isDark);
  const reduce = useReduceMotion();
  const turn = useSharedValue(0);
  const lit = useSharedValue(0);
  const ready = value.trim().length > 0;
  const grow = useSharedValue(0);

  useEffect(() => {
    lit.value = withTiming(busy ? 1 : 0, { duration: busy ? 180 : 420 });
    if (!busy || reduce) return;
    turn.value = 0;
    turn.value = withRepeat(withTiming(360, { duration: 1500, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [busy, reduce, lit, turn]);
  useEffect(() => {
    grow.value = withTiming(ready ? 1 : 0, { duration: 180, easing: Easing.out(Easing.cubic) });
  }, [ready, grow]);

  const wheel = useAnimatedStyle(() => ({
    opacity: lit.value,
    transform: [{ rotate: `${turn.value}deg` }],
  }));
  const glow = useAnimatedStyle(() => ({ opacity: lit.value }));
  const arrow = useAnimatedStyle(() => ({
    opacity: grow.value,
    transform: [{ scale: 0.6 + 0.4 * grow.value }],
  }));

  return (
    <View>
      {/* The soft light under the field: painted once, only its strength changes. */}
      <Reanimated.View pointerEvents="none" style={[styles.glow, glow]}>
        <Svg width="100%" height="100%" viewBox="0 0 400 170" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="askGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={tint.asr} stopOpacity={isDark ? 0.34 : 0.5} />
              <Stop offset="0.55" stopColor={tint.fajr} stopOpacity={isDark ? 0.14 : 0.2} />
              <Stop offset="1" stopColor={tint.fajr} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={200} cy={85} rx={200} ry={85} fill="url(#askGlow)" />
        </Svg>
      </Reanimated.View>
      <View style={[styles.field, { backgroundColor: colors.raised }]}>
        <Reanimated.View
          pointerEvents="none"
          style={[styles.wheel, wheel]}
          renderToHardwareTextureAndroid
        >
          <Svg width={WHEEL} height={WHEEL}>
            {PRAYERS.map((name, index) => (
              <Path key={name} d={wedge(index)} fill={tint[name]} />
            ))}
          </Svg>
        </Reanimated.View>
        <View style={[styles.inside, { backgroundColor: colors.raised }]}>
          <Feather name="search" size={20} color={colors.accent} />
          <TextInput
            ref={input}
            value={value}
            onChangeText={onChange}
            onSubmitEditing={onSend}
            onFocus={onFocus}
            placeholder={t('home.ask')}
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel={t('home.ask')}
            autoCorrect={false}
            returnKeyType="search"
            maxFontSizeMultiplier={1.3}
            style={[styles.input, { color: colors.textPrimary }]}
          />
          <Reanimated.View style={arrow}>
            <Tap
              onPress={onSend}
              disabled={!ready}
              accessibilityRole="button"
              accessibilityLabel={t('ask.send')}
              radius={22}
              style={[styles.send, { backgroundColor: colors.accent }]}
            >
              <Feather name="arrow-up" size={22} color={colors.onAccent} />
            </Tap>
          </Reanimated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: -22, right: -22, top: -57, height: 170 },
  field: { height: FIELD, borderRadius: FIELD / 2, overflow: 'hidden' },
  wheel: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: WHEEL,
    height: WHEEL,
    marginLeft: -WHEEL / 2,
    marginTop: -WHEEL / 2,
  },
  inside: {
    position: 'absolute',
    left: 2.5,
    right: 2.5,
    top: 2.5,
    bottom: 2.5,
    borderRadius: FIELD / 2 - 2.5,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    paddingLeft: 16,
    paddingRight: 4,
  },
  // No browser focus frame on the web build; the field's own fill shows it.
  input: { flex: 1, fontSize: 17, paddingVertical: 0, outlineStyle: 'solid', outlineWidth: 0 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
