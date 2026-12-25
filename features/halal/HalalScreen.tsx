import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FormScreen } from '../../components/FormScreen';
import { NavRow } from '../../components/NavRow';
import { Segments } from '../../components/Segments';
import { useKeyboardTop } from '../../hooks/useKeyboardTop';
import { useTranslation, type TranslationKey } from '../../locales';
import { barcodeOf, checkIngredients, LIST_APPROVED } from '../../services/halal/check';
import { productByBarcode, type Product, type ProductAnswer } from '../../services/halal/product';
import { spacing, type, useColors } from '../../theme';
import { BigButton } from '../study/buttons';
import { HalalAnswer } from './HalalAnswer';
import { WordsSheet } from './WordsSheet';

type Way = 'text' | 'code';

const FAILED: Partial<Record<ProductAnswer['kind'], TranslationKey>> = {
  unknown: 'halal.code.unknown',
  noIngredients: 'halal.code.noIngredients',
  offline: 'halal.code.offline',
};

/**
 * "Is it halal?". First one question — the ingredients, or the digits of the
 * barcode — and then one answer in its place. The answer names what was found
 * and why; it never says "halal".
 */
export function HalalScreen({ onBack }: { onBack: () => void }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const [way, setWay] = useState<Way>('text');
  const [text, setText] = useState('');
  const [code, setCode] = useState('');
  const [asked, setAsked] = useState<{ text: string; product: Product | null } | null>(null);
  const [problem, setProblem] = useState<TranslationKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [words, setWords] = useState(false);
  /** Someone who writes by hand needs no words on copying: they make room. */
  const [typing, setTyping] = useState(false);
  const keyboard = useKeyboardTop();
  useEffect(() => setTyping(keyboard !== null), [keyboard]);
  const run = useRef(0);
  const digits = useRef<TextInput>(null);

  const answer = useMemo(
    () => (asked ? checkIngredients(asked.text, asked.product?.known) : null),
    [asked],
  );

  /** Whatever was being looked up is no longer wanted. */
  const quiet = () => {
    run.current += 1;
    setProblem(null);
    setBusy(false);
  };

  const again = () => {
    quiet();
    setText('');
    setCode('');
    setAsked(null);
  };

  // From the answer, "back" leads to the question, not out of the screen.
  const answered = asked !== null;
  useEffect(() => {
    if (!answered) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setAsked(null);
      return true;
    });
    return () => subscription.remove();
  }, [answered]);

  const checkText = (given: string) => {
    Keyboard.dismiss();
    quiet();
    // Digits of a barcode pasted here are a barcode all the same.
    if (barcodeOf(given)) {
      setWay('code');
      setCode(given);
      setText('');
      return void find(given);
    }
    if (checkIngredients(given).verdict === 'empty') return setProblem('halal.empty');
    setAsked({ text: given, product: null });
  };

  const find = async (given: string) => {
    if (!given.trim()) return digits.current?.focus();
    Keyboard.dismiss();
    quiet();
    const barcode = barcodeOf(given);
    if (!barcode?.valid) return setProblem('halal.code.wrong');
    const mine = run.current;
    setBusy(true);
    const found = await productByBarcode(barcode.code, language);
    // Something else was typed meanwhile: this answer is about the old one.
    if (mine !== run.current) return;
    setBusy(false);
    if (found.kind !== 'found') return setProblem(FAILED[found.kind] ?? null);
    const product = { ...found.product, name: found.product.name || barcode.code };
    setAsked({ text: product.ingredients, product });
  };

  const paste = async () => {
    const copied = await Clipboard.getStringAsync().catch(() => '');
    if (!copied.trim()) return setProblem('halal.pasteEmpty');
    setText(copied);
    checkText(copied);
  };

  if (asked && answer && answer.verdict !== 'empty') {
    return (
      <HalalAnswer
        answer={answer}
        verdict={answer.verdict}
        product={asked.product}
        onBack={() => setAsked(null)}
        onAgain={again}
      />
    );
  }

  return (
    <>
      <FormScreen
        onBack={onBack}
        foot={
          way === 'text' &&
          !!text.trim() && (
            <>
              <BigButton label={t('halal.erase')} onPress={again} />
              <BigButton primary label={t('halal.check')} onPress={() => checkText(text)} />
            </>
          )
        }
      >
        <Text
          accessibilityRole="header"
          style={[type.title, { color: colors.textPrimary }]}
          maxFontSizeMultiplier={1.3}
        >
          {t('halal.title')}
        </Text>

        <Segments
          items={[
            { id: 'text', label: t('halal.way.text') },
            { id: 'code', label: t('halal.way.code') },
          ]}
          chosen={way}
          onChoose={(next) => {
            quiet();
            setWay(next);
          }}
        />

        {way === 'text' ? (
          <View style={styles.block}>
            {!typing &&
              (['halal.how1', 'halal.how2', 'halal.how3'] as const).map((line, index) => (
                <View key={line} style={styles.how}>
                  <View style={[styles.step, { backgroundColor: colors.accentSoft }]}>
                    <Text
                      style={[type.body, styles.on, { color: colors.textPrimary }]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {index + 1}
                    </Text>
                  </View>
                  <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                    {t(line)}
                  </Text>
                </View>
              ))}
            {!typing && (
              <View style={styles.row}>
                <BigButton
                  primary={!text.trim()}
                  icon="clipboard"
                  label={t('halal.paste')}
                  onPress={() => void paste()}
                />
              </View>
            )}
            <TextInput
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              value={text}
              onChangeText={(next) => {
                quiet();
                setText(next);
              }}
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
          </View>
        ) : (
          <View style={styles.block}>
            <Text style={[type.body, { color: colors.textPrimary }]}>{t('halal.code.how')}</Text>
            <TextInput
              ref={digits}
              value={code}
              onChangeText={(next) => {
                quiet();
                setCode(next);
              }}
              keyboardType="number-pad"
              returnKeyType="search"
              onSubmitEditing={() => void find(code)}
              maxLength={20}
              placeholder="4 901234 567894"
              accessibilityLabel={t('halal.code.how')}
              placeholderTextColor={colors.textSecondary + '80'}
              style={[styles.code, { color: colors.textPrimary, backgroundColor: colors.surface }]}
            />
            <View style={styles.row}>
              <BigButton
                primary
                icon="search"
                label={t('halal.code.find')}
                onPress={() => void find(code)}
              />
            </View>
            {busy && <ActivityIndicator size="large" color={colors.accent} />}
            {!problem && !busy && (
              <Text style={[type.small, { color: colors.textSecondary }]}>
                {t('halal.code.few')}
              </Text>
            )}
          </View>
        )}

        {problem && (
          <Text
            accessibilityLiveRegion="polite"
            style={[type.body, styles.on, { color: colors.textPrimary }]}
          >
            {t(problem)}
          </Text>
        )}

        <NavRow
          icon="book-open"
          title={t('halal.words')}
          sub={t('halal.words.sub')}
          onPress={() => setWords(true)}
        />
        <Text style={[type.small, { color: colors.textSecondary }]}>
          {LIST_APPROVED ? t('halal.rule3') : t('halal.notApproved')}
        </Text>
      </FormScreen>
      <WordsSheet shown={words} onClose={() => setWords(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  on: { fontWeight: '600' },
  block: { rowGap: spacing.md },
  how: { flexDirection: 'row', columnGap: spacing.md, alignItems: 'center' },
  step: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', columnGap: spacing.sm },
  input: {
    minHeight: 92,
    maxHeight: 200,
    borderRadius: 18,
    padding: spacing.md,
    textAlignVertical: 'top',
  },
  code: {
    minHeight: 72,
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    fontSize: 26,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
