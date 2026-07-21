import React, { useState } from 'react';
import { X, Eye, FileCode, BookOpen, Clock, User, Tag } from 'lucide-react';
import * as jsYaml from 'js-yaml';
import { SwaggerUiPreview } from './SwaggerUiPreview';

interface VersionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  versionObj: {
    _id: string;
    version: string;
    changelog: string;
    specification: string;
    specificationType: 'yaml' | 'json';
    createdAt: string;
    createdBy?: {
      name: string;
      email: string;
    };
  } | null;
  apiName: string;
}

export const VersionPreviewModal: React.FC<VersionPreviewModalProps> = ({
  isOpen,
  onClose,
  versionObj,
  apiName,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');

  if (!isOpen || !versionObj) return null;

  // Parse historic specification for Swagger UI preview
  let parsedSpec: any = null;
  try {
    if (versionObj.specificationType === 'json') {
      parsedSpec = JSON.parse(versionObj.specification);
    } else {
      parsedSpec = jsYaml.load(versionObj.specification);
    }
  } catch (err) {
    console.error('Error parsing historic spec for preview:', err);
  }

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

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-5xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150 text-slate-800 dark:text-slate-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Eye className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Historic Version Preview: v{versionObj.version}
                </h3>
                <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded border border-slate-200/50 font-mono">
                  {versionObj.specificationType.toUpperCase()}
                </span>
              </div>
              <span className="text-xs text-slate-400">Spec: {apiName}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Version Info & Changelog Strip */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4 flex-wrap text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
              <span>Author: <strong className="text-slate-700 dark:text-slate-200">{versionObj.createdBy?.name || 'N/A'}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>Created: {formatDate(versionObj.createdAt)}</span>
            </div>
          </div>

          {versionObj.changelog && (
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700 text-slate-700 dark:text-slate-300">
              <Tag className="h-3.5 w-3.5 text-brand-600" />
              <span className="font-semibold italic">"{versionObj.changelog}"</span>
            </div>
          )}
        </div>

        {/* View Switcher Tabs */}
        <div className="px-6 pt-3 pb-0 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex-shrink-0">
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold border-b-2 transition-all ${
              activeTab === 'preview'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Swagger UI Documentation</span>
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold border-b-2 transition-all ${
              activeTab === 'code'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <FileCode className="h-4 w-4" />
            <span>Raw Specification Source</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 dark:bg-slate-950">
          {activeTab === 'preview' ? (
            parsedSpec ? (
              <SwaggerUiPreview parsedSpec={parsedSpec} apiDetail={{ name: apiName, version: versionObj.version }} />
            ) : (
              <div className="p-8 text-center text-xs text-red-500 font-mono">
                Error parsing historic specification for Swagger preview.
              </div>
            )
          ) : (
            <pre className="text-xs font-mono bg-slate-950 text-emerald-400 font-semibold p-5 rounded-2xl overflow-auto leading-relaxed max-h-[500px] border border-slate-800 shadow-inner select-all">
              <code>{versionObj.specification}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
