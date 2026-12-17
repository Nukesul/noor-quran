import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrayerGlyph } from '../../components/PrayerGlyph';
import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import {
  DAY_TIMES,
  dayTimes,
  momentStatus,
  nextPrayer,
  prayerWindows,
} from '../../services/prayer/prayerTimes';
import { SERIF_FONT, spacing, useColors, useTheme } from '../../theme';
import { clock, countdown } from './format';

/** Red for the times no prayer is made: readable on light and dark cards. */
export const FORBIDDEN_RED = '#C0504D';

/** A card that sits a little above the page: white by day, the surface by night. */
export function useRaised() {
  const { isDark } = useTheme();
  const colors = useColors();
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
 * The next prayer, said plainly: its name large, its time and how long until
 * it, and — on Home — the whole day's six times in one row with the next one
 * marked. The prayer screen shows the current prayer's progress instead.
 * Without a city it asks for one, with one tap.
 */
export function NextPrayerCard({
  onOpen,
  variant = 'home',
}: {
  onOpen?: () => void;
  /** Home shows the day's times; the prayer screen shows the current prayer's progress. */
  variant?: 'home' | 'screen';
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const raised = useRaised();
  const state = usePrayerState();
  const now = useNow();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const place = state?.place ?? null;

  if (!place || !state) {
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
        <Text style={[styles.kicker, { color: colors.textSecondary }]}>{t('prayer.title')}</Text>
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
          {onOpen && (
            <Pressable onPress={onOpen} accessibilityRole="button" hitSlop={8}>
              <Text style={[styles.manual, { color: colors.accent }]}>
                {t('prayer.chooseCity')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const times = dayTimes(place, now, state.settings);
  const next = nextPrayer(place, now, state.settings);
  const status = momentStatus(place, now, state.settings);
  const windows = prayerWindows(place, now, state.settings);
  const span = status.kind === 'prayer' ? windows[status.prayer] : null;
  const share = span
    ? Math.min(
        1,
        Math.max(
          0,
          (now.getTime() - span.start.getTime()) / (span.end.getTime() - span.start.getTime()),
        ),
      )
    : 0;

  const body = (
    <>
      <View style={styles.head}>
        <View style={[styles.glyph, { backgroundColor: colors.accentSoft }]}>
          <PrayerGlyph name={next.name} size={26} color={colors.accent} />
        </View>
        <View style={styles.headText}>
          <Text style={[styles.kicker, { color: colors.textSecondary }]}>{t('prayer.next')}</Text>
          <Text
            style={[styles.name, { color: colors.textPrimary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {t(`prayer.${next.name}`)}
          </Text>
          <View style={styles.whenRow}>
            <Feather name="clock" size={15} color={colors.textSecondary} />
            <Text
              style={[styles.when, { color: colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              <Text style={styles.whenTime}>{clock(next.at)}</Text>
              <Text style={{ color: colors.textSecondary }}>
                {'  ·  '}
                {countdown(now, next.at, t)}
              </Text>
            </Text>
          </View>
        </View>
        {onOpen && <Feather name="chevron-right" size={22} color={colors.textSecondary} />}
      </View>

      {status.kind === 'forbidden' && (
        <View style={[styles.alert, { backgroundColor: `${FORBIDDEN_RED}1F` }]}>
          <Feather name="slash" size={14} color={FORBIDDEN_RED} />
          <Text style={[styles.alertText, { color: FORBIDDEN_RED }]}>
            {t(`sky.forbidden.${status.window}`)} · {countdown(now, status.endsAt, t)}
          </Text>
        </View>
      )}

      {variant === 'screen' && span && status.kind === 'prayer' && (
        <View style={styles.progress}>
          <View style={styles.progressHead}>
            <Text style={[styles.progressLabel, { color: colors.textPrimary }]}>
              {t('sky.timeOf', { name: t(`prayer.${status.prayer}`), end: clock(span.end) })}
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: colors.divider }]}>
            <View
              style={[styles.fill, { backgroundColor: colors.accent, width: `${share * 100}%` }]}
            />
          </View>
        </View>
      )}

      {variant === 'home' && (
        <View style={[styles.strip, { backgroundColor: colors.background }]}>
          {DAY_TIMES.map((name, index) => {
            const isNext = name === next.name;
            const isNow = status.kind === 'prayer' && status.prayer === name;
            return (
              <View key={name} style={styles.cellBox}>
                {index > 0 && !isNext && DAY_TIMES[index - 1] !== next.name && (
                  <View style={[styles.cellDivider, { backgroundColor: colors.divider }]} />
                )}
                <View style={[styles.cell, isNext && { backgroundColor: colors.accentSoft }]}>
                  <View
                    style={[
                      styles.cellDot,
                      { backgroundColor: isNext || isNow ? colors.accent : 'transparent' },
                      isNow && !isNext && styles.cellDotHollow,
                    ]}
                  />
                  <Text
                    style={[
                      styles.cellName,
                      { color: isNext ? colors.accent : colors.textSecondary },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    maxFontSizeMultiplier={1.2}
                  >
                    {t(`prayer.${name}`)}
                  </Text>
                  <Text
                    style={[
                      styles.cellTime,
                      { color: isNext ? colors.accent : colors.textPrimary },
                      isNext && styles.cellTimeNext,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.2}
                  >
                    {clock(times[name])}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </>
  );

  return onOpen ? (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, raised, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={[styles.card, raised]}>{body}</View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: spacing.md, rowGap: spacing.md },
  pressed: { opacity: 0.85 },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  glyph: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, rowGap: 1 },
  kicker: { fontSize: 13 },
  name: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 40 },
  whenRow: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  when: { fontSize: 15, flexShrink: 1 },
  whenTime: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  lead: { fontSize: 16, lineHeight: 22 },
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
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  alertText: { fontSize: 13, fontWeight: '700' },
  progress: { rowGap: 6 },
  progressHead: { flexDirection: 'row' },
  progressLabel: { fontSize: 14, fontWeight: '600', flex: 1 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  strip: { flexDirection: 'row', borderRadius: 16, padding: 3 },
  cellBox: { flex: 1, flexDirection: 'row' },
  cellDivider: { width: StyleSheet.hairlineWidth, marginVertical: 12 },
  cell: { flex: 1, alignItems: 'center', paddingBottom: 7, paddingHorizontal: 1, borderRadius: 13 },
  cellDot: { width: 5, height: 5, borderRadius: 2.5, marginTop: 4, marginBottom: 2 },
  cellDotHollow: { opacity: 0.4 },
  cellName: { fontSize: 11.5 },
  cellTime: { fontSize: 15, fontVariant: ['tabular-nums'], marginTop: 1 },
  cellTimeNext: { fontWeight: '700' },
});
