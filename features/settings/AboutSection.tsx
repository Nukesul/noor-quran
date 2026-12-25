import { StyleSheet, Text, View } from 'react-native';

import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation, type TranslationKey } from '../../locales';
import { spacing, type, useColors } from '../../theme';

/** Study helps and data, credited in the words their licences ask for. */
const HELPS: readonly { title: TranslationKey; credit: string; url: string }[] = [
  {
    title: 'settings.sourceTranslit',
    credit: 'Tanzil Project — Transliteration (Latin)',
    url: 'https://tanzil.net',
  },
  {
    title: 'settings.sourceTimings',
    credit: 'quran-align by Collin Fair — word timings for Mishary Alafasy, CC BY 4.0',
    url: 'https://github.com/cpfair/quran-align',
  },
  {
    title: 'settings.sourceTajweed',
    credit: 'quran-tajweed by Collin Fair, CC BY 4.0 — on the Tanzil Uthmani text (2017)',
    url: 'https://github.com/cpfair/quran-tajweed',
  },
  {
    title: 'settings.sourceCities',
    credit: 'GeoNames, CC BY 4.0 — via Open-Meteo',
    url: 'https://www.geonames.org',
  },
  {
    title: 'settings.sourceProducts',
    credit: 'Open Food Facts, ODbL',
    url: 'https://world.openfoodfacts.org',
  },
];

/**
 * What the app is and where its texts come from.
 *
 * The credit lines and addresses are the attribution the source licences
 * require, not UI copy, so they are neither translated nor reworded. The Quran
 * editions named are the ones on screen, not a fixed pair. See
 * services/quran/editions.ts and docs/07_Data.md.
 */
export function AboutSection() {
  const { t } = useTranslation();
  const colors = useColors();
  const { arabic, translation } = useQuranTranslation().selected.editions;
  const sources = [
    { title: t('settings.sourceArabic'), edition: arabic },
    { title: t('settings.sourceTranslation'), edition: translation },
  ].map(({ title, edition }) => ({
    title,
    credit: edition.attribution + (edition.version ? `, v${edition.version}` : ''),
    url: edition.sourceUrl,
  }));

  return (
    <View style={styles.box}>
      <Text style={[type.body, { color: colors.textPrimary }]}>
        {t('settings.aboutDescription')}
      </Text>
      {[...sources, ...HELPS.map((help) => ({ ...help, title: t(help.title) }))].map(
        ({ title, credit, url }) => (
          <View key={title}>
            <Text style={[type.body, styles.strong, { color: colors.textPrimary }]}>{title}</Text>
            <Text style={[type.small, { color: colors.textSecondary }]}>{credit}</Text>
            {url && <Text style={[type.small, { color: colors.accent }]}>{url}</Text>}
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { rowGap: spacing.md, paddingBottom: spacing.sm },
  strong: { fontWeight: '600' },
});
