import { useRef, useCallback, useEffect, useState } from 'react';

export const DEFAULT_COUNTDOWN_TRACKS = {
  3: '/drumroll-3s.mp3',
  5: '/drumroll.mp3',
  10: '/drumroll-10s.mp3',
};

export const getDefaultCountdownAudioUrl = duration =>
  DEFAULT_COUNTDOWN_TRACKS[duration] || '/drumroll.mp3';

const isBuiltInCountdown = src =>
  Object.values(DEFAULT_COUNTDOWN_TRACKS).includes(src);

// Keep media elements per page. Sharing preload flags across pages skipped
// loading audio into the new page's elements, especially after a preview.
export default function useAudio() {
  const elements = useRef({});
  const unlocked = useRef(false);
  const timers = useRef(new Set());
  const context = useRef(null);
  const [isAudioUnlocked, setUnlocked] = useState(false);
  const [status, setStatus] = useState({ countdown: 'idle', celebration: 'idle' });

  const ensure = useCallback((type, url) => {
    const src = url || (type === 'countdown' ? '/drumroll.mp3' : '/celebration.mp3');
    let audio = elements.current[type];
    if (!audio) {
      audio = new Audio();
      audio.preload = 'auto';
      audio.volume = 0.85;
      elements.current[type] = audio;
      audio.addEventListener('canplay', () => {
        if (elements.current[type] === audio) {
          setStatus(prev => ({
            ...prev,
            [type]: audio.dataset.fallback === 'true' ? 'fallback' : 'ready',
          }));
        }
      });
      audio.addEventListener('error', () => {
        if (elements.current[type] !== audio) return;
        const fallback = type === 'countdown' ? '/drumroll.mp3' : '/celebration.mp3';
        if (audio.dataset.source !== fallback && audio.dataset.fallback !== 'true') {
          audio.dataset.fallback = 'true';
          audio.src = fallback;
          audio.load();
          if (audio.dataset.playing === 'true') {
            audio.play().catch(() => setStatus(prev => ({ ...prev, [type]: 'error' })));
          }
        } else {
          setStatus(prev => ({ ...prev, [type]: 'error' }));
        }
      });
    }
    if (audio.dataset.source !== src) {
      audio.dataset.source = src;
      audio.dataset.fallback = 'false';
      audio.dataset.priming = 'false';
      audio.src = src;
      setStatus(prev => ({ ...prev, [type]: 'loading' }));
      audio.load();
    }
    return audio;
  }, []);

  const unlockAudio = useCallback(() => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        context.current ||= new AudioContextClass();
        context.current.resume().catch(() => {});
      }
      unlocked.current = true;
      setUnlocked(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  // Prime the actual elements on a user gesture, before any async request or timer.
  // Keep muted=false with volume=0 during priming so WebKit/Safari lifts its
  // unmuted-audio playback restriction synchronously inside the user gesture.
  const primeAudioPlayback = useCallback(
    (countdownUrl, celebrationUrl) => {
      for (const [type, url] of [
        ['countdown', countdownUrl],
        ['celebration', celebrationUrl],
      ]) {
        const audio = ensure(type, url);
        if (
          audio.dataset.primed === 'true' ||
          audio.dataset.priming === 'true' ||
          audio.dataset.playing === 'true'
        ) {
          continue;
        }
        audio.dataset.priming = 'true';
        audio.muted = false;
        audio.volume = 0;
        audio
          .play()
          .then(() => {
            audio.dataset.priming = 'false';
            audio.dataset.primed = 'true';
            if (audio.dataset.playing !== 'true') {
              audio.pause();
              try {
                audio.currentTime = 0;
              } catch {
                // Ignore seek before metadata is loaded (WebKit)
              }
            }
            audio.muted = false;
            audio.volume = 0.85;
          })
          .catch(() => {
            audio.dataset.priming = 'false';
            audio.muted = false;
            audio.volume = 0.85;
          });
      }
    },
    [ensure]
  );

  const play = useCallback(
    (type, url, duration, fullDuration) => {
      const audio = ensure(type, url);
      audio.dataset.playing = 'true';
      audio.muted = false;
      audio.volume = 0.85;
      audio.playbackRate = 1;

      if (type === 'countdown') {
        const builtIn = isBuiltInCountdown(audio.dataset.source);
        audio.loop = !builtIn;
        const seekOffset =
          builtIn && fullDuration && duration && fullDuration > duration
            ? Math.max(0, fullDuration - duration)
            : 0;
        if (Math.abs((audio.currentTime || 0) - seekOffset) > 0.05) {
          try {
            audio.currentTime = seekOffset;
          } catch {
            // Ignore seek before metadata is loaded (WebKit)
          }
        }
      } else if ((audio.currentTime || 0) > 0.05) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek before metadata is loaded (WebKit)
        }
      }

      if (!unlocked.current) return;
      const attemptPlay = (canRetry = true) => {
        audio.play().catch(err => {
          if (canRetry && err?.name === 'AbortError' && audio.dataset.playing === 'true') {
            if (audio.readyState >= 3) {
              setTimeout(() => {
                if (audio.dataset.playing === 'true') attemptPlay(false);
              }, 0);
            } else {
              audio.addEventListener(
                'canplay',
                () => {
                  if (audio.dataset.playing === 'true') attemptPlay(false);
                },
                { once: true }
              );
            }
            return;
          }
          setStatus(prev => ({ ...prev, [type]: 'error' }));
        });
      };
      attemptPlay(true);

      if (duration) {
        const timer = setTimeout(() => {
          audio.pause();
          audio.dataset.playing = 'false';
          timers.current.delete(timer);
        }, duration * 1000 + 140);
        timers.current.add(timer);
      }
    },
    [ensure]
  );

  const playDrumroll = useCallback(
    (url, duration, fullDuration) => {
      for (const timer of timers.current) clearTimeout(timer);
      timers.current.clear();
      play('countdown', url, duration, fullDuration);
    },
    [play]
  );

  const playCelebration = useCallback(
    url => {
      if (elements.current.countdown) {
        elements.current.countdown.pause();
        elements.current.countdown.dataset.playing = 'false';
      }
      play('celebration', url);
    },
    [play]
  );

  const stopAudio = useCallback(() => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current.clear();
    for (const audio of Object.values(elements.current)) {
      audio.dataset.playing = 'false';
      audio.pause();
      audio.currentTime = 0;
    }
  }, []);

  useEffect(
    () => () => {
      stopAudio();
      for (const audio of Object.values(elements.current)) {
        audio.removeAttribute('src');
        audio.load();
      }
      elements.current = {};
      context.current?.close().catch(() => {});
      context.current = null;
    },
    [stopAudio]
  );

  const preloadDrumroll = useCallback(url => ensure('countdown', url), [ensure]);
  const preloadCelebration = useCallback(url => ensure('celebration', url), [ensure]);
  const values = Object.values(status);
  const audioStatus = values.includes('error')
    ? 'error'
    : values.includes('loading')
      ? 'loading'
      : values.includes('fallback')
        ? 'fallback'
        : values.every(value => value === 'idle')
          ? 'idle'
          : 'ready';

  return {
    unlockAudio,
    isAudioUnlocked,
    primeAudioPlayback,
    preloadDrumroll,
    preloadCelebration,
    playDrumroll,
    playCelebration,
    stopAudio,
    audioStatus,
  };
}
