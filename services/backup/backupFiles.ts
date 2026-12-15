import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { Directory, File } from 'expo-file-system';

import { backupFileName, isUserData, makeBackup, readBackup, type BackupError } from './backup';

async function userEntries() {
  const keys = (await AsyncStorage.getAllKeys()).filter(isUserData);
  return AsyncStorage.multiGet(keys);
}

/** Writes the backup into a folder the person picks (Android: the system folder picker). */
export async function saveBackupFile(): Promise<'saved' | 'canceled'> {
  const now = new Date();
  const text = makeBackup(await userEntries(), now);
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return 'canceled';
  }
  folder.createFile(backupFileName(now), 'application/json').write(text);
  return 'saved';
}

export type PickedBackup =
  | { kind: 'ok'; entries: [string, string][]; savedAt: string }
  | { kind: 'error'; error: BackupError }
  | { kind: 'canceled' };

export async function pickBackupFile(): Promise<PickedBackup> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', '*/*'] });
  if (picked.canceled) return { kind: 'canceled' };
  const read = readBackup(await picked.result.text());
  return 'error' in read ? { kind: 'error', error: read.error } : { kind: 'ok', ...read };
}

/** Replaces everything the learner made with the backup, then restarts the app to load it. */
export async function restoreBackup(entries: [string, string][]): Promise<void> {
  const current = (await AsyncStorage.getAllKeys()).filter(isUserData);
  await AsyncStorage.multiRemove(current);
  await AsyncStorage.multiSet(entries);
  await reloadAppAsync('Backup restored');
}
