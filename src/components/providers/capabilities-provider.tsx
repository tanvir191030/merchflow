'use client';

import * as React from 'react';
import type { Capabilities } from '@/types/api';

const CapabilitiesContext = React.createContext<Capabilities | null>(null);

export function CapabilitiesProvider({
  capabilities,
  children,
}: {
  capabilities: Capabilities;
  children: React.ReactNode;
}) {
  return (
    <CapabilitiesContext.Provider value={capabilities}>
      {children}
    </CapabilitiesContext.Provider>
  );
}

export function useCapabilities(): Capabilities {
  const ctx = React.useContext(CapabilitiesContext);
  if (!ctx) {
    throw new Error('useCapabilities must be used inside CapabilitiesProvider');
  }
  return ctx;
}
