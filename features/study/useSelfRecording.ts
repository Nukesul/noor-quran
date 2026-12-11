import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';

export interface SelfRecording {
  recording: boolean;
  /** A recording exists and can be listened to. */
  hasRecording: boolean;
  playingBack: boolean;
  /** The microphone was refused; reciting works without recording. */
  denied: boolean;
  start: () => void;
  stop: () => void;
  playBack: () => void;
}

/**
 * Record yourself reciting and listen back, to compare with the reciter by
 * ear. The recording stays on the phone (the cache folder) and is never sent
 * anywhere; a new item starts without one.
 */
export function useSelfRecording(itemKey: string): SelfRecording {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [uri, setUri] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const player = useAudioPlayer(uri ? { uri } : null);
  const playerStatus = useAudioPlayerStatus(player);

  useEffect(() => {
    setUri(null);
  }, [itemKey]);

  const start = useCallback(() => {
    void (async () => {
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted) {
          setDenied(true);
          return;
        }
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
      } catch {
        setDenied(true);
      }
    })();
  }, [recorder]);

  const stop = useCallback(() => {
    void (async () => {
      try {
        await recorder.stop();
        setUri(recorder.uri);
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      } catch {
        // Nothing was recorded.
      }
    })();
  }, [recorder]);

  const playBack = useCallback(() => {
    if (!uri) return;
    void player.seekTo(0).then(() => player.play());
  }, [player, uri]);

  return {
    recording: recorderState.isRecording,
    hasRecording: uri !== null,
    playingBack: playerStatus.playing,
    denied,
    start,
    stop,
    playBack,
  };
}
