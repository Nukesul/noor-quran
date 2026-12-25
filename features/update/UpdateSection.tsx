import { View } from 'react-native';

import { NavRow } from '../../components/NavRow';
import { APP_VERSION } from '../../constants/appVersion';
import { useTranslation } from '../../locales';
import { versionName } from '../../services/update/update';
import {
  checkForUpdate,
  OWN_BUILD,
  updatesSupported,
  useUpdate,
} from '../../services/update/updateStore';
import { UpdateCard } from './UpdateCard';

/** In Settings: which version this is, and whether there is a newer one. */
export function UpdateSection() {
  const { t } = useTranslation();
  const { phase, release } = useUpdate();
  const heard =
    phase === 'checking'
      ? t('update.checking')
      : phase === 'latest'
        ? t('update.latest')
        : phase === 'offline'
          ? t('update.offline')
          : t('update.check');
  return (
    <>
      <NavRow
        icon="refresh-cw"
        accent
        title={t('settings.versionRow', { version: versionName(APP_VERSION, OWN_BUILD) })}
        sub={updatesSupported && !release ? heard : undefined}
        onPress={updatesSupported && !release ? () => void checkForUpdate(true) : undefined}
        right={release ? <View /> : undefined}
      />
      <UpdateCard />
    </>
  );
}
