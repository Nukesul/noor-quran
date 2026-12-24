import Feather from '@expo/vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { Rise } from '../../components/motion';
import { useTranslation, type TranslationKey } from '../../locales';
import {
  barcodeOf,
  checkIngredients,
  LIST_APPROVED,
  type Finding,
  type Verdict,
} from '../../services/halal/check';
import { productByBarcode, type ProductAnswer } from '../../services/halal/product';
import { screenPadding, spacing, type, useColors } from '../../theme';
import { ActionButton } from '../hifz/ActionButton';

const VERDICT: Record<
  Exclude<Verdict, 'empty'>,
  { icon: 'x-circle' | 'alert-circle' | 'info'; title: TranslationKey; text: TranslationKey }
> = {
  forbidden: { icon: 'x-circle', title: 'halal.forbidden', text: 'halal.forbidden.text' },
  doubtful: { icon: 'alert-circle', title: 'halal.doubtful', text: 'halal.doubtful.text' },
  clear: { icon: 'info', title: 'halal.clear', text: 'halal.clear.text' },
  short: { icon: 'info', title: 'halal.short', text: 'halal.short.text' },
  unread: { icon: 'info', title: 'halal.unread', text: 'halal.unread.text' },
};

const FAILED: Partial<Record<ProductAnswer['kind'], TranslationKey>> = {
  unknown: 'halal.code.unknown',
  noIngredients: 'halal.code.noIngredients',
  offline: 'halal.code.offline',
};

/**
 * "Is it halal?": the ingredients are pasted or typed, or found by the digits
 * of the barcode, and read against a plain list of words. The answer names what
 * was found and why; it never says "halal".
 */
