import AsyncStorage from '@react-native-async-storage/async-storage';
import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { BackButton } from '../../components/BackButton';
import { SafeArea } from '../../components/SafeArea';
import {
  BREAKS_PRAYER,
  GUIDE_NOTE,
  SAHW,
  WITR,
  WOMEN_NOTES,
  WUDU,
} from '../../constants/prayerGuide/content';
import { useTranslation } from '../../locales';
import type { Pose } from '../../services/prayerGuide/poses';
import { PRAYER_PLANS, type PrayerKind, type PrayerPart } from '../../services/prayerGuide/steps';
import { SERIF_FONT, SERIF_SEMI, screenPadding, spacing, useColors } from '../../theme';
import { PoseFigure } from './PoseFigure';

export interface GuidedRequest {
  kind: PrayerKind;
  rakats: number;
  title: string;
  women: boolean;
}

const STRIP: Pose[] = ['takbir', 'fold', 'ruku', 'sajda', 'sit'];
const WHO_KEY = 'noorquran.guideWho.v1';

/** How to pray, in the Hanafi school: the order, the rakats of each prayer, wudu, witr, mistakes. */
export function PrayerGuideScreen({
  onBack,
  onPray,
}: {
  onBack: () => void;
  onPray: (request: GuidedRequest) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const partLabel = (part: Pick<PrayerPart, 'kind' | 'rakats'>) =>
    `${part.rakats} ${t(`guide.part.${part.kind}`)}`;
  const [women, setWomen] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(WHO_KEY)
      .then((value) => setWomen(value === 'women'))
      .catch(() => undefined);
  }, []);
  const choose = (value: boolean) => {
    setWomen(value);
    void AsyncStorage.setItem(WHO_KEY, value ? 'women' : 'men').catch(() => undefined);
  };

  return (
    <SafeArea style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('guide.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('guide.title')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t('guide.subtitle')}
        </Text>
        <View style={[styles.switch, { backgroundColor: colors.surface }]}>
          {[false, true].map((value) => (
            <Tap
              key={String(value)}
              onPress={() => choose(value)}
              accessibilityRole="button"
              accessibilityState={{ selected: women === value }}
              haptic="select"
              style={[styles.switchItem, women === value && { backgroundColor: colors.accent }]}
            >
              <Text
                style={[
                  styles.switchText,
                  { color: women === value ? colors.onAccent : colors.textSecondary },
                ]}
              >
                {value ? t('guide.women') : t('guide.men')}
              </Text>
            </Tap>
          ))}
        </View>

        <Tap
          onPress={() =>
            onPray({
              women,
              kind: 'fard',
              rakats: 2,
              title: `${t('prayer.fajr')} · ${partLabel({ kind: 'fard', rakats: 2 })}`,
            })
          }
          accessibilityRole="button"
          radius={20}
          style={styles.hero}
        >
          <View style={styles.strip}>
            {STRIP.map((pose) => (
              <PoseFigure key={pose} pose={pose} height={64} women={women} />
            ))}
          </View>
          <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
            {t('guide.stepByStep')}
          </Text>
          <Text style={[styles.heroText, { color: colors.textSecondary }]}>
            {t('guide.stepByStepHint')}
          </Text>
          <View style={[styles.go, { backgroundColor: colors.accent }]}>
            <Text style={[styles.goText, { color: colors.onAccent }]}>{t('guide.start')}</Text>
            <Feather name="arrow-right" size={18} color={colors.onAccent} />
          </View>
        </Tap>

        {/* It comes before the prayer, so it stands before the rest. */}
        <Fold title={WUDU.title[language]}>
          {WUDU.steps.map((step, index) => (
            <View key={index} style={styles.numbered}>
              <Text style={[styles.number, { color: colors.accent }]}>{index + 1}</Text>
              <Text style={[styles.body, { color: colors.textPrimary }]}>{step[language]}</Text>
            </View>
          ))}
          <Text
            style={[styles.callout, { backgroundColor: colors.surface, color: colors.textPrimary }]}
          >
            {WUDU.fard[language]}
          </Text>
          <Text style={[styles.sub, { color: colors.textPrimary }]}>{t('guide.wuduBreaks')}</Text>
          {WUDU.breaks.map((item, index) => (
            <Bullet key={index}>{item[language]}</Bullet>
          ))}
        </Fold>

        <Text style={[styles.section, { color: colors.textPrimary }]}>
          {t('guide.rakatsTitle')}
        </Text>
        <Text style={[styles.note, { color: colors.textSecondary }]}>{t('guide.rakatsHint')}</Text>
        {PRAYER_PLANS.map((plan) => (
          <View key={plan.prayer} style={[styles.planRow, { borderColor: colors.divider }]}>
            <Text style={[styles.planName, { color: colors.textPrimary }]}>
              {t(`prayer.${plan.prayer}`)}
            </Text>
            <View style={styles.chips}>
              {plan.parts.map((part, index) => {
                const main = part.weight === 'fard' || part.weight === 'wajib';
                return (
                  <Tap
                    key={index}
                    onPress={() =>
                      onPray({
                        women,
                        kind: part.kind,
                        rakats: part.rakats,
                        title: `${t(`prayer.${plan.prayer}`)} · ${partLabel(part)}`,
                      })
                    }
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.chip,
                      main
                        ? { backgroundColor: colors.accent }
                        : { borderColor: colors.divider, borderWidth: 1 },
                      pressed && styles.pressed,
                    ]}
                  >
                    {/* A play mark: these start the prayer, they do not choose anything. */}
                    <Feather
                      name="play"
                      size={14}
                      color={
                        main
                          ? colors.onAccent
                          : part.weight === 'optional'
                            ? colors.textSecondary
                            : colors.accent
                      }
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: main ? colors.onAccent : colors.textPrimary },
                        part.weight === 'optional' && { color: colors.textSecondary },
                      ]}
                    >
                      {partLabel(part)}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          </View>
        ))}
        <Text style={[styles.note, { color: colors.textSecondary }]}>{t('guide.legend')}</Text>

        {women && (
          <Fold title={WOMEN_NOTES.title[language]} defaultOpen>
            {WOMEN_NOTES.items.map((item, index) => (
              <Bullet key={index}>{item[language]}</Bullet>
            ))}
          </Fold>
        )}

        <Fold title={WITR.title[language]}>
          <Text style={[styles.body, { color: colors.textPrimary }]}>{WITR.text[language]}</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>{WITR.qunut[language]}</Text>
          <Tap
            onPress={() =>
              onPray({ kind: 'witr', rakats: 3, title: `${t('guide.part.witr')} · 3`, women })
            }
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.inlineGo,
              { borderColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.inlineGoText, { color: colors.accent }]}>
              {t('guide.prayWitr')}
            </Text>
          </Tap>
        </Fold>

        <Fold title={BREAKS_PRAYER.title[language]}>
          {BREAKS_PRAYER.items.map((item, index) => (
            <Bullet key={index}>{item[language]}</Bullet>
          ))}
        </Fold>

        <Fold title={SAHW.title[language]}>
          <Text style={[styles.body, { color: colors.textPrimary }]}>{SAHW.when[language]}</Text>
          {SAHW.how.map((item, index) => (
            <View key={index} style={styles.numbered}>
              <Text style={[styles.number, { color: colors.accent }]}>{index + 1}</Text>
              <Text style={[styles.body, { color: colors.textPrimary }]}>{item[language]}</Text>
            </View>
          ))}
          <Text
            style={[styles.callout, { backgroundColor: colors.surface, color: colors.textPrimary }]}
          >
            {SAHW.doubt[language]}
          </Text>
        </Fold>

        <Text style={[styles.footnote, { color: colors.textSecondary }]}>
          {GUIDE_NOTE[language]}
        </Text>
      </ScrollView>
    </SafeArea>
  );
}

