import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Copy, Trash2, FileCode, Share2, BookOpen, AlertCircle, Database, Layers, GitCommit, MessageSquare } from 'lucide-react';
import * as yaml from 'js-yaml';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import { SchemaCard } from '../components/ui/SchemaCard';
import { SwaggerUiPreview } from '../components/ui/SwaggerUiPreview';
import { EmptyState } from '../components/ui/EmptyState';
import { VersionTimeline } from '../components/ui/VersionTimeline';
import { ShareModal } from '../components/ui/ShareModal';
import { CommentsPanel } from '../components/ui/CommentsPanel';
import { useThemeStore } from '../store/themeStore';
import api from '../services/api';

interface ApiDetail {
  _id: string;
  name: string;
  description: string;
  version: string;
  status: 'Active' | 'Draft' | 'Deprecated';
  specification: string;
  specificationType: 'yaml' | 'json';
  tags: string[];
  endpointsCount: number;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    name: string;
    email: string;
  };
  lastUpdatedBy: {
    name: string;
    email: string;
  };
}

export const ApiDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, workspace } = useAuthStore();
  const { theme: docTheme, toggleTheme } = useThemeStore();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Core metadata states
  const [apiDetail, setApiDetail] = useState<ApiDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Client-side Swagger parsing states
  const [parsedSpec, setParsedSpec] = useState<any>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Viewer Layout States (default: classic Swagger UI preview)
  const [activeSection, setActiveSection] = useState<string>('swagger-ui');
  const [endpointSearch, setEndpointSearch] = useState('');

  // Modals
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const isAdmin = user?.role === 'Admin';
  const canEdit = user?.role === 'Admin' || user?.role === 'Editor';
  const canDelete = user?.role === 'Admin';

  // Fetch API Details
  const fetchApiDetail = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      const response = await api.get(`/apis/${id}`);
      setApiDetail(response.data.api);
    } catch (error) {
      console.error('Fetch API details error:', error);
      toast('Failed to load API details', 'error');
      navigate('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApiDetail();
  }, [id]);

  // Client-side spec parsing
  useEffect(() => {
    if (apiDetail) {
      try {
        let parsed: any;
        if (apiDetail.specificationType === 'json') {
          parsed = JSON.parse(apiDetail.specification);
        } else {
          parsed = yaml.load(apiDetail.specification);
        }
        setParsedSpec(parsed);
        setParseError(null);
      } catch (err: any) {
        console.error('YAML/JSON client-side parsing error:', err);
        setParseError(err.message || 'Failed to parse specification syntax');
      }
    }
  }, [apiDetail]);

  const handleDuplicate = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      const response = await api.post(`/apis/${id}/duplicate`);
      toast(response.data.message, 'success');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Duplicate API error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to duplicate specification';
      toast(errorMsg, 'error');
      setIsLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await api.delete(`/apis/${id}`);
      toast('API Specification deleted successfully', 'success');
      setDeleteOpen(false);
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Delete API error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to delete specification';
      toast(errorMsg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    const classes = {
      Active: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      Draft: 'bg-amber-50 text-amber-700 border-amber-100',
      Deprecated: 'bg-rose-50 text-rose-700 border-rose-100',
    };
    return classes[status as keyof typeof classes] || 'bg-slate-50 text-slate-700 border-slate-100';
  };

  // Compile flat list of HTTP paths/operations
  const getEndpointsList = (): Array<{ method: string; path: string; operation: any }> => {
    const list: Array<{ method: string; path: string; operation: any }> = [];
    if (!parsedSpec || !parsedSpec.paths) return list;

    const methods = ['get', 'post', 'put', 'delete', 'options', 'head', 'patch', 'trace'];
    for (const pathKey in parsedSpec.paths) {
      if (Object.prototype.hasOwnProperty.call(parsedSpec.paths, pathKey)) {
        const pathObj = parsedSpec.paths[pathKey];
        if (pathObj && typeof pathObj === 'object') {
          for (const method in pathObj) {
            if (Object.prototype.hasOwnProperty.call(pathObj, method)) {
              if (methods.includes(method.toLowerCase())) {
                list.push({
                  method: method.toUpperCase(),
                  path: pathKey,
                  operation: pathObj[method],
                });
              }
            }
          }
        }
      }
    }
    return list;
  };

  // Extract schemas from parsed spec components
  const getSchemasMap = (): any => {
    if (!parsedSpec) return {};
    if (parsedSpec.components && parsedSpec.components.schemas) {
      return parsedSpec.components.schemas;
    }
    if (parsedSpec.definitions) {
      return parsedSpec.definitions;
    }
    return {};
  };

  const endpoints = getEndpointsList();
  const schemas = getSchemasMap();
  const schemaKeys = Object.keys(schemas);

  // Filter endpoints based on search term
  const filteredEndpoints = endpoints.filter((item) => {
    const searchVal = endpointSearch.toLowerCase();
    const tagMatch = item.operation.tags?.some((t: string) => t.toLowerCase().includes(searchVal));
    return (
      item.path.toLowerCase().includes(searchVal) ||
      item.operation.summary?.toLowerCase().includes(searchVal) ||
      item.operation.description?.toLowerCase().includes(searchVal) ||
      tagMatch
    );
  });

  // Group endpoints by tag mapping
  const groupEndpointsByTag = () => {
    const groups: { [key: string]: typeof filteredEndpoints } = {};
    filteredEndpoints.forEach((item) => {
      const tag = item.operation.tags?.[0] || 'General';
      if (!groups[tag]) groups[tag] = [];
      groups[tag].push(item);
    });
    return groups;
  };

  const groupedEndpoints = groupEndpointsByTag();
  const groupKeys = Object.keys(groupedEndpoints);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 w-full">
        <CardSkeleton />
        <div className="lg:col-span-3">
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (!apiDetail) return null;

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Breadcrumb Navigation Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-soft transition-colors">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 !p-0 border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl"
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />
          </Button>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
              <span>{workspace?.name}</span>
              <span>/</span>
              <span className="text-slate-500 dark:text-slate-400">APIs</span>
              <span>/</span>
              <span className="font-extrabold text-brand-600 dark:text-brand-400">{apiDetail.name}</span>
            </div>
            <h1 className="text-lg font-extrabold text-slate-800 dark:text-white tracking-tight mt-1">{apiDetail.name}</h1>
          </div>
        </div>

        {/* Access controls toolbar */}
        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            className="font-semibold text-xs h-9 gap-1.5 border-slate-200 dark:border-slate-700"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="h-3.5 w-3.5 text-slate-500" />
            <span>Share</span>
          </Button>

          {canEdit && (
            <Link to={`/apis/${apiDetail._id}/edit-spec`}>
              <Button size="sm" className="font-bold text-xs h-9 gap-1.5 shadow-sm">
                <FileCode className="h-3.5 w-3.5" />
                <span>Edit Specification</span>
              </Button>
            </Link>
          )}

          {isAdmin && (
            <>
              <Link to={`/apis/${apiDetail._id}/edit`}>
                <Button variant="secondary" size="sm" className="font-semibold text-xs h-9 gap-1.5 border-slate-200 dark:border-slate-700">
                  <Edit className="h-3.5 w-3.5 text-slate-500" />
                  <span>Edit Details</span>
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                className="font-semibold text-xs h-9 gap-1.5 border-slate-200 dark:border-slate-700"
                onClick={handleDuplicate}
              >
                <Copy className="h-3.5 w-3.5 text-slate-500" />
                <span>Duplicate Spec</span>
              </Button>
            </>
          )}
          {canDelete && (
            <Button
              variant="danger"
              size="sm"
              className="font-semibold text-xs h-9 gap-1.5"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Card</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Documentation layout */}
      <div className="w-full border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-soft min-h-[calc(100vh-14rem)] flex flex-col gap-6 p-6 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        {/* Horizontal Navigation Tab Bar */}
        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 pb-0 overflow-x-auto select-none no-scrollbar">
          {[
            { id: 'swagger-ui', label: 'Swagger UI Preview', icon: <BookOpen className="h-4.5 w-4.5 text-emerald-500" /> },
            { id: 'overview', label: 'Overview', icon: <Layers className="h-4.5 w-4.5 text-brand-500" /> },
            { id: 'schemas', label: 'Schemas', icon: <Database className="h-4.5 w-4.5 text-indigo-500" /> },
            { id: 'versions', label: 'Version History', icon: <GitCommit className="h-4.5 w-4.5 text-purple-500" /> },
            { id: 'comments', label: 'Discussion & Comments', icon: <MessageSquare className="h-4.5 w-4.5 text-sky-500" /> },
            { id: 'raw', label: 'Raw Specification', icon: <FileCode className="h-4.5 w-4.5 text-amber-500" /> },
          ].map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-2.5 px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-brand-600 text-brand-600 dark:text-brand-400 bg-brand-50/50 dark:bg-brand-950/30 rounded-t-xl'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100/50 dark:hover:bg-slate-800/40 rounded-t-xl'
                }`}
              >
                {sec.icon}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        {/* Parser error display */}
        {parseError && (
          <div className="p-4 bg-red-50/50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 rounded-xl flex gap-3 text-xs leading-relaxed">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Client Spec Parsing Warning</span>
              <p className="opacity-90 mt-0.5">We encountered syntactical issues parsing your OpenAPI spec inside the browser. Previews might fail.</p>
              <code className="block mt-2 font-mono bg-red-150 p-2 rounded max-h-[80px] overflow-auto text-[10px]">
                {parseError}
              </code>
            </div>
          </div>
        )}

        {/* Section: Interactive Swagger UI Preview */}
        {activeSection === 'swagger-ui' && (
          <SwaggerUiPreview
            parsedSpec={parsedSpec}
            apiDetail={apiDetail}
          />
        )}

        {/* Section: Overview */}
        {activeSection === 'overview' && (
          <div className="flex flex-col gap-6">
            {/* Header Info Panel */}
            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                  <h2 className="text-base font-extrabold text-slate-800 dark:text-white">
                    API Overview
                  </h2>
                </div>
                <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded border ${getStatusBadge(apiDetail.status)}`}>
                  {apiDetail.status}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {apiDetail.description || 'No description provided. Edit metadata to describe this spec.'}
              </p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 flex flex-col gap-1.5 justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Endpoints</span>
                <span className="text-xl font-extrabold text-brand-600 dark:text-brand-400">{apiDetail.endpointsCount} routes</span>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 flex flex-col gap-1.5 justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data Models</span>
                <span className="text-xl font-extrabold text-brand-600 dark:text-brand-400">{schemaKeys.length} schemas</span>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 flex flex-col gap-1.5 justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Schema Type</span>
                <span className="text-xl font-extrabold text-brand-600 dark:text-brand-400 uppercase font-mono">{apiDetail.specificationType}</span>
              </div>
            </div>

            {/* API Informational Panel */}
            <div className="p-5 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <h4 className="text-xs font-bold uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                Specification Profile Details
              </h4>

              <div className="flex justify-between items-start gap-4">
                <span>Author</span>
                <span className="text-slate-700 dark:text-slate-200">
                  {apiDetail.createdBy?.name || 'N/A'}
                </span>
              </div>

              <div className="flex justify-between items-start gap-4">
                <span>Created Date</span>
                <span className="text-slate-700 dark:text-slate-200">
                  {formatDate(apiDetail.createdAt)}
                </span>
              </div>

              <div className="flex justify-between items-start gap-4">
                <span>Last Updated</span>
                <span className="text-slate-700 dark:text-slate-200">
                  {formatDate(apiDetail.updatedAt)} (by {apiDetail.lastUpdatedBy?.name || 'N/A'})
                </span>
              </div>

              {apiDetail.tags && apiDetail.tags.length > 0 && (
                <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-inherit">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Metadata tags</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {apiDetail.tags.map((tag) => (
                      <span key={tag} className="text-[9px] font-bold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded-full border border-brand-100/50 dark:border-brand-800/50">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section: Schemas (Tree list cards) */}
        {activeSection === 'schemas' && (
          <div className="flex flex-col gap-4">
            {schemaKeys.length === 0 ? (
              <EmptyState
                title="No components schemas found"
                description="This OpenAPI specification does not define object models inside components/schemas or definitions blocks."
                icon={Database}
                className="bg-transparent border-slate-200/50"
              />
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {schemaKeys.map((key) => (
                  <SchemaCard
                    key={key}
                    name={key}
                    schema={schemas[key]}
                    fullSpec={parsedSpec}
                    theme={docTheme}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section: Version History Timeline */}
        {activeSection === 'versions' && (
          <VersionTimeline
            apiId={apiDetail._id}
            apiName={apiDetail.name}
            currentActiveVersion={apiDetail.version}
            onVersionRolledBack={fetchApiDetail}
          />
        )}

        {/* Section: Discussion & Comments */}
        {activeSection === 'comments' && (
          <CommentsPanel apiId={apiDetail._id} />
        )}

          {/* Section: Raw spec editor view */}
          {activeSection === 'raw' && (
            <div className="flex flex-col gap-4 flex-1">
              <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex flex-col gap-1.5">
                <span className="text-xs font-bold text-slate-400 uppercase">Specification File Reference</span>
                <p className="text-[11px] text-slate-400 mt-0.5">Copy raw Swagger specification file contents to integrate or debug.</p>
              </div>

              <pre className="text-xs font-mono bg-slate-950 text-emerald-400 font-semibold p-5 rounded-2xl overflow-auto leading-relaxed flex-1 max-h-[550px] shadow-inner select-all border border-slate-800">
                <code>{apiDetail.specification}</code>
              </pre>
            </div>
          )}
        </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        apiName={apiDetail.name}
        apiVersion={apiDetail.version}
        workspaceName={workspace?.name}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete API Specification"
        message={`Are you sure you want to delete the specification for "${apiDetail.name}"? This action is permanent and cannot be undone.`}
        confirmText="Confirm Delete"
        isLoading={actionLoading}
      />
    </div>
  );
};
