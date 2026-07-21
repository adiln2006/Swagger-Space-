import React, { useState, useEffect } from 'react';
import { GitCommit, Eye, RotateCcw, Clock, User, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useToast } from './Toast';
import { VersionPreviewModal } from './VersionPreviewModal';
import { RollbackModal } from './RollbackModal';
import api from '../../services/api';

export interface VersionItem {
  _id: string;
  version: string;
  changelog: string;
  specification: string;
  specificationType: 'yaml' | 'json';
  endpointsCount: number;
  createdAt: string;
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  };
}

interface VersionTimelineProps {
  apiId: string;
  apiName: string;
  currentActiveVersion: string;
  onVersionRolledBack: () => void;
}

export const VersionTimeline: React.FC<VersionTimelineProps> = ({
  apiId,
  apiName,
  currentActiveVersion,
  onVersionRolledBack,
}) => {
  const { user } = useAuthStore();
  const { toast } = useToast();

  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Preview & Rollback modal states
  const [previewVersion, setPreviewVersion] = useState<VersionItem | null>(null);
  const [rollbackVersion, setRollbackVersion] = useState<VersionItem | null>(null);
  const [isRollbackLoading, setIsRollbackLoading] = useState(false);

  const isAdmin = user?.role === 'Admin';

  const fetchVersions = async () => {
    try {
      setIsLoading(true);
      const res = await api.get(`/apis/${apiId}/versions`);
      setVersions(res.data.versions || []);
    } catch (err: any) {
      console.error('Error fetching version history:', err);
      toast('Failed to load version history', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (apiId) fetchVersions();
  }, [apiId]);

  const handleRollbackConfirm = async () => {
    if (!rollbackVersion) return;
    try {
      setIsRollbackLoading(true);
      await api.post(`/apis/${apiId}/versions/${rollbackVersion._id}/rollback`);
      toast(`Successfully rolled back active specification to v${rollbackVersion.version}!`, 'success');
      setRollbackVersion(null);
      fetchVersions();
      onVersionRolledBack();
    } catch (err: any) {
      console.error('Rollback Error:', err);
      toast(err?.response?.data?.message || 'Failed to rollback version', 'error');
    } finally {
      setIsRollbackLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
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
      {/* Header Summary */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <GitCommit className="h-5 w-5 text-brand-600 dark:text-brand-400" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Version History & Timeline</h3>
        </div>
        <span className="text-xs text-slate-400 font-semibold">{versions.length} versions saved</span>
      </div>

      {versions.length === 0 ? (
        <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2">
          <GitCommit className="h-8 w-8 text-slate-300" />
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">No historic versions saved yet</span>
          <p className="text-xs text-slate-400 max-w-sm">
            Use the Monaco Specification Editor to edit and save new immutable versions.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 border-l-2 border-slate-200 dark:border-slate-800 flex flex-col gap-6">
          {versions.map((ver) => {
            const isActive = ver.version === currentActiveVersion;

            return (
              <div key={ver._id} className="relative flex flex-col gap-3 group">
                {/* Timeline node icon */}
                <div
                  className={`absolute -left-[31px] top-1.5 h-4 w-4 rounded-full border-2 transition-all ${
                    isActive
                      ? 'bg-emerald-500 border-white ring-4 ring-emerald-500/20'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 group-hover:border-brand-500'
                  }`}
                />

                {/* Version Card Box */}
                <div
                  className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col gap-3 shadow-soft ${
                    isActive
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/80'
                      : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                        v{ver.version}
                      </span>

                      {isActive && (
                        <span className="flex items-center gap-1 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px] px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>Active Version</span>
                        </span>
                      )}

                      <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded border border-slate-200/50">
                        {ver.endpointsCount} {ver.endpointsCount === 1 ? 'endpoint' : 'endpoints'}
                      </span>
                    </div>

                    {/* Timeline Action Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPreviewVersion(ver)}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview Spec</span>
                      </button>

                      {isAdmin && !isActive && (
                        <button
                          onClick={() => setRollbackVersion(ver)}
                          className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-all"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Rollback</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Version Changelog */}
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                    "{ver.changelog || 'No changelog description provided.'}"
                  </p>

                  {/* Metadata author & timestamp */}
                  <div className="flex items-center gap-4 text-[11px] text-slate-400 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-brand-600" />
                      <span>{ver.createdBy?.name || 'Unknown user'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatDate(ver.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <VersionPreviewModal
        isOpen={!!previewVersion}
        onClose={() => setPreviewVersion(null)}
        versionObj={previewVersion}
        apiName={apiName}
      />

      {/* Admin Rollback Modal */}
      <RollbackModal
        isOpen={!!rollbackVersion}
        onClose={() => setRollbackVersion(null)}
        onConfirm={handleRollbackConfirm}
        targetVersion={rollbackVersion?.version || ''}
        isLoading={isRollbackLoading}
      />
    </div>
  );
};
