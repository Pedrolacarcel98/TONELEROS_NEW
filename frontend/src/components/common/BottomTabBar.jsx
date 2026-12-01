import React from 'react';
import styles from './BottomTabBar.module.css';

const TABS = [
  { label: 'Inicio', hash: '#/', icon: '🏠' },
  { label: 'Agenda', hash: '#/events', icon: '📅' },
  { label: 'Vacas', hash: '#/vacations', icon: '🏖️' },
  { label: 'Docs', hash: '#/documents', icon: '📄' },
  { label: 'Finanzas', hash: '#/finance', icon: '📊' },
];

export const BottomTabBar = ({ currentHash = '#/' }) => {
  const isHome = currentHash === '#/' || currentHash === '' || currentHash === '#';

  const handleNav = (hash) => {
    window.location.hash = hash;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav className={styles.bottomNav} aria-label="Navegación principal móvil">
      {TABS.map((tab) => {
        const isActive =
          tab.hash === '#/'
            ? isHome
            : tab.hash === '#/finance'
              ? currentHash === '#/finance' || currentHash === '#/stats'
              : currentHash === tab.hash ||
                currentHash.startsWith(`${tab.hash}?`) ||
                currentHash.startsWith(`${tab.hash}/`);

        return (
          <button
            key={tab.hash}
            type="button"
            className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ''}`}
            onClick={() => handleNav(tab.hash)}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className={styles.tabIcon} aria-hidden="true">
              {tab.icon}
            </span>
            <span className={styles.tabLabel}>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomTabBar;