export function HalalScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const [input, setInput] = useState('');
  /** What the answer on the screen is about: kept until the next check. */
  const [checked, setChecked] = useState<string | null>(null);
  const [product, setProduct] = useState<string | null>(null);
  const [problem, setProblem] = useState<TranslationKey | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  const scroll = useRef<ScrollView>(null);

  const answer = useMemo(() => (checked === null ? null : checkIngredients(checked)), [checked]);

  const edit = (text: string) => {
    run.current += 1;
    setInput(text);
    setChecked(null);
    setProduct(null);
    setProblem(null);
    setBusy(false);
  };

  const check = async (text: string) => {
    Keyboard.dismiss();
    setProblem(null);
    setProduct(null);
    const barcode = barcodeOf(text);
    if (!barcode) {
      if (checkIngredients(text).verdict === 'empty') setProblem('halal.empty');
      else setChecked(text);
      return;
    }
    if (!barcode.valid) return setProblem('halal.code.wrong');
    const mine = ++run.current;
    setBusy(true);
    const answered = await productByBarcode(barcode.code);
    // Something else was typed meanwhile: this answer is about the old one.
    if (mine !== run.current) return;
    setBusy(false);
    if (answered.kind !== 'found') return setProblem(FAILED[answered.kind] ?? null);
    setProduct(answered.name || barcode.code);
    setInput(answered.ingredients);
    setChecked(answered.ingredients);
  };

  const paste = async () => {
    const text = await Clipboard.getStringAsync().catch(() => '');
    if (!text.trim()) return setProblem('halal.pasteEmpty');
    edit(text);
    await check(text);
  };

  return (
    <SafeAreaView
      style={[styles.flex, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[type.title, { color: colors.textPrimary }]}>{t('halal.title')}</Text>

          <View style={styles.block}>
            <TextInput
              value={input}
              onChangeText={edit}
              multiline
              placeholder={t('halal.placeholder')}
              accessibilityLabel={t('halal.placeholder')}
              placeholderTextColor={colors.textSecondary}
              autoCorrect={false}
              autoCapitalize="none"
              style={[
                type.body,
                styles.input,
                { color: colors.textPrimary, backgroundColor: colors.surface },
              ]}
            />
            <View style={styles.buttons}>
              {input.trim() === '' ? (
                <ActionButton flex variant="primary" label={t('halal.paste')} onPress={paste} />
              ) : (
                <>
                  <ActionButton flex label={t('halal.erase')} onPress={() => edit('')} />
                  <ActionButton
                    flex
                    variant="primary"
                    label={t('halal.check')}
                    disabled={busy}
                    onPress={() => void check(input)}
                  />
                </>
              )}
            </View>
            {busy && <ActivityIndicator color={colors.accent} />}
            {problem && (
              <Text
                accessibilityLiveRegion="polite"
                style={[type.body, { color: colors.textPrimary }]}
              >
                {t(problem)}
              </Text>
            )}
          </View>

          {answer && answer.verdict !== 'empty' ? (
            <Rise key={checked} style={styles.block}>
              {product && (
                <View>
                  <Text style={[type.heading, { color: colors.textPrimary }]}>{product}</Text>
                  <Text style={[type.small, { color: colors.textSecondary }]}>
                    {t('halal.code.source')}
                  </Text>
                </View>
              )}
              <VerdictCard verdict={answer.verdict} />
              {answer.findings.map((finding) => (
                <FindingRow key={finding.id} finding={finding} />
              ))}
            </Rise>
          ) : (
            <View style={styles.block}>
              {(['halal.how1', 'halal.how2', 'halal.how3'] as const).map((line, index) => (
                <View key={line} style={styles.how}>
                  <Text style={[type.body, styles.number, { color: colors.accent }]}>
                    {index + 1}
                  </Text>
                  <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                    {t(line)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[type.small, { color: colors.textSecondary }]}>
            {LIST_APPROVED ? t('halal.rule3') : t('halal.notApproved')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function VerdictCard({ verdict }: { verdict: Exclude<Verdict, 'empty'> }) {
  const { t } = useTranslation();
  const colors = useColors();
  const { icon, title, text } = VERDICT[verdict];
  const ink =
    verdict === 'forbidden'
      ? colors.danger
      : verdict === 'doubtful'
        ? colors.highlight
        : colors.textPrimary;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.card, { backgroundColor: colors.surface }]}
    >
      <View style={styles.verdict}>
        <Feather name={icon} size={26} color={ink} />
        <Text style={[type.heading, styles.flex, { color: ink }]}>{t(title)}</Text>
      </View>
      <Text style={[type.body, { color: colors.textPrimary }]}>{t(text)}</Text>
    </View>
  );
}

function FindingRow({ finding }: { finding: Finding }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const forbidden = finding.status === 'forbidden';
  return (
    <View style={styles.finding}>
      <Feather
        name={forbidden ? 'x' : 'help-circle'}
        size={20}
        color={forbidden ? colors.danger : colors.highlight}
        style={styles.mark}
      />
      <View style={styles.flex}>
        <Text style={[type.body, styles.strong, { color: colors.textPrimary }]}>
          {finding.title[language]}
        </Text>
        <Text style={[type.small, { color: colors.textSecondary }]}>
          {t('halal.found', { words: finding.found.map((word) => `«${word}»`).join(', ') })}
        </Text>
        <Text style={[type.body, { color: colors.textPrimary }]}>
          {finding.denied ? t('halal.denied') : finding.why[language]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl, rowGap: spacing.lg },
  block: { rowGap: spacing.md },
  input: {
    minHeight: 120,
    maxHeight: 220,
    borderRadius: 18,
    padding: spacing.md,
    textAlignVertical: 'top',
  },
  buttons: { flexDirection: 'row', columnGap: spacing.sm },
  how: { flexDirection: 'row', columnGap: spacing.md },
  number: { fontWeight: '600', minWidth: 16 },
  card: { borderRadius: 22, padding: spacing.md, rowGap: spacing.sm },
  verdict: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm },
  finding: { flexDirection: 'row', columnGap: spacing.sm },
  mark: { marginTop: 2 },
  strong: { fontWeight: '600' },
});
