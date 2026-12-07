import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadSettings, saveSettings } from '../game/storage.ts';
import type { PlayerSettings, ThemeMode } from '../game/types.ts';

export interface SettingsContextValue extends PlayerSettings {
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export interface SettingsProviderProps {
  children: React.ReactNode;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({
  children,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
}) => {
  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings(storage));

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = settings.theme;
    }
  }, [settings.theme]);

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      setSettings((prev) => {
        if (prev.theme === theme) return prev;
        const next: PlayerSettings = { ...prev, theme };
        saveSettings(next, storage);
        return next;
      });
    },
    [storage],
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme: ThemeMode = prev.theme === 'light' ? 'dark' : 'light';
      const next: PlayerSettings = { ...prev, theme: nextTheme };
      saveSettings(next, storage);
      return next;
    });
  }, [storage]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      theme: settings.theme,
      setTheme,
      toggleTheme,
    }),
    [settings.theme, setTheme, toggleTheme],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings должен использоваться внутри SettingsProvider');
  }
  return ctx;
}
