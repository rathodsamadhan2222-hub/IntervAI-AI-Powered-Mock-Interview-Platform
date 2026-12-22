import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Layout, User, LogIn, Menu, X, Sparkles, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PremiumNavbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user, isAuthed, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: Layout },
    { name: 'Results', path: '/results', icon: Sparkles },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isScrolled ? 'py-4' : 'py-8'}`}>
      <div className="max-w-7xl mx-auto px-6">
        <div className={`glass flex items-center justify-between px-6 py-3 rounded-full transition-all duration-500 ${isScrolled ? 'shadow-premium-lg bg-white/90 backdrop-blur-xl' : 'bg-white/40 backdrop-blur-md'}`}>
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-premium rounded-xl flex items-center justify-center shadow-glow-primary group-hover:rotate-12 transition-transform duration-300">
              <Sparkles className="text-white w-6 h-6" />
            </div>
            <span className="font-display text-2xl font-bold tracking-tight text-slate-900">IntervAI</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-10">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-all duration-premium hover:text-primary relative group ${location.pathname.startsWith(link.path) ? 'text-primary' : 'text-slate-600'}`}
              >
                {link.name}
                <div className={`absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full transition-transform duration-300 origin-left ${location.pathname.startsWith(link.path) ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`} />
              </Link>
            ))}
            <div className="w-[1px] h-6 bg-slate-200" />
            {isAuthed ? (
              <div className="flex items-center gap-4">
                <Link to="/profile" className="flex items-center gap-2 group/user">
                  {user?.avatar_url ? (
                    <img 
                      src={user.avatar_url} 
                      alt={user.name} 
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover border border-primary/20 group-hover/user:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm border border-primary/20 group-hover/user:scale-105 transition-transform">
                      {user?.name ? user.name[0].toUpperCase() : 'U'}
                    </div>
                  )}
                  <span className="text-sm font-semibold text-slate-800 group-hover/user:text-primary transition-colors">
                    {user?.name?.split(' ')[0]}
                  </span>
                </Link>
                <button 
                  onClick={logout} 
                  className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary py-2 px-6 text-sm">
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 text-slate-600 hover:text-primary transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="md:hidden absolute top-full left-0 right-0 mt-4 px-6"
          >
            <div className="glass rounded-spatial p-8 flex flex-col gap-6 shadow-spatial">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-4 text-xl font-medium p-4 rounded-premium-md hover:bg-primary/5 transition-colors"
                >
                  <link.icon className="w-6 h-6 text-primary" />
                  {link.name}
                </Link>
              ))}
              <hr className="border-slate-100" />
              {isAuthed ? (
                <div className="flex flex-col gap-4">
                  <Link 
                    to="/profile" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-4 p-4 rounded-premium-md hover:bg-primary/5 transition-colors"
                  >
                    {user?.avatar_url ? (
                      <img 
                        src={user.avatar_url} 
                        alt={user.name} 
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-primary/20"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg border border-primary/20">
                        {user?.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-slate-900">{user?.name}</div>
                      <div className="text-xs font-semibold text-slate-400">{user?.email}</div>
                    </div>
                  </Link>
                  <button 
                    onClick={() => { logout(); setIsMobileMenuOpen(false); }} 
                    className="btn-secondary w-full py-4 text-lg text-red-500 border border-red-200 flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link to="/login" className="btn-primary w-full py-4 text-lg" onClick={() => setIsMobileMenuOpen(false)}>
                  Sign In
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
