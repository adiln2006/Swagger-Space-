import React from 'react';
import { NavLink } from 'react-router-dom';
import { Layers, Users, User, LogOut, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { Avatar } from './Avatar';

export const Sidebar: React.FC = () => {
  const { user, organization, logout } = useAuthStore();

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: <Layers className="h-5 w-5" />,
      roles: ['Admin', 'Editor', 'Viewer'],
    },
    {
      to: '/users',
      label: 'User Management',
      icon: <Users className="h-5 w-5" />,
      roles: ['Admin'],
    },
    {
      to: '/profile',
      label: 'My Profile',
      icon: <User className="h-5 w-5" />,
      roles: ['Admin', 'Editor', 'Viewer'],
    },
  ];

  if (!user) return null;

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 flex flex-col h-screen sticky top-0 transition-colors duration-200">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100/50 dark:border-slate-800 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
          S
        </div>
        <div className="flex flex-col">
          <span className="font-extrabold text-slate-800 dark:text-white tracking-tight text-base leading-tight">SwaggerSpace</span>
          <span className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold tracking-wider uppercase">
            {organization?.name || 'Enterprise'}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 flex flex-col gap-1">
        {navItems.map((item) => {
          if (!item.roles.includes(user.role)) return null;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer space graphic decoration */}
      <div className="mx-4 my-2 p-4 bg-gradient-to-tr from-brand-500 to-indigo-600 rounded-2xl text-white relative overflow-hidden shadow-soft flex flex-col gap-2">
        {/* Subtle decorative circles */}
        <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-white/10 rounded-full blur-sm" />
        <div className="absolute -left-6 -top-6 w-16 h-16 bg-white/10 rounded-full blur-sm" />

        <div className="z-10">
          <p className="text-xs font-bold tracking-wider uppercase opacity-80">Workspace Role</p>
          <span className="text-sm font-extrabold bg-white/20 px-2 py-0.5 rounded-lg inline-block mt-1">
            {user.role}
          </span>
          <p className="text-[11px] mt-2 opacity-90 leading-snug">
            {user.role === 'Admin' 
              ? 'Complete platform permissions.' 
              : user.role === 'Editor' 
                ? 'Authorized to read & edit.' 
                : 'Read-only viewer rights.'}
          </p>
        </div>
      </div>

      {/* User Session bottom panel */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-800/50">
        <Avatar name={user.name} src={user.profilePicture} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-normal">{user.name}</p>
          <p className="text-[10px] text-slate-400 truncate leading-normal">
            {user.jobTitle || 'Team Member'}
          </p>
        </div>
        <button
          onClick={logout}
          className="text-slate-400 hover:text-red-500 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all duration-200"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
};
