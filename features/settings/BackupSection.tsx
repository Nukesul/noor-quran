import AsyncStorage from '@react-native-async-storage/async-storage';
import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../locales';
import {
  pickBackupFile,
  restoreBackup,
  saveBackupFile,
  type PickedBackup,
} from '../../services/backup/backupFiles';
import { iconSize, spacing, useColors } from '../../theme';

type Note = { tone: 'ok' | 'error'; text: string } | null;

/** When the last file was saved: a copy months old is barely a copy. */
const LAST_KEY = 'noorquran.backupAt.v1';

/**
 * Progress lives only on this phone. A file the person keeps elsewhere is
 * what survives a lost or reset phone.
 */
export function BackupSection() {
  const { t } = useTranslation();
  const colors = useColors();
  const [pending, setPending] = useState<Extract<PickedBackup, { kind: 'ok' }> | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(LAST_KEY)
      .then(setLast)
      .catch(() => undefined);
  }, []);

  const save = async () => {
    setNote(null);
    setBusy(true);
    try {
      const result = await saveBackupFile();
      if (result === 'saved') {
        setNote({ tone: 'ok', text: t('backup.saved') });
        const now = new Date().toISOString();
        setLast(now);
        void AsyncStorage.setItem(LAST_KEY, now).catch(() => undefined);
      }
    } catch {
      setNote({ tone: 'error', text: t('backup.saveFailed') });
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    setNote(null);
    try {
      const picked = await pickBackupFile();
      if (picked.kind === 'ok') setPending(picked);
      else if (picked.kind === 'error')
        setNote({
          tone: 'error',
          text: t(picked.error === 'newerVersion' ? 'backup.newer' : 'backup.notBackup'),
        });
    } catch {
      setNote({ tone: 'error', text: t('backup.notBackup') });
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending.entries);
    } catch {
      setBusy(false);
      setNote({ tone: 'error', text: t('backup.restoreFailed') });
    }
  };

  const savedOn = pending?.savedAt ? new Date(pending.savedAt).toLocaleDateString() : '';

  return (
    <View style={styles.wrap}>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('backup.hint')}</Text>
      <Text style={[styles.last, { color: last ? colors.textPrimary : '#B3412F' }]}>
        {last ? t('backup.last', { date: new Date(last).toLocaleDateString() }) : t('backup.never')}
      </Text>

      <Row icon="download" label={t('backup.save')} onPress={save} disabled={busy} />
      <Row icon="upload" label={t('backup.restore')} onPress={pick} disabled={busy} />

      {pending && (
        <View style={[styles.confirm, { backgroundColor: colors.surface }]}>
          <Text style={[styles.confirmText, { color: colors.textPrimary }]}>
            {t('backup.confirm', { date: savedOn })}
          </Text>
          <View style={styles.buttons}>
            <Pressable
              onPress={() => setPending(null)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            >
              <Text style={[styles.buttonText, { color: colors.textSecondary }]}>
                {t('backup.cancel')}
              </Text>
            </Pressable>
            <Pressable
              onPress={confirm}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: colors.textPrimary },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.buttonText, { color: colors.background }]}>
                {t('backup.replace')}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {note && (
        <Text style={[styles.note, { color: note.tone === 'ok' ? colors.accent : '#B3412F' }]}>
          {note.text}
        </Text>
      )}
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: 'download' | 'upload';
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.verseSelected }]}
    >
      <Feather name={icon} size={iconSize.action} color={colors.accent} />
      <Text style={[styles.rowText, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { rowGap: spacing.xs },
  hint: { fontSize: 14, lineHeight: 20, marginBottom: spacing.xs },
  last: { fontSize: 14, fontWeight: '600', marginBottom: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
  },
  rowText: { fontSize: 16 },
  confirm: { borderRadius: 16, padding: spacing.md, rowGap: spacing.md },
  confirmText: { fontSize: 15, lineHeight: 21 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', columnGap: spacing.sm },
  button: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    justifyContent: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 14, lineHeight: 20 },
  pressed: { opacity: 0.7 },
});
