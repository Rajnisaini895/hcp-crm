import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardPen,
  Users,
  History,
  Sparkles,
  Pill,
} from 'lucide-react';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/log-interaction', icon: ClipboardPen, label: 'Log Interaction' },
  { to: '/hcps', icon: Users, label: 'HCP Directory' },
  { to: '/history', icon: History, label: 'Interaction History' },
];

export default function Sidebar() {
  return (
    <aside className={styles.sidebar} aria-label="Main navigation">
      {/* Brand */}
      <div className={styles.brand}>
        <div className={styles.brandIcon}>
          <Pill size={20} />
        </div>
        <div>
          <span className={styles.brandName}>PharmaRep</span>
          <span className={styles.brandSub}>CRM · AI-First</span>
        </div>
      </div>

      {/* AI badge */}
      <div className={styles.aiBadge}>
        <Sparkles size={13} />
        <span>Powered by LangGraph + Groq</span>
      </div>

      {/* Navigation */}
      <nav className={styles.nav}>
        <p className={styles.navLabel}>Menu</p>
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className={styles.footer}>
        <div className={styles.repBadge}>
          <div className={styles.repAvatar}>SR</div>
          <div>
            <p className={styles.repName}>Field Rep</p>
            <p className={styles.repRole}>Northeast Territory</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
