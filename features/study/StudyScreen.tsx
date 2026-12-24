import Feather from '@expo/vector-icons/Feather';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Tap } from '../../components/motion';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation, type TranslationKey } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import {
  dayNumber,
  nextProgress,
  type AyahProgress,
  type Rating,
} from '../../services/hifz/schedule';
import { buildStudyQueue, refFromId, type StudyRequest } from '../../services/study/queue';
import {
  answer,
  createSession,
  current,
  isFinished,
  summary,
  type Session,
} from '../../services/study/session';
import { SERIF_FONT, screenPadding, spacing, useColors } from '../../theme';
import { BigButton } from './buttons';
import { ItemFlow } from './ItemFlow';
import { useStudyItem, type StudyItem } from './useStudyItem';

interface StudyScreenProps {
  request: StudyRequest;
  progress: HifzProgressMap;
  onRate: (id: string, rating: Rating) => void;
  onUndo: (id: string, previous: AyahProgress | undefined) => void;
  onClose: () => void;
}

const KIND_LABEL: Record<StudyItem['kind'], TranslationKey> = {
  ayah: 'study.kind.ayah',
  dua: 'study.kind.dua',
  hadith: 'study.kind.hadith',
  text: 'study.kind.text',
};

const UNDO_MS = 4000;

interface UndoRecord {
  session: Session;
  id: string;
  previous: AyahProgress | undefined;
}

/**
 * The study screen: the queue of the session, item after item. A new one is
 * learned and recited, a review only recited (ItemFlow); how it went is said by
 * the reader and sets the day it comes back.
 */
