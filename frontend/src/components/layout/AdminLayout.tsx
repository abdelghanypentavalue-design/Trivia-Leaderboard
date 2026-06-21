import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Calendar, BarChart3, Image, Settings,
  ChevronLeft, ChevronRight, LogOut, Menu, X, Globe, Zap,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { key: 'nav.dashboard', icon: LayoutDashboard, path: '/admin/dashboard' },
  { key: 'nav.events', icon: Calendar, path: '/admin/events' },
  { key: 'nav.results', icon: BarChart3, path: '/admin/results' },
  { key: 'nav.media', icon: Image, path: '/admin/media' },
  { key: 'nav.settings', icon: Settings, path: '/admin/settings' },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { clearAuth, adminUser } = useAuthStore();
  const { sidebarOpen, setSidebarOpen, language, setLanguage } = useUIStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    clearAuth();
    navigate('/admin/login');
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-purple-900/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-purple-400 flex items-center justify-center flex-shrink-0 shadow-purple-sm">
            <Zap size={20} className="text-white" />
          </div>
          <AnimatePresence>
            {(sidebarOpen || mobileOpen) && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden"
              >
                <p className="font-display font-bold text-sm gradient-text leading-tight">
                  Shutter Studio
                </p>
                <p className="text-xs text-purple-400/60">Trivia Arena</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map(({ key, icon: Icon, path }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(path + '/');
          return (
            <Link
              key={path}
              to={path}
              onClick={() => setMobileOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group
                ${isActive
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                  : 'text-purple-400/70 hover:text-purple-300 hover:bg-purple-500/10'
                }
              `}
            >
              <Icon size={18} className={isActive ? 'text-purple-400' : 'text-purple-500/70 group-hover:text-purple-400'} />
              <AnimatePresence>
                {(sidebarOpen || mobileOpen) && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    className="text-sm font-medium overflow-hidden whitespace-nowrap"
                  >
                    {t(key)}
                  </motion.span>
                )}
              </AnimatePresence>
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute right-0 w-1 h-8 rounded-l-full bg-purple-500"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-purple-900/30 space-y-1">
        {/* Language Toggle */}
        <button
          onClick={toggleLanguage}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-purple-400/70 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
        >
          <Globe size={18} />
          {(sidebarOpen || mobileOpen) && (
            <span className="text-sm font-medium">{language === 'en' ? 'عربي' : 'English'}</span>
          )}
        </button>
        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-purple-400/70 hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut size={18} />
          {(sidebarOpen || mobileOpen) && (
            <span className="text-sm font-medium">{t('auth.logout')}</span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-dark-300 overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: sidebarOpen ? 240 : 72 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="hidden lg:flex flex-col relative border-r border-purple-900/30 bg-dark-200/80 backdrop-blur-xl overflow-hidden flex-shrink-0"
      >
        <SidebarContent />
        {/* Collapse toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-purple-700 border border-purple-500/40 flex items-center justify-center text-white hover:bg-purple-600 transition-all shadow-lg z-10"
        >
          {sidebarOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
        </button>
      </motion.aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              className="fixed left-0 top-0 bottom-0 w-64 z-50 lg:hidden bg-dark-200 border-r border-purple-900/30"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 p-2 text-purple-400 hover:text-white"
              >
                <X size={20} />
              </button>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-purple-900/30 bg-dark-200/50 backdrop-blur-xl flex-shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 text-purple-400 hover:text-white"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-3 ml-auto">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-purple-200">{adminUser?.email}</p>
              <p className="text-xs text-purple-400/60">Administrator</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-purple-400 flex items-center justify-center text-white font-bold text-sm">
              {adminUser?.email?.charAt(0).toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="p-6 min-h-full"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
