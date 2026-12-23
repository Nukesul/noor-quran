import { Sheet } from '../../components/Sheet';
import { useTranslation } from '../../locales';
import { DailyHadithCard } from './DailyHadithCard';

/** The hadith of the day, opened from its row at the foot of Today. */
export function HadithSheet({
  shown,
  onClose,
  onOpen,
  onStudy,
}: {
  shown: boolean;
  onClose: () => void;
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
  onStudy: (id: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet shown={shown} title={t('home.hadithOfDay')} onClose={onClose}>
      <DailyHadithCard
        alone
        onOpen={(collection, book, number) => {
          onClose();
          onOpen(collection, book, number);
        }}
        onStudy={(id) => {
          onClose();
          onStudy(id);
        }}
      />
    </Sheet>
  );
}
