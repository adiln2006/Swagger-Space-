import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Lock, Unlock, Play, RotateCcw, X, Shield } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

interface SwaggerUiPreviewProps {
  parsedSpec: any;
  apiDetail: any;
  theme?: 'light' | 'dark';
}

const methodStyles = {
  post: {
    badge: 'bg-[#49cc90] text-white',
    border: 'border-[#49cc90]',
    bgLight: 'bg-[#49cc90]/10 dark:bg-[#49cc90]/20',
    headerBg: 'bg-[#49cc90]/15 dark:bg-[#49cc90]/25',
    text: 'text-[#49cc90]',
  },
  get: {
    badge: 'bg-[#61affe] text-white',
    border: 'border-[#61affe]',
    bgLight: 'bg-[#61affe]/10 dark:bg-[#61affe]/20',
    headerBg: 'bg-[#61affe]/15 dark:bg-[#61affe]/25',
    text: 'text-[#61affe]',
  },
  put: {
    badge: 'bg-[#fca130] text-white',
    border: 'border-[#fca130]',
    bgLight: 'bg-[#fca130]/10 dark:bg-[#fca130]/20',
    headerBg: 'bg-[#fca130]/15 dark:bg-[#fca130]/25',
    text: 'text-[#fca130]',
  },
  delete: {
    badge: 'bg-[#f93e3e] text-white',
    border: 'border-[#f93e3e]',
    bgLight: 'bg-[#f93e3e]/10 dark:bg-[#f93e3e]/20',
    headerBg: 'bg-[#f93e3e]/15 dark:bg-[#f93e3e]/25',
    text: 'text-[#f93e3e]',
  },
  patch: {
    badge: 'bg-[#50e3c2] text-white',
    border: 'border-[#50e3c2]',
    bgLight: 'bg-[#50e3c2]/10 dark:bg-[#50e3c2]/20',
    headerBg: 'bg-[#50e3c2]/15 dark:bg-[#50e3c2]/25',
    text: 'text-[#50e3c2]',
  },
};

// Generic $ref resolver helper for parameters, schemas, and requestBodies
const resolveRef = (obj: any, fullSpec: any, visited = new Set<string>()): any => {
  if (!obj) return null;
  if (obj.$ref) {
    if (visited.has(obj.$ref)) {
      return { type: 'object', description: 'Circular Reference' };
    }
    visited.add(obj.$ref);
    const refPath = obj.$ref.replace('#/', '').split('/');
    let current = fullSpec;
    for (const segment of refPath) {
      if (current && typeof current === 'object') {
        current = current[segment];
      } else {
        return null;
      }
    }
    return resolveRef(current, fullSpec, visited);
  }
  return obj;
};

// Generate JSON mockup example from schema
const generateExampleJson = (schema: any, fullSpec: any, depth = 0, visitedRefs = new Set<string>()): any => {
  if (depth > 4) return { note: 'Max nesting depth' };
  if (!schema) return {};

  const resolved = resolveRef(schema, fullSpec, visitedRefs);
  if (!resolved) return {};

  if (resolved.example !== undefined) return resolved.example;

  if (resolved.type === 'object' || resolved.properties) {
    const obj: any = {};
    if (resolved.properties) {
      for (const key in resolved.properties) {
        if (Object.prototype.hasOwnProperty.call(resolved.properties, key)) {
          obj[key] = generateExampleJson(resolved.properties[key], fullSpec, depth + 1, new Set(visitedRefs));
        }
      }
    }
    return obj;
  }

  if (resolved.type === 'array') {
    return [generateExampleJson(resolved.items, fullSpec, depth + 1, new Set(visitedRefs))];
  }

  if (resolved.default !== undefined) return resolved.default;

  switch (resolved.type) {
    case 'string':
      return resolved.format === 'date-time'
        ? new Date().toISOString()
        : resolved.format === 'email'
        ? 'client.admin@mathcoms.io'
        : 'string';
    case 'number':
    case 'integer':
      return 1;
    case 'boolean':
      return true;
    default:
      return 'string';
  }
};

