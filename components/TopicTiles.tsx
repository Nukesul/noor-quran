import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { topicTitle, type SearchTopic } from '../constants/searchTopics';
import { useTranslation } from '../locales';
import { spacing, type, useColors } from '../theme';
import { Tap } from './motion';

/** From here on two columns leave no room for the longer names. */
const LARGE_LETTERS = 1.15;

/**
 * Topics to choose from: "patience", "prayer". Two even columns, since a list
 * is scanned down and a cloud has to be read whole; a single one for those who
 * set the phone's letters large. A name is never cut.
 */
export function TopicTiles({
  topics,
  onOpen,
}: {
  topics: readonly SearchTopic[];
  onOpen: (topic: SearchTopic) => void;
}) {
  const { language } = useTranslation();
  const colors = useColors();
  const { fontScale } = useWindowDimensions();

  return (
    <View style={styles.tiles}>
      {topics.map((topic) => (
        <Tap
          key={topic.id}
          onPress={() => onOpen(topic)}
          accessibilityRole="button"
          accessibilityLabel={topicTitle(topic, language)}
          glow={colors.accentSoft}
          radius={18}
          style={[
            styles.tile,
            fontScale > LARGE_LETTERS && styles.wide,
            { backgroundColor: colors.surface },
          ]}
        >
          <Feather name={topic.icon} size={20} color={colors.accent} />
          <Text style={[type.body, styles.name, { color: colors.textPrimary }]}>
            {topicTitle(topic, language)}
          </Text>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
    minHeight: 60,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 18,
  },
  wide: { flexBasis: '100%' },
  name: { flex: 1, fontSize: 16, lineHeight: 21 },
});
