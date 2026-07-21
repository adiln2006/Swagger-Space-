import React, { useState, useEffect } from 'react';
import { GitCommit, Tag, X, Save, AlertCircle } from 'lucide-react';

interface SaveVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (version: string, changelog: string) => Promise<void>;
  currentVersion: string;
  isLoading: boolean;
}

export const SaveVersionModal: React.FC<SaveVersionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  currentVersion,
  isLoading,
}) => {
  const [version, setVersion] = useState(currentVersion);
  const [changelog, setChangelog] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Suggest incremented patch version on mount
  useEffect(() => {
    if (currentVersion) {
      const parts = currentVersion.split('.');
      if (parts.length === 3 && !isNaN(parseInt(parts[2]))) {
        const nextPatch = parseInt(parts[2]) + 1;
        setVersion(`${parts[0]}.${parts[1]}.${nextPatch}`);
      } else {
        setVersion(currentVersion);
      }
    }
  }, [currentVersion]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!version.trim()) {
      setError('Version number is required.');
      return;
    }

    try {
      await onSave(version.trim(), changelog.trim());
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save new version');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-slate-800 dark:text-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <GitCommit className="h-4.5 w-4.5" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Save New Version</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-600 dark:text-red-300">
              <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Version input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-brand-600" />
              <span>Version Tag <span className="text-red-500">*</span></span>
            </label>
            <input
              type="text"
              placeholder="e.g. 1.0.1 or 2.0.0"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              required
              className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <span className="text-[10px] text-slate-400">Current active version: v{currentVersion}</span>
          </div>

          {/* Version Changelog Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Version Changelog / Release Notes
            </label>
            <textarea
              rows={3}
              placeholder="Describe what changed in this version (e.g. Added /tenant invite endpoints)..."
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/10 transition-all disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isLoading ? 'Saving...' : 'Save & Set Active'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
