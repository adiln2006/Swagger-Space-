import React from 'react';
import { Layers, Database, FileCode, BookOpen, GitCommit, Activity, MessageSquare } from 'lucide-react';

interface SwaggerSidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
  apiName: string;
  apiVersion: string;
}

export const SwaggerSidebar: React.FC<SwaggerSidebarProps> = ({
  activeSection,
  setActiveSection,
  apiName,
  apiVersion,
}) => {
  const sections = [
    { id: 'swagger-ui', label: 'Swagger UI Preview', icon: <BookOpen className="h-4.5 w-4.5 text-emerald-500" /> },
    { id: 'overview', label: 'Overview', icon: <Layers className="h-4.5 w-4.5" /> },
    { id: 'schemas', label: 'Schemas', icon: <Database className="h-4.5 w-4.5" /> },
    { id: 'versions', label: 'Version History', icon: <GitCommit className="h-4.5 w-4.5 text-brand-500" /> },
    { id: 'comments', label: 'Discussion & Comments', icon: <MessageSquare className="h-4.5 w-4.5 text-sky-500" /> },
    { id: 'activity', label: 'Activity Log', icon: <Activity className="h-4.5 w-4.5 text-amber-500" /> },
    { id: 'raw', label: 'Raw Specification', icon: <FileCode className="h-4.5 w-4.5" /> },
  ];

  return (
    <div className="w-64 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between sticky top-24 select-none rounded-2xl p-4 shadow-soft transition-colors duration-200">
      <div className="flex flex-col gap-5">
        {/* Active API Selector mock */}
        <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-400 leading-none uppercase tracking-wider">Active Spec Documentation</span>
          <span className="text-xs font-extrabold text-slate-800 dark:text-white mt-1 truncate leading-tight">
            {apiName}
          </span>
          <span className="text-[9px] font-extrabold bg-brand-600 text-white self-start px-2 py-0.5 rounded mt-1">
            v{apiVersion}
          </span>
        </div>

        {/* Navigation list */}
        <nav className="flex flex-col gap-1">
          {sections.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 w-full text-left ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {sec.icon}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