export function StudyScreen({ request, progress, onRate, onUndo, onClose }: StudyScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const { texts } = useMemoTexts();
  const textIds = useMemo(() => texts.map((text) => text.id), [texts]);
  const today = dayNumber(new Date());

  const [session, setSession] = useState<Session>(() =>
    createSession(buildStudyQueue(progress, request, today, textIds)),
  );
  const [undo, setUndo] = useState<UndoRecord | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);

  const id = current(session);
  const ref = id ? refFromId(id, textIds) : null;
  const { state, retry } = useStudyItem(ref);
  const item = state.status === 'ready' ? state.item : null;

  useEffect(() => {
    if (id && !ref) setSession((value) => answer(value, 'remember'));
  }, [id, ref]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  const finishItem = useCallback(
    (rating: Rating) => {
      if (!id) return;
      setUndo({ session, id, previous: progress[id] });
      onRate(id, rating);
      setSession((value) => answer(value, rating === 'forgot' ? 'again' : 'remember'));
    },
    [id, session, progress, onRate],
  );

  /** When the item comes back after an answer: said on the button itself. */
  const when = (rating: Rating): string => {
    const days = nextProgress(id ? progress[id] : undefined, rating, today).dueDay - today;
    if (days <= 0) return t('hifz.when.today');
    return days === 1 ? t('hifz.when.tomorrow') : t('hifz.when.days', { n: days });
  };

  const takeBack = useCallback(() => {
    if (!undo) return;
    onUndo(undo.id, undo.previous);
    setSession(undo.session);
    setUndo(null);
  }, [undo, onUndo]);

  const close = () => {
    if (session.position > 0 && !isFinished(session)) setConfirmExit(true);
    else onClose();
  };

  if (isFinished(session)) {
    const tomorrow = Object.values(progress).filter((entry) => entry.dueDay === today + 1).length;
    const next = buildStudyQueue(progress, request, today, textIds);
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.end}>
          <Text style={[styles.endTitle, { color: colors.textPrimary }]}>
            {t('study.end.title')}
          </Text>
          <Text style={[styles.endLine, { color: colors.textSecondary }]}>
            {t('study.end.seen', { n: summary(session).seen })}
          </Text>
          <Text style={[styles.endLine, { color: colors.textSecondary }]}>
            {tomorrow > 0
              ? t('study.end.tomorrow', { n: tomorrow })
              : t('study.end.nothingTomorrow')}
          </Text>
          <View style={styles.row}>
            {next.length > 0 && (
              <BigButton
                label={t('study.end.more')}
                onPress={() => {
                  setSession(createSession(next));
                  setUndo(null);
                }}
              />
            )}
            <BigButton label={t('study.end.close')} primary onPress={onClose} />
          </View>
          {undo && <UndoLink onPress={takeBack} />}
        </View>
      </SafeAreaView>
    );
  }

  const share = session.queue.length ? session.position / session.queue.length : 0;
  // Seen earlier in this session (a requeue) or already in the schedule: a review.
  const isNew = !!id && !progress[id] && !session.queue.slice(0, session.position).includes(id);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <Tap
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('study.close')}
          hitSlop={8}
          style={styles.closeButton}
        >
          <Feather name="x" size={22} color={colors.textSecondary} />
        </Tap>
        <View style={[styles.track, { backgroundColor: colors.divider }]}>
          <View
            style={[styles.fill, { backgroundColor: colors.accent, width: `${share * 100}%` }]}
          />
        </View>
        <Text
          style={[
            styles.kind,
            { color: colors.textSecondary, backgroundColor: item ? colors.surface : 'transparent' },
          ]}
        >
          {item ? t(KIND_LABEL[item.kind]) : ' '}
        </Text>
      </View>

      {state.status === 'loading' && (
        <ActivityIndicator style={styles.loading} color={colors.textSecondary} />
      )}
      {state.status === 'error' && (
        <Tap onPress={retry} accessibilityRole="button" style={styles.errorBox}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            {t('study.loadError')}
          </Text>
          <Text style={[styles.retry, { color: colors.accent }]}>{t('adhkar.retry')}</Text>
        </Tap>
      )}
      {item && id && (
        <ItemFlow
          key={`${id}:${session.position}`}
          item={item}
          isNew={isNew}
          when={when}
          onDone={finishItem}
        />
      )}

      <View style={styles.undoSlot}>{undo && <UndoLink onPress={takeBack} />}</View>

      {confirmExit && (
        <View
          style={[
            styles.confirm,
            { backgroundColor: colors.background, borderColor: colors.divider },
          ]}
        >
          <Text style={[styles.confirmText, { color: colors.textPrimary }]}>
            {t('study.exitQuestion')}
          </Text>
          <View style={styles.row}>
            <BigButton label={t('study.stay')} onPress={() => setConfirmExit(false)} />
            <BigButton label={t('study.exit')} primary onPress={onClose} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

function UndoLink({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.undo, pressed && styles.pressed]}
    >
      <Feather name="corner-up-left" size={15} color={colors.textSecondary} />
      <Text style={[styles.undoText, { color: colors.textSecondary }]}>{t('study.undo')}</Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    paddingHorizontal: screenPadding,
    minHeight: 52,
  },
  closeButton: { width: 36, height: 44, justifyContent: 'center' },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  kind: {
    fontSize: 15,
    minWidth: 44,
    textAlign: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  loading: { flex: 1 },
  errorBox: { flex: 1, alignItems: 'center', justifyContent: 'center', rowGap: spacing.sm },
  errorText: { fontSize: 15, textAlign: 'center', paddingHorizontal: screenPadding },
  retry: { fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', columnGap: spacing.sm, justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  undoSlot: { minHeight: 32, justifyContent: 'center' },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
    minHeight: 32,
  },
  undoText: { fontSize: 15 },
  end: { flex: 1, justifyContent: 'center', paddingHorizontal: screenPadding, rowGap: spacing.sm },
  endTitle: { fontFamily: SERIF_FONT, fontSize: 32, marginBottom: spacing.sm },
  endLine: { fontSize: 17, lineHeight: 24 },
  confirm: {
    position: 'absolute',
    left: screenPadding,
    right: screenPadding,
    bottom: spacing.xl,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    rowGap: spacing.md,
  },
  confirmText: { fontSize: 17, lineHeight: 24 },
});
