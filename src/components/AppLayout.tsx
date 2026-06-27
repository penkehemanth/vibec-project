import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Calendar, Pill, FileText, Activity, Bell, LogOut, Menu, Stethoscope, Lock, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from './ui/toaster';

interface AppLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

const navItems = [
  { path: '/', icon: Activity, label: 'Dashboard' },
  { path: '/appointments', icon: Calendar, label: 'Appointments' },
  { path: '/medications', icon: Pill, label: 'Medications' },
  { path: '/records', icon: FileText, label: 'Health Records' },
  { path: '/reports', icon: Sparkles, label: 'Reports' },
];

export default function AppLayout({ children, title, subtitle }: AppLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    toast({ title: 'Logged out', description: 'See you soon!', variant: 'success' });
    navigate('/login');
  };

  const handleLock = () => {
    navigate('/lock');
  };

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-100">
        <div className="w-11 h-11 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-200">
          <Stethoscope className="w-6 h-6 text-white" />
        </div>
        <div>
          <span className="text-lg font-bold text-slate-800 tracking-tight">RK Health</span>
          <p className="text-xs text-slate-400">Healthcare Manager</p>
        </div>
      </div>
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-link ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'}`}
              onClick={() => setIsSidebarOpen(false)}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500"
                />
              )}
            </Link>
          );
        })}
      </nav>
      <div className="px-3 py-4 border-t border-slate-100 space-y-1">
        <div className="px-3 py-2 mb-2">
          <p className="text-xs text-slate-400 font-medium">{user?.email || 'user@example.com'}</p>
        </div>
        <button onClick={handleLock} className="sidebar-link sidebar-link-inactive w-full">
          <Lock className="w-4 h-4" />
          Lock Screen
        </button>
        <button onClick={handleLogout} className="sidebar-link sidebar-link-inactive w-full text-danger-600 hover:!bg-danger-50">
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-50 w-64 hidden lg:flex flex-col bg-white/80 backdrop-blur-xl border-r border-slate-200/60 shadow-sm">
          {sidebar}
        </aside>

        {/* Mobile sidebar overlay */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
            >
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="absolute top-0 left-0 bottom-0 w-64 bg-white shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="absolute top-4 right-4">
                  <button onClick={() => setIsSidebarOpen(false)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {sidebar}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 lg:pl-64 min-h-screen">
          <header className="sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-200/60 px-4 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <Menu className="w-5 h-5 text-slate-600" />
              </button>
              <div>
                <h1 className="text-xl lg:text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
                {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button className="relative p-2.5 rounded-xl hover:bg-slate-100 transition-colors">
                <Bell className="w-5 h-5 text-slate-500" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-danger-500 rounded-full ring-2 ring-white" />
              </button>
              <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center text-white text-sm font-semibold shadow-sm">
                {(user?.name || 'U')[0].toUpperCase()}
              </div>
            </div>
          </header>

          <div className="p-4 lg:p-8">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              {children}
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
