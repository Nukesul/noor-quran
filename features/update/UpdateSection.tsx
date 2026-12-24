import { StyleSheet, Text, View } from 'react-native';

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
import { spacing, type, useColors } from '../../theme';
import { UpdateCard } from './UpdateCard';

/** In Settings: which version this is, and whether there is a newer one. */
export function UpdateSection() {
  const { t } = useTranslation();
  const colors = useColors();
  const { phase, release } = useUpdate();
  return (
    <View style={styles.box}>
      <Text style={[type.body, { color: colors.textPrimary }]}>
        {versionName(APP_VERSION, OWN_BUILD)}
      </Text>
      <UpdateCard />
      {updatesSupported && !release && (
        <NavRow
          icon="refresh-cw"
          title={t('update.check')}
          sub={
            phase === 'checking'
              ? t('update.checking')
              : phase === 'latest'
                ? t('update.latest')
                : phase === 'offline'
                  ? t('update.offline')
                  : undefined
          }
          onPress={() => void checkForUpdate(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { rowGap: spacing.sm } });
