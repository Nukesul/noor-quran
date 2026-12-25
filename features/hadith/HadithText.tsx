import Feather from '@expo/vector-icons/Feather';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnnotatedText } from '../../components/AnnotatedText';
import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { hadithMatn, type Hadith } from '../../services/hadith/hadithService';
import { LONG_CHAIN, reportOf, splitNarration } from '../../services/hadith/narration';
import { spacing, typography, useColors } from '../../theme';

/**
 * A hadith as it is read: who passed it on steps back in a quieter colour, and
 * the eye begins with what happened or was said. Only a chain of many names is
 * folded away, and the Arabic is a tap away too.
 */
export function HadithText({
  hadith,
  emphasizeTranslit,
  selectable,
  children,
}: {
  hadith: Hadith;
  /** For adhkar: the words to say stand out. */
  emphasizeTranslit?: boolean;
  /** Not where a tap on the text itself means something. */
  selectable?: boolean;
  /** Stands between the words and what opens under them. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const [open, setOpen] = useState<'arabic' | 'chain' | null>(null);
  const flip = (part: 'arabic' | 'chain') => setOpen((now) => (now === part ? null : part));

  const { chain, body } = splitNarration(hadith.translation);
  const longChain = chain.length > LONG_CHAIN;
  const matn = hadith.arabic ? hadithMatn(hadith.arabic) : '';
  const arabicChain = hadith.arabic.slice(0, hadith.arabic.indexOf(matn)).trim();
  const quiet = { color: colors.textSecondary };
  const plain = { color: colors.textPrimary };

  return (
    <>
      <Text selectable={selectable} style={[styles.report, plain]}>
        {!!chain && !longChain && <Text style={quiet}>{chain} </Text>}
        <AnnotatedText emphasizeTranslit={emphasizeTranslit}>
          {longChain ? reportOf(hadith.translation) : body}
        </AnnotatedText>
      </Text>
      {children}

      {(!!matn || longChain) && (
        <View style={styles.more}>
          {!!matn && (
            <Unfold
              title={t('hadith.showArabic')}
              open={open === 'arabic'}
              onPress={() => flip('arabic')}
            />
          )}
          {longChain && (
            <Unfold
              title={t('hadith.showChain')}
              open={open === 'chain'}
              onPress={() => flip('chain')}
            />
          )}
        </View>
      )}
      {open === 'chain' && (
        <Text selectable={selectable} style={[styles.names, quiet]}>
          {chain}
        </Text>
      )}
      {open === 'arabic' && (
        <>
          {!!arabicChain && (
            <ArabicText selectable={selectable} style={[styles.arabicChain, quiet]}>
              {arabicChain}
            </ArabicText>
          )}
          <ArabicText selectable={selectable} style={[styles.arabic, plain]}>
            {matn}
          </ArabicText>
        </>
      )}
    </>
  );
}

/** The word stays the same; the arrow tells whether it is open. */
function Unfold({ title, open, onPress }: { title: string; open: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ expanded: open }}
      style={styles.unfold}
    >
      <Text style={[styles.unfoldText, { color: colors.accent }]}>{title}</Text>
      <Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.accent} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  names: { fontSize: 15, lineHeight: 21, marginBottom: spacing.md },
  report: { fontSize: 17, lineHeight: 27, marginTop: spacing.sm },
  more: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
    marginTop: spacing.xs,
  },
  unfold: { flexDirection: 'row', alignItems: 'center', columnGap: 4, minHeight: 48 },
  unfoldText: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  arabicChain: {
    ...typography.arabic,
    fontSize: 16,
    lineHeight: 30,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  arabic: {
    ...typography.arabic,
    fontSize: 23,
    lineHeight: 46,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