function Fold({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={[styles.fold, { borderColor: colors.divider }]}>
      <Tap
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.foldHead, pressed && styles.pressed]}
      >
        <Text style={[styles.foldTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Feather
          name={open ? 'chevron-up' : 'chevron-down'}
          size={22}
          color={colors.textSecondary}
        />
      </Tap>
      {open && <View style={styles.foldBody}>{children}</View>}
    </View>
  );
}

function Bullet({ children }: { children: string }) {
  const colors = useColors();
  return (
    <View style={styles.numbered}>
      <View style={[styles.bullet, { backgroundColor: colors.accent }]} />
      <Text style={[styles.body, { color: colors.textPrimary }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl * 2 },
  title: { fontFamily: SERIF_FONT, fontSize: 32, marginTop: spacing.sm },
  subtitle: { fontSize: 17, lineHeight: 24, marginTop: 4, marginBottom: spacing.md },
  switch: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: spacing.lg },
  switchItem: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: { fontSize: 17, fontWeight: '600' },
  hero: { rowGap: spacing.sm, marginTop: spacing.sm, marginBottom: spacing.md },
  strip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  heroTitle: { fontSize: 20, lineHeight: 26, fontWeight: '600', marginTop: spacing.sm },
  heroText: { fontSize: 17, lineHeight: 24 },
  go: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm,
    minHeight: 64,
    borderRadius: 22,
    marginTop: spacing.sm,
  },
  goText: { fontSize: 19, fontWeight: '600' },
  section: { fontFamily: SERIF_SEMI, fontSize: 20, marginTop: spacing.md },
  note: { fontSize: 16, lineHeight: 23, marginTop: 4, marginBottom: spacing.sm },
  planRow: {
    paddingVertical: spacing.sm,
    rowGap: spacing.xs,
  },
  planName: { fontFamily: SERIF_SEMI, fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  // Buttons, not pills: a square-ish corner and a play mark (pills are for choosing).
  chip: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
  },
  chipText: { fontSize: 16, fontWeight: '600' },
  fold: { marginTop: spacing.sm },
  foldHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
  },
  foldTitle: { fontFamily: SERIF_SEMI, fontSize: 20, flex: 1 },
  foldBody: { rowGap: spacing.sm, paddingBottom: spacing.md },
  numbered: { flexDirection: 'row', columnGap: spacing.sm, alignItems: 'flex-start' },
  number: { width: 20, fontSize: 17, lineHeight: 25, fontWeight: '600' },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8, marginHorizontal: 7 },
  body: { flex: 1, fontSize: 17, lineHeight: 25 },
  sub: { fontSize: 17, fontWeight: '600', marginTop: spacing.xs },
  callout: {
    fontSize: 17,
    lineHeight: 25,
    borderRadius: 14,
    padding: spacing.md,
    overflow: 'hidden',
  },
  inlineGo: {
    alignSelf: 'flex-start',
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  inlineGoText: { fontSize: 15, fontWeight: '600' },
  footnote: { fontSize: 15, lineHeight: 20, marginTop: spacing.xl },
  pressed: { opacity: 0.7 },
});
