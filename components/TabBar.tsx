import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { createContext, useContext } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { useTranslation, type TranslationKey } from '../locales';
import { TABS, type Tab } from '../navigation/screens';
import { spacing, useColors } from '../theme';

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

/** Four sections, always one tap away. Flat: a hairline, icons, the accent on the open one. */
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
          borderTopColor: colors.divider,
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
              if (!active) void Haptics.selectionAsync().catch(() => undefined);
              onChange(item);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t(LABEL[item])}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
          >
            <View>
              <TabIcon tab={item} color={color} />
              {dots?.[item] && (
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: colors.accent, borderColor: colors.background },
                  ]}
                />
              )}
            </View>
            <Text style={[styles.label, { color }, active && styles.labelActive]}>
              {t(LABEL[item])}
            </Text>
          </Pressable>
        );
      })}
    </View>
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
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', rowGap: 3, minHeight: 48 },
  label: { fontSize: 11, lineHeight: 14, letterSpacing: 0.1 },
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
