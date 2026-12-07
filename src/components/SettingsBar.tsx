import React from 'react';
import { useSettings } from '../context/SettingsContext.tsx';

export const SettingsBar: React.FC = () => {
  const { theme, toggleTheme } = useSettings();

  return (
    <div className="settings-bar" role="region" aria-label="Настройки игры">
      <button
        type="button"
        className="chip-btn theme-toggle-btn"
        aria-pressed={theme === 'dark'}
        onClick={toggleTheme}
      >
        {theme === 'dark' ? '🌙 Ночная тема' : '☀️ Светлая тема'}
      </button>
    </div>
  );
};
