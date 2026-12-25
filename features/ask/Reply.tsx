import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Reanimated from 'react-native-reanimated';

import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation, type TranslationKey } from '../../locales';
import type { Answer, Reply as Said } from '../../services/ask/answer';
import { AT, factById, isAboutApp, type Room } from '../../services/ask/facts';
import { helpNumber } from '../../services/ask/help';
import { worth } from '../../services/ask/quranIndex';
import { ayahsIn, hadithsIn } from '../../services/ask/refs';
import { SUMMARIES } from '../../services/ask/summaries';
import type { Act } from '../../services/ask/talk';
import type { PrayerName } from '../../services/prayer/prayerTimes';
import { PRAYER_PLANS } from '../../services/prayerGuide/steps';
import { reportOf } from '../../services/hadith/narration';
import { type, useColors } from '../../theme';
import { ScanIcon } from '../halal/ScanIcon';
import {
  clock,
  countdown,
  dayLabel,
  days,
  duration,
  hijriLabel,
  upper,
  weekday,
} from '../prayer/format';
import { useSearchCorpus } from '../search/useSearchCorpus';
import {
  AyahCard,
  Big,
  Chip,
  HadithCard,
  MainButton,
  Note,
  Onward,
  rise,
  Say,
  Thinking,
  type FeatherName,
} from './pieces';
import { roomButton } from './rooms';

/** Bukhari and Muslim: the other collections need their grades beside them. */
const TRUSTED: readonly HadithCollection['id'][] = ['bukhari', 'muslim'];
const BUKHARI_MB = { ru: 8, en: 5 };
/** Results to begin with, and how many more at a tap. */
const FEW = 2;
const STEP = 5;

export interface Example {
  icon: FeatherName;
  title: string;
}

/** Where an answer can lead. */
export interface Doors {
  onAyah: (surah: number, ayah: number) => void;
  onHadith: (collection: HadithCollection['id'], book: number, number: number) => void;
  onRoom: (room: Room) => void;
  onAsk: (question: string) => void;
}

type Of<K extends Answer['kind']> = Extract<Answer, { kind: K }>;
type Speak = (text: string) => ReactNode;

/** What is said back to a greeting, to thanks, to "who are you". */
const wordsBack = (acts: Act[], t: (key: TranslationKey) => string) =>
  acts.map((act) => t(`ask.talk.${act}`)).join(' ');

/**
 * An answer, always built the same way: what is said, one source under it that
 * can be opened, at most one button, a question or two to go on with, and a
 * quiet line on what this answer is. The place of things is learned once.
 */
