import {
  Bell,
  Building2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Logo } from './Brand.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function Layout() {
  const { user, logout, alertCount } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isManager = user?.role === 'MANAGER';

  const navItems = isManager
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/units', label: 'Units', icon: Building2 },
        { to: '/requests', label: 'Maintenance', icon: Wrench },
        { to: '/rent-bulk', label: 'Bulk rent', icon: FileSpreadsheet },
        { to: '/alerts', label: 'Alerts', icon: Bell, badge: alertCount },
      ]
    : [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/requests', label: 'My requests', icon: Wrench },
      ];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex h-full w-[264px] flex-col bg-brand-950 text-cream-100">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <button type="button" onClick={() => navigate('/dashboard')} className="text-left">
          <Logo tone="light" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-cream-200/60 hover:bg-white/10 hover:text-cream-50 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cream-50/10 text-cream-50'
                    : 'text-cream-200/60 hover:bg-white/5 hover:text-cream-50'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 stroke-[1.75]" />
                {item.label}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-semibold tabular-nums text-white">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-brand-700 text-xs font-semibold text-cream-50">
            {initials(user?.name)}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-cream-50">{user?.name}</div>
            <div className="truncate text-xs text-cream-200/50">{user?.email}</div>
          </div>
        </div>
        <div className="mb-3 inline-block rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-cream-200/70">
          {isManager ? 'Property Manager' : 'Maintenance Contractor'}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-cream-100 transition-colors hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="hidden shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50">{sidebarContent}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-900/10 bg-cream-50 px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-ink/70 hover:bg-brand-900/5"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-lg font-semibold tracking-tight text-ink">Vasati</span>
          {isManager && alertCount > 0 ? (
            <NavLink
              to="/alerts"
              className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold tabular-nums text-rose-700"
            >
              <Bell className="h-3.5 w-3.5" />
              {alertCount}
            </NavLink>
          ) : (
            <span className="w-8" />
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
