import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, ChevronUp, ChevronDown, FileWarning } from 'lucide-react';

interface ValidationPanelProps {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  endpointsCount: number;
}

export const ValidationPanel: React.FC<ValidationPanelProps> = ({
  isValid,
  errors,
  warnings,
  endpointsCount,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={`border-t transition-all duration-200 select-none ${
      isValid
        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60'
        : 'bg-red-50/80 dark:bg-red-950/40 border-red-200 dark:border-red-900/60'
    }`}>
      {/* Summary Header Bar */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-4 py-2.5 flex items-center justify-between cursor-pointer"
      >
        <div className="flex items-center gap-3">
          {isValid ? (
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>OpenAPI Specification Valid</span>
              <span className="bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                {endpointsCount} {endpointsCount === 1 ? 'endpoint' : 'endpoints'} parsed
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-bold text-xs">
              <FileWarning className="h-4 w-4 text-red-600 dark:text-red-400" />
              <span>Specification Has Validation Errors ({errors.length})</span>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 text-xs font-medium">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              <span>{warnings.length} warnings</span>
            </div>
          )}
        </div>

        <button className="p-1 rounded text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800">
          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>

      {/* Expanded Errors & Warnings List */}
      {isExpanded && (
        <div className="px-4 pb-3 pt-1 border-t border-inherit flex flex-col gap-2 max-h-48 overflow-y-auto text-xs font-mono">
          {errors.map((err, idx) => (
            <div key={idx} className="flex items-start gap-2 text-red-700 dark:text-red-300">
              <span className="font-bold">•</span>
              <span className="leading-tight">{err}</span>
            </div>
          ))}

          {warnings.map((warn, idx) => (
            <div key={idx} className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
              <span className="font-bold">•</span>
              <span className="leading-tight">{warn}</span>
            </div>
          ))}

          {isValid && errors.length === 0 && (
            <p className="text-emerald-700 dark:text-emerald-400 text-xs font-sans italic">
              All OpenAPI structural and syntax checks passed cleanly. Ready to save version.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
