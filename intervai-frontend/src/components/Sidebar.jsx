import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, LayoutDashboard, Play, BarChart2, User,
  ShieldCheck, LogOut, ChevronLeft, ChevronRight,
  History, Settings,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard'     },
  { to: '/setup',     icon: Play,            label: 'New Interview' },
  { to: '/results',   icon: BarChart2,       label: 'Results'       },
  { to: '/history',   icon: History,         label: 'History'       },
  { to: '/profile',   icon: User,            label: 'Profile'       },
  { to: '/settings',  icon: Settings,        label: 'Settings'      },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location  = useLocation();
  const navigate  = useNavigate();
  const { user, logout } = useAuth();

  const isActive = (to) => location.pathname === to || location.pathname.startsWith(to + '/');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 96 : 280 }}
      transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
      className="sticky top-0 flex flex-col h-screen bg-white border-r border-border-subtle shrink-0 overflow-hidden z-40"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 h-20 shrink-0">
        <AnimatePresence mode="wait">
          {!collapsed ? (
            <motion.div
              key="logo-full"
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
            >
              <div className="w-10 h-10 bg-gradient-premium rounded-xl flex items-center justify-center shadow-glow-primary">
                <Sparkles size={20} className="text-white" />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-slate-900">IntervAI</span>
            </motion.div>
          ) : (
            <motion.div 
              key="logo-collapsed"
              className="w-10 h-10 bg-gradient-premium rounded-xl flex items-center justify-center mx-auto shadow-glow-primary"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <Sparkles size={20} className="text-white" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-8 space-y-3">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => {
          const active = isActive(to);
          return (
            <Link key={to} to={to}>
              <motion.div
                className={`
                  relative flex items-center gap-4 px-4 py-4 rounded-2xl text-sm font-bold transition-all duration-300
                  ${active ? 'text-primary' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                  ${collapsed ? 'justify-center' : ''}
                `}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 bg-primary/5 rounded-2xl border border-primary/10"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon size={22} className={`relative z-10 ${active ? 'text-primary' : 'text-slate-400'}`} />
                {!collapsed && (
                  <motion.span 
                    initial={{ opacity: 0, x: -5 }} 
                    animate={{ opacity: 1, x: 0 }}
                    className="relative z-10"
                  >
                    {label}
                  </motion.span>
                )}
              </motion.div>
            </Link>
          );
        })}

        {/* Admin Section */}
        {user?.role === 'admin' && (
          <div className="pt-6">
            {!collapsed && <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] px-4 mb-3">Admin Panel</p>}
            <Link to="/admin">
              <motion.div
                className={`
                  relative flex items-center gap-4 px-4 py-4 rounded-2xl text-sm font-bold transition-all duration-300
                  ${isActive('/admin') ? 'text-primary' : 'text-slate-500 hover:bg-slate-50'}
                  ${collapsed ? 'justify-center' : ''}
                `}
              >
                <ShieldCheck size={22} className={isActive('/admin') ? 'text-primary' : 'text-slate-400'} />
                {!collapsed && <span>System Admin</span>}
              </motion.div>
            </Link>
          </div>
        )}
      </nav>

      {/* User profile footer */}
      <div className="p-4 border-t border-border-subtle bg-surface/50">
        <div className={`flex items-center gap-4 p-3 rounded-2xl transition-colors hover:bg-white ${collapsed ? 'justify-center' : ''}`}>
          {user?.avatar_url ? (
            <img 
              src={user.avatar_url} 
              alt={user.name} 
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-primary/20"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-premium flex items-center justify-center text-white font-bold shrink-0 shadow-glow-primary">
              {user?.name?.[0]}
            </div>
          )}
          {!collapsed && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="flex-1 min-w-0"
            >
              <p className="text-sm font-bold text-slate-900 truncate">{user?.name}</p>
              <p className="text-xs font-semibold text-slate-400 truncate tracking-tight">{user?.email}</p>
            </motion.div>
          )}
          {!collapsed && (
            <button 
              onClick={handleLogout}
              data-testid="logout-button"
              className="p-2 text-slate-400 hover:text-red-500 transition-colors"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Collapse Toggle */}
      <button 
        onClick={() => setCollapsed(!collapsed)}
        className="absolute bottom-24 -right-3 w-6 h-6 bg-white border border-border-subtle rounded-full flex items-center justify-center text-slate-400 hover:text-primary hover:shadow-premium-md transition-all z-50 shadow-sm"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </motion.aside>
  );
}
