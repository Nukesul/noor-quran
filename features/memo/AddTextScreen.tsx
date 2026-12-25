import * as Clipboard from 'expo-clipboard';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { FormScreen } from '../../components/FormScreen';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation } from '../../locales';
import { isArabicText, nameOf, pasted, splitIntoParts } from '../../services/memo/parts';
import type { MemoText, MemoTextDraft } from '../../services/memo/texts';
import { ARABIC_FONT, arabicRoom, spacing, type, useColors } from '../../theme';
import { BigButton, SmallButton } from '../study/buttons';

interface AddTextScreenProps {
  /** Editing an existing text instead of adding one. */
  editing?: MemoText;
  onDone: () => void;
  onBack: () => void;
}

/** Enough parts to see how the text is cut; the rest are only counted. */
const SHOWN_PARTS = 3;

/**
 * Adding a text to memorize. At first there is only the text, to paste or to
 * write. A name, the meaning and the source come once it is there, and may be
 * left empty. The text is kept exactly as entered; it is only split into parts
 * for learning, and the preview shows where.
 */
export function AddTextScreen({ editing, onDone, onBack }: AddTextScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const { add, update, remove } = useMemoTexts();
  const { fontScale } = useWindowDimensions();
  // The input has a box of its own, so the room for the marks is plain padding.
  const room = arabicRoom(ARABIC_INPUT.fontSize * fontScale, ARABIC_INPUT.lineHeight * fontScale);

  const [title, setTitle] = useState(editing?.title ?? '');
  const [text, setText] = useState(editing?.text ?? '');
  const [translation, setTranslation] = useState(editing?.translation ?? '');
  const [source, setSource] = useState(editing?.source ?? '');
  const [nothing, setNothing] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const parts = useMemo(() => splitIntoParts(text), [text]);
  const rtl = isArabicText(text);
  const written = text.trim().length > 0;

  const paste = async () => {
    const copied = pasted(await Clipboard.getStringAsync().catch(() => ''));
    setNothing(!copied.text);
    if (!copied.text) return;
    setText(copied.text);
    // Something may be written there already: it stays.
    if (copied.translation)
      setTranslation((was) => (was.trim() ? `${was}\n${copied.translation}` : copied.translation));
  };

  const save = () => {
    const value: MemoTextDraft = {
      title: title.trim() || nameOf(text, translation),
      text: text.trim(),
      translation: translation.trim(),
      source: source.trim(),
    };
    if (editing) update(editing.id, value);
    else add(value);
    onDone();
  };

  const field = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    options: { multiline?: boolean; arabic?: boolean; placeholder?: string } = {},
  ) => (
    <View style={styles.field}>
      <Text style={[type.small, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline={options.multiline}
        accessibilityLabel={label}
        placeholder={options.placeholder}
        placeholderTextColor={colors.textSecondary}
        textAlign={options.arabic ? 'right' : 'left'}
        style={[
          type.body,
          styles.input,
          options.multiline && styles.multiline,
          options.arabic && styles.arabicInput,
          options.arabic && { paddingTop: room.top, paddingBottom: room.bottom },
          { color: colors.textPrimary, backgroundColor: colors.surface },
        ]}
      />
    </View>
  );

  return (
    <FormScreen
      onBack={onBack}
      // Deleting asks once more: a text typed by hand is not found again anywhere.
      question={leaving ? t('memo.deleteSure') : undefined}
      foot={
        editing && leaving ? (
          <>
            <BigButton primary label={t('memo.keep')} onPress={() => setLeaving(false)} />
            <BigButton
              label={t('memo.delete')}
              onPress={() => {
                remove(editing.id);
                onDone();
              }}
            />
          </>
        ) : (
          written && <BigButton primary label={t('memo.save')} onPress={save} />
        )
      }
    >
      <Text
        accessibilityRole="header"
        style={[type.title, { color: colors.textPrimary }]}
        maxFontSizeMultiplier={1.3}
      >
        {editing ? t('memo.editText') : t('memo.addText')}
      </Text>

      {field(
        t('memo.field.text'),
        text,
        (next) => {
          setNothing(false);
          setText(next);
        },
        { multiline: true, arabic: rtl, placeholder: t('memo.field.textHint') },
      )}

      {!written && (
        <>
          <View style={styles.row}>
            <BigButton
              primary
              icon="clipboard"
              label={t('memo.paste')}
              onPress={() => void paste()}
            />
          </View>
          {nothing && (
            <Text
              accessibilityLiveRegion="polite"
              style={[type.body, { color: colors.textPrimary }]}
            >
              {t('memo.pasteEmpty')}
            </Text>
          )}
        </>
      )}

      {parts.length > 1 && (
        <View style={[styles.preview, { backgroundColor: colors.accentSoft }]}>
          <Text style={[type.body, styles.strong, { color: colors.textPrimary }]}>
            {t('memo.partsPreview', { n: parts.length })}
          </Text>
          {parts.slice(0, SHOWN_PARTS).map((words, index) => (
            <View key={index} style={[styles.part, rtl && styles.partArabic]}>
              <Text style={[type.body, { color: colors.textSecondary }]}>{index + 1}</Text>
              {rtl ? (
                <ArabicText style={[styles.arabicPart, { color: colors.textPrimary }]}>
                  {words.join(' ')}
                </ArabicText>
              ) : (
                <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                  {words.join(' ')}
                </Text>
              )}
            </View>
          ))}
          {parts.length > SHOWN_PARTS && (
            <Text style={[type.body, { color: colors.textSecondary }]}>…</Text>
          )}
        </View>
      )}

      {written && (
        <>
          {field(t('memo.field.title'), title, setTitle, {
            placeholder: t('memo.field.titleHint'),
          })}
          {field(t('memo.field.translation'), translation, setTranslation, { multiline: true })}
          {field(t('memo.field.source'), source, setSource, {
            placeholder: t('memo.field.sourceHint'),
          })}
        </>
      )}

      {editing && !leaving && (
        <View style={styles.row}>
          <SmallButton icon="trash-2" label={t('memo.delete')} onPress={() => setLeaving(true)} />
        </View>
      )}
    </FormScreen>
  );
}

const ARABIC_INPUT = { fontSize: 24, lineHeight: 46 };

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  row: { flexDirection: 'row', columnGap: spacing.sm },
  field: { rowGap: spacing.xs },
  input: {
    minHeight: 56,
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  multiline: { minHeight: 120, paddingVertical: spacing.md, textAlignVertical: 'top' },
  arabicInput: { fontFamily: ARABIC_FONT, ...ARABIC_INPUT, writingDirection: 'rtl' },
  preview: { borderRadius: 18, padding: spacing.md, rowGap: spacing.sm },
  part: { flexDirection: 'row', columnGap: spacing.sm },
  partArabic: { flexDirection: 'row-reverse' },
  arabicPart: {
    flex: 1,
    fontFamily: ARABIC_FONT,
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
