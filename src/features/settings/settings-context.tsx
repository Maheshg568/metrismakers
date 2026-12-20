'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SEED_SETTINGS } from '@/data/seed';
import { settingsRepository } from '@/services';
import type { StoreSettings } from '@/types/domain';

interface SettingsContextValue {
  settings: StoreSettings;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  updateSettings: (next: StoreSettings) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: SEED_SETTINGS,
  isLoading: false,
  refreshSettings: async () => {},
  updateSettings: async () => {},
});

export function StoreSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const loaded = await settingsRepository.get();
      setSettings(loaded);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (next: StoreSettings) => {
    const saved = await settingsRepository.update(next);
    setSettings(saved);
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider
      value={{ settings, isLoading, refreshSettings, updateSettings }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(SettingsContext);
}
