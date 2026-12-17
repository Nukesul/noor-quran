import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { remindersSupported, sendTestReminder } from '../../services/reminders/notifications';
import { SERIF_SEMI, spacing, useColors } from '../../theme';
import { useClip } from '../course/useClip';
import { useSelfRecording } from '../study/useSelfRecording';

type Result = 'unknown' | 'ok' | 'bad';

/**
 * The parts that only a real phone can prove — sound, microphone,
 * notifications, location — each checked with one tap, and the answer
 * written next to it.
 */
export function PhoneCheck() {
  const { t } = useTranslation();
  const colors = useColors();
  const clip = useClip();
  const mic = useSelfRecording('phone-check');
  const [results, setResults] = useState<Record<string, Result>>({});
  const [place, setPlace] = useState('');
  const [waitingNotice, setWaitingNotice] = useState(false);
  const set = (key: string, value: Result) => setResults((all) => ({ ...all, [key]: value }));

  const { stop } = clip;
  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (clip.failed) set('sound', 'bad');
  }, [clip.failed]);
  useEffect(() => {
    if (mic.denied) set('mic', 'bad');
  }, [mic.denied]);

  const notify = async () => {
    setWaitingNotice(false);
    const sent = await sendTestReminder(
      t('reminders.title'),
      t('check.noticeTitle'),
      t('check.noticeBody'),
    );
    if (sent) setWaitingNotice(true);
    else set('notify', 'bad');
  };

  const findMe = async () => {
    setPlace('');
    const found = await locate();
    if ('place' in found) {
      set('location', 'ok');
      setPlace(
        found.place.name ||
          `${found.place.latitude.toFixed(2)}, ${found.place.longitude.toFixed(2)}`,
      );
    } else {
      set('location', 'bad');
      setPlace(t(found.error === 'denied' ? 'check.locationDenied' : 'check.locationFailed'));
    }
  };

  const askHeard = (key: string) => (
    <View style={styles.answers}>
      <Answer label={t('check.yes')} onPress={() => set(key, 'ok')} />
      <Answer label={t('check.no')} onPress={() => set(key, 'bad')} />
    </View>
  );

  return (
    <View style={styles.wrap}>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('check.hint')}</Text>

      <Row title={t('check.sound')} result={results.sound}>
        <Action
          icon={clip.clip ? 'square' : 'play'}
          label={clip.clip ? t('study.stop') : t('check.play')}
          onPress={() => (clip.clip ? clip.stop() : clip.play({ surah: 1, ayah: 1 }))}
        />
        {askHeard('sound')}
      </Row>

      <Row title={t('check.mic')} result={results.mic}>
        <Action
          icon={mic.recording ? 'square' : 'mic'}
          label={mic.recording ? t('check.stopRecording') : t('check.record')}
          onPress={() => (mic.recording ? mic.stop() : mic.start())}
        />
        {mic.hasRecording && !mic.recording && (
          <Action icon="play" label={t('check.playBack')} onPress={mic.playBack} />
        )}
        {mic.hasRecording && askHeard('mic')}
      </Row>

      <Row title={t('check.notify')} result={results.notify}>
        {remindersSupported ? (
          <>
            <Action icon="bell" label={t('check.sendNotice')} onPress={notify} />
            {waitingNotice && (
              <>
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  {t('check.noticeWait')}
                </Text>
                {askHeard('notify')}
              </>
            )}
          </>
        ) : (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {t('check.webNoNotice')}
          </Text>
        )}
      </Row>

      <Row title={t('check.location')} result={results.location}>
        <Action icon="map-pin" label={t('check.findMe')} onPress={findMe} />
        {place !== '' && <Text style={[styles.note, { color: colors.textPrimary }]}>{place}</Text>}
      </Row>
    </View>
  );
}

function Row({
  title,
  result = 'unknown',
  children,
}: {
  title: string;
  result?: Result;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const tone =
    result === 'ok' ? colors.accent : result === 'bad' ? '#B3412F' : colors.textSecondary;
  return (
    <View style={[styles.row, { borderColor: colors.divider }]}>
      <View style={styles.rowHead}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.result, { color: tone }]}>{t(`check.result.${result}`)}</Text>
      </View>
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

function Action({
  icon,
  label,
  onPress,
}: {
  icon: 'play' | 'square' | 'mic' | 'bell' | 'map-pin';
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <Feather name={icon} size={17} color={colors.textPrimary} />
      <Text style={[styles.actionText, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

function Answer({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.answer,
        { borderColor: colors.divider },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.answerText, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { rowGap: spacing.xs },
  hint: { fontSize: 14, lineHeight: 20, marginBottom: spacing.xs },
  row: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    rowGap: spacing.sm,
  },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontFamily: SERIF_SEMI, fontSize: 17, flex: 1 },
  result: { fontSize: 14, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
  },
  actionText: { fontSize: 15 },
  answers: { flexDirection: 'row', columnGap: spacing.xs },
  answer: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
  },
  answerText: { fontSize: 15 },
  note: { fontSize: 14, lineHeight: 20, width: '100%' },
  pressed: { opacity: 0.7 },
});
