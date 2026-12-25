import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { NameText } from '../../components/NameText';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { textProgressId, type MemoText } from '../../services/memo/texts';
import { SERIF_SEMI, spacing, type, useColors } from '../../theme';
import { BigButton, SmallButton } from '../study/buttons';
import { ItemStatus } from './ItemStatus';

interface TextListProps {
  progress: HifzProgressMap;
  today: number;
  /** Opens the study screen for this text's progress id. */
  onOpen: (id: string) => void;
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
      {texts.length === 0 && (
        <Text style={[type.body, { color: colors.textSecondary }]}>{t('memo.textsEmpty')}</Text>
      )}

      {texts.map((text) => {
        const id = textProgressId(text.id);
        return (
          <View key={text.id} style={styles.row}>
            <Tap
              onPress={() => onOpen(id)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}
            >
              <NameText style={[styles.title, { color: colors.textPrimary }]} lines={2}>
                {text.title}
              </NameText>
              {!!text.source && (
                <Text style={[type.small, { color: colors.textSecondary }]} numberOfLines={1}>
                  {text.source}
                </Text>
              )}
              <ItemStatus progress={progress[id]} today={today} />
            </Tap>
            <SmallButton icon="edit-2" label={t('memo.edit')} onPress={() => onEdit(text)} />
          </View>
        );
      })}

      <View style={styles.add}>
        <BigButton
          primary={texts.length === 0}
          icon="plus"
          label={t('memo.addText')}
          onPress={onAdd}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, minHeight: 76 },
  rowMain: { flex: 1, paddingVertical: spacing.md, rowGap: 3 },
  title: { fontFamily: SERIF_SEMI, fontSize: 18, lineHeight: 24 },
  add: { flexDirection: 'row', marginTop: spacing.lg },
});
