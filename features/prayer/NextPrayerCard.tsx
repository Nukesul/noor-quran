import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { RollText, Rise, Tap } from '../../components/motion';
import { PrayerGlyph } from '../../components/PrayerGlyph';
import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { DAY_TIMES, dayTimes, momentStatus, nextPrayer } from '../../services/prayer/prayerTimes';
import { screenPadding, spacing, tabular, type, useColors } from '../../theme';
import { clock, countdown } from './format';

/** Red for the times no prayer is made, on the sky. */
export const FORBIDDEN_RED = '#FF8F80';

/** "Now" on the sky: the moon's gold, bright enough on day blue and night indigo alike. */
export const SKY_GOLD = '#F8CF73';

/** Text drawn straight on the sky: white, with a soft shadow to read on any colour. */
export const ON_SKY = {
  color: '#FFFFFF',
  textShadowColor: 'rgba(0,10,40,0.35)',
  textShadowRadius: 8,
  textShadowOffset: { width: 0, height: 1 },
} as const;

// 0.9, not lower: with the day colours this keeps quiet words at 4.5:1 or more.
const SOFT = 'rgba(255,255,255,0.9)';
const SKY_LIGHT = 'rgba(255,255,255,0.35)';

/**
 * A fill for the few things that still sit on something (an input field, a
 * banner): the page's own quiet surface, no frame.
 */
export function useRaised() {
  const colors = useColors();
  return { backgroundColor: colors.surface };
}

/**
 * The top of Home, written on the sky and nothing around it: where you are,
 * the next prayer large, its time and how long until it. The whole of it is
 * one button to the prayer screen.
 */
