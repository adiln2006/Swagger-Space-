import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import * as jsYaml from 'js-yaml';
import { ArrowLeft, Save, Code, Columns, Eye, RotateCcw, AlertTriangle, Sparkles } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { ValidationPanel } from '../components/ui/ValidationPanel';
import { SaveVersionModal } from '../components/ui/SaveVersionModal';
import { SwaggerUiPreview } from '../components/ui/SwaggerUiPreview';
import api from '../services/api';

interface ApiDetail {
  _id: string;
  name: string;
  description: string;
  version: string;
  specification: string;
  specificationType: 'yaml' | 'json';
  status: 'Active' | 'Draft' | 'Deprecated';
}

export const ApiEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme } = useThemeStore();
  const { toast } = useToast();
  const { user } = useAuthStore();

  const [apiDetail, setApiDetail] = useState<ApiDetail | null>(null);
  const [specCode, setSpecCode] = useState<string>('');
  const [initialSpecCode, setInitialSpecCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // View layout mode: 'split' | 'editor' | 'preview'
  const [layoutMode, setLayoutMode] = useState<'split' | 'editor' | 'preview'>('split');

  // Modals & Save State
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Fetch API Specification details
  useEffect(() => {
    const fetchApiDetail = async () => {
      try {
        setIsLoading(true);
        const res = await api.get(`/apis/${id}`);
        const data: ApiDetail = res.data.api;
        setApiDetail(data);
        setSpecCode(data.specification || '');
        setInitialSpecCode(data.specification || '');
      } catch (err: any) {
        console.error('Error fetching API detail:', err);
        toast('Failed to load API specification', 'error');
        navigate('/dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) fetchApiDetail();
  }, [id, navigate, toast]);

  const hasUnsavedChanges = specCode !== initialSpecCode;

  // Real-time Spec Validation & Live Object Parsing
  const validationResult = useMemo(() => {
    if (!specCode.trim()) {
      return {
        isValid: false,
        parsedObj: null,
        errors: ['Specification content is empty'],
        warnings: [],
        endpointsCount: 0,
      };
    }

    let parsed: any = null;
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      if (apiDetail?.specificationType === 'json') {
        parsed = JSON.parse(specCode);
      } else {
        parsed = jsYaml.load(specCode);
      }
    } catch (e: any) {
      errors.push(`Syntax Error: ${e.message || 'Invalid syntax'}`);
      return {
        isValid: false,
        parsedObj: null,
        errors,
        warnings,
        endpointsCount: 0,
      };
    }

    if (!parsed || typeof parsed !== 'object') {
      errors.push('Root structure must be a valid OpenAPI object');
      return { isValid: false, parsedObj: null, errors, warnings, endpointsCount: 0 };
    }

    // OpenAPI 3.0 or Swagger 2.0 checks
    if (!parsed.openapi && !parsed.swagger) {
      errors.push("Missing required root property 'openapi' (e.g., openapi: 3.0.3) or 'swagger'");
    }
    if (!parsed.info?.title) {
      errors.push("Missing required property 'info.title'");
    }
    if (!parsed.info?.version) {
      warnings.push("Missing recommended property 'info.version'");
    }

    // Count endpoints
    let endpointsCount = 0;
    if (parsed.paths && typeof parsed.paths === 'object') {
      const validMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];
      for (const p in parsed.paths) {
        if (Object.prototype.hasOwnProperty.call(parsed.paths, p)) {
          const pathObj = parsed.paths[p];
          if (pathObj && typeof pathObj === 'object') {
            for (const m in pathObj) {
              if (validMethods.includes(m.toLowerCase())) {
                endpointsCount++;
              }
            }
          }
        }
      }
    } else {
      warnings.push("No 'paths' object defined yet");
    }

    return {
      isValid: errors.length === 0,
      parsedObj: parsed,
      errors,
      warnings,
      endpointsCount,
    };
  }, [specCode, apiDetail?.specificationType]);

  // Format Code Helper
  const handleFormatCode = () => {
    try {
      if (apiDetail?.specificationType === 'json') {
        const parsed = JSON.parse(specCode);
        setSpecCode(JSON.stringify(parsed, null, 2));
      } else {
        const parsed = jsYaml.load(specCode);
        const formatted = jsYaml.dump(parsed, { indent: 2, lineWidth: -1 });
        setSpecCode(formatted);
      }
      toast('Document formatted cleanly', 'success');
    } catch (e: any) {
      toast(`Cannot format: ${e.message}`, 'error');
    }
  };

  // Reset Changes
  const handleReset = () => {
    setSpecCode(initialSpecCode);
    toast('Reverted editor changes', 'info');
  };

  // Back Button Navigation Guard
  const handleBackClick = () => {
    if (hasUnsavedChanges) {
      setShowExitConfirm(true);
    } else {
      navigate(`/apis/${id}`);
    }
  };

  // Save Version Handler
  const handleSaveVersion = async (version: string, changelog: string) => {
    try {
      setIsSaving(true);
      await api.post(`/apis/${id}/versions`, {
        version,
        changelog,
        specification: specCode,
        specificationType: apiDetail?.specificationType || 'yaml',
      });

      toast(`Saved new active version v${version}!`, 'success');
      setInitialSpecCode(specCode);
      setSaveModalOpen(false);
      navigate(`/apis/${id}`);
    } catch (err: any) {
      console.error('Save Version Error:', err);
      toast(err?.response?.data?.message || 'Error saving new version', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-bold text-slate-500">Loading Monaco OpenAPI Editor...</span>
        </div>
      </div>
    );
  }

  if (!apiDetail) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-6.5rem)] w-full gap-4">
      {/* Editor Header Navigation Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-soft transition-colors flex-shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 !p-0 border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl"
            onClick={handleBackClick}
          >
            <ArrowLeft className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />
          </Button>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-slate-800 dark:text-white leading-tight">
                Editing: {apiDetail.name}
              </h1>
              <span className="text-[10px] font-mono font-bold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded border border-brand-100/50">
                v{apiDetail.version}
              </span>
              {hasUnsavedChanges && (
                <span className="text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-200">
                  Unsaved Changes
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Format: {apiDetail.specificationType.toUpperCase()}</span>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
          {/* Layout Mode Toggles */}
          <div className="flex border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden p-0.5 bg-slate-50 dark:bg-slate-800 select-none">
            <button
              onClick={() => setLayoutMode('editor')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                layoutMode === 'editor' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
              }`}
              title="Editor Only"
            >
              <Code className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Editor Only</span>
            </button>
            <button
              onClick={() => setLayoutMode('split')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                layoutMode === 'split' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
              }`}
              title="Split View"
            >
              <Columns className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Split View</span>
            </button>
            <button
              onClick={() => setLayoutMode('preview')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                layoutMode === 'preview' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
              }`}
              title="Preview Only"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Live Preview</span>
            </button>
          </div>

          {/* Quick Format */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleFormatCode}
            className="border border-slate-200 dark:border-slate-700 text-xs font-semibold h-9"
            title="Format Code"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            <span className="hidden sm:inline">Format</span>
          </Button>

          {/* Reset Changes */}
          {hasUnsavedChanges && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="border border-slate-200 dark:border-slate-700 text-xs font-semibold h-9"
              title="Reset Code"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          )}

          {/* Save Version Primary Button */}
          <Button
            size="sm"
            onClick={() => setSaveModalOpen(true)}
            disabled={!validationResult.isValid}
            className="flex items-center gap-2 font-bold text-xs h-9 shadow-md shadow-brand-500/10"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save New Version</span>
          </Button>
        </div>
      </div>

      {/* Main Split View Work Area */}
      <div className="flex-1 flex gap-4 min-h-0 w-full overflow-hidden">
        {/* Left Pane: Monaco Code Editor */}
        {(layoutMode === 'split' || layoutMode === 'editor') && (
          <div className={`flex flex-col border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-soft transition-all ${
            layoutMode === 'split' ? 'w-1/2' : 'w-full'
          }`}>
            <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono font-bold text-slate-600 dark:text-slate-300 select-none">
              <span>MONACO OPENAPI CODE EDITOR</span>
              <span className="text-[10px] text-slate-400">Syntax: {apiDetail.specificationType.toUpperCase()}</span>
            </div>

            <div className="flex-1 min-h-0 relative">
              <Editor
                height="100%"
                language={apiDetail.specificationType === 'json' ? 'json' : 'yaml'}
                theme={theme === 'dark' ? 'vs-dark' : 'light'}
                value={specCode}
                onChange={(val) => setSpecCode(val || '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: 'Fira Code, Menlo, Monaco, Consolas, monospace',
                  wordWrap: 'on',
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  folding: true,
                }}
              />
            </div>

            {/* Bottom Real-time Validation Panel */}
            <ValidationPanel
              isValid={validationResult.isValid}
              errors={validationResult.errors}
              warnings={validationResult.warnings}
              endpointsCount={validationResult.endpointsCount}
            />
          </div>
        )}

        {/* Right Pane: Live Interactive Swagger UI Preview */}
        {(layoutMode === 'split' || layoutMode === 'preview') && (
          <div className={`flex flex-col border border-slate-200 dark:border-slate-800 rounded-2xl overflow-y-auto p-6 bg-white dark:bg-slate-900 shadow-soft transition-all ${
            layoutMode === 'split' ? 'w-1/2' : 'w-full'
          }`}>
            <div className="flex items-center justify-between border-b pb-3 mb-4 border-slate-100 dark:border-slate-800 select-none">
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Live Swagger Preview Output
              </span>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                Real-Time Render
              </span>
            </div>

            {validationResult.parsedObj ? (
              <SwaggerUiPreview
                parsedSpec={validationResult.parsedObj}
                apiDetail={apiDetail}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center p-8">
                <AlertTriangle className="h-8 w-8 text-amber-500 animate-bounce" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Unable to Render Preview</h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  Fix syntax or structural errors in the Monaco editor to restore live preview rendering.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Save Version Modal */}
      <SaveVersionModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSaveVersion}
        currentVersion={apiDetail.version}
        isLoading={isSaving}
      />

      {/* Unsaved Changes Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl max-w-sm w-full border border-slate-200 dark:border-slate-800 flex flex-col gap-4 text-slate-800 dark:text-slate-200">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-amber-500 flex-shrink-0" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Unsaved Changes</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              You have unsaved edits in the Monaco Editor. Are you sure you want to discard changes and leave?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs font-semibold"
              >
                Keep Editing
              </button>
              <button
                onClick={() => navigate(`/apis/${id}`)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                Discard & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
