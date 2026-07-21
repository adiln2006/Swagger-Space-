import React, { useState } from 'react';
import { Share2, Copy, Check, X, Link, Globe, ShieldCheck } from 'lucide-react';
import { useToast } from './Toast';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiName: string;
  apiVersion: string;
  workspaceName?: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  apiName,
  apiVersion,
  workspaceName = 'Mathcoms Default Workspace',
}) => {
  const { toast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSpecUrl, setCopiedSpecUrl] = useState(false);

  if (!isOpen) return null;

  const currentUrl = window.location.href;
  const rawSpecUrl = `${window.location.origin}/api/apis/${apiName}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedLink(true);
    toast('Copied workspace API link to clipboard!', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopySpecUrl = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedSpecUrl(true);
    toast('Copied raw API spec link to clipboard!', 'success');
    setTimeout(() => setCopiedSpecUrl(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-slate-800 dark:text-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Share2 className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-none">Share Specification</h3>
              <span className="text-xs text-slate-400 mt-1">{apiName} (v{apiVersion})</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col gap-5">
          {/* Workspace info badge */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center gap-3 text-xs">
            <ShieldCheck className="h-4 w-4 text-emerald-500 flex-shrink-0" />
            <div className="flex flex-col">
              <span className="font-bold text-slate-800 dark:text-white">Workspace Restricted Link</span>
              <span className="text-slate-400">Accessible by members of <strong>{workspaceName}</strong></span>
            </div>
          </div>

          {/* Copy Direct Workspace View URL */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Link className="h-3.5 w-3.5 text-brand-600" />
              <span>Workspace Documentation URL</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={currentUrl}
                className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
              />
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Copy Direct Specification Export URL */}
          <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-brand-600" />
              <span>Raw Specification Endpoint</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={rawSpecUrl}
                className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
              />
              <button
                onClick={handleCopySpecUrl}
                className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all"
              >
                {copiedSpecUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSpecUrl ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
