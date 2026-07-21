import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, User, Users, LogOut, Briefcase, Sun, Moon } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { Avatar } from './Avatar';
import { NotificationCenter } from './NotificationCenter';

export const Navbar: React.FC = () => {
  const { user, workspace, organization, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!user) return null;

  return (
    <header className="h-16 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between sticky top-0 z-40 transition-colors duration-200">
      {/* Workspace Switcher Component */}
      <div className="flex items-center gap-2 select-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-slate-700 dark:text-slate-200">
          <Briefcase className="h-4 w-4 text-brand-600 dark:text-brand-400" />
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-bold text-slate-400 leading-none">Active Workspace</span>
            <span className="text-xs font-bold leading-tight mt-0.5">
              {workspace?.name || 'Default Workspace'}
            </span>
          </div>
          <ChevronDown className="h-3 w-3 text-slate-400 ml-1.5" />
        </div>
      </div>

      {/* Right controls: Notification Center, Theme Switcher & User Dropdown */}
      <div className="flex items-center gap-3">
        {/* Notification Center Dropdown */}
        <NotificationCenter />

        {/* Global Sun/Moon Theme Toggle */}
        <button
          onClick={toggleTheme}
          className={`p-2 rounded-xl border transition-all duration-200 ${
            theme === 'dark'
              ? 'bg-slate-800 border-slate-700 text-yellow-400 hover:text-yellow-300'
              : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
          }`}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* User Actions Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all duration-200"
          >
            <Avatar name={user.name} src={user.profilePicture} size="sm" />
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">{user.name}</span>
              <span className="text-[10px] text-slate-400 font-medium capitalize mt-0.5">{user.role}</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-premium py-2 text-sm z-50 transform scale-100 origin-top-right">
              {/* Quick Stats Header */}
              <div className="px-4 py-2 border-b border-slate-50 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-400 tracking-wider uppercase">Organization</p>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate mt-0.5">
                  {organization?.name || 'N/A'}
                </p>
              </div>

              <button
                onClick={() => {
                  setDropdownOpen(false);
                  navigate('/profile');
                }}
                className="flex items-center gap-3 w-full px-4 py-2.5 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <User className="h-4 w-4" />
                <span>My Profile</span>
              </button>

              {user.role === 'Admin' && (
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/users');
                  }}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white transition-colors"
                >
                  <Users className="h-4 w-4" />
                  <span>User Management</span>
                </button>
              )}

              <hr className="my-1.5 border-slate-50 dark:border-slate-800" />

              <button
                onClick={() => {
                  setDropdownOpen(false);
                  logout();
                }}
                className="flex items-center gap-3 w-full px-4 py-2.5 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors font-medium"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
