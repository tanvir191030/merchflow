'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

const INTRO_DURATION_MS = 2200;

const LazyTextileSplash = dynamic(
  () => import('./textile-splash').then((m) => m.TextileSplash),
  { ssr: false },
);

interface IntroContextValue {
  replayIntro: () => void;
  isPlaying: boolean;
}

const IntroContext = React.createContext<IntroContextValue>({
  replayIntro: () => {},
  isPlaying: false,
});

export function useIntro() {
  return React.useContext(IntroContext);
}

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = React.useState(false);
  const [hasLoadedSplash, setHasLoadedSplash] = React.useState(false);
  const [runKey, setRunKey] = React.useState(0);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const startIntro = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setHasLoadedSplash(true);
    setRunKey((k) => k + 1);
    setVisible(true);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timerRef.current = setTimeout(
      () => setVisible(false),
      reduced ? 650 : INTRO_DURATION_MS,
    );
  }, []);

  const dismiss = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setVisible(false);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = React.useMemo(
    () => ({ replayIntro: startIntro, isPlaying: visible }),
    [startIntro, visible],
  );

  return (
    <IntroContext.Provider value={value}>
      {children}
      {hasLoadedSplash && (
        <LazyTextileSplash
          visible={visible}
          runKey={runKey}
          onSkip={dismiss}
        />
      )}
    </IntroContext.Provider>
  );
}
