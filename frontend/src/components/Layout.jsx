import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/monitoring', label: 'Monitoring' },
  { to: '/alerts', label: 'Alerts & LED' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-slate-600 md:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label="Toggle navigation"
            >
              ☰
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-lg text-white">❄</div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-slate-900">Smart Cold Chain</p>
              <p className="text-xs text-slate-500">Sujet 06 · Team A</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.role}</p>
            </div>
            <button className="btn-secondary" onClick={logout}>Logout</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl md:flex">
        <aside className={`${open ? 'block' : 'hidden'} border-b border-slate-200 bg-white p-3 md:block md:w-56 md:border-b-0 md:border-r md:p-5`}>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
