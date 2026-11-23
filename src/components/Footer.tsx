import React from 'react';

export const Footer: React.FC = React.memo(() => {
  return (
    <footer className="footer-info">
      <p>Прыгай пробелом или стрелкой вверх • Игра сохраняется автоматически</p>
    </footer>
  );
});

Footer.displayName = 'Footer';
