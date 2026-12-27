import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutDashboard, Play, BarChart2, User, ShieldCheck, LogOut, ChevronLeft, ChevronRight, History, Settings } from 'lucide-react';
import { useAuth } from '../context/authContext';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/setup', icon: Play, label: 'New Interview' },
  { to: '/results', icon: BarChart2, label: 'Results' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isActive = (to) => location.pathname === to || location.pathname.startsWith(to + '/');

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 256 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="sticky top-0 z-40 flex h-screen shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white"
    >
      <div className={`flex h-16 shrink-0 items-center px-5 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        {!collapsed && <Link to="/dashboard" className="text-lg font-semibold tracking-tight text-slate-900">IntervAI</Link>}
        {collapsed && <Link to="/dashboard" aria-label="IntervAI dashboard" className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white">I</Link>}
        {!collapsed && <span className="rounded-md border border-slate-200 px-2 py-1 font-mono text-[10px] text-slate-500">WORKSPACE</span>}
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-5">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => {
          const active = isActive(to);
          return (
            <Link
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              aria-current={active ? 'page' : undefined}
              className={`flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${collapsed ? 'justify-center px-0' : ''} ${active ? 'bg-slate-100 font-semibold text-primary' : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <Icon size={18} strokeWidth={1.8} className="shrink-0" />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}

        {user?.role === 'admin' && (
          <div className="pt-6">
            {!collapsed && <p className="mb-2 px-3 text-xs font-medium text-slate-400">Administration</p>}
            <Link to="/admin" title={collapsed ? 'System admin' : undefined} aria-current={isActive('/admin') ? 'page' : undefined} className={`flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${collapsed ? 'justify-center px-0' : ''} ${isActive('/admin') ? 'bg-slate-100 font-semibold text-primary' : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <ShieldCheck size={18} strokeWidth={1.8} />
              {!collapsed && <span>System admin</span>}
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className={`flex min-w-0 items-center gap-3 rounded-lg px-2 py-2 ${collapsed ? 'justify-center' : ''}`}>
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.name || 'Account avatar'} referrerPolicy="no-referrer" className="h-8 w-8 shrink-0 rounded-full object-cover" />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
          )}
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{user?.name || 'Account'}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              <button type="button" onClick={handleLogout} data-testid="logout-button" className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-red-600" title="Sign out" aria-label="Sign out">
                <LogOut size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="absolute bottom-20 right-2 flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50">
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </motion.aside>
  );
}
