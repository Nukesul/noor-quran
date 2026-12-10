import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { textProgressId, type MemoText } from '../../services/memo/texts';
import { spacing, useColors } from '../../theme';
import type { ChainItem } from './ChainSessionScreen';
import { ItemStatus } from './ItemStatus';

interface TextListProps {
  progress: HifzProgressMap;
  today: number;
  onOpen: (item: ChainItem) => void;
  onAdd: () => void;
  onEdit: (text: MemoText) => void;
}

/** The person's own texts — duas, hadiths, anything — to learn by parts. */
export function TextList({ progress, today, onOpen, onAdd, onEdit }: TextListProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const { texts } = useMemoTexts();

  return (
    <View>
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.add,
          { borderColor: colors.divider },
          pressed && { backgroundColor: colors.verseSelected },
        ]}
      >
        <Feather name="plus" size={20} color={colors.accent} />
        <Text style={[styles.addText, { color: colors.accent }]}>{t('memo.addText')}</Text>
      </Pressable>

      {texts.length === 0 && (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>{t('memo.textsEmpty')}</Text>
      )}

      {texts.map((text) => {
        const id = textProgressId(text.id);
        return (
          <View key={text.id} style={[styles.row, { borderColor: colors.divider }]}>
            <Pressable
              onPress={() =>
                onOpen({
                  id,
                  title: text.title,
                  subtitle: text.source,
                  text: text.text,
                  translation: text.translation,
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}
            >
              <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                {text.title}
              </Text>
              {!!text.source && (
                <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {text.source}
                </Text>
              )}
              <ItemStatus progress={progress[id]} today={today} />
            </Pressable>
            <Pressable
              onPress={() => onEdit(text)}
              accessibilityRole="button"
              accessibilityLabel={t('memo.edit')}
              style={({ pressed }) => [styles.edit, pressed && { opacity: 0.5 }]}
            >
              <Feather name="edit-2" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginBottom: spacing.md,
  },
  addText: { fontSize: 17, fontWeight: '600' },
  empty: { fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowMain: { flex: 1, paddingVertical: spacing.md, rowGap: 3 },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  meta: { fontSize: 14, lineHeight: 19 },
  edit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
