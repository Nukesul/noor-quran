import AsyncStorage from '@react-native-async-storage/async-storage';
import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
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
  const partLabel = (part: PrayerPart) => `${part.rakats} ${t(`guide.part.${part.kind}`)}`;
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('guide.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('guide.title')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {women ? t('guide.subtitleWomen') : t('guide.subtitle')}
        </Text>
        <View style={[styles.switch, { backgroundColor: colors.surface }]}>
          {[false, true].map((value) => (
            <Pressable
              key={String(value)}
              onPress={() => choose(value)}
              accessibilityRole="button"
              accessibilityState={{ selected: women === value }}
              style={[styles.switchItem, women === value && { backgroundColor: colors.background }]}
            >
              <Text
                style={[
                  styles.switchText,
                  { color: women === value ? colors.textPrimary : colors.textSecondary },
                ]}
              >
                {value ? t('guide.women') : t('guide.men')}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() =>
            onPray({
              women,
              kind: 'fard',
              rakats: 2,
              title: `${t('prayer.fajr')} · ${t('guide.example')}`,
            })
          }
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.hero,
            { backgroundColor: colors.surface },
            pressed && styles.pressed,
          ]}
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
        </Pressable>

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
                  <Pressable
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
                        ? { backgroundColor: colors.textPrimary }
                        : { borderColor: colors.divider, borderWidth: 1 },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: main ? colors.background : colors.textPrimary },
                        part.weight === 'optional' && { color: colors.textSecondary },
                      ]}
                    >
                      {partLabel(part)}
                    </Text>
                  </Pressable>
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

        <Fold title={WUDU.title[language]} defaultOpen>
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

        <Fold title={WITR.title[language]}>
          <Text style={[styles.body, { color: colors.textPrimary }]}>{WITR.text[language]}</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>{WITR.qunut[language]}</Text>
          <Pressable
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
          </Pressable>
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
    </SafeAreaView>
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
      <Pressable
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
      </Pressable>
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
  subtitle: { fontSize: 15, marginTop: 4, marginBottom: spacing.md },
  switch: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: spacing.lg },
  switchItem: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: { fontSize: 15, fontWeight: '600' },
  hero: { borderRadius: 22, padding: spacing.lg, rowGap: spacing.sm },
  strip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  heroTitle: { fontFamily: SERIF_FONT, fontSize: 24, marginTop: spacing.sm },
  heroText: { fontSize: 15, lineHeight: 21 },
  go: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    marginTop: spacing.xs,
  },
  goText: { fontSize: 16, fontWeight: '600' },
  section: { fontFamily: SERIF_FONT, fontSize: 22, marginTop: spacing.xl },
  note: { fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: spacing.sm },
  planRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    rowGap: spacing.xs,
  },
  planName: { fontFamily: SERIF_SEMI, fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center' },
  chipText: { fontSize: 15, fontWeight: '600' },
  fold: { borderBottomWidth: StyleSheet.hairlineWidth, marginTop: spacing.sm },
  foldHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
  },
  foldTitle: { fontFamily: SERIF_SEMI, fontSize: 19, flex: 1 },
  foldBody: { rowGap: spacing.sm, paddingBottom: spacing.md },
  numbered: { flexDirection: 'row', columnGap: spacing.sm, alignItems: 'flex-start' },
  number: { width: 20, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8, marginHorizontal: 7 },
  body: { flex: 1, fontSize: 16, lineHeight: 22 },
  sub: { fontSize: 16, fontWeight: '600', marginTop: spacing.xs },
  callout: {
    fontSize: 15,
    lineHeight: 21,
    borderRadius: 14,
    padding: spacing.md,
    overflow: 'hidden',
  },
  inlineGo: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  inlineGoText: { fontSize: 15, fontWeight: '600' },
  footnote: { fontSize: 13, lineHeight: 19, marginTop: spacing.xl },
  pressed: { opacity: 0.7 },
});