export function Reply({
  reply: { answer, greeted, meant },
  examples,
  doors,
}: {
  reply: Said;
  examples: Example[];
  doors: Doors;
}) {
  const { t, language } = useTranslation();
  const say: Speak = (text) => (
    <Say
      before={greeted.length > 0 ? wordsBack(greeted, t) : undefined}
      meant={meant}
      onAyah={doors.onAyah}
      onHadith={({ collection, book, number }) => doors.onHadith(collection, book, number)}
    >
      {text}
    </Say>
  );
  const room = (name: Room, icon?: ReactNode) => {
    const button = roomButton(name, t);
    return (
      <MainButton
        title={button.title}
        icon={icon ?? button.icon}
        onPress={() => doors.onRoom(name)}
      />
    );
  };

  switch (answer.kind) {
    case 'talk':
      return <TalkReply answer={answer} examples={examples} onAsk={doors.onAsk} />;
    case 'fact':
      return <FactReply id={answer.id} say={say} room={room} doors={doors} />;
    case 'guide':
      return (
        <>
          {say(t(answer.rakats ? 'ask.rakats' : 'ask.guide'))}
          {answer.rakats && <Rakats of={answer.prayer} />}
          {room('prayerGuide')}
        </>
      );
    case 'time': {
      const { at, until, running, meal, tomorrow, place } = answer;
      const name = t(`prayer.${answer.name}`);
      const now = new Date();
      const under = !running
        ? upper(countdown(now, at, t))
        : meal
          ? t('ask.iftarNow')
          : t('prayer.nowLeft', { time: duration(now, until!, t) });
      return (
        <>
          {say(meal ? t(`ask.${meal}`) : t(tomorrow ? 'ask.timeTomorrow' : 'ask.time', { name }))}
          <Big under={under}>{until && !meal ? `${clock(at)} – ${clock(until)}` : clock(at)}</Big>
          <Note index={4}>{t('ask.counted', { place })}</Note>
        </>
      );
    }
    case 'friday':
      return (
        <>
          {say(t('ask.friday'))}
          <Big
            under={`${dayLabel(answer.at, language)}. ${t('ask.counted', { place: answer.place })}`}
          >
            {clock(answer.at)}
          </Big>
          <Note index={4}>{t('ask.fridayNote')}</Note>
        </>
      );
    case 'now':
      return <NowReply answer={answer} say={say} />;
    case 'today':
      return (
        <>
          {say(t('ask.today'))}
          <Big under={t('ask.hijriYear', { n: answer.hijri.year })}>
            {hijriLabel(answer.hijri, language)}
          </Big>
          <Note index={4}>{t('ask.calendar')}</Note>
        </>
      );
    case 'feast':
      return <FeastReply answer={answer} say={say} />;
    case 'noCity':
      return (
        <>
          {say(t('ask.noCity'))}
          {room('prayerSetup')}
        </>
      );
    case 'qibla':
      return (
        <>
          {say(t('ask.qibla'))}
          {room('qibla')}
        </>
      );
    case 'halal': {
      const { about } = answer;
      const verdict =
        about && about.status !== 'minor' ? ` — ${t(`ask.halal.${about.status}`)}` : '';
      return (
        <>
          {say(
            about
              ? `${about.title[language]}${verdict}. ${about.why[language]} ${t('ask.halal.whole')}`
              : t('ask.halal'),
          )}
          {room('halal', <HalalIcon />)}
        </>
      );
    }
    case 'ruling': {
      const summary = answer.about ? SUMMARIES[answer.about]?.[language] : undefined;
      const [ayah] = summary ? ayahsIn(summary) : [];
      return (
        <>
          {say(summary ? `${summary} ${t('ask.rulingAfter')}` : t('ask.ruling'))}
          {/* Sent to an imam, a person needs to know where to find one. */}
          {room('map')}
          {ayah && <AyahCard found={ayah} index={3} onOpen={doors.onAyah} />}
          <Like ids={answer.like} onAsk={doors.onAsk} />
        </>
      );
    }
    case 'verse':
      return <VerseReply answer={answer} say={say} onOpen={doors.onAyah} />;
    case 'found':
      return <FoundReply answer={answer} say={say} doors={doors} examples={examples} />;
    case 'nothing':
      return (
        <>
          {say(t('ask.nothing'))}
          <Like ids={answer.like} examples={examples} onAsk={doors.onAsk} />
        </>
      );
  }
}

function HalalIcon() {
  return <ScanIcon size={22} color={useColors().onAccent} />;
}

/** Questions of the app's own that may have been meant; or, with none, what one can ask. */
function Like({
  ids,
  examples = [],
  onAsk,
}: {
  ids: readonly string[];
  examples?: Example[];
  onAsk: (question: string) => void;
}) {
  const { t, language } = useTranslation();
  const questions = ids.flatMap((id) => factById(id)?.q[AT[language]] ?? []);
  const chips: Example[] =
    questions.length > 0 ? questions.map((title) => ({ icon: 'help-circle', title })) : examples;
  if (chips.length === 0) return null;
  return (
    <Onward title={questions.length > 0 ? t('ask.like') : undefined}>
      {chips.map((item, index) => (
        <Chip key={item.title} {...item} index={index + 3} onPress={() => onAsk(item.title)} />
      ))}
    </Onward>
  );
}

function TalkReply({
  answer: { acts },
  examples,
  onAsk,
}: {
  answer: Of<'talk'>;
  examples: Example[];
  onAsk: (question: string) => void;
}) {
  const { t } = useTranslation();
  // After a greeting alone: what may one ask here?
  const open = acts.every((act) => act === 'salam' || act === 'hello');
  const more = acts.some((act) => act !== 'bye' && act !== 'thanks');
  // "And how are you?" — two ways to answer that the books speak to.
  const next: Example[] = acts.includes('how')
    ? [
        { icon: 'heart', title: t('ask.feel1') },
        { icon: 'heart', title: t('ask.feel2') },
      ]
    : examples;
  return (
    <>
      <Say>{`${wordsBack(acts, t)}${open ? ` ${t('ask.talk.open')}` : ''}`}</Say>
      {more && <Like ids={[]} examples={next} onAsk={onAsk} />}
    </>
  );
}

