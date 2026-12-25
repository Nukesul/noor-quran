import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTranslation } from '../locales';
import { useColors } from '../theme';
import { Tap } from './motion';

/** The field to look for something by its name or words: the same wherever there is one. */
export function SearchField({
  value,
  onChange,
  onSubmit,
  onFocus,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChange: (text: string) => void;
  onSubmit?: () => void;
  onFocus?: () => void;
  /** Says what may be written, and is what a screen reader calls the field. */
  placeholder: string;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <View style={[styles.field, { backgroundColor: colors.raised }]}>
      <Feather name="search" size={20} color={colors.accent} />
      <TextInput
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={placeholder}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        maxFontSizeMultiplier={1.3}
        style={[styles.input, { color: colors.textPrimary }]}
      />
      {value !== '' && (
        <Tap
          onPress={() => onChange('')}
          accessibilityRole="button"
          accessibilityLabel={t('halal.erase')}
          radius={22}
          style={styles.clear}
        >
          <Feather name="x" size={20} color={colors.textSecondary} />
        </Tap>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    height: 56,
    borderRadius: 28,
    paddingLeft: 18,
    paddingRight: 6,
  },
  // No browser focus frame on the web build; the field's own fill shows it.
  input: { flex: 1, fontSize: 17, paddingVertical: 0, outlineStyle: 'solid', outlineWidth: 0 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
