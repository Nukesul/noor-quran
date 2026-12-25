import Feather from '@expo/vector-icons/Feather';
import { createContext, Fragment, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { HalalSeal, SEAL } from '../features/halal/HalalSeal';
import { useTranslation, type TranslationKey } from '../locales';
import { TABS, type Tab } from '../navigation/screens';
import { spacing, type, useColors } from '../theme';
import { tick, useReduceMotion } from './motion';

const LABEL: Record<Tab, TranslationKey> = {
  today: 'tabs.today',
  quran: 'tabs.quran',
  dhikr: 'tabs.dhikr',
  learn: 'tabs.learn',
};

/**
 * True inside a tab root. The tab bar owns the bottom safe area there, so a
 * root screen pads only the top.
 */
export const TabRootContext = createContext(false);

export function useScreenEdges(): Edge[] {
  return useContext(TabRootContext) ? ['top'] : ['top', 'bottom'];
}

/**
 * Four sections, always one tap away, and between them one seal: "Is it
 * halal?" — an action, not a fifth section, so it is never "chosen". No line
 * above the bar: it is the page's own ground.
 */
export function TabBar({
  tab,
  onChange,
  onHalal,
  dots,
}: {
  tab: Tab;
  onChange: (tab: Tab) => void;
  onHalal: () => void;
  /** A small accent dot: something waits there (e.g. ayahs due for review). */
  dots?: Partial<Record<Tab, boolean>>;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  // As wide as the window, known before the bar has been laid out.
  const [width, setWidth] = useState(() => Dimensions.get('window').width);

  return (
    <View
      accessibilityRole="tablist"
      // The seal rises above the bar; beside it touches go to the page beneath.
      pointerEvents="box-none"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
    >
      <View style={[styles.ground, { backgroundColor: colors.background }]} />
      <Drop index={placeOf(tab)} width={width} color={colors.accentSoft} />
      {TABS.map((item) => {
        const active = item === tab;
        const color = active ? colors.accent : colors.textSecondary;
        return (
          <Fragment key={item}>
            {item === AFTER_SEAL && (
              <Pressable
                onPress={() => {
                  tick('tap');
                  onHalal();
                }}
                accessibilityRole="button"
                accessibilityLabel={`${t('halal.title')} ${t('halal.sub')}`}
                style={({ pressed }) => [styles.item, pressed && styles.sealPressed]}
              >
                <HalalSeal />
                <Text
                  style={[styles.label, styles.sealLabel, { color: colors.highlight }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {t('halal.title')}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                if (!active) tick('select');
                onChange(item);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t(LABEL[item])}
              style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
            >
              <Lift active={active}>
                <TabIcon tab={item} color={color} />
                {dots?.[item] && (
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: colors.accent, borderColor: colors.background },
                    ]}
                  />
                )}
              </Lift>
              <Text
                style={[styles.label, { color }, active && styles.labelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {t(LABEL[item])}
              </Text>
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}

const DROP_W = 60;
const DROP_H = 32;
/** How far the seal stands above the bar. */
const RISE = 13;
/** The seal takes the middle place, before this tab. */
const AFTER_SEAL: Tab = 'dhikr';
const PLACES = TABS.length + 1;

function placeOf(tab: Tab): number {
  const index = TABS.indexOf(tab);
  return index < TABS.indexOf(AFTER_SEAL) ? index : index + 1;
}

/**
 * The light behind the chosen icon flows to the next tab like a drop of
 * liquid: its leading edge leaps ahead, the trailing one follows, so it
 * stretches on the way and gathers itself again where it lands.
 */
function Drop({ index, width, color }: { index: number; width: number; color: string }) {
  const reduce = useReduceMotion();
  const slot = width / PLACES;
  const leftAt = (i: number) => i * slot + (slot - DROP_W) / 2;
  const left = useSharedValue(leftAt(index));
  const right = useSharedValue(leftAt(index) + DROP_W);
  const last = useRef(index);

  useEffect(() => {
    const toLeft = leftAt(index);
    const toRight = toLeft + DROP_W;
    if (reduce) {
      left.value = toLeft;
      right.value = toRight;
      return;
    }
    last.current = index;
    // A plain, short slide: no stretch, no bounce. The tab bar is furniture.
    const slide = { duration: 180, easing: Easing.out(Easing.cubic) };
    left.value = withTiming(toLeft, slide);
    right.value = withTiming(toRight, slide);
  }, [index, width]); // eslint-disable-line react-hooks/exhaustive-deps

  return <DropShape left={left} right={right} color={color} />;
}

function DropShape({
  left,
  right,
  color,
}: {
  left: SharedValue<number>;
  right: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    const w = Math.max(DROP_H, right.value - left.value);
    // Thinner while stretched, like a drop pulled long.
    const squeeze = Math.min(1, DROP_W / w);
    return {
      left: left.value,
      width: w,
      transform: [{ scaleY: 0.7 + 0.3 * squeeze }],
    };
  });
  return (
    <Reanimated.View
      pointerEvents="none"
      style={[styles.drop, { backgroundColor: color }, style]}
    />
  );
}

/** The chosen tab's icon jumps a little and settles, like a lamp being lit. */
function Lift({ active, children }: { active: boolean; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) {
      value.setValue(active ? 1 : 0);
      return;
    }
    // No jump: the chosen icon simply sits on its light.
    value.setValue(active ? 1 : 0);
  }, [active, reduce, value]);
  return (
    <Animated.View
      style={[
        styles.icon,
        {
          transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Feather icons, except the dhikr one: a small ring of beads, the tasbih it
 * opens, drawn so it matches Feather's weight.
 */
export function TabIcon({ tab, color }: { tab: Tab; color: string }) {
  if (tab === 'dhikr') return <BeadsIcon color={color} />;
  // Plain pictures that say what is there: the sun of today, an open book,
  // a pencil for study. (The dhikr icon is drawn as a string of beads.)
  const name = tab === 'today' ? 'sun' : tab === 'quran' ? 'book-open' : 'edit-3';
  return <Feather name={name} size={22} color={color} />;
}

/**
 * A string of prayer beads: a loop of beads closed by a larger one with a
 * tassel under it. A ring of dots alone read as a loading spinner.
 */
const BEADS = 7;

function BeadsIcon({ color }: { color: string }) {
  const cx = 11;
  const cy = 8.6;
  const r = 6.8;
  // Seven beads with air between them: ten at this size ran together into a
  // ring and the icon read as a light bulb.
  const beads = Array.from({ length: BEADS }, (_, index) => {
    // From the lower left round the top to the lower right, leaving the gap
    // at the bottom where the string runs down to the big bead.
    const angle = ((150 + (240 * index) / (BEADS - 1)) * Math.PI) / 180;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });
  const first = beads[0];
  const last = beads[BEADS - 1];
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path
        d={`M${first.x} ${first.y} L${cx} 14.6 L${last.x} ${last.y}`}
        stroke={color}
        strokeWidth={1.3}
        fill="none"
        strokeLinejoin="round"
      />
      {beads.map((bead, index) => (
        <Circle key={index} cx={bead.x} cy={bead.y} r={1.7} fill={color} />
      ))}
      <Circle cx={cx} cy={16} r={2.2} fill={color} />
      <Path d={`M${cx} 17.6 L${cx - 2} 22 L${cx + 2} 22 Z`} fill={color} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  // Behind the icon. Everything stands on the labels' line, so the icon's top is
  // the seal's height less its own, whatever the size of the text.
  drop: {
    position: 'absolute',
    top: SEAL + 1 - DROP_H - 2,
    height: DROP_H,
    borderRadius: DROP_H / 2,
  },
  bar: { flexDirection: 'row', alignItems: 'flex-end', marginTop: -RISE },
  ground: { position: 'absolute', left: 0, right: 0, top: RISE, bottom: 0 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', minHeight: 50 },
  icon: { height: DROP_H, justifyContent: 'center', marginBottom: 2 },
  sealPressed: { transform: [{ scale: 0.94 }] },
  sealLabel: { fontWeight: '700', marginTop: 1 },
  label: { ...type.caption, fontWeight: '400' },
  labelActive: { fontWeight: '600' },
  dot: {
    position: 'absolute',
    right: -5,
    top: 3,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
  },
});
