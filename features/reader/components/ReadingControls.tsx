import Feather from '@expo/vector-icons/Feather';
import { memo, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { Tap } from '../../../components/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TRANSLATION_LABEL_KEY } from '../../../constants/translationLabels';
import { useQuranTranslation } from '../../../hooks/QuranTranslationProvider';
import { useReaderSettings } from '../../../hooks/ReaderSettingsProvider';
import { useTranslation, type TranslationKey } from '../../../locales';
import {
  iconSize,
  MAX_SIZE_STEP,
  MIN_SIZE_STEP,
  pressedOpacity,
  READING_MODES,
  screenPadding,
  spacing,
  touchTarget,
  typography,
  useColors,
  type ReadingMode,
} from '../../../theme';

interface ReadingControlsProps {
  /** The phone lies on its side: a lower bar, no clock, and the camera at the side. */
  low?: boolean;
  onClose: () => void;
}

const MODE_LABEL_KEY: Record<ReadingMode, TranslationKey> = {
  verse: 'reader.modeVerse',
  book: 'reader.modeBook',
};

/**
 * How large the "Aa" preview is drawn at each step.
 *
 * Its own small scale, not the reading scale: the panel has to show five
 * distinguishable sizes inside one control row, so it compresses the range
 * rather than mirroring the 18–34 the page actually uses.
 */
const SIZE_PREVIEW = [13, 16, 19, 22, 25] as const;

/**
 * A −/+ pair with its label and the level it is currently on.
 *
 * The middle "Aa" is drawn at a size that tracks the step, so the control shows
 * the current size instead of naming it — the reader can see which way the
 * scale runs without a number or a row of dots. Its box is fixed so the buttons
 * do not shuffle sideways as the preview grows.
 *
 * Disabled ends fade rather than disappear, so the row never changes shape.
 */
function SizeRow({
  label,
  step,
  onStep,
}: {
  label: string;
  step: number;
  onStep: (delta: number) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();

  const isSmallest = step <= MIN_SIZE_STEP;
  const isLargest = step >= MAX_SIZE_STEP;

  return (
    <View style={styles.sizeRow}>
      <Text style={[styles.sizeLabel, { color: colors.textSecondary }]}>{label}</Text>

      <View style={styles.sizeButtons}>
        <Tap
          onPress={() => onStep(-1)}
          disabled={isSmallest}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${t('reader.decrease')}`}
          style={({ pressed }) => [
            styles.sizeButton,
            isSmallest && styles.sizeButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="minus" size={iconSize.action} color={colors.textPrimary} />
        </Tap>

        <View style={styles.sizePreviewBox}>
          <Text
            style={[
              styles.sizePreview,
              { fontSize: SIZE_PREVIEW[step], color: colors.textPrimary },
            ]}
          >
            Aa
          </Text>
        </View>

        <Tap
          onPress={() => onStep(1)}
          disabled={isLargest}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${t('reader.increase')}`}
          style={({ pressed }) => [
            styles.sizeButton,
            isLargest && styles.sizeButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Feather name="plus" size={iconSize.action} color={colors.textPrimary} />
        </Tap>
      </View>
    </View>
  );
}

/**
 * The reading controls panel.
 *
 * Mounted only while open, so it costs nothing during normal reading, and its
 * open/closed state lives in the Reader rather than in context — putting it in
 * context would re-render every visible verse just to show a panel.
 */
function ReadingControlsComponent({ low = false, onClose }: ReadingControlsProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const {
    mode,
    arabicStep,
    translationStep,
    isFlipped,
    setMode,
    stepArabic,
    stepTranslation,
    toggleFlipped,
  } = useReaderSettings();
  const { selected, options, selectTranslation } = useQuranTranslation();

  // Absolutely-positioned children ignore the screen's padding, so the
  // inset has to be added back by hand or the panel sits over the status bar.
  const insets = useSafeAreaInsets();
  // Below the Reader's top bar: icons with their words under them, or beside them.
  const top = low ? 50 : insets.top + 56 + spacing.xs;
  const maxHeight = useWindowDimensions().height - top - Math.max(insets.bottom, spacing.sm);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [progress]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] });

  return (
    <>
      {/*
        Catches the tap that dismisses the panel. Transparent and behind it, so
        it never intercepts a tap meant for a control.
      */}
      <Tap
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('reader.close')}
      />

      <Animated.View
        style={[
          styles.panel,
          low && { right: Math.max(insets.left, insets.right) + spacing.sm },
          {
            backgroundColor: colors.background,
            borderColor: colors.divider,
            shadowColor: colors.shadow,
            top,
            maxHeight,
            opacity: progress,
            transform: [{ translateY }],
          },
        ]}
        accessibilityLabel={t('reader.readingControls')}
      >
        <ScrollView showsVerticalScrollIndicator={low} contentContainerStyle={styles.inside}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            {t('reader.readingStyle')}
          </Text>

          {READING_MODES.map((option) => {
            const isActive = option === mode;

            return (
              <Tap
                key={option}
                onPress={() => setMode(option)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={t(MODE_LABEL_KEY[option])}
                style={({ pressed }) => [styles.modeRow, pressed && styles.pressed]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: isActive ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  {t(MODE_LABEL_KEY[option])}
                </Text>
                {isActive && <Feather name="check" size={iconSize.action} color={colors.accent} />}
              </Tap>
            );
          })}

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          {/* The translation, where it is read: not three screens away in settings. */}
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            {t('settings.quranTranslation')}
          </Text>
          <View style={styles.choices}>
            {options.map((option) => {
              const isActive = option.id === selected.id;
              const labelKey = TRANSLATION_LABEL_KEY[option.edition.language];
              const label = labelKey ? t(labelKey) : option.edition.name;
              return (
                <Tap
                  key={option.id}
                  onPress={() => selectTranslation(option.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  style={({ pressed }) => [
                    styles.choice,
                    { backgroundColor: isActive ? colors.accent : colors.surface },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      { color: isActive ? colors.onAccent : colors.textPrimary },
                    ]}
                  >
                    {label}
                  </Text>
                </Tap>
              );
            })}
          </View>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <SizeRow label={t('reader.arabicSize')} step={arabicStep} onStep={stepArabic} />

          <SizeRow
            label={t('reader.translationSize')}
            step={translationStep}
            onStep={stepTranslation}
          />

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          {/*
          One quiet row rather than a switch: turning the page over is a thing
          you do, not a setting you configure, and the icon carries its own
          state well enough that a second control would only add weight.
        */}
          <Tap
            onPress={toggleFlipped}
            accessibilityRole="button"
            accessibilityState={{ selected: isFlipped }}
            accessibilityLabel={t('reader.flip')}
            style={({ pressed }) => [styles.flipRow, pressed && styles.pressed]}
          >
            <Text
              style={[
                styles.sizeLabel,
                { color: isFlipped ? colors.textPrimary : colors.textSecondary },
              ]}
            >
              {t('reader.flip')}
            </Text>

            <View style={[styles.flipButton, isFlipped && { backgroundColor: colors.accentSoft }]}>
              <Feather
                name="rotate-cw"
                size={iconSize.action}
                color={isFlipped ? colors.accent : colors.textSecondary}
              />
            </View>
          </Tap>
        </ScrollView>
      </Animated.View>
    </>
  );
}

export const ReadingControls = memo(ReadingControlsComponent);

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xs },
  choice: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center' },
  choiceText: { fontSize: 15, fontWeight: '600' },
  panel: {
    position: 'absolute',
    right: screenPadding - spacing.md,
    // The one place in the app that floats above the page, so it needs an
    // edge — but a hairline and a soft shadow, not a card.
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    minWidth: 232,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  inside: { padding: spacing.md },
  sectionLabel: {
    ...typography.surahLabel,
    marginBottom: spacing.xs,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
  },
  modeText: {
    ...typography.translation,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.sm,
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  sizeLabel: {
    ...typography.surahMeta,
    flex: 1,
  },
  sizeButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sizeButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeButtonDisabled: {
    opacity: 0.25,
  },
  pressed: {
    opacity: pressedOpacity,
  },
  flipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  flipButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: touchTarget / 2,
  },
  sizePreviewBox: {
    // Fixed so the − and + stay put while the preview inside changes size.
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizePreview: {},
});
