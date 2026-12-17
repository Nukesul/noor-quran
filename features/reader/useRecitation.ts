import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';

import { LOAD_TIMEOUT_MS, PLAYBACK_RATES, RECITATION_URLS } from '../../services/audio/recitation';
import { localAyahUri } from '../../services/offline/offlineAudio';

const KEEP_AWAKE_TAG = 'noorquran.recitation';

export interface Recitation {
  /** The ayah being recited, or null when nothing is. */
  ayah: number | null;
  isPlaying: boolean;
  /** Waiting for the audio to arrive. */
  isLoading: boolean;
  /** No source answered for the current ayah. */
  failed: boolean;
  rate: number;
  /** Repeat the current ayah instead of moving on. */
  repeat: boolean;
  /** Seconds into the current ayah, and its length (0 until known). */
  position: number;
  duration: number;
  playFrom: (ayah: number) => void;
  /** Plays one ayah over and over. */
  playRepeating: (ayah: number) => void;
  setRate: (rate: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  cycleRate: () => void;
  toggleRepeat: () => void;
  stop: () => void;
}

/**
 * Continuous recitation for the Reader.
 *
 * Plays one ayah after another to the end of the surah, or one ayah over and
 * over when repeat is on. The screen stays awake while it plays, so listening
 * along does not mean tapping the phone every thirty seconds.
 */
/**
 * `title` names the surah on the lock screen and in the media notification,
 * which also keeps Android playing when the app is in the background.
 */
export function useRecitation(surahNumber: number, versesCount: number, title = ''): Recitation {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const [ayah, setAyah] = useState<number | null>(null);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [rate, setRate] = useState<number>(1);
  const [repeat, setRepeat] = useState(false);

  // Whether the listener wants sound. Survives the gap between one ayah ending
  // and the next one loading, when the player itself reports "not playing".
  const wantsPlay = useRef(false);
  const [wantsPlayState, setWantsPlayState] = useState(false);

  const setWants = useCallback((value: boolean) => {
    wantsPlay.current = value;
    setWantsPlayState(value);
  }, []);

  useEffect(() => {
    // Keep reciting with the screen off or another app open, like any audio player.
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => undefined);
  }, []);

  // Lock-screen controls: on Android they are what keeps playback alive past
  // ~3 minutes in the background. Shown while reciting, cleared when stopped.
  useEffect(() => {
    try {
      if (wantsPlayState && ayah !== null)
        player.setActiveForLockScreen(true, {
          title: title ? `${title} · ${ayah}` : String(ayah),
          artist: 'Mishary Alafasy',
          albumTitle: 'Noor Quran',
        });
      else player.setActiveForLockScreen(false);
    } catch {
      // Older players without lock-screen support still play in the foreground.
    }
  }, [player, wantsPlayState, ayah, title]);

  // Load the current ayah from the current source.
  useEffect(() => {
    if (ayah === null) return;
    // A downloaded ayah plays from the phone; otherwise the hosts, in order.
    const url =
      (sourceIndex === 0 ? localAyahUri(surahNumber, ayah) : null) ??
      RECITATION_URLS[sourceIndex]?.(surahNumber, ayah);
    if (!url) return;

    try {
      player.replace(url);
    } catch {
      setFailed(true);
    }
  }, [player, surahNumber, ayah, sourceIndex]);