export function SkyHero({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const state = usePrayerState();
  const now = useNow();
  const place = state?.place ?? null;

  if (!place || !state) {
    return (
      <View style={styles.hero}>
        <Text style={[type.hero, ON_SKY]} numberOfLines={1} adjustsFontSizeToFit>
          {t('prayer.title')}
        </Text>
        <CityNeeded onOpen={onOpen} />
      </View>
    );
  }

  const next = nextPrayer(place, now, state.settings);
  const status = momentStatus(place, now, state.settings);

  return (
    <Tap
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${t('prayer.next')}: ${t(`prayer.${next.name}`)}, ${clock(next.at)}`}
      glow={SKY_LIGHT}
      sink={0.985}
      radius={24}
      style={styles.hero}
    >
      <Rise index={0}>
        <View style={styles.placeRow}>
          <Feather name="map-pin" size={15} color={SOFT} />
          <Text style={[type.small, ON_SKY, styles.soft]} numberOfLines={1}>
            {place.name} · {t('prayer.next')}
          </Text>
        </View>
      </Rise>
      <Rise index={1}>
        <Text
          style={[type.hero, ON_SKY]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          maxFontSizeMultiplier={1.25}
        >
          {t(`prayer.${next.name}`)}
        </Text>
      </Rise>
      <Rise index={2} style={styles.lineRow}>
        <Text style={[styles.heroTime, ON_SKY, tabular]}>{clock(next.at)}</Text>
        <Text style={[styles.heroLine, ON_SKY, styles.soft]}> · </Text>
        <RollText
          value={countdown(now, next.at, t)}
          style={[styles.heroLine, ON_SKY, styles.soft, styles.shrink]}
          numberOfLines={1}
        />
        <Feather name="chevron-right" size={20} color={SOFT} style={styles.chevron} />
      </Rise>
      {status.kind === 'forbidden' && (
        <Rise index={3} style={styles.forbidden}>
          <View style={[styles.dash, { backgroundColor: FORBIDDEN_RED }]} />
          <Text style={[type.small, ON_SKY]}>
            {t(`sky.forbidden.${status.window}`)} · {countdown(now, status.endsAt, t)}
          </Text>
        </Rise>
      )}
    </Tap>
  );
}

/**
 * The day's six times written on the sky under the big name, like a
 * timetable on a clear night: no box, no lines. The prayer whose time it is
 * now is in the moon's gold with a dot; sunrise, not a prayer, is quieter.
 */
export function SkyTimes({
  onOpen,
  onLayoutBottom,
}: {
  onOpen: () => void;
  /** Where the list ends (from the top of the scroll), so the hills can stand under it. */
  onLayoutBottom?: (y: number) => void;
}) {
  const { t } = useTranslation();
  const state = usePrayerState();
  const now = useNow();
  const place = state?.place ?? null;
  if (!place || !state) return null;

  const times = dayTimes(place, now, state.settings);
  const status = momentStatus(place, now, state.settings);

  return (
    <Tap
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={t('prayer.title')}
      glow={SKY_LIGHT}
      sink={0.99}
      radius={20}
      style={styles.times}
      onLayout={(event) => {
        const { y, height } = event.nativeEvent.layout;
        onLayoutBottom?.(y + height);
      }}
    >
      {DAY_TIMES.map((name, index) => {
        const current = status.kind === 'prayer' && status.prayer === name;
        const quiet = name === 'sunrise';
        // "Now" is said in words and a gold dot; the text stays white, because
        // gold text on the day sky is too faint to read (about 3:1).
        const color = quiet ? SOFT : '#FFFFFF';
        return (
          <Rise key={name} index={3 + index} style={styles.timeRow}>
            <View style={[styles.dot, current && { backgroundColor: SKY_GOLD }]} />
            <PrayerGlyph name={name} size={24} color={color} />
            <Text
              style={[type.body, ON_SKY, styles.timeName, { color }, current && styles.strong]}
              numberOfLines={1}
            >
              {t(`prayer.${name}`)}
              {current ? ` · ${t('prayer.nowShort')}` : ''}
            </Text>
            <Text style={[type.body, ON_SKY, tabular, { color }, current && styles.strong]}>
              {clock(times[name])}
            </Text>
          </Rise>
        );
      })}
    </Tap>
  );
}

/** Without a city: one tap to find it, or choose it by hand — on the sky, in white. */
function CityNeeded({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const find = async () => {
    setBusy(true);
    setError(null);
    const result = await locate();
    setBusy(false);
    if ('place' in result) {
      updatePrayerState((value) => ({ ...value, place: result.place }));
      reschedule();
    } else setError(result.error === 'denied' ? t('prayer.denied') : t('prayer.unavailable'));
  };

  return (
    <View style={styles.city}>
      <Text style={[type.body, ON_SKY]}>{error ?? t('prayer.needCity')}</Text>
      <View style={styles.findRow}>
        <Tap
          onPress={find}
          accessibilityRole="button"
          glow="rgba(255,255,255,0.5)"
          radius={26}
          style={[styles.find, { backgroundColor: colors.accent }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Feather name="map-pin" size={18} color={colors.onAccent} />
              <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>
                {t('prayer.locate')}
              </Text>
            </>
          )}
        </Tap>
        <Tap onPress={onOpen} accessibilityRole="button" glow={SKY_LIGHT} radius={20} hitSlop={8}>
          <Text style={[type.body, ON_SKY, styles.strong]}>{t('prayer.chooseCity')}</Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: screenPadding, paddingVertical: spacing.sm, rowGap: 2 },
  placeRow: { flexDirection: 'row', alignItems: 'center', columnGap: 6, marginBottom: spacing.xs },
  soft: { color: SOFT },
  lineRow: { flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  heroTime: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  heroLine: { fontSize: 20, lineHeight: 26 },
  chevron: { marginLeft: 4 },
  forbidden: { flexDirection: 'row', alignItems: 'center', columnGap: 8, marginTop: spacing.sm },
  dash: { width: 14, height: 4, borderRadius: 2 },
  times: { marginHorizontal: screenPadding - 8, paddingHorizontal: 8, paddingVertical: 4 },
  timeRow: { flexDirection: 'row', alignItems: 'center', columnGap: 12, minHeight: 46 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  timeName: { flex: 1 },
  strong: { fontWeight: '600' },
  city: { rowGap: spacing.md, marginTop: spacing.md },
  findRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.lg },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: 26,
  },
});
