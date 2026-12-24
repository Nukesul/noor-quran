import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation } from '../../locales';
import { isArabicText, splitIntoParts } from '../../services/memo/parts';
import type { MemoText, MemoTextDraft } from '../../services/memo/texts';
import {
  ARABIC_FONT,
  arabicRoom,
  screenPadding,
  spacing,
  typography,
  useColors,
} from '../../theme';
import { ActionButton } from '../hifz/ActionButton';

interface AddTextScreenProps {
  /** Prefilled values, e.g. from a hadith. */
  draft?: MemoTextDraft;
  /** Editing an existing text instead of adding one. */
  editing?: MemoText;
  onDone: () => void;
  onBack: () => void;
}

/**
 * Adding a text to memorize. The text is kept exactly as entered; it is only
 * split into parts for learning, and the preview shows where.
 */
export function AddTextScreen({ draft, editing, onDone, onBack }: AddTextScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const { add, update, remove } = useMemoTexts();
  const { fontScale } = useWindowDimensions();
  // The input has a box of its own, so the room for the marks is plain padding.
  const room = arabicRoom(ARABIC_INPUT.fontSize * fontScale, ARABIC_INPUT.lineHeight * fontScale);

  const initial = editing ?? draft;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [text, setText] = useState(initial?.text ?? '');
  const [translation, setTranslation] = useState(initial?.translation ?? '');
  const [source, setSource] = useState(initial?.source ?? '');

  const parts = useMemo(() => splitIntoParts(text), [text]);
  const rtl = isArabicText(text);
  const canSave = text.trim().length > 0;

  const save = () => {
    const value: MemoTextDraft = {
      title: title.trim() || text.trim().split(/\s+/).slice(0, 4).join(' '),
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
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline={options.multiline}
        placeholder={options.placeholder}
        placeholderTextColor={colors.textSecondary}
        textAlign={options.arabic ? 'right' : 'left'}
        style={[
          styles.input,
          options.multiline && styles.multiline,
          options.arabic && styles.arabicInput,
          options.arabic && { paddingTop: room.top, paddingBottom: room.bottom },
          { color: colors.textPrimary, backgroundColor: colors.verseSelected },
        ]}
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            {editing ? t('memo.editText') : t('memo.addText')}
          </Text>

          {field(t('memo.field.title'), title, setTitle, {
            placeholder: t('memo.field.titleHint'),
          })}
          {field(t('memo.field.text'), text, setText, {
            multiline: true,
            arabic: rtl || text.length === 0,
            placeholder: t('memo.field.textHint'),
          })}

          {parts.length > 1 && (
            <View style={[styles.preview, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.previewTitle, { color: colors.accent }]}>
                {t('memo.partsPreview', { n: parts.length })}
              </Text>
              {parts.map((words, index) => (
                <Text
                  key={index}
                  style={[
                    styles.previewPart,
                    rtl && styles.previewArabic,
                    { color: colors.textPrimary },
                  ]}
                >
                  {`${index + 1}. `}
                  {words.join(' ')}
                </Text>
              ))}
            </View>
          )}

          {field(t('memo.field.translation'), translation, setTranslation, { multiline: true })}
          {field(t('memo.field.source'), source, setSource, {
            placeholder: t('memo.field.sourceHint'),
          })}

          <View style={styles.buttons}>
            <ActionButton
              variant="primary"
              label={t('memo.save')}
              disabled={!canSave}
              onPress={save}
            />
            {editing && (
              <ActionButton
                label={t('memo.delete')}
                onPress={() => {
                  remove(editing.id);
                  onDone();
                }}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const ARABIC_INPUT = { fontSize: 24, lineHeight: 46 };

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  heading: { ...typography.surahName, marginBottom: spacing.lg },
  field: { marginBottom: spacing.md },
  label: { fontSize: 15, lineHeight: 21, marginBottom: spacing.xs },
  input: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 17,
  },
  multiline: { minHeight: 110, textAlignVertical: 'top' },
  arabicInput: { fontFamily: ARABIC_FONT, ...ARABIC_INPUT, writingDirection: 'rtl' },
  preview: { borderRadius: 14, padding: spacing.md, marginBottom: spacing.md, rowGap: 4 },
  previewTitle: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  previewPart: { fontSize: 15, lineHeight: 22 },
  previewArabic: { fontSize: 20, lineHeight: 36, textAlign: 'right', writingDirection: 'rtl' },
  buttons: { rowGap: spacing.sm, marginTop: spacing.md },
});
