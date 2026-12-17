import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrayerGlyph } from '../../components/PrayerGlyph';
import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { DAY_TIMES, dayTimes, momentStatus, nextPrayer } from '../../services/prayer/prayerTimes';
import { SERIF_FONT, spacing, useColors, useTheme } from '../../theme';
import { clock, countdown } from './format';

/** Red for the times no prayer is made. */
export const FORBIDDEN_RED = '#E0625C';

/** Text drawn straight on the sky: white, with a soft shadow to read on any colour. */
export const ON_SKY = {
  color: '#FFFFFF',
  textShadowColor: 'rgba(0,0,0,0.28)',
  textShadowRadius: 10,
  textShadowOffset: { width: 0, height: 1 },
} as const;

/**
 * A card's own fill: glass on the sky (with a thin edge, like Samsung's
 * weather cards), otherwise white by day and the surface by night.
 */
export function useRaised() {
  const { isDark, glass } = useTheme();
  const colors = useColors();
  if (glass) {
    return {
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
    };
  }
  return {
    backgroundColor: isDark ? colors.surface : '#FFFFFF',
    ...(isDark
      ? {}
      : {
          shadowColor: '#3A3A2A',
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 3,
        }),
  };
}

/**
 * The top of Home, written on the sky: where you are, the next prayer large,
 * its time and how long until it, and what time it is now.
 */
export function PrayerHero({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const state = usePrayerState();
  const now = useNow();
  const place = state?.place ?? null;

  if (!place || !state) {
    return (
      <View style={styles.hero}>
        <Text style={[styles.heroName, ON_SKY]}>{t('prayer.title')}</Text>
      </View>
    );
  }

  const next = nextPrayer(place, now, state.settings);
  const status = momentStatus(place, now, state.settings);

  return (
    <Pressable onPress={onOpen} accessibilityRole="button" style={styles.hero}>
      <View style={styles.placeRow}>
        <Feather name="map-pin" size={15} color="#FFFFFF" />
        <Text style={[styles.place, ON_SKY]} numberOfLines={1}>
          {place.name}
        </Text>
      </View>
      <Text style={[styles.kicker, ON_SKY]}>{t('prayer.next')}</Text>
      <Text
        style={[styles.heroName, ON_SKY]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {t(`prayer.${next.name}`)}
      </Text>
      <Text style={[styles.heroLine, ON_SKY]}>
        <Text style={styles.heroTime}>{clock(next.at)}</Text>
        {'  ·  '}
        {countdown(now, next.at, t)}
      </Text>
      {status.kind === 'forbidden' ? (
        <View style={[styles.chip, { backgroundColor: 'rgba(170,40,40,0.55)' }]}>
          <Feather name="slash" size={13} color="#FFFFFF" />
          <Text style={styles.chipText}>
            {t(`sky.forbidden.${status.window}`)} · {countdown(now, status.endsAt, t)}
          </Text>
        </View>
      ) : status.kind === 'prayer' ? (
        <View style={[styles.chip, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
          <Text style={styles.chipText}>
            {t('sky.timeOf', { name: t(`prayer.${status.prayer}`), end: clock(status.endsAt) })}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * The day's six times in one glass card, like an hourly forecast: name,
 * picture, time — the next one marked.
 */
export function DayTimesCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const raised = useRaised();
  const state = usePrayerState();
  const now = useNow();
  const place = state?.place ?? null;
  if (!place || !state) return <CityNeeded onOpen={onOpen} />;

  const times = dayTimes(place, now, state.settings);
  const next = nextPrayer(place, now, state.settings);
  const status = momentStatus(place, now, state.settings);

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, raised, pressed && styles.pressed]}
    >
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('prayer.title')}</Text>
        <Feather name="chevron-right" size={20} color={colors.textSecondary} />
      </View>
      <View style={styles.row}>
        {DAY_TIMES.map((name) => {
          const isNext = name === next.name;
          const isNow = status.kind === 'prayer' && status.prayer === name;
          const tint = isNext ? colors.accent : colors.textPrimary;
          return (
            <View
              key={name}
              style={[styles.cell, isNext && { backgroundColor: colors.accentSoft }]}
            >
              <Text
                style={[
                  styles.cellName,
                  { color: isNext ? colors.accent : colors.textSecondary },
                  isNow && { color: colors.textPrimary, fontWeight: '700' },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                maxFontSizeMultiplier={1.15}
              >
                {t(`prayer.${name}`)}
              </Text>
              <PrayerGlyph
                name={name}
                size={26}
                color={isNext ? colors.accent : colors.textPrimary}
              />
              <Text
                style={[styles.cellTime, { color: tint }, isNext && styles.bold]}
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15}
              >
                {clock(times[name])}
              </Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

/** Without a city: one tap to find it, or choose it by hand. */
function CityNeeded({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const raised = useRaised();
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
    <View style={[styles.card, raised]}>
      <Text style={[styles.lead, { color: colors.textPrimary }]}>
        {error ?? t('prayer.needCity')}
      </Text>
      <View style={styles.findRow}>
        <Pressable
          onPress={find}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.find,
            { backgroundColor: colors.accent },
            pressed && styles.pressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Feather name="map-pin" size={16} color={colors.onAccent} />
              <Text style={[styles.findText, { color: colors.onAccent }]}>
                {t('prayer.locate')}
              </Text>
            </>
          )}
        </Pressable>
        <Pressable onPress={onOpen} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.manual, { color: colors.accent }]}>{t('prayer.chooseCity')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  bold: { fontWeight: '700' },
  hero: { rowGap: 2 },
  placeRow: { flexDirection: 'row', alignItems: 'center', columnGap: 6, marginBottom: spacing.md },
  place: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  kicker: { fontSize: 15, opacity: 0.9 },
  heroName: { fontFamily: SERIF_FONT, fontSize: 52, lineHeight: 62 },
  heroLine: { fontSize: 18 },
  heroTime: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    marginTop: spacing.md,
  },
  chipText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  card: { borderRadius: 26, padding: 20, rowGap: spacing.md },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  row: { flexDirection: 'row', marginHorizontal: -8 },
  cell: {
    flex: 1,
    alignItems: 'center',
    rowGap: 8,
    paddingVertical: 10,
    paddingHorizontal: 1,
    borderRadius: 16,
  },
  cellName: { fontSize: 12 },
  cellTime: { fontSize: 15, fontVariant: ['tabular-nums'] },
  lead: { fontSize: 16, lineHeight: 23 },
  findRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.lg },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.lg,
    borderRadius: 23,
  },
  findText: { fontSize: 15, fontWeight: '700' },
  manual: { fontSize: 15, fontWeight: '600' },
});
