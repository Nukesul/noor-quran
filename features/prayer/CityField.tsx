import Feather from '@expo/vector-icons/Feather';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { knownCities, searchCities, type CityChoice } from '../../services/prayer/findCities';
import type { Place } from '../../services/prayer/prayerTimes';
import { spacing, type, useColors } from '../../theme';

/**
 * A city by its name, with no permission asked. Well-known ones appear while
 * typing; the magnifier looks for the rest online. The reader picks one: two
 * cities may share a name, and their prayer times differ.
 */
export function CityField({ onChoose }: { onChoose: (place: Place) => void }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const [online, setOnline] = useState<CityChoice[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const known = useMemo(() => knownCities(query, language), [query, language]);
  const choices = online ?? known;

  const edit = (text: string) => {
    run.current += 1;
    setQuery(text);
    setOnline(null);
    setMessage(null);
    setBusy(false);
  };

  const search = async () => {
    if (!query.trim() || busy) return;
    Keyboard.dismiss();
    const mine = ++run.current;
    setBusy(true);
    setMessage(null);
    const found = await searchCities(query, language);
    if (mine !== run.current) return;
    setBusy(false);
    if (found?.length) setOnline(found);
    // With one of the well-known already in sight there is nothing to complain of.
    else if (known.length === 0) setMessage(t(found ? 'prayer.notFound' : 'prayer.cityOffline'));
  };

  const choose = (place: Place) => {
    edit('');
    Keyboard.dismiss();
    onChoose(place);
  };

  return (
    <View style={styles.box}>
      <View style={[styles.field, { backgroundColor: colors.surface }]}>
        <TextInput
          value={query}
          onChangeText={edit}
          onSubmitEditing={() => void search()}
          placeholder={t('prayer.cityPlaceholder')}
          accessibilityLabel={t('prayer.cityPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          autoCorrect={false}
          returnKeyType="search"
          style={[type.body, styles.input, { color: colors.textPrimary }]}
        />
        {busy ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <Tap
            onPress={() => void search()}
            accessibilityRole="button"
            accessibilityLabel={t('prayer.find')}
            glow={colors.accentSoft}
            radius={24}
            style={styles.find}
          >
            <Feather name="search" size={20} color={colors.accent} />
          </Tap>
        )}
      </View>
      {message && (
        <Text
          accessibilityLiveRegion="polite"
          style={[type.small, { color: colors.textSecondary }]}
        >
          {message}
        </Text>
      )}
      {choices.map(({ place, where }) => (
        <Tap
          key={`${place.latitude},${place.longitude}`}
          onPress={() => choose(place)}
          accessibilityRole="button"
          accessibilityLabel={`${place.name}, ${where}`}
          radius={14}
          style={styles.choice}
        >
          <Feather name="map-pin" size={18} color={colors.accent} />
          <View style={styles.text}>
            <Text style={[type.body, { color: colors.textPrimary }]}>{place.name}</Text>
            {where !== '' && (
              <Text style={[type.small, { color: colors.textSecondary }]}>{where}</Text>
            )}
          </View>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { rowGap: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 16,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  input: { flex: 1, minHeight: 52, paddingVertical: 0 },
  find: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  text: { flex: 1 },
});
