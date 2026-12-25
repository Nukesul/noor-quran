import Feather from '@expo/vector-icons/Feather';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '../../components/BackButton';
import { Rise, Tap } from '../../components/motion';
import { SafeArea } from '../../components/SafeArea';
import { useTranslation, type TranslationKey } from '../../locales';
import type { Check, Finding, Status, Verdict } from '../../services/halal/check';
import type { Product } from '../../services/halal/product';
import { screenPadding, spacing, type, useColors } from '../../theme';
import { BigButton } from '../study/buttons';

type Said = Exclude<Verdict, 'empty'>;
type Icon = ComponentProps<typeof Feather>['name'];

const VERDICT: Record<Said, { icon: Icon; title: TranslationKey; text: TranslationKey }> = {
  forbidden: { icon: 'x', title: 'halal.forbidden', text: 'halal.forbidden.text' },
  doubtful: { icon: 'help-circle', title: 'halal.doubtful', text: 'halal.doubtful.text' },
  marked: { icon: 'award', title: 'halal.marked', text: 'halal.marked.text' },
  minor: { icon: 'info', title: 'halal.minor', text: 'halal.minor.text' },
  clear: { icon: 'info', title: 'halal.clear', text: 'halal.clear.text' },
  short: { icon: 'edit-3', title: 'halal.short', text: 'halal.short.text' },
  unread: { icon: 'globe', title: 'halal.unread', text: 'halal.unread.text' },
};

/** Two hex digits after a colour: how much of it is laid over the page. */
const TINT = '1C';

/**
 * The answer, on a screen of its own: large, what it is; under it why, word by
 * word; then the ingredients themselves with those words marked. Additives that
 * do not say where they come from are on nearly every package, so they are one
 * closed line and not a list of alarms.
 */
export function HalalAnswer({
  answer,
  verdict,
  product,
  onBack,
  onAgain,
}: {
  answer: Check;
  verdict: Said;
  product: Product | null;
  onBack: () => void;
  onAgain: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const { icon, title, text } = VERDICT[verdict];
  const ink =
    verdict === 'forbidden'
      ? colors.danger
      : verdict === 'doubtful'
        ? colors.highlight
        : colors.textPrimary;
  const loud = verdict === 'forbidden' || verdict === 'doubtful';
  const said = answer.findings.filter((finding) => finding.status !== 'minor');
  const minor = answer.findings.filter((finding) => finding.status === 'minor');
  const [open, setOpen] = useState(verdict === 'minor');

  return (
    <SafeArea
      style={[styles.flex, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {product && (
          <View>
            <Text style={[type.heading, { color: colors.textPrimary }]}>{product.name}</Text>
            {!!product.brand && (
              <Text style={[type.small, { color: colors.textSecondary }]}>{product.brand}</Text>
            )}
          </View>
        )}

        <Rise style={[styles.card, { backgroundColor: loud ? ink + TINT : colors.surface }]}>
          <View style={[styles.seal, { backgroundColor: loud ? ink : colors.accentSoft }]}>
            <Feather name={icon} size={38} color={loud ? colors.background : colors.textPrimary} />
          </View>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={[type.title, styles.center, { color: ink }]}
            maxFontSizeMultiplier={1.2}
          >
            {t(title)}
          </Text>
          <Text style={[type.body, styles.center, { color: colors.textPrimary }]}>{t(text)}</Text>
        </Rise>

        {said.map((finding) => (
          <Row key={finding.id} finding={finding} />
        ))}

        {minor.length > 0 && (
          <View>
            <Tap
              onPress={() => setOpen(!open)}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              radius={14}
              style={styles.more}
            >
              <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                {t('halal.additives', { n: minor.length })}
              </Text>
              <Feather
                name={open ? 'chevron-up' : 'chevron-down'}
                size={22}
                color={colors.textSecondary}
              />
            </Tap>
            {open &&
              minor.map((finding) => (
                <Row key={finding.id} finding={finding} quiet={verdict !== 'minor'} />
              ))}
          </View>
        )}

        {!!answer.text && (
          <View style={styles.text}>
            <Text style={[type.heading, { color: colors.textPrimary }]}>{t('halal.all')}</Text>
            <Marked answer={answer} />
            {product && (
              <Text style={[type.small, { color: colors.textSecondary }]}>
                {t('halal.code.source')}
              </Text>
            )}
          </View>
        )}
      </ScrollView>
      <View style={styles.foot}>
        <BigButton primary icon="refresh-cw" label={t('halal.another')} onPress={onAgain} />
      </View>
    </SafeArea>
  );
}

function Row({ finding, quiet }: { finding: Finding; quiet?: boolean }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const { status, denied, found } = finding;
  const ink = useInk(status);
  return (
    <View style={styles.finding}>
      <Feather
        name={status === 'forbidden' ? 'x' : status === 'doubtful' ? 'help-circle' : 'minus'}
        size={24}
        color={ink}
        style={styles.mark}
      />
      <View style={styles.flex}>
        <Text style={[type.heading, { color: colors.textPrimary }]}>{finding.title[language]}</Text>
        {found.length > 0 && (
          <Text style={[type.body, { color: colors.textSecondary }]}>
            {t('halal.found', { words: found.map((word) => `«${word}»`).join(', ') })}
          </Text>
        )}
        {!quiet && (
          <Text style={[type.body, { color: colors.textPrimary }]}>
            {denied ? t('halal.denied') : finding.why[language]}
          </Text>
        )}
      </View>
    </View>
  );
}

function useInk(status: Status): string {
  const colors = useColors();
  return status === 'forbidden'
    ? colors.danger
    : status === 'doubtful'
      ? colors.highlight
      : colors.textSecondary;
}

/** The ingredients as they were given, with what was found in them underlined. */
function Marked({ answer: { text, marks } }: { answer: Check }) {
  const colors = useColors();
  const pieces: ReactNode[] = [];
  let at = 0;
  for (const { start, end, status } of marks) {
    if (start < at) continue;
    pieces.push(text.slice(at, start));
    pieces.push(
      <Text
        key={start}
        style={[
          styles.word,
          {
            color:
              status === 'forbidden'
                ? colors.danger
                : status === 'doubtful'
                  ? colors.highlight
                  : colors.textPrimary,
          },
          status === 'minor' && styles.plain,
        ]}
      >
        {text.slice(start, end)}
      </Text>,
    );
    at = end;
  }
  pieces.push(text.slice(at));
  return (
    <Text selectable style={[type.body, styles.full, { color: colors.textPrimary }]}>
      {pieces}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl, rowGap: spacing.lg },
  card: {
    borderRadius: 28,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    rowGap: spacing.sm,
  },
  seal: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  center: { textAlign: 'center' },
  finding: { flexDirection: 'row', columnGap: spacing.md, paddingVertical: spacing.xs },
  mark: { marginTop: 1 },
  more: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, minHeight: 56 },
  text: { rowGap: spacing.sm },
  full: { lineHeight: 28 },
  word: { fontWeight: '700', textDecorationLine: 'underline' },
  plain: { fontWeight: '400' },
  foot: {
    flexDirection: 'row',
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
});