export const SwaggerUiPreview: React.FC<SwaggerUiPreviewProps> = ({
  parsedSpec,
  apiDetail,
}) => {
  const { theme } = useThemeStore();

  // Spec metadata details
  const title = parsedSpec?.info?.title || apiDetail?.name || 'API Documentation';
  const version = parsedSpec?.info?.version || apiDetail?.version || '1.0.0';
  const openApiVersion = parsedSpec?.openapi ? `OAS ${parsedSpec.openapi}` : parsedSpec?.swagger ? `Swagger ${parsedSpec.swagger}` : 'OAS 3.0';
  const rawDescription = parsedSpec?.info?.description || apiDetail?.description || '';

  // Servers extraction
  const serversList: string[] = [];
  if (parsedSpec?.servers && Array.isArray(parsedSpec.servers)) {
    parsedSpec.servers.forEach((s: any) => {
      if (s.url) serversList.push(`${s.url}${s.description ? ` - ${s.description}` : ''}`);
    });
  }
  if (serversList.length === 0) {
    const host = parsedSpec?.host || '3.142.214.126';
    const basePath = parsedSpec?.basePath || '/super_admin/v1';
    const scheme = parsedSpec?.schemes?.[0] || 'http';
    serversList.push(`${scheme}://${host}${basePath} - staging`);
  }

  const [selectedServer, setSelectedServer] = useState<string>(serversList[0] || '');

  // Authorize state & modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authToken, setAuthToken] = useState<string>('');
  const [isAuthorized, setIsAuthorized] = useState(false);

  const handleAuthorizeSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (authToken.trim()) {
      setIsAuthorized(true);
    } else {
      setIsAuthorized(false);
    }
    setAuthModalOpen(false);
  };

  const handleLogout = () => {
    setAuthToken('');
    setIsAuthorized(false);
  };

  // Group paths by tags
  const extractEndpointsGroupedByTag = () => {
    const tagsMap: { [tagName: string]: { description: string; endpoints: any[] } } = {};

    // Defined tags in spec
    if (parsedSpec?.tags && Array.isArray(parsedSpec.tags)) {
      parsedSpec.tags.forEach((t: any) => {
        tagsMap[t.name] = { description: t.description || '', endpoints: [] };
      });
    }

    const paths = parsedSpec?.paths || {};
    const validMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];

    for (const pathKey in paths) {
      if (Object.prototype.hasOwnProperty.call(paths, pathKey)) {
        const pathItem = paths[pathKey];
        for (const method in pathItem) {
          if (validMethods.includes(method.toLowerCase())) {
            const operation = pathItem[method];
            const tags = operation.tags && operation.tags.length > 0 ? operation.tags : ['General'];
            tags.forEach((tag: string) => {
              if (!tagsMap[tag]) {
                tagsMap[tag] = { description: '', endpoints: [] };
              }
              tagsMap[tag].endpoints.push({
                method: method.toUpperCase(),
                path: pathKey,
                operation,
              });
            });
          }
        }
      }
    }

    return tagsMap;
  };

  const groupedTags = extractEndpointsGroupedByTag();
  const tagKeys = Object.keys(groupedTags);

  // Expanded tag groups state (default all open)
  const [openTags, setOpenTags] = useState<{ [tag: string]: boolean }>(
    tagKeys.reduce((acc, tag) => ({ ...acc, [tag]: true }), {})
  );

  const toggleTag = (tag: string) => {
    setOpenTags((prev) => ({ ...prev, [tag]: !prev[tag] }));
  };

  return (
    <div className="w-full flex flex-col gap-6 font-sans text-slate-800 dark:text-slate-200 transition-colors duration-200">
      {/* 1. Header Section */}
      <div className="flex flex-col gap-4 border-b pb-6 border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{title}</h1>
          <span className="bg-slate-500 text-white font-bold text-xs px-2.5 py-0.5 rounded-full shadow-sm">
            {version}
          </span>
          <span className="bg-[#49cc90] text-white font-bold text-xs px-2.5 py-0.5 rounded-full shadow-sm">
            {openApiVersion}
          </span>
        </div>

        {/* Description List */}
        <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed space-y-2">
          {rawDescription.split('\n').map((line: string, i: number) => {
            const cleanLine = line.trim();
            if (!cleanLine) return null;
            if (cleanLine.startsWith('-') || cleanLine.startsWith('*')) {
              const content = cleanLine.substring(1).trim();
              return (
                <div key={i} className="flex items-start gap-2 pl-2">
                  <span className="text-slate-400 mt-1">•</span>
                  <span>{formatFormattedText(content)}</span>
                </div>
              );
            }
            return <p key={i}>{formatFormattedText(cleanLine)}</p>;
          })}
        </div>

        {/* Servers & Authorize Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mt-2 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Servers</span>
            <div className="relative flex-1 sm:w-96">
              <select
                value={selectedServer}
                onChange={(e) => setSelectedServer(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-slate-400 rounded-md px-3 py-1.5 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                {serversList.map((srv, idx) => (
                  <option key={idx} value={srv}>
                    {srv}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Authorize Button */}
          <button
            onClick={() => setAuthModalOpen(true)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md font-bold text-xs border transition-all ${
              isAuthorized
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-emerald-100'
                : 'border-[#49cc90] text-[#49cc90] hover:bg-[#49cc90]/10'
            }`}
          >
            <span>Authorize</span>
            {isAuthorized ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* 2. Tag Sections (Collapsible groups) */}
      <div className="flex flex-col gap-8">
        {tagKeys.map((tag) => {
          const group = groupedTags[tag];
          const isTagOpen = openTags[tag] ?? true;

          return (
            <div key={tag} className="flex flex-col gap-3">
              {/* Tag Header */}
              <div
                onClick={() => toggleTag(tag)}
                className="flex items-center justify-between cursor-pointer border-b pb-2 border-slate-200 dark:border-slate-800 select-none group"
              >
                <div className="flex items-baseline gap-3">
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-500 transition-colors">
                    {tag}
                  </h2>
                  {group.description && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">{group.description}</span>
                  )}
                </div>

                <button className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                  {isTagOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </button>
              </div>

              {/* Tag Endpoints list */}
              {isTagOpen && (
                <div className="flex flex-col gap-3 mt-1">
                  {group.endpoints.map((ep, idx) => (
                    <EndpointAccordionRow
                      key={`${ep.method}-${ep.path}-${idx}`}
                      method={ep.method}
                      path={ep.path}
                      operation={ep.operation}
                      fullSpec={parsedSpec}
                      isAuthorized={isAuthorized}
                      authToken={authToken}
                      selectedServer={selectedServer}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 3. Authorize Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-slate-800 dark:text-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#49cc90]" />
                <h3 className="text-base font-bold text-slate-800 dark:text-white">Available authorizations</h3>
              </div>
              <button
                onClick={() => setAuthModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleAuthorizeSave} className="p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Authorization <span className="text-red-500">*</span> (http, Bearer)
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Value format: <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-700 dark:text-slate-300">Bearer &lt;jwt-token&gt;</code>
                </p>
                <input
                  type="text"
                  placeholder="Bearer eyJhbGciOiJIUzI1Ni..."
                  value={authToken}
                  onChange={(e) => setAuthToken(e.target.value)}
                  className="w-full mt-1.5 px-3.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                {isAuthorized ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-4 py-2 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-100 rounded-lg text-xs font-bold transition-all"
                  >
                    Logout / Clear
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#49cc90] hover:bg-[#3eb87f] text-white rounded-lg text-xs font-bold shadow-sm transition-all"
                  >
                    Authorize
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Sub-component for individual Endpoint Row
interface EndpointAccordionRowProps {
  method: string;
  path: string;
  operation: any;
  fullSpec: any;
  isAuthorized: boolean;
  authToken: string;
  selectedServer: string;
}

const EndpointAccordionRow: React.FC<EndpointAccordionRowProps> = ({
  method,
  path,
  operation,
  fullSpec,
  isAuthorized,
  authToken,
  selectedServer,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isTryItOut, setIsTryItOut] = useState(false);

  // Tab toggles for Request Body & Response preview
  const [reqTab, setReqTab] = useState<'example' | 'schema'>('example');
  const [resTab, setResTab] = useState<{ [code: string]: 'example' | 'schema' }>({});

  const mKey = method.toLowerCase() as keyof typeof methodStyles;
  const style = methodStyles[mKey] || methodStyles.get;

  const rawParameters = operation.parameters || [];
  const requestBody = resolveRef(operation.requestBody, fullSpec);

  // State for interactive Try It Out parameter inputs
  const [paramInputs, setParamInputs] = useState<{ [paramName: string]: string }>({});
  const [bodyInput, setBodyInput] = useState<string>('');
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  // Extract Request Body JSON schema and example
  let reqBodySchema: any = null;
  let reqBodyExample: any = null;
  if (requestBody?.content?.['application/json']) {
    reqBodySchema = resolveRef(requestBody.content['application/json'].schema, fullSpec);
    reqBodyExample = generateExampleJson(reqBodySchema, fullSpec);
  }

  // Pre-fill bodyInput when Try it Out is activated
  const handleToggleTryItOut = () => {
    if (!isTryItOut) {
      setIsTryItOut(true);
      if (reqBodyExample && !bodyInput) {
        setBodyInput(JSON.stringify(reqBodyExample, null, 2));
      }
      // Autofill Auth parameter if present
      const initialParams: { [key: string]: string } = { ...paramInputs };
      rawParameters.forEach((rawP: any) => {
        const p = resolveRef(rawP, fullSpec);
        if (p && p.name) {
          if (p.name.toLowerCase() === 'authorization' && authToken && !initialParams[p.name]) {
            initialParams[p.name] = authToken;
          } else if (p.name === 'tenantId' && !initialParams[p.name]) {
            initialParams[p.name] = 'tenantId';
          }
        }
      });
      setParamInputs(initialParams);
    } else {
      setIsTryItOut(false);
      setExecutionResult(null);
    }
  };

  const handleParamChange = (name: string, value: string) => {
    setParamInputs((prev) => ({ ...prev, [name]: value }));
  };

  const handleExecute = () => {
    setIsExecuting(true);
    setExecutionResult(null);

    // Simulate API execution against target server
    setTimeout(() => {
      let mockStatus = 200;
      let mockResponse: any = {};
      const responses = operation.responses || {};

      if (responses['200'] || responses['201']) {
        mockStatus = responses['201'] ? 201 : 200;
        const resCode = mockStatus.toString();
        const resObj = resolveRef(responses[resCode], fullSpec);
        const resSchema = resObj?.content?.['application/json']?.schema;
        mockResponse = generateExampleJson(resSchema, fullSpec) || { message: 'Success', status: 'OK' };
      } else {
        const firstCode = Object.keys(responses)[0] || '200';
        mockStatus = parseInt(firstCode) || 200;
        const resObj = resolveRef(responses[firstCode], fullSpec);
        const resSchema = resObj?.content?.['application/json']?.schema;
        mockResponse = generateExampleJson(resSchema, fullSpec) || { message: 'Executed successfully' };
      }

      // Construct target URL
      let targetUrl = selectedServer.split(' ')[0] + path;
      for (const key in paramInputs) {
        targetUrl = targetUrl.replace(`{${key}}`, paramInputs[key] || `{${key}}`);
      }

      setExecutionResult({
        url: targetUrl,
        status: mockStatus,
        duration: '42ms',
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'date': new Date().toUTCString(),
          'x-powered-by': 'SwaggerSpace Engine',
        },
        body: mockResponse,
      });
      setIsExecuting(false);
    }, 400);
  };

  const responses = operation.responses || {};
  const responseCodes = Object.keys(responses);

  return (
    <div className={`border rounded-lg overflow-hidden transition-all duration-200 ${style.border}`}>
      {/* Accordion Row Bar */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`px-4 py-3 flex items-center justify-between cursor-pointer select-none transition-colors ${
          isOpen ? style.headerBg : style.bgLight
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={`font-mono text-xs font-bold uppercase px-3 py-1 rounded min-w-[60px] text-center ${style.badge}`}>
            {method}
          </span>
          <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{path}</span>
          <span className="text-xs text-slate-600 dark:text-slate-400 truncate hidden md:inline ml-2">{operation.summary}</span>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <span title={isAuthorized ? 'Authorized' : 'Requires Authorization'}>
            {isAuthorized ? (
              <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Unlock className="h-4 w-4 text-slate-400" />
            )}
          </span>
          {isOpen ? <ChevronUp className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" /> : <ChevronDown className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />}
        </div>
      </div>

      {/* Expanded Endpoint Details */}
      {isOpen && (
        <div className="p-5 bg-white dark:bg-slate-900 border-t border-inherit flex flex-col gap-6 text-xs text-slate-800 dark:text-slate-200">
          {/* Operation Summary & Description */}
          {(operation.summary || operation.description) && (
            <div className="flex flex-col gap-1 pb-3 border-b border-slate-100 dark:border-slate-800">
              {operation.summary && <h4 className="font-bold text-sm text-slate-800 dark:text-white">{operation.summary}</h4>}
              {operation.description && <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{operation.description}</p>}
            </div>
          )}

          {/* Parameters Section */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 dark:text-white text-sm">Parameters</h4>
              <button
                onClick={handleToggleTryItOut}
                className={`px-3 py-1 rounded border font-semibold transition-all ${
                  isTryItOut
                    ? 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm'
                }`}
              >
                {isTryItOut ? 'Cancel' : 'Try it out'}
              </button>
            </div>

            {rawParameters.length > 0 ? (
              <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-2.5 w-1/3">Name</th>
                      <th className="px-4 py-2.5">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {rawParameters.map((rawP: any, i: number) => {
                      const p = resolveRef(rawP, fullSpec);
                      if (!p) return null;

                      const pName = p.name || `param_${i}`;
                      const pIn = p.in || 'query';
                      const pRequired = p.required || pIn === 'path';
                      const pDesc = p.description || '';
                      const pSchema = resolveRef(p.schema, fullSpec);
                      const pType = pSchema?.type || p.type || (pSchema?.items ? `${pSchema.items.type || 'string'}[]` : 'string');

                      return (
                        <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 align-top">
                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap font-mono">
                                <span className="font-bold text-slate-900 dark:text-white text-xs">{pName}</span>
                                {pRequired && <span className="text-red-500 font-bold text-[11px]">* required</span>}
                              </div>
                              <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono leading-tight">{pType}</span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 italic leading-tight">({pIn})</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <div className="flex flex-col gap-2">
                              <p className="text-slate-600 dark:text-slate-300 text-xs">{pDesc || pName}</p>

                              <input
                                type="text"
                                placeholder={
                                  pName.toLowerCase() === 'authorization'
                                    ? 'Bearer <jwt-token>'
                                    : pName
                                }
                                value={
                                  paramInputs[pName] !== undefined
                                    ? paramInputs[pName]
                                    : pName.toLowerCase() === 'authorization' && authToken
                                    ? authToken
                                    : ''
                                }
                                onChange={(e) => handleParamChange(pName, e.target.value)}
                                className="w-full max-w-md px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-slate-400 italic text-xs">No parameters required for this operation.</p>
            )}
          </div>

          {/* Request Body Section */}
          {requestBody && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-800 dark:text-white text-sm">Request body</h4>
                  {requestBody.required && <span className="text-red-500 text-[11px] font-semibold">required</span>}
                </div>

                <div className="flex items-center gap-3">
                  {/* Example Value / Schema Tabs */}
                  <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                    <button
                      onClick={() => setReqTab('example')}
                      className={`px-3 py-1 font-semibold text-[11px] ${
                        reqTab === 'example' ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      Example Value
                    </button>
                    <button
                      onClick={() => setReqTab('schema')}
                      className={`px-3 py-1 font-semibold text-[11px] border-l border-slate-200 dark:border-slate-700 ${
                        reqTab === 'schema' ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      Schema
                    </button>
                  </div>

                  <select className="border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1 text-[11px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono">
                    <option>application/json</option>
                  </select>
                </div>
              </div>

              {/* Code Display or Interactive Textarea */}
              {isTryItOut ? (
                <textarea
                  rows={6}
                  value={bodyInput}
                  onChange={(e) => setBodyInput(e.target.value)}
                  className="w-full p-4 font-mono text-xs bg-slate-950 text-emerald-400 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 border border-slate-800"
                />
              ) : (
                <div className="bg-slate-950 text-white p-4 rounded-md font-mono text-xs leading-relaxed overflow-auto max-h-[300px] border border-slate-800">
                  {reqTab === 'example' ? (
                    <pre className="text-[#a6e22e]">{JSON.stringify(reqBodyExample, null, 2)}</pre>
                  ) : (
                    <pre className="text-sky-300">{JSON.stringify(reqBodySchema, null, 2)}</pre>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Try It Out Execute Action Bar */}
          {isTryItOut && (
            <div className="flex flex-col gap-4 p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-md">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExecute}
                  disabled={isExecuting}
                  className="flex items-center gap-2 px-6 py-2 bg-[#49cc90] hover:bg-[#3eb87f] text-white font-bold rounded shadow-sm transition-all disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{isExecuting ? 'Executing...' : 'Execute'}</span>
                </button>

                <button
                  onClick={() => {
                    setExecutionResult(null);
                    setParamInputs({});
                    setBodyInput('');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              {/* Execution Result Output */}
              {executionResult && (
                <div className="flex flex-col gap-3 pt-3 border-t border-slate-200 dark:border-slate-700 animate-in fade-in duration-150">
                  <span className="font-bold text-slate-800 dark:text-white">Server Response</span>
                  <div className="flex flex-col gap-1 font-mono text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold">Request URL</span>
                    <div className="bg-slate-950 text-emerald-400 p-2.5 rounded font-mono break-all border border-slate-800">
                      {executionResult.url}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Response Code:</span>
                    <span className="font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded">
                      {executionResult.status} OK ({executionResult.duration})
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 font-mono text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold">Response Body</span>
                    <pre className="bg-slate-950 text-sky-300 p-4 rounded max-h-[300px] overflow-auto border border-slate-800">
                      {JSON.stringify(executionResult.body, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Responses Table Section */}
          <div className="flex flex-col gap-3">
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Responses</h4>

            <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-2.5 w-24">Code</th>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5 w-32">Links</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {responseCodes.map((code) => {
                    const resObj = resolveRef(responses[code], fullSpec);
                    const isSuccess = code.startsWith('2');
                    const resSchema = resObj?.content?.['application/json']?.schema
                      ? resolveRef(resObj.content['application/json'].schema, fullSpec)
                      : null;
                    const resExample = generateExampleJson(resSchema, fullSpec);
                    const currentTab = resTab[code] || 'example';

                    return (
                      <tr key={code} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 align-top font-mono font-bold">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border text-center ${
                              isSuccess
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
                            }`}
                          >
                            {code}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-col gap-2">
                            <p className="font-medium text-slate-800 dark:text-slate-200">{resObj?.description || 'No description'}</p>

                            {/* Response Payload Example / Schema tabs */}
                            {resSchema && (
                              <div className="flex flex-col gap-2 mt-1">
                                <div className="flex items-center gap-2">
                                  <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                                    <button
                                      onClick={() =>
                                        setResTab((prev) => ({ ...prev, [code]: 'example' }))
                                      }
                                      className={`px-2.5 py-0.5 font-semibold text-[10px] ${
                                        currentTab === 'example' ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      Example Value
                                    </button>
                                    <button
                                      onClick={() =>
                                        setResTab((prev) => ({ ...prev, [code]: 'schema' }))
                                      }
                                      className={`px-2.5 py-0.5 font-semibold text-[10px] border-l border-slate-200 dark:border-slate-700 ${
                                        currentTab === 'schema' ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      Schema
                                    </button>
                                  </div>

                                  <span className="text-[10px] font-mono text-slate-400">application/json</span>
                                </div>

                                <div className="bg-slate-950 text-white p-3 rounded font-mono text-[11px] max-h-[200px] overflow-auto border border-slate-800">
                                  {currentTab === 'example' ? (
                                    <pre className="text-sky-300">{JSON.stringify(resExample, null, 2)}</pre>
                                  ) : (
                                    <pre className="text-amber-300">{JSON.stringify(resSchema, null, 2)}</pre>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top text-slate-400 italic text-[11px]">No links</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function to render markdown bolding and tags
function formatFormattedText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|\(.*?\))/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={index} className="font-extrabold text-slate-900 dark:text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('(') && part.endsWith(')') && part.includes('Authorization')) {
          return (
            <span key={index} className="font-bold text-purple-700 dark:text-purple-400 font-mono">
              {part}
            </span>
          );
        }
        return part;
      })}
    </>
  );
}
