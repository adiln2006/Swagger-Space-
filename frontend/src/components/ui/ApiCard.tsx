import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MoreVertical, Copy, Edit, Trash2, Layers, Calendar, User, FileCode } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { Button } from './Button';

export interface ApiItem {
  _id: string;
  name: string;
  description: string;
  version: string;
  status: 'Active' | 'Draft' | 'Deprecated';
  endpointsCount: number;
  tags: string[];
  updatedAt: string;
  createdBy: {
    _id: string;
    name: string;
  };
  lastUpdatedBy: {
    _id: string;
    name: string;
  };
}

interface ApiCardProps {
  api: ApiItem;
  viewMode: 'grid' | 'list';
  onDelete: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
}

export const ApiCard: React.FC<ApiCardProps> = ({ api, viewMode, onDelete, onDuplicate }) => {
  const { user } = useAuthStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === 'Admin';

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const getStatusBadge = (status: string) => {
    const classes = {
      Active: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      Draft: 'bg-amber-50 text-amber-700 border-amber-100',
      Deprecated: 'bg-rose-50 text-rose-700 border-rose-100',
    };
    return classes[status as keyof typeof classes] || 'bg-slate-50 text-slate-700 border-slate-100';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (viewMode === 'list') {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-brand-200 shadow-soft p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all duration-200">
        {/* Info Area */}
        <div className="flex-1 min-w-0 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
            <FileCode className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link to={`/apis/${api._id}`} className="text-sm font-extrabold text-slate-800 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors truncate">
                {api.name}
              </Link>
              <span className="text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded border border-slate-200/50 dark:border-slate-700">
                v{api.version}
              </span>
              <span className={`text-[9px] font-extrabold px-2 py-0.5 border rounded-full ${getStatusBadge(api.status)}`}>
                {api.status}
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-400 truncate mt-1 max-w-lg">
              {api.description || 'No description provided.'}
            </p>
          </div>
        </div>

        {/* Tags & Meta */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-400">
          <div className="flex items-center gap-1">
            <Layers className="h-4 w-4 text-slate-400" />
            <span>{api.endpointsCount} Endpoints</span>
          </div>

          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>Updated {formatDate(api.updatedAt)}</span>
          </div>

          <div className="flex items-center gap-1">
            <User className="h-4 w-4 text-slate-400" />
            <span>By {api.lastUpdatedBy?.name || 'N/A'}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-50 dark:border-slate-800">
          <Link to={`/apis/${api._id}`}>
            <Button size="sm" variant="secondary" className="font-semibold text-xs h-9">
              Open Spec
            </Button>
          </Link>

          {/* Quick Actions Dropdown (Admin Only) */}
          {isAdmin && (
            <div className="relative" ref={dropdownRef}>
              <Button
                variant="ghost"
                size="sm"
                className="h-9 w-9 !p-0 border border-slate-100 dark:border-slate-800 rounded-xl"
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <MoreVertical className="h-4 w-4 text-slate-500" />
              </Button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-premium py-1 text-xs z-20 origin-top-right transform scale-100">
                  <Link to={`/apis/${api._id}/edit`}>
                    <button className="flex items-center gap-2.5 w-full px-4.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      <Edit className="h-3.5 w-3.5 text-slate-400" />
                      <span>Edit Details</span>
                    </button>
                  </Link>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      onDuplicate(api._id);
                    }}
                    className="flex items-center gap-2.5 w-full px-4.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                    <span>Duplicate Draft</span>
                  </button>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      onDelete(api._id, api.name);
                    }}
                    className="flex items-center gap-2.5 w-full px-4.5 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors font-medium border-t border-slate-50 dark:border-slate-800 mt-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Card</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Grid Layout Card view (Default Visual layout)
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-soft p-5 flex flex-col justify-between gap-5 hover:border-brand-200 hover:shadow-premium transition-all duration-200 relative group min-h-[220px]">
      {/* Top Details */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border ${getStatusBadge(api.status)}`}>
              {api.status}
            </span>
            <span className="text-[10px] font-extrabold bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-700 rounded-md px-2 py-0.5">
              v{api.version}
            </span>
          </div>

          {/* Quick Actions Dropdown (Admin Only) */}
          {isAdmin && (
            <div className="relative" ref={dropdownRef}>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 !p-0 border border-slate-100 dark:border-slate-800 opacity-60 hover:opacity-100 rounded-lg group-hover:bg-slate-50 dark:group-hover:bg-slate-800 transition-all duration-200"
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <MoreVertical className="h-3.5 w-3.5 text-slate-500" />
              </Button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-premium py-1 text-xs z-20 origin-top-right transform scale-100">
                  <Link to={`/apis/${api._id}/edit`}>
                    <button className="flex items-center gap-2.5 w-full px-4.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      <Edit className="h-3.5 w-3.5 text-slate-400" />
                      <span>Edit Details</span>
                    </button>
                  </Link>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      onDuplicate(api._id);
                    }}
                    className="flex items-center gap-2.5 w-full px-4.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                    <span>Duplicate Draft</span>
                  </button>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      onDelete(api._id, api.name);
                    }}
                    className="flex items-center gap-2.5 w-full px-4.5 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors font-medium border-t border-slate-50 dark:border-slate-800 mt-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Card</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <Link to={`/apis/${api._id}`} className="group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
          <h3 className="text-base font-extrabold text-slate-800 dark:text-white leading-tight mt-1 line-clamp-1">
            {api.name}
          </h3>
        </Link>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mt-0.5">
          {api.description || 'No description provided.'}
        </p>
      </div>

      {/* Footer stats */}
      <div className="flex flex-col gap-3 pt-3 border-t border-slate-100/60 dark:border-slate-800">
        {/* Tags mapping */}
        {api.tags && api.tags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {api.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-[9px] font-extrabold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded-full border border-brand-100/50 dark:border-brand-800/50"
              >
                {tag}
              </span>
            ))}
            {api.tags.length > 3 && (
              <span className="text-[9px] font-bold text-slate-400">+ {api.tags.length - 3}</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 pt-1">
          <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <Layers className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            <span className="font-bold text-slate-800 dark:text-slate-200">{api.endpointsCount}</span>
            <span>Endpoints</span>
          </div>

          <div className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            <span>Updated {formatDate(api.updatedAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
