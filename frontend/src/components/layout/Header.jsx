import React from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Search } from 'lucide-react';
import styles from './Header.module.css';

const PAGE_TITLES = {
  '/dashboard': { title: 'Dashboard', sub: 'Overview of your HCP activity' },
  '/log-interaction': { title: 'Log Interaction', sub: 'Record a new HCP interaction via form or AI chat' },
  '/hcps': { title: 'HCP Directory', sub: 'Manage your healthcare professional profiles' },
  '/history': { title: 'Interaction History', sub: 'Review all past interactions' },
};

export default function Header() {
  const { pathname } = useLocation();
  const page = PAGE_TITLES[pathname] || { title: 'HCP CRM', sub: '' };

  return (
    <header className={styles.header} role="banner">
      <div className={styles.left}>
        <h1 className={styles.title}>{page.title}</h1>
        {page.sub && <p className={styles.sub}>{page.sub}</p>}
      </div>
      <div className={styles.right}>
        <button className={styles.iconBtn} aria-label="Search">
          <Search size={18} />
        </button>
        <button className={styles.iconBtn} aria-label="Notifications">
          <Bell size={18} />
          <span className={styles.dot} aria-hidden="true" />
        </button>
        <div className={styles.today}>
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>
    </header>
  );
}
