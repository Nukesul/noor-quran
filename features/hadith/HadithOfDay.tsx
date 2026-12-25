import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { View } from 'react-native';

import { NavRow } from '../../components/NavRow';
import { useTranslation } from '../../locales';
import { useColors } from '../../theme';
import { DailyHadithCard } from './DailyHadithCard';

/** The hadith of the day: one quiet line among the hadiths; a tap opens its words right there. */
export function HadithOfDay({
  onOpen,
  onStudy,
}: {
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
  onStudy: (id: string) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <NavRow
        icon="sun"
        title={t('home.hadithOfDay')}
        onPress={() => setOpen((value) => !value)}
        right={
          <Feather
            name={open ? 'chevron-up' : 'chevron-down'}
            size={22}
            color={colors.textSecondary}
          />
        }
      />
      {open && <DailyHadithCard alone onOpen={onOpen} onStudy={onStudy} />}
    </View>
  );
}
