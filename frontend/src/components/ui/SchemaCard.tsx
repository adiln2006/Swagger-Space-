import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Database } from 'lucide-react';

interface SchemaCardProps {
  name: string;
  schema: any;
  fullSpec: any;
  theme: 'light' | 'dark';
}

// Helper to resolve ref references in OpenAPI specs and guard against circular loops
const resolveSchema = (schema: any, fullSpec: any, visited = new Set<string>()): any => {
  if (!schema) return null;
  if (schema.$ref) {
    if (visited.has(schema.$ref)) {
      return { type: 'object', description: 'Circular Reference' }; // Break loop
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

export const SchemaCard: React.FC<SchemaCardProps> = ({ name, schema, fullSpec, theme }) => {
  const [isOpen, setIsOpen] = useState(false);

  const resolved = resolveSchema(schema, fullSpec);
  if (!resolved) return null;

  const properties = resolved.properties || {};
  const propertyKeys = Object.keys(properties);
  const requiredFields = resolved.required || [];

  const getPropertyTypeString = (prop: any): string => {
    const res = resolveSchema(prop, fullSpec);
    if (!res) return 'any';
    if (res.type === 'array') {
      const itemsRes = resolveSchema(res.items, fullSpec);
      return `array<${itemsRes?.type || 'any'}>`;
    }
    if (res.type === 'object') {
      return 'object';
    }
    return res.type || 'string';
  };

  const getConstraints = (prop: any): string => {
    const res = resolveSchema(prop, fullSpec);
    if (!res) return '';
    const constraints: string[] = [];

    if (res.format) constraints.push(`format: ${res.format}`);
    if (res.minimum !== undefined) constraints.push(`min: ${res.minimum}`);
    if (res.maximum !== undefined) constraints.push(`max: ${res.maximum}`);
    if (res.minLength !== undefined) constraints.push(`minLength: ${res.minLength}`);
    if (res.maxLength !== undefined) constraints.push(`maxLength: ${res.maxLength}`);
    if (res.nullable) constraints.push('nullable');
    if (res.enum) constraints.push(`enum: [${res.enum.join(', ')}]`);

    return constraints.join(', ');
  };

  return (
    <div className="border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden transition-colors duration-200 shadow-soft">
      {/* Collapsible Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="px-5 py-4 flex items-center justify-between cursor-pointer select-none transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/50"
      >
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
            <Database className="h-4.5 w-4.5" />
          </div>
          <span className="text-sm font-extrabold font-sans leading-none text-slate-800 dark:text-white">
            {name}
          </span>
          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-700 px-2 py-0.5 rounded font-mono">
            {resolved.type || 'object'}
          </span>
        </div>

        <button className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          {isOpen ? (
            <ChevronUp className="h-4.5 w-4.5 text-slate-400" />
          ) : (
            <ChevronDown className="h-4.5 w-4.5 text-slate-400" />
          )}
        </button>
      </div>

      {/* Collapsible Details */}
      {isOpen && (
        <div className="p-5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-4">
          {/* Schema description if present */}
          {resolved.description && (
            <p className="text-xs italic leading-relaxed pb-2 border-b border-dashed text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-800">
              {resolved.description}
            </p>
          )}

          {/* Properties Table */}
          {propertyKeys.length > 0 ? (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300">
                  <tr className="border-b border-slate-200 dark:border-slate-700 font-semibold">
                    <th className="px-4 py-2.5">Property</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Required</th>
                    <th className="px-4 py-2.5">Constraints</th>
                    <th className="px-4 py-2.5">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                  {propertyKeys.map((key) => {
                    const prop = properties[key];
                    const isRequired = requiredFields.includes(key);
                    const propType = getPropertyTypeString(prop);
                    const propConstraints = getConstraints(prop);
                    const resolvedProp = resolveSchema(prop, fullSpec);

                    return (
                      <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5 font-bold font-mono text-brand-600 dark:text-brand-400">
                          {key}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[10px]">{propType}</td>
                        <td className="px-4 py-2.5">
                          {isRequired ? (
                            <span className="text-red-500 font-bold">Yes</span>
                          ) : (
                            'No'
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[10px] text-slate-400">
                          {propConstraints || '-'}
                        </td>
                        <td className="px-4 py-2.5 italic">
                          {resolvedProp?.description || 'No description provided'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No properties defined for this object model</p>
          )}
        </div>
      )}
    </div>
  );
};
