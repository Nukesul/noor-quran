import AsyncStorage from '@react-native-async-storage/async-storage';

import { backupFileName, isUserData, makeBackup, readBackup, type BackupError } from './backup';

async function userEntries() {
  const keys = (await AsyncStorage.getAllKeys()).filter(isUserData);
  return AsyncStorage.multiGet(keys);
}

/** On the web the browser downloads the file. */
export async function saveBackupFile(): Promise<'saved' | 'canceled'> {
  const now = new Date();
  const blob = new Blob([makeBackup(await userEntries(), now)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = backupFileName(now);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'saved';
}

export type PickedBackup =
  | { kind: 'ok'; entries: [string, string][]; savedAt: string }
  | { kind: 'error'; error: BackupError }
  | { kind: 'canceled' };

export function pickBackupFile(): Promise<PickedBackup> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve({ kind: 'canceled' });
      const read = readBackup(await file.text());
      resolve('error' in read ? { kind: 'error', error: read.error } : { kind: 'ok', ...read });
    };
    input.addEventListener('cancel', () => resolve({ kind: 'canceled' }));
    input.click();
  });
}

export async function restoreBackup(entries: [string, string][]): Promise<void> {
  const current = (await AsyncStorage.getAllKeys()).filter(isUserData);
  await AsyncStorage.multiRemove(current);
  await AsyncStorage.multiSet(entries);
  window.location.reload();
}