function FactReply({
  id,
  say,
  room,
  doors,
}: {
  id: string;
  say: Speak;
  room: (name: Room) => ReactNode;
  doors: Doors;
}) {
  const { t, language } = useTranslation();
  const fact = factById(id);
  if (!fact) return null;
  const text = fact.a[AT[language]];
  const [ayah] = ayahsIn(text);
  const [hadith] = hadithsIn(text);
  const number =
    fact.call && helpNumber(fact.call, Intl.DateTimeFormat().resolvedOptions().timeZone);
  const next = (fact.next ?? []).flatMap((other) => factById(other) ?? []).slice(0, 2);
  return (
    <>
      {say(text)}
      {number && (
        // Only the dialler opens: the call itself is the person's to make.
        <MainButton
          icon="phone"
          title={t('ask.call', { n: number })}
          onPress={() => void Linking.openURL(`tel:${number}`)}
        />
      )}
      {fact.open && room(fact.open)}
      {/* One source is enough to see where it comes from; the others open from the words. */}
      {ayah ? (
        <AyahCard found={ayah} index={3} onOpen={doors.onAyah} />
      ) : (
        hadith && (
          <Chip
            icon="book"
            title={t('ask.hadithAt', {
              place: `${bookName(hadith.collection, language)}, ${hadith.number}`,
            })}
            index={3}
            onPress={() => doors.onHadith(hadith.collection, hadith.book, hadith.number)}
          />
        )
      )}
      {next.length > 0 && (
        <Onward title={t('ask.nextTo')}>
          {next.map((other, index) => (
            <Chip
              key={other.id}
              icon="help-circle"
              title={other.q[AT[language]]}
              index={index + 4}
              onPress={() => doors.onAsk(other.q[AT[language]])}
            />
          ))}
        </Onward>
      )}
      {!fact.call && !isAboutApp(id) && <Note index={6}>{t('ask.inShort')}</Note>}
    </>
  );
}

/** Which prayer it is, and whether one may pray: the clock of the city answers. */
function NowReply({ answer: { moment, place }, say }: { answer: Of<'now'>; say: Speak }) {
  const { t } = useTranslation();
  const counted = <Note index={4}>{t('ask.counted', { place })}</Note>;
  if (moment.kind === 'prayer')
    return (
      <>
        {say(t('ask.nowOpen'))}
        <Big under={`${t('prayer.ends')}: ${clock(moment.endsAt)}`}>
          {t(`prayer.${moment.prayer}`)}
        </Big>
        {counted}
      </>
    );
  if (moment.kind === 'forbidden')
    return (
      <>
        {say(t(`ask.nowClosed.${moment.window}`))}
        <Big under={upper(countdown(new Date(), moment.endsAt, t))}>{clock(moment.endsAt)}</Big>
        {counted}
      </>
    );
  const { name, at } = moment.next;
  return (
    <>
      {say(t('ask.nowBetween'))}
      <Big under={`${t(`prayer.${name}`)}, ${countdown(new Date(), at, t)}`}>{clock(at)}</Big>
      {counted}
    </>
  );
}

