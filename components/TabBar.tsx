import Feather from '@expo/vector-icons/Feather';
import { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { useTranslation, type TranslationKey } from '../locales';
import { TABS, type Tab } from '../navigation/screens';
import { spacing, type, useColors } from '../theme';
import { NATIVE, tick, useReduceMotion } from './motion';

const LABEL: Record<Tab, TranslationKey> = {
  quran: 'tabs.quran',
  dhikr: 'tabs.dhikr',
  hadith: 'tabs.hadith',
  hifz: 'tabs.hifz',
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
 * Four sections, always one tap away. No line above it: the bar is the page's
 * own ground. The chosen icon lifts and settles as it lights up.
 */
export function TabBar({
  tab,
  onChange,
  dots,
}: {
  tab: Tab;
  onChange: (tab: Tab) => void;
  /** A small accent dot: something waits there (e.g. ayahs due for review). */
  dots?: Partial<Record<Tab, boolean>>;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.background,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {TABS.map((item) => {
        const active = item === tab;
        const color = active ? colors.accent : colors.textSecondary;
        return (
          <Pressable
            key={item}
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
            <Text style={[styles.label, { color }, active && styles.labelActive]}>
              {t(LABEL[item])}
            </Text>
          </Pressable>
        );
      })}
    </View>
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
    Animated.spring(value, {
      toValue: active ? 1 : 0,
      useNativeDriver: NATIVE,
      speed: 14,
      bounciness: active ? 12 : 0,
    }).start();
  }, [active, reduce, value]);
  return (
    <Animated.View
      style={{
        transform: [
          { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) },
          { scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Feather icons, except the dhikr one: a small ring of beads, the tasbih it
 * opens, drawn so it matches Feather's weight.
 */
function TabIcon({ tab, color }: { tab: Tab; color: string }) {
  if (tab === 'dhikr') return <BeadsIcon color={color} />;
  const name = tab === 'quran' ? 'book-open' : tab === 'hadith' ? 'feather' : 'layers';
  return <Feather name={name} size={22} color={color} />;
}

const BEADS = 9;

function BeadsIcon({ color }: { color: string }) {
  return (
    <View style={styles.beads}>
      {Array.from({ length: BEADS }, (_, index) => {
        // A gap at the bottom where the tassel would hang.
        const angle = Math.PI * 1.5 + (Math.PI * 2 * (index + 1)) / (BEADS + 1);
        return (
          <View
            key={index}
            style={[
              styles.bead,
              {
                backgroundColor: color,
                left: 11 + 8.5 * Math.cos(angle) - 2,
                top: 11 - 8.5 * Math.sin(angle) - 2,
              },
            ]}
          />
        );
      })}
      <View style={[styles.tassel, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', rowGap: 3, minHeight: 48 },
  label: { ...type.caption, fontWeight: '400' },
  labelActive: { fontWeight: '600' },
  dot: {
    position: 'absolute',
    right: -5,
    top: -2,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
  },
  beads: { width: 22, height: 22 },
  bead: { position: 'absolute', width: 4, height: 4, borderRadius: 2 },
  tassel: { position: 'absolute', left: 10.25, top: 18, width: 1.5, height: 4, borderRadius: 1 },
});
