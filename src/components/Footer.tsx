import React from 'react';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSelectedDino } from '../context/GameContext.tsx';

export const Footer: React.FC = () => {
  const { theme } = useSettings();
  const { selectedDino, status } = useSelectedDino();

  const themeLabel = theme === 'dark' ? 'Ночная' : 'Светлая';
  const runnerLabel = status === 'ready' && selectedDino ? selectedDino.name : 'Классический Дино';

  return (
    <footer className="footer-info">
      <p>
        Прыгай пробелом или стрелкой вверх • Тема: {themeLabel} • Бегун: {runnerLabel}
      </p>
    </footer>
  );
};
