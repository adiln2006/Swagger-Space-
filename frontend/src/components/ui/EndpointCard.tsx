import React, { useState } from 'react';
import { ChevronDown, ChevronUp, AlertCircle, PlayCircle, Eye, EyeOff } from 'lucide-react';

interface EndpointCardProps {
  method: string;
  path: string;
  operation: any;
  fullSpec: any;
  theme: 'light' | 'dark';
}

const methodColors = {
  get: {
    bg: 'bg-blue-50 text-blue-700 border-blue-100',
    darkBg: 'bg-blue-950/40 text-blue-400 border-blue-900/50',
    pill: 'bg-blue-500 text-white',
  },
  post: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    darkBg: 'bg-emerald-950/40 text-emerald-400 border-emerald-900/50',
    pill: 'bg-emerald-500 text-white',
  },
  put: {
    bg: 'bg-amber-50 text-amber-700 border-amber-100',
    darkBg: 'bg-amber-950/40 text-amber-400 border-amber-900/50',
    pill: 'bg-amber-500 text-white',
  },
  delete: {
    bg: 'bg-rose-50 text-rose-700 border-rose-100',
    darkBg: 'bg-rose-950/40 text-rose-400 border-rose-900/50',
    pill: 'bg-rose-500 text-white',
  },
  patch: {
    bg: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100',
    darkBg: 'bg-fuchsia-950/40 text-fuchsia-400 border-fuchsia-900/50',
    pill: 'bg-fuchsia-500 text-white',
  },
};

// Helper to resolve ref references in OpenAPI specs and guard against circular reference loops
const resolveSchema = (schema: any, fullSpec: any, visited = new Set<string>()): any => {
  if (!schema) return null;
  if (schema.$ref) {
    if (visited.has(schema.$ref)) {
      return { type: 'object', description: 'Circular Reference' }; // Break lookups safely
    }
    visited.add(schema.$ref);
    const refPath = schema.$ref.replace('#/', '').split('/');
    let current = fullSpec;
    for (const segment of refPath) {
      if (current) {
        current = current[segment];
      }
    }
    return resolveSchema(current, fullSpec, visited);
  }
  return schema;
};

// Helper to dynamically build mockup JSON payloads with a recursion depth guard
const generateExample = (schema: any, fullSpec: any, depth = 0, visitedRefs = new Set<string>()): any => {
  if (depth > 3) {
    return { ...schema, note: 'Max nesting depth reached' }; // Stop deep recursion
  }

  // If the input schema itself has a $ref, trace it.
  if (schema && schema.$ref) {
    if (visitedRefs.has(schema.$ref)) {
      return {}; // Break circular loop
    }
    visitedRefs.add(schema.$ref);
  }

  const resolved = resolveSchema(schema, fullSpec);
  if (!resolved) return null;

  if (resolved.type === 'object') {
    const obj: any = {};
    if (resolved.properties) {
      for (const key in resolved.properties) {
        if (Object.prototype.hasOwnProperty.call(resolved.properties, key)) {
          obj[key] = generateExample(resolved.properties[key], fullSpec, depth + 1, new Set(visitedRefs));
        }
      }
    }
    return obj;
  }
  
  if (resolved.type === 'array') {
    return [generateExample(resolved.items, fullSpec, depth + 1, new Set(visitedRefs))];
  }

  if (resolved.example !== undefined) return resolved.example;
  if (resolved.default !== undefined) return resolved.default;

  switch (resolved.type) {
    case 'string':
      return resolved.format === 'date-time'
        ? new Date().toISOString()
        : resolved.format === 'email'
        ? 'user@company.com'
        : 'string';
    case 'number':
    case 'integer':
      return 0;
    case 'boolean':
      return true;
    default:
      return 'any';
  }
};

