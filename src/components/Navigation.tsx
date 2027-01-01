import React from 'react';
import { NavLink } from 'react-router';

export const Navigation: React.FC = () => {
  return (
    <nav className="main-nav" aria-label="Основная навигация">
      <NavLink
        to="/"
        end
        className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
      >
        🦖 Игра
      </NavLink>
      <NavLink
        to="/catalog"
        className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
      >
        🦕 Каталог динозавров
      </NavLink>
    </nav>
  );
};
