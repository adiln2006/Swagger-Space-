import React, { useState, useEffect } from 'react';
import { Activity, Clock, User, FileCode, Trash2, RotateCcw, Plus, RefreshCw } from 'lucide-react';
import { useToast } from './Toast';
import api from '../../services/api';

export interface ActivityLogItem {
  _id: string;
  action: string;
  details: string;
  createdAt: string;
  user?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
}

export const ActivityFeed: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchActivity = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/activity');
      setLogs(res.data.logs || []);
    } catch (err) {
      console.error('Error fetching activity feed:', err);
      toast('Failed to load activity log', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActivity();
  }, []);

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'API_CREATED':
        return {
          icon: <Plus className="h-3.5 w-3.5" />,
          style: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      case 'API_UPDATED':
      case 'API_VERSION_CREATED':
        return {
          icon: <FileCode className="h-3.5 w-3.5" />,
          style: 'bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800',
        };
      case 'VERSION_ROLLBACK':
        return {
          icon: <RotateCcw className="h-3.5 w-3.5" />,
          style: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        };
      case 'API_DELETED':
        return {
          icon: <Trash2 className="h-3.5 w-3.5" />,
          style: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        };
      default:
        return {
          icon: <Activity className="h-3.5 w-3.5" />,
          style: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
        };
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="h-6 w-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-brand-600 dark:text-brand-400" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Workspace Audit & Activity Log</h3>
        </div>
        <button
          onClick={fetchActivity}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
          title="Refresh Feed"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2">
          <Activity className="h-8 w-8 text-slate-300" />
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">No activity recorded yet</span>
          <p className="text-xs text-slate-400">Actions taken inside your active workspace will appear in this feed.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {logs.map((log) => {
            const badge = getActionBadge(log.action);

            return (
              <div
                key={log._id}
                className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-4 shadow-soft transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-2 rounded-lg border flex-shrink-0 mt-0.5 ${badge.style}`}>
                    {badge.icon}
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug break-words">
                      {log.details}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 font-medium mt-1">
                      <span className="flex items-center gap-1 font-bold text-slate-600 dark:text-slate-400">
                        <User className="h-3 w-3 text-brand-600" />
                        {log.user?.name || 'System'} ({log.user?.role || 'User'})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(log.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
