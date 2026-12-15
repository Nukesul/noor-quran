import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import type { AdhkarCategoryId } from '../../constants/adhkar';
import type { HadithCollection } from '../../constants/hadithCollections';
import { useTranslation } from '../../locales';
import type { DhikrMode } from '../../navigation/screens';
import { screenPadding, spacing, useColors } from '../../theme';
import { AdhkarScreen } from '../adhkar/AdhkarScreen';
import { TasbihView } from './TasbihView';

interface DhikrScreenProps {
  /** Set when something opened this tab for a purpose (Today line, a reminder). */
  request?: { mode: DhikrMode; category?: AdhkarCategoryId; nonce: number };
  onOpenHadith: (collection: HadithCollection['id'], book: number, number: number) => void;
  onStudy: (id: string) => void;
}

/**
 * The Dhikr tab: the tasbih, and the adhkar of the day. Two quiet words at the
 * top switch between them; both keep their place while the other is open.
 */
export function DhikrScreen({ request, onOpenHadith, onStudy }: DhikrScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  // The adhkar of this hour come first: they are what people come here for.
  const [mode, setMode] = useState<DhikrMode>(request?.mode ?? 'adhkar');

  useEffect(() => {
    if (request && request.nonce > 0) setMode(request.mode);
  }, [request]);

  return (
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.switch} accessibilityRole="tablist">
        {(['adhkar', 'tasbih'] as const).map((item) => {
          const active = item === mode;
          return (
            <Pressable
              key={item}
              onPress={() => setMode(item)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.switchItem}
            >
              <Text
                style={[
                  styles.switchText,
                  { color: active ? colors.textPrimary : colors.textSecondary },
                  active && styles.switchActive,
                ]}
              >
                {t(item === 'tasbih' ? 'dhikr.tasbih' : 'dhikr.adhkar')}
              </Text>
              <View
                style={[
                  styles.underline,
                  { backgroundColor: active ? colors.accent : 'transparent' },
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.fill, mode !== 'tasbih' && styles.hidden]}>
        <TasbihView onOpenHadith={onOpenHadith} />
      </View>
      <View style={[styles.fill, mode !== 'adhkar' && styles.hidden]}>
        <AdhkarScreen
          key={request?.nonce ?? 0}
          initialCategory={request?.category}
          onOpenHadith={onOpenHadith}
          onStudy={onStudy}
          embedded
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fill: { flex: 1 },
  hidden: { display: 'none' },
  switch: {
    flexDirection: 'row',
    justifyContent: 'center',
    columnGap: spacing.xl,
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
  },
  switchItem: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  switchText: { fontSize: 17, lineHeight: 24 },
  switchActive: { fontWeight: '600' },
  underline: { width: 18, height: 2, borderRadius: 1, marginTop: 4 },
});
