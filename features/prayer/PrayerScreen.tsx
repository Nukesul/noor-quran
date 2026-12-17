import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { PoseFigure } from '../prayerGuide/PoseFigure';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { citySearchSupported, findCity, locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import {
  DAY_TIMES,
  dayTimes,
  FORBIDDEN_MINUTES,
  forbiddenWindows,
  METHODS,
  momentStatus,
  nextPrayer,
  prayerWindows,
  type DayTime,
  type MethodId,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { SERIF_FONT, screenPadding, spacing, useColors } from '../../theme';
import { clock, countdown } from './format';
import { FORBIDDEN_RED, ON_SKY, useRaised } from './NextPrayerCard';
import { DayDial } from './DayDial';
import { SkyScope } from '../sky/Sky';
import { PrayerGlyph } from '../../components/PrayerGlyph';

/**
 * The day's prayers: the next one large, the six times in a list with a bell
 * each, then the city and how the times are counted. Clean on top, the
 * settings below, out of the way.
 */
function PrayerBody({
  onBack,
  onOpenHadith,
  onOpenGuide,
}: {
  onBack: () => void;
  /** How to pray: the prayer guide. */
  onOpenGuide: () => void;
  /** The hadith on the forbidden times (Sahih Muslim 1929). */
  onOpenHadith: (collection: 'muslim', book: number, number: number) => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const colors = useColors();
  const state = usePrayerState();
  const now = useNow();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const relocate = async () => {
    setBusy(true);
    setMessage(null);
    const result = await locate();
    setBusy(false);
    if ('place' in result) {
      updatePrayerState((value) => ({ ...value, place: result.place }));
      reschedule();
    } else setMessage(result.error === 'denied' ? t('prayer.denied') : t('prayer.unavailable'));
  };

  const search = async () => {
    setBusy(true);
    setMessage(null);
    const place = await findCity(query);
    setBusy(false);
    if (place) {
      updatePrayerState((value) => ({ ...value, place }));
      setQuery('');
      reschedule();
    } else setMessage(t('prayer.notFound'));
  };

  const toggleBell = async (name: PrayerName) => {
    if (!state) return;
    const on = !state.notify[name];
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    updatePrayerState((value) => ({ ...value, notify: { ...value.notify, [name]: on } }));
    reschedule();
  };

  const togglePinned = async () => {
    if (!state) return;
    const on = !state.pinned;
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    updatePrayerState((value) => ({ ...value, pinned: on }));
    reschedule();
  };

  /** Opens the phone's Clock with the time filled in: its alarm rings even on silent. */
  const setAlarm = async (name: PrayerName, at: Date) => {
    try {
      await Linking.sendIntent('android.intent.action.SET_ALARM', [
        { key: 'android.intent.extra.alarm.HOUR', value: at.getHours() },
        { key: 'android.intent.extra.alarm.MINUTES', value: at.getMinutes() },
        { key: 'android.intent.extra.alarm.MESSAGE', value: t(`prayer.${name}`) },
        { key: 'android.intent.extra.alarm.SKIP_UI', value: false },
      ]);
      setMessage(t('prayer.alarmHint'));
    } catch {
      setMessage(t('prayer.alarmFailed', { time: clock(at) }));
    }
  };

  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : null;
  const next = place && state ? nextPrayer(place, now, state.settings) : null;
  const windows = place && state ? prayerWindows(place, now, state.settings) : null;
  const forbidden = place && state ? forbiddenWindows(place, now, state.settings) : [];
  const status = place && state ? momentStatus(place, now, state.settings) : null;
  const raised = useRaised();

  return (
    <SafeAreaView style={styles.container}>
      <BackButton onPress={onBack} accessibilityLabel={t('course.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.cityRow}>
          <Feather name="map-pin" size={15} color="#FFFFFF" />
          <Text style={[styles.city, ON_SKY]}>{place?.name ?? t('prayer.noCity')}</Text>
        </View>

        {times && next && (
          <View style={[styles.dialCard, raised]}>
            <DayDial
              size={Math.min(width - screenPadding * 2 - 8, 380)}
              times={times}
              forbidden={forbidden}
              now={now}
              next={next.name}
              current={status?.kind === 'prayer' ? status.prayer : undefined}
              center={{
                kicker: t('prayer.next'),
                title: t(`prayer.${next.name}`),
                line: `${clock(next.at)} · ${countdown(now, next.at, t)}`,
              }}
            />
            {status?.kind === 'forbidden' && (
              <View style={[styles.status, { backgroundColor: `${FORBIDDEN_RED}26` }]}>
                <Feather name="slash" size={14} color={FORBIDDEN_RED} />
                <Text style={[styles.statusText, { color: FORBIDDEN_RED }]}>
                  {t(`sky.forbidden.${status.window}`)} · {countdown(now, status.endsAt, t)}
                </Text>
              </View>
            )}
            {status?.kind === 'prayer' && (
              <View style={[styles.status, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.statusText, { color: colors.textPrimary }]}>
                  {t('sky.timeOf', {
                    name: t(`prayer.${status.prayer}`),
                    end: clock(status.endsAt),
                  })}
                </Text>
              </View>
            )}
          </View>
        )}

        {times && (
          <View style={[styles.list, raised]}>
            {DAY_TIMES.map((name: DayTime, index) => {
              const isPrayer = name !== 'sunrise';
              const isNow = status?.kind === 'prayer' && status.prayer === name;
              const isNext = name === next?.name;
              const span = isPrayer && windows ? windows[name as PrayerName] : null;
              const sunriseBan = forbidden.find((item) => item.kind === 'sunrise');
              const caption =
                isNow && span
                  ? `${clock(span.start)} – ${clock(span.end)}`
                  : isNext && next
                    ? countdown(now, next.at, t)
                    : name === 'sunrise' && sunriseBan
                      ? t('prayer.noPrayerUntil', { time: clock(sunriseBan.end) })
                      : null;
              const tint =
                isNow || isNext
                  ? colors.accent
                  : isPrayer
                    ? colors.textPrimary
                    : colors.textSecondary;
              return (
                <View
                  key={name}
                  style={[
                    styles.timeRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.divider,
                    },
                    isNow && { backgroundColor: colors.accentSoft },
                  ]}
                >
                  <View
                    style={[
                      styles.rowGlyph,
                      { backgroundColor: isNow ? raised.backgroundColor : colors.accentSoft },
                    ]}
                  >
                    <PrayerGlyph
                      name={name}
                      size={22}
                      color={isPrayer ? colors.accent : colors.textSecondary}
                    />
                  </View>
                  <View style={styles.timeNameBox}>
                    <Text
                      style={[styles.timeName, { color: tint }, (isNow || isNext) && styles.bold]}
                      numberOfLines={1}
                    >
                      {t(`prayer.${name}`)}
                    </Text>
                    {caption && (
                      <Text
                        style={[
                          styles.timeCaption,
                          { color: name === 'sunrise' ? FORBIDDEN_RED : colors.textSecondary },
                        ]}
                        numberOfLines={2}
                      >
                        {caption}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[styles.timeValue, { color: tint }, (isNow || isNext) && styles.bold]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {clock(times[name])}
                  </Text>
                  <View style={styles.rowActions}>
                    {Platform.OS === 'android' &&
                      (isPrayer ? (
                        <Pressable
                          onPress={() => void setAlarm(name as PrayerName, times[name])}
                          accessibilityRole="button"
                          accessibilityLabel={`${t('prayer.alarm')}: ${t(`prayer.${name}`)}`}
                          hitSlop={6}
                          style={styles.bell}
                        >
                          <Feather name="clock" size={19} color={colors.textSecondary} />
                        </Pressable>
                      ) : (
                        <View style={styles.bell} />
                      ))}
                    {remindersSupported && isPrayer ? (
                      <Pressable
                        onPress={() => toggleBell(name as PrayerName)}
                        accessibilityRole="switch"
                        accessibilityState={{ checked: state!.notify[name as PrayerName] }}
                        accessibilityLabel={t('prayer.bellA11y', { name: t(`prayer.${name}`) })}
                        hitSlop={6}
                        style={styles.bell}
                      >
                        <Feather
                          name={state!.notify[name as PrayerName] ? 'bell' : 'bell-off'}
                          size={19}
                          color={
                            state!.notify[name as PrayerName] ? colors.accent : colors.textSecondary
                          }
                        />
                      </Pressable>
                    ) : (
                      <View style={styles.bell} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {remindersSupported && place && (
          <Pressable
            onPress={() => void togglePinned()}
            accessibilityRole="switch"
            accessibilityState={{ checked: !!state?.pinned }}
            style={({ pressed }) => [styles.pinned, raised, pressed && styles.pressed]}
          >
            <View style={styles.guideText}>
              <Text style={[styles.pinnedTitle, { color: colors.textPrimary }]}>
                {t('prayer.pinned')}
              </Text>
              <Text style={[styles.note, { color: colors.textSecondary, marginTop: 0 }]}>
                {t('prayer.pinnedHint')}
              </Text>
            </View>
            <Switch
              value={!!state?.pinned}
              onValueChange={() => void togglePinned()}
              trackColor={{ true: colors.accent, false: colors.divider }}
            />
          </Pressable>
        )}

        <Pressable
          onPress={onOpenGuide}
          accessibilityRole="button"
          style={({ pressed }) => [styles.guide, raised, pressed && styles.pressed]}
        >
          <PoseFigure pose="ruku" height={56} />
          <View style={styles.guideText}>
            <Text style={[styles.guideTitle, { color: colors.textPrimary }]}>
              {t('guide.title')}
            </Text>
            <Text style={[styles.note, { color: colors.textSecondary, marginTop: 0 }]}>
              {t('guide.entryHint')}
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textSecondary} />
        </Pressable>

        {forbidden.length > 0 && (
          <>
            <Text style={[styles.section, { color: colors.textSecondary }]}>
              {t('sky.forbiddenTitle')}
            </Text>
            <View style={[styles.list, raised]}>
              {forbidden.map((span, index) => (
                <View
                  key={span.kind}
                  style={[
                    styles.forbidRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.divider,
                    },
                  ]}
                >
                  <Text style={[styles.forbidName, { color: colors.textPrimary }]}>
                    {t(`sky.forbidden.${span.kind}`)}
                  </Text>
                  <Text style={[styles.forbidTime, { color: FORBIDDEN_RED }]}>
                    {clock(span.start)} – {clock(span.end)}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              {t('sky.forbiddenNote', {
                sunrise: FORBIDDEN_MINUTES.sunrise,
                zenith: FORBIDDEN_MINUTES.zenith,
                sunset: FORBIDDEN_MINUTES.sunset,
              })}
            </Text>
            <Pressable
              onPress={() => onOpenHadith('muslim', 6, 1929)}
              accessibilityRole="link"
              hitSlop={8}
            >
              <Text style={[styles.source, { color: colors.accent }]}>
                {t('sky.forbiddenSource')}
              </Text>
            </Pressable>
          </>
        )}

        {message && (
          <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
        )}

        <Text style={[styles.section, { color: colors.textSecondary }]}>{t('prayer.city')}</Text>
        <Pressable
          onPress={relocate}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: colors.surface },
            pressed && styles.pressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.textSecondary} />
          ) : (
            <>
              <Feather name="navigation" size={16} color={colors.accent} />
              <Text style={[styles.actionText, { color: colors.textPrimary }]}>
                {t('prayer.locateAgain')}
              </Text>
            </>
          )}
        </Pressable>
        {citySearchSupported && (
          <View style={[styles.searchRow, { backgroundColor: colors.surface }]}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={search}
              placeholder={t('prayer.cityPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              returnKeyType="search"
              style={[styles.input, { color: colors.textPrimary }]}
            />
            <Pressable
              onPress={search}
              accessibilityRole="button"
              accessibilityLabel={t('prayer.find')}
              hitSlop={8}
            >
              <Feather name="search" size={18} color={colors.accent} />
            </Pressable>
          </View>
        )}

        {state && (
          <>
            <Text style={[styles.section, { color: colors.textSecondary }]}>
              {t('prayer.asrTitle')}
            </Text>
            <View style={styles.segment}>
              {(['hanafi', 'standard'] as const).map((asr) => {
                const active = state.settings.asr === asr;
                return (
                  <Pressable
                    key={asr}
                    onPress={() => {
                      updatePrayerState((value) => ({
                        ...value,
                        settings: { ...value.settings, asr },
                      }));
                      reschedule();
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.segmentItem,
                      { backgroundColor: active ? colors.textPrimary : colors.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? colors.background : colors.textPrimary },
                      ]}
                    >
                      {t(asr === 'hanafi' ? 'prayer.asrHanafi' : 'prayer.asrStandard')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.section, { color: colors.textSecondary }]}>
              {t('prayer.method')}
            </Text>
            <View style={[styles.list, { backgroundColor: colors.surface }]}>
              {METHODS.map((method: MethodId) => {
                const active = state.settings.method === method;
                return (
                  <Pressable
                    key={method}
                    onPress={() => {
                      updatePrayerState((value) => ({
                        ...value,
                        settings: { ...value.settings, method },
                      }));
                      reschedule();
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[styles.methodRow, { borderColor: colors.divider }]}
                  >
                    <Text style={[styles.methodText, { color: colors.textPrimary }]}>
                      {t(`prayer.m.${method}`)}
                    </Text>
                    {active && <Feather name="check" size={18} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.note, { color: colors.textSecondary }]}>{t('prayer.note')}</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  timeNameBox: { flex: 1, justifyContent: 'center', rowGap: 1 },
  timeCaption: { fontSize: 13 },
  rowGlyph: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowActions: { flexDirection: 'row', columnGap: 4 },
  bold: { fontWeight: '700' },
  container: { flex: 1, backgroundColor: 'transparent' },
  dialCard: { borderRadius: 26, paddingVertical: 20, rowGap: spacing.md, alignItems: 'center' },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  statusText: { fontSize: 14, fontWeight: '600' },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl * 2, rowGap: 14 },
  pressed: { opacity: 0.7 },
  cityRow: { flexDirection: 'row', alignItems: 'center', columnGap: 6, marginTop: spacing.sm },
  city: { fontSize: 16, fontWeight: '600' },
  hero: { paddingVertical: spacing.md, rowGap: 2 },
  heroLabel: { fontSize: 14 },
  heroName: { fontSize: 34, fontWeight: '700' },
  heroCountdown: { fontSize: 18, fontWeight: '600' },
  list: { borderRadius: 26, overflow: 'hidden' },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  timeName: { fontSize: 17 },
  timeValue: { fontSize: 20, fontVariant: ['tabular-nums'] },
  bell: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  forbidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: spacing.md,
  },
  forbidName: { flex: 1, fontSize: 15 },
  forbidTime: { fontSize: 16, fontVariant: ['tabular-nums'] },
  message: { fontSize: 14, lineHeight: 20 },
  section: { fontSize: 14, fontWeight: '600', marginTop: spacing.lg },
  guide: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderRadius: 20,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  guideText: { flex: 1, rowGap: 2 },
  pinned: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderRadius: 20,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  pinnedTitle: { fontSize: 16, fontWeight: '600' },
  guideTitle: { fontFamily: SERIF_FONT, fontSize: 19 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
  },
  actionText: { fontSize: 16 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: spacing.sm },
  segment: { flexDirection: 'row', columnGap: spacing.sm },
  segmentItem: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 15, fontWeight: '600' },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  methodText: { flex: 1, fontSize: 16 },
  note: { fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  source: { fontSize: 14, fontWeight: '600' },
});

/** The prayer screen under the sky of the moment, like Home. */
export function PrayerScreen(props: Parameters<typeof PrayerBody>[0]) {
  return (
    <SkyScope sceneY={250}>
      <PrayerBody {...props} />
    </SkyScope>
  );
}