/** The parts of the prayers in their order, the obligatory ones in full colour. */
function Rakats({ of }: { of?: PrayerName }) {
  const { t } = useTranslation();
  const colors = useColors();
  const plans = PRAYER_PLANS.filter(({ prayer }) => !of || prayer === of);
  return (
    <Reanimated.View entering={rise(2)} style={styles.rakats}>
      {plans.map(({ prayer, parts }) => (
        <View key={prayer} accessible>
          <Text style={[type.heading, { color: colors.textPrimary }]}>{t(`prayer.${prayer}`)}</Text>
          <Text style={styles.parts}>
            {parts.map(({ kind, rakats, weight }, index) => {
              const owed = weight === 'fard' || weight === 'wajib';
              return (
                <Text
                  key={index}
                  style={[
                    owed && styles.strong,
                    { color: owed ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  {`${index > 0 ? ' + ' : ''}${rakats} ${t(`guide.part.${kind}`)}`}
                </Text>
              );
            })}
          </Text>
        </View>
      ))}
    </Reanimated.View>
  );
}

function FeastReply({
  answer: { feast, coming, fastingDay },
  say,
}: {
  answer: Of<'feast'>;
  say: Speak;
}) {
  const { t, language } = useTranslation();
  return (
    <>
      {say(
        fastingDay
          ? t('ask.fastingDay', { n: fastingDay })
          : coming.inDays === 0
            ? t('ask.dayIsHere')
            : t(`ask.until.${feast}`, { days: days(coming.inDays, language) }),
      )}
      {!fastingDay && (
        <>
          <Big under={weekday(coming.at, language)}>{dayLabel(coming.at, language)}</Big>
          <Note index={4}>{t(feast === 'ramadan' ? 'ask.moonRamadan' : 'ask.moon')}</Note>
        </>
      )}
    </>
  );
}

function VerseReply({
  answer: { surah, ayah },
  say,
  onOpen,
}: {
  answer: Of<'verse'>;
  say: Speak;
  onOpen: (surah: number, ayah: number) => void;
}) {
  const { t, surahName, versesLabel } = useTranslation();
  const summary = SURAH_INDEX[surah - 1];
  const name = surahName(summary);
  return (
    <>
      {say(
        ayah
          ? t('ask.ayah', { surah: name, n: ayah })
          : `${name}: ${t('ask.surah', { n: surah })}, ${versesLabel(summary.versesCount)}.`,
      )}
      <MainButton icon="book-open" title={t('ask.open')} onPress={() => onOpen(surah, ayah ?? 1)} />
      <AyahCard found={{ surah, ayah: ayah ?? 1 }} index={3} whole onOpen={onOpen} />
    </>
  );
}

function FoundReply({
  answer,
  say,
  doors,
  examples,
}: {
  answer: Of<'found'>;
  say: Speak;
  doors: Doors;
  examples: Example[];
}) {
  const { t, language } = useTranslation();
  const { about, ayahs, byTopic, hadithFirst, like, near, summary } = answer;
  const [ayahsShown, setAyahsShown] = useState(near || hadithFirst ? 0 : summary ? 1 : FEW);
  const [hadithsShown, setHadithsShown] = useState(hadithFirst ? FEW : 0);
  const books = language === 'en' ? 'en' : 'ru';
  const corpus = useSearchCorpus(null, books, TRUSTED);
  const state = corpus.hadithState.bukhari;
  const opening = TRUSTED.some((id) => corpus.hadithState[id] === 'loading');

  // Asked for hadiths, the answer waits until it is known whether they are on the phone.
  const [settled, setSettled] = useState(!hadithFirst || !opening);
  useEffect(() => {
    if (!opening) setSettled(true);
  }, [opening]);

  const hadiths = useMemo(() => {
    // Those the topic is known by go first, in their order.
    const place = new Map(answer.known?.map(([id, n], i) => [`${id} ${n}`, 1000 - i]));
    return (
      // Ranked like the ayahs, and all of them at once: the number said is the real one.
      (opening ? [] : TRUSTED.flatMap((id) => corpus.hadith[id] ?? []))
        .filter((entry) => !entry.note)
        .map((entry) => ({
          entry,
          score:
            place.get(`${entry.collection} ${entry.number}`) ??
            worth(entry.search, answer.terms[books], !byTopic),
        }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((item) => item.entry)
    );
  }, [answer, books, byTopic, corpus.hadith, opening]);

  if (!settled) return <Thinking />;

  if (near && ayahs.length === 0 && hadiths.length === 0 && !hadithFirst)
    return (
      <>
        {say(t('ask.nothing'))}
        <Like ids={like} examples={examples} onAsk={doors.onAsk} />
      </>
    );

  const missing = state === 'missing' || state === 'error';
  const words = (): string => {
    if (hadithFirst) {
      if (hadiths.length > 0)
        return t('ask.foundBoth', { about, h: hadiths.length, n: ayahs.length });
      if (missing) return t('ask.hadithNeeded', { n: ayahs.length });
      if (ayahs.length === 0) return t('ask.nothing');
    }
    if (near) return t('ask.foundNear');
    if (summary) return summary;
    return byTopic
      ? t('ask.foundTopic', { topic: about, n: ayahs.length })
      : t('ask.foundWords', { words: about, n: ayahs.length });
  };

  const ayahPart = (
    <View key="ayahs">
      {hadithFirst && ayahsShown > 0 && <Heading>{t('ask.ayahs')}</Heading>}
      {ayahs.slice(0, ayahsShown).map((found, index) => (
        <AyahCard
          key={`${found.surah}:${found.ayah}`}
          found={found}
          index={(index % STEP) + 1}
          onOpen={doors.onAyah}
        />
      ))}
    </View>
  );
  const hadithPart = (
    <View key="hadiths">
      {hadithsShown > 0 && hadiths.length > 0 && <Heading>{t('ask.hadith')}</Heading>}
      {hadiths.slice(0, hadithsShown).map((entry, index) => (
        <HadithCard
          key={`${entry.collection}${entry.number}`}
          place={`${bookName(entry.collection, language)}, ${entry.number}`}
          text={reportOf(entry.text)}
          index={(index % STEP) + 1}
          onOpen={() => doors.onHadith(entry.collection, entry.book, entry.number)}
        />
      ))}
    </View>
  );
  const shown = Math.min(ayahsShown, ayahs.length) + Math.min(hadithsShown, hadiths.length);
  const moreAyahs = ayahs.length - ayahsShown;
  const moreHadiths = hadiths.length - hadithsShown;
  const chips: ReactNode[] = [
    moreAyahs > 0 && (
      <Chip
        key="ayahs"
        icon="book-open"
        title={
          near
            ? t('ask.showNear')
            : ayahsShown === 0
              ? `${t('ask.ayahs')}: ${moreAyahs}`
              : t('ask.moreAyahs', { n: moreAyahs })
        }
        index={3}
        onPress={() => setAyahsShown((n) => n + (n === 0 ? FEW + 1 : STEP))}
      />
    ),
    moreHadiths > 0 && (
      <Chip
        key="hadiths"
        icon="book"
        title={t(hadithsShown === 0 ? 'ask.hadithOn' : 'ask.moreHadiths', { n: moreHadiths })}
        index={4}
        onPress={() => setHadithsShown((n) => n + (n === 0 ? FEW : STEP))}
      />
    ),
    // Offered where it was asked for, or where the ayahs gave nothing.
    missing && (hadithFirst || near) && (
      <Chip
        key="get"
        icon="download"
        title={t('ask.getHadith', { n: BUKHARI_MB[books] })}
        index={4}
        onPress={() => void corpus.downloadHadith('bukhari')}
      />
    ),
  ];
  const offered = chips.some(Boolean);

  return (
    <>
      {say(words())}
      {near && ayahsShown === 0 && <Like ids={like} onAsk={doors.onAsk} />}
      {hadithFirst ? [hadithPart, ayahPart] : [ayahPart, hadithPart]}
      {offered && <Onward>{hadithFirst ? chips.reverse() : chips}</Onward>}
      {settled && state === 'loading' && hadithFirst && (
        <Note index={0}>{t('ask.gettingHadith')}</Note>
      )}
      {summary && !hadithFirst ? (
        <Note index={5}>{t('ask.inShort')}</Note>
      ) : (
        shown > 0 && <Note index={5}>{t('ask.byWords')}</Note>
      )}
    </>
  );
}

function Heading({ children }: { children: string }) {
  const colors = useColors();
  return (
    <Text style={[type.heading, styles.heading, { color: colors.textPrimary }]}>{children}</Text>
  );
}

function bookName(id: HadithCollection['id'], language: string): string {
  const book = HADITH_COLLECTIONS.find((item) => item.id === id);
  return book ? (language === 'en' ? book.nameEn : book.nameRu) : id;
}

const styles = StyleSheet.create({
  heading: { marginTop: 10, marginBottom: 6 },
  strong: { fontWeight: '700' },
  rakats: { rowGap: 14, marginTop: 6, marginBottom: 14 },
  parts: { fontSize: 18, lineHeight: 27 },
});