  // A source that does not load in time hands over to the next one.
  useEffect(() => {
    if (ayah === null || status.isLoaded || failed) return;

    const timer = setTimeout(() => {
      if (sourceIndex + 1 < RECITATION_URLS.length) setSourceIndex(sourceIndex + 1);
      else {
        setFailed(true);
        setWants(false);
      }
    }, LOAD_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [ayah, status.isLoaded, failed, sourceIndex, setWants]);

  // Start as soon as the audio is there, at the chosen speed.
  useEffect(() => {
    if (!status.isLoaded || !wantsPlay.current || status.playing) return;
    try {
      player.setPlaybackRate(rate);
    } catch {
      // Older players ignore the rate; playing at 1× is still playing.
    }
    player.play();
    // Only when a new ayah finishes loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.isLoaded, ayah, sourceIndex]);

  // End of an ayah: the same one again, the next one, or the end of the surah.
  // Keyed on the status object itself: `didJustFinish` can still read true on
  // the render after we have already moved on, and acting on it twice would
  // skip an ayah.
  const latest = useRef({ ayah, repeat, versesCount });
  latest.current = { ayah, repeat, versesCount };
  const handledStatus = useRef<typeof status | null>(null);

  useEffect(() => {
    if (!status.didJustFinish || handledStatus.current === status) return;
    handledStatus.current = status;

    const current = latest.current;
    if (current.ayah === null) return;

    if (current.repeat) {
      void player.seekTo(0).then(() => player.play());
      return;
    }

    if (current.ayah < current.versesCount) {
      setSourceIndex(0);
      setFailed(false);
      setAyah(current.ayah + 1);
    } else {
      setWants(false);
    }
  }, [status, player, setWants]);

  // Keep the screen on while reciting; let it sleep as usual otherwise.
  useEffect(() => {
    if (!wantsPlayState) return;
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    return () => {
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    };
  }, [wantsPlayState]);

  const playFrom = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), versesCount);
      setWants(true);
      setFailed(false);
      setSourceIndex(0);

      if (clamped === ayah && player.isLoaded) {
        void player.seekTo(0).then(() => player.play());
        return;
      }
      setAyah(clamped);
    },
    [ayah, player, versesCount, setWants],
  );

  const toggle = useCallback(() => {
    if (ayah === null) return;
    if (wantsPlay.current) {
      setWants(false);
      player.pause();
    } else {
      setWants(true);
      if (failed) playFrom(ayah);
      else if (player.isLoaded) player.play();
    }
  }, [ayah, failed, player, playFrom, setWants]);

  const next = useCallback(() => {
    if (ayah !== null && ayah < versesCount) playFrom(ayah + 1);
  }, [ayah, versesCount, playFrom]);

  const previous = useCallback(() => {
    if (ayah === null) return;
    // Like any player: early in an ayah goes back one, later restarts it.
    if (status.currentTime > 2 || ayah === 1) playFrom(ayah);
    else playFrom(ayah - 1);
  }, [ayah, status.currentTime, playFrom]);

  const cycleRate = useCallback(() => {
    const index = PLAYBACK_RATES.indexOf(rate as (typeof PLAYBACK_RATES)[number]);
    const nextRate = PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length];
    setRate(nextRate);
    try {
      player.setPlaybackRate(nextRate);
    } catch {
      // See above.
    }
  }, [rate, player]);

  const setRateDirect = useCallback(
    (nextRate: number) => {
      setRate(nextRate);
      try {
        player.setPlaybackRate(nextRate);
      } catch {
        // See above.
      }
    },
    [player],
  );

  const playRepeating = useCallback(
    (target: number) => {
      setRepeat(true);
      playFrom(target);
    },
    [playFrom],
  );

  const toggleRepeat = useCallback(() => setRepeat((value) => !value), []);

  const stop = useCallback(() => {
    setWants(false);
    try {
      player.pause();
    } catch {
      // Already released.
    }
    setAyah(null);
  }, [player, setWants]);

  return {
    ayah,
    isPlaying: wantsPlayState && !failed,
    isLoading: wantsPlayState && !status.isLoaded && !failed,
    failed,
    rate,
    repeat,
    position: ayah === null ? 0 : status.currentTime,
    duration: ayah === null ? 0 : status.duration,
    playFrom,
    playRepeating,
    setRate: setRateDirect,
    toggle,
    next,
    previous,
    cycleRate,
    toggleRepeat,
    stop,
  };
}