export const EndpointCard: React.FC<EndpointCardProps> = ({
  method,
  path,
  operation,
  fullSpec,
  theme,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showJsonTab, setShowJsonTab] = useState<'request' | 'response'>('request');
  const [activeResponseCode, setActiveResponseCode] = useState<string>('200');

  const mKey = method.toLowerCase() as keyof typeof methodColors;
  const colors = methodColors[mKey] || methodColors.get;

  const parameters = operation.parameters || [];
  const requestBody = operation.requestBody;

  // Extract schema details from requestBody
  let reqBodySchema: any = null;
  let reqBodyExample: any = null;
  if (requestBody && requestBody.content && requestBody.content['application/json']) {
    reqBodySchema = requestBody.content['application/json'].schema;
    reqBodyExample = generateExample(reqBodySchema, fullSpec);
  }

  // Extract responses list
  const responses = operation.responses || {};
  const responseCodes = Object.keys(responses);

  // Generate example for active response code
  let resBodySchema: any = null;
  let resBodyExample: any = null;
  const activeResponse = responses[activeResponseCode];
  if (
    activeResponse &&
    activeResponse.content &&
    activeResponse.content['application/json']
  ) {
    resBodySchema = activeResponse.content['application/json'].schema;
    resBodyExample = generateExample(resBodySchema, fullSpec);
  }

  const renderJsonBlock = (obj: any) => {
    if (!obj) return <span className="text-slate-400 italic">No example payload schema</span>;
    return JSON.stringify(obj, null, 2);
  };

  return (
    <div
      className={`border rounded-2xl overflow-hidden transition-all duration-200 shadow-soft ${
        theme === 'dark'
          ? 'bg-slate-900 border-slate-800'
          : 'bg-white border-slate-100'
      }`}
    >
      {/* Collapsible Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`px-5 py-4 flex items-center justify-between cursor-pointer select-none transition-colors duration-150 ${
          theme === 'dark' ? 'hover:bg-slate-850' : 'hover:bg-slate-50/50'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span
            className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg tracking-wider font-mono text-center min-w-[65px] ${
              theme === 'dark' ? colors.darkBg : colors.bg
            }`}
          >
            {method}
          </span>
          <span
            className={`font-mono text-sm font-semibold truncate ${
              theme === 'dark' ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            {path}
          </span>
          <span
            className={`text-xs truncate hidden md:inline ml-2 opacity-60`}
          >
            {operation.summary}
          </span>
        </div>

        <button
          className={`p-1 rounded-lg ${
            theme === 'dark' ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
          }`}
        >
          {isOpen ? (
            <ChevronUp className="h-4.5 w-4.5 text-slate-400" />
          ) : (
            <ChevronDown className="h-4.5 w-4.5 text-slate-400" />
          )}
        </button>
      </div>

      {/* Collapsible Content */}
      {isOpen && (
        <div
          className={`p-5 border-t flex flex-col gap-6 ${
            theme === 'dark' ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          {/* Operation Description */}
          {operation.description && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Operation description
              </span>
              <p
                className={`text-xs leading-relaxed ${
                  theme === 'dark' ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {operation.description}
              </p>
            </div>
          )}

          {/* Parameters List Table */}
          {parameters.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Request Parameters
              </span>
              <div
                className={`border rounded-xl overflow-hidden ${
                  theme === 'dark' ? 'border-slate-800' : 'border-slate-100'
                }`}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead
                    className={
                      theme === 'dark' ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-500'
                    }
                  >
                    <tr className="border-b border-inherit font-semibold">
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">In</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Required</th>
                      <th className="px-4 py-2.5">Description</th>
                    </tr>
                  </thead>
                  <tbody
                    className={`divide-y ${
                      theme === 'dark' ? 'divide-slate-800 text-slate-350' : 'divide-slate-100 text-slate-600'
                    }`}
                  >
                    {parameters.map((param: any, index: number) => {
                      const pSchema = resolveSchema(param.schema, fullSpec);
                      return (
                        <tr key={index}>
                          <td className="px-4 py-2.5 font-bold font-mono text-brand-600">
                            {param.name}
                          </td>
                          <td className="px-4 py-2.5 capitalize">{param.in}</td>
                          <td className="px-4 py-2.5 font-mono text-[10px]">
                            {pSchema?.type || 'string'}
                          </td>
                          <td className="px-4 py-2.5">
                            {param.required ? (
                              <span className="text-red-500 font-bold">Yes</span>
                            ) : (
                              'No'
                            )}
                          </td>
                          <td className="px-4 py-2.5 italic">
                            {param.description || 'No description provided'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Request / Response Playgrounds */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Request Body Column */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Request Specification
              </span>
              <div
                className={`flex-1 border rounded-xl overflow-hidden flex flex-col min-h-[220px] ${
                  theme === 'dark' ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50/50'
                }`}
              >
                <div
                  className={`px-4 py-2.5 border-b flex items-center justify-between text-xs font-semibold ${
                    theme === 'dark' ? 'border-slate-850 bg-slate-900' : 'border-slate-100 bg-slate-50'
                  }`}
                >
                  <span className={theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}>
                    application/json
                  </span>
                  {requestBody?.required && (
                    <span className="text-[9px] font-bold bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded">
                      Required
                    </span>
                  )}
                </div>

                <div className="p-4 overflow-auto font-mono text-[11px] leading-normal flex-1 max-h-[300px]">
                  <pre
                    className={
                      theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
                    }
                  >
                    {renderJsonBlock(reqBodyExample)}
                  </pre>
                </div>
              </div>
            </div>

            {/* Response Code Column */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Response Payload
              </span>
              <div
                className={`flex-1 border rounded-xl overflow-hidden flex flex-col min-h-[220px] ${
                  theme === 'dark' ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50/50'
                }`}
              >
                {/* Responses Tab selector */}
                <div
                  className={`px-3 py-2 border-b flex items-center justify-between overflow-x-auto gap-2 ${
                    theme === 'dark' ? 'border-slate-850 bg-slate-900' : 'border-slate-100 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {responseCodes.map((code) => {
                      const isSelected = activeResponseCode === code;
                      const isSuccess = code.startsWith('2');
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setActiveResponseCode(code)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all border ${
                            isSelected
                              ? 'bg-brand-600 text-white border-brand-500 shadow-sm'
                              : isSuccess
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-700 border-red-100 hover:bg-red-100'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Details view for active response code */}
                <div className="p-4 overflow-auto flex-1 flex flex-col gap-3 max-h-[300px]">
                  {activeResponse && (
                    <div className="text-xs">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        Description
                      </span>
                      <p
                        className={`italic mt-0.5 ${
                          theme === 'dark' ? 'text-slate-350' : 'text-slate-600'
                        }`}
                      >
                        {activeResponse.description}
                      </p>
                    </div>
                  )}

                  <div className="font-mono text-[11px] leading-normal flex-1 pt-2 border-t border-dashed border-slate-200/50">
                    <pre
                      className={
                        theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                      }
                    >
                      {renderJsonBlock(resBodyExample)}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
