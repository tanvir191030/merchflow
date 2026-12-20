'use client';

import * as React from 'react';
import type { DispatchMode } from '@/types/common';
import { useCapabilities } from './capabilities-provider';

interface DispatchModeContextValue {
  mode: DispatchMode;
  setMode: (next: DispatchMode) => void;
  liveAvailable: boolean;
}

const DispatchModeContext = React.createContext<DispatchModeContextValue | null>(
  null,
);

const COOKIE_NAME = 'mf_dispatch_mode';
const ONE_YEAR_SEC = 60 * 60 * 24 * 365;

export function DispatchModeProvider({
  initialMode,
  children,
}: {
  initialMode: DispatchMode;
  children: React.ReactNode;
}) {
  const capabilities = useCapabilities();
  const liveAvailable = capabilities.liveDispatchAvailable;

  const [mode, setModeState] = React.useState<DispatchMode>(() =>
    initialMode === 'live' && liveAvailable ? 'live' : 'simulation',
  );

  const setMode = React.useCallback(
    (next: DispatchMode) => {
      const resolved: DispatchMode =
        next === 'live' && liveAvailable ? 'live' : 'simulation';
      setModeState(resolved);
      if (typeof document !== 'undefined') {
        document.cookie = `${COOKIE_NAME}=${resolved}; path=/; max-age=${ONE_YEAR_SEC}; samesite=lax`;
      }
    },
    [liveAvailable],
  );

  const value = React.useMemo(
    () => ({ mode, setMode, liveAvailable }),
    [mode, setMode, liveAvailable],
  );

  return (
    <DispatchModeContext.Provider value={value}>
      {children}
    </DispatchModeContext.Provider>
  );
}

export function useDispatchModeContext(): DispatchModeContextValue {
  const ctx = React.useContext(DispatchModeContext);
  if (!ctx) {
    throw new Error(
      'useDispatchMode must be used inside DispatchModeProvider',
    );
  }
  return ctx;
}
