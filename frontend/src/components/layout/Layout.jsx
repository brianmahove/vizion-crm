import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../common/NotificationBell';
import styles from './Layout.module.css';

const nav = [
  { to: '/dashboard', icon: '▦', label: 'Dashboard' },
  { to: '/clients', icon: '👥', label: 'Clients' },
  { to: '/leads', icon: '🎯', label: 'Leads' },
  { to: '/projects', icon: '📁', label: 'Projects' },
  { to: '/invoices', icon: '🧾', label: 'Invoices' },
  { to: '/notifications', icon: '🔔', label: 'Notifications' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
        <div className={styles.logo}>
          {!collapsed && <span>Vizion <strong>CRM</strong></span>}
          {collapsed && <span>V</span>}
        </div>
        <nav className={styles.nav}>
          {nav.map(({ to, icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
              title={collapsed ? label : undefined}
            >
              <span className={styles.icon}>{icon}</span>
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
        <button className={styles.collapseBtn} onClick={() => setCollapsed(c => !c)}>
          {collapsed ? '→' : '←'}
        </button>
        <div className={styles.userArea}>
          {!collapsed && <span className={styles.userName}>{user?.full_name}</span>}
          <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">⏏</button>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.header}>
          <div />
          <div className={styles.headerRight}>
            <NotificationBell />
            <span className={styles.headerUser}>{user?.full_name}</span>
          </div>
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
