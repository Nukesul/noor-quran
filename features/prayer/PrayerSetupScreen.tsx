import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { citySearchSupported, findCity, locate } from '../../services/prayer/location';
import { updatePrayerState, usePrayerState } from '../../services/prayer/prayerStore';
import { METHODS, type MethodId } from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { screenPadding, spacing, type, useColors } from '../../theme';

/**
 * Set once and forgotten: the city, how the times are counted, and whether
 * they stay in the phone's shade. Opened from the city's name on Today and
 * from Settings.
 */
export function PrayerSetupScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const state = usePrayerState();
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

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[type.title, { color: colors.textPrimary }]} accessibilityRole="header">
          {t('prayer.setup')}
        </Text>
        {state && (
          <View style={styles.calc}>
            <Text style={[type.small, styles.strong, { color: colors.textSecondary }]}>
              {t('prayer.city')}
            </Text>
            <Text style={[type.heading, { color: colors.textPrimary }]}>
              {state.place?.name ?? t('prayer.noCity')}
            </Text>
            {message && (
              <Text style={[type.small, { color: colors.textSecondary }]}>{message}</Text>
            )}
            <Tap
              onPress={relocate}
              accessibilityRole="button"
              glow={colors.accentSoft}
              radius={16}
              style={[styles.field, { backgroundColor: colors.surface }]}
            >
              {busy ? (
                <ActivityIndicator color={colors.textSecondary} />
              ) : (
                <>
                  <Feather name="navigation" size={18} color={colors.accent} />
                  <Text style={[type.body, { color: colors.textPrimary }]}>
                    {t('prayer.locateAgain')}
                  </Text>
                </>
              )}
            </Tap>
            {citySearchSupported && (
              <View style={[styles.field, { backgroundColor: colors.surface }]}>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={search}
                  placeholder={t('prayer.cityPlaceholder')}
                  placeholderTextColor={colors.textSecondary}
                  returnKeyType="search"
                  style={[type.body, styles.flex, styles.input, { color: colors.textPrimary }]}
                />
                <Tap
                  onPress={search}
                  accessibilityRole="button"
                  accessibilityLabel={t('prayer.find')}
                  glow={colors.accentSoft}
                  radius={18}
                  hitSlop={8}
                >
                  <Feather name="search" size={20} color={colors.accent} />
                </Tap>
              </View>
            )}

            <Text style={[type.small, styles.strong, styles.gap, { color: colors.textSecondary }]}>
              {t('prayer.asrTitle')}
            </Text>
            <View style={styles.choices}>
              {(['hanafi', 'standard'] as const).map((asr) => {
                const active = state.settings.asr === asr;
                return (
                  <Tap
                    key={asr}
                    onPress={() => {
                      updatePrayerState((value) => ({
                        ...value,
                        settings: { ...value.settings, asr },
                      }));
                      reschedule();
                    }}
                    haptic="select"
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    glow={active ? 'rgba(255,255,255,0.4)' : colors.accentSoft}
                    radius={22}
                    style={[
                      styles.choice,
                      { backgroundColor: active ? colors.accent : colors.surface },
                    ]}
                  >
                    <Text
                      style={[
                        type.body,
                        styles.strong,
                        { color: active ? colors.onAccent : colors.textPrimary },
                      ]}
                    >
                      {t(asr === 'hanafi' ? 'prayer.asrHanafi' : 'prayer.asrStandard')}
                    </Text>
                  </Tap>
                );
              })}
            </View>

            <Text style={[type.small, styles.strong, styles.gap, { color: colors.textSecondary }]}>
              {t('prayer.method')}
            </Text>
            {METHODS.map((method: MethodId) => {
              const active = state.settings.method === method;
              return (
                <Tap
                  key={method}
                  onPress={() => {
                    updatePrayerState((value) => ({
                      ...value,
                      settings: { ...value.settings, method },
                    }));
                    reschedule();
                  }}
                  haptic="select"
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  glow={colors.accentSoft}
                  sink={0.99}
                  radius={12}
                  style={styles.method}
                >
                  <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                    {t(`prayer.m.${method}`)}
                  </Text>
                  {active && <Feather name="check" size={20} color={colors.accent} />}
                </Tap>
              );
            })}
            <Text style={[type.small, { color: colors.textSecondary }]}>{t('prayer.note')}</Text>

            {remindersSupported && state.place && (
              <NavRow
                icon="smartphone"
                title={t('prayer.pinned')}
                onPress={() => void togglePinned()}
                right={
                  <Switch
                    value={!!state.pinned}
                    onValueChange={() => void togglePinned()}
                    trackColor={{ true: colors.accent, false: colors.surface }}
                  />
                }
              />
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl, rowGap: spacing.lg },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  calc: { rowGap: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
  },
  input: { paddingVertical: spacing.sm },
  gap: { marginTop: spacing.md },
  choices: { flexDirection: 'row', columnGap: spacing.sm },
  choice: {
    flex: 1,
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  method: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
});
