import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Grid, List, Activity, FileCode, CheckCircle, FolderPlus, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { ApiCard, ApiItem } from '../components/ui/ApiCard';
import { CardSkeleton, TableRowSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import { Pagination } from '../components/ui/Pagination';
import api from '../services/api';

export const DashboardPage: React.FC = () => {
  const { user, workspace } = useAuthStore();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isAdmin = user?.role === 'Admin';

  // State lists
  const [apis, setApis] = useState<ApiItem[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [workspaceUsers, setWorkspaceUsers] = useState<Array<{ _id: string; name: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Pagination state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sortBy, setSortBy] = useState('updatedDate');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalApisCount, setTotalApisCount] = useState(0);

  // Deletion targets
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [apiToDelete, setApiToDelete] = useState<{ id: string; name: string } | null>(null);

  // Load tags and creators lists once on mount
  useEffect(() => {
    const fetchAuxiliaryData = async () => {
      try {
        const usersRes = await api.get('/users?limit=100');
        setWorkspaceUsers(usersRes.data.users || []);
      } catch (error) {
        console.error('Error fetching workspace users:', error);
      }
    };
    fetchAuxiliaryData();
  }, []);

  // Fetch APIs list
  const fetchApis = async () => {
    if (!workspace) return;
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        workspaceId: workspace.id,
        page: page.toString(),
        limit: '9',
        sortBy,
      });

      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      if (userFilter) params.append('createdBy', userFilter);
      if (tagFilter) params.append('tag', tagFilter);

      const response = await api.get(`/apis?${params.toString()}`);
      setApis(response.data.apis || []);
      setTags(response.data.tags || []);
      setTotalPages(response.data.pagination?.pages || 1);
      setTotalApisCount(response.data.pagination?.total || 0);
    } catch (error) {
      console.error('Error fetching workspace APIs:', error);
      toast('Failed to load API specifications', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApis();
  }, [workspace, page, statusFilter, userFilter, tagFilter, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchApis();
  };

  // Duplicate Spec Card Handler
  const handleDuplicate = async (id: string) => {
    try {
      setIsLoading(true);
      const response = await api.post(`/apis/${id}/duplicate`);
      toast(response.data.message, 'success');
      fetchApis();
    } catch (error: any) {
      console.error('Duplicate API error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to duplicate API specification';
      toast(errorMsg, 'error');
      setIsLoading(false);
    }
  };

  // Trigger Delete confirmation
  const triggerDeleteConfirm = (id: string, name: string) => {
    setApiToDelete({ id, name });
    setDeleteOpen(true);
  };

  // Confirm delete handler
  const handleDeleteConfirm = async () => {
    if (!apiToDelete) return;
    setActionLoading(true);
    try {
      await api.delete(`/apis/${apiToDelete.id}`);
      toast('API specification deleted from workspace successfully', 'success');
      setDeleteOpen(false);
      setApiToDelete(null);
      fetchApis();
    } catch (error: any) {
      console.error('Delete API error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to delete API specification';
      toast(errorMsg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Title Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-soft transition-colors">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">API Specifications</h1>
          <p className="text-sm text-slate-400 dark:text-slate-400 font-medium">
            Manage, upload, and document OpenAPI specs within your active workspace.
          </p>
        </div>

        {isAdmin && (
          <Button
            size="md"
            className="flex items-center gap-2 shadow-sm font-semibold"
            onClick={() => navigate('/apis/create')}
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Create API</span>
          </Button>
        )}
      </div>

      {/* Filter and Search Bar Container */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-soft flex flex-col gap-4 transition-colors">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by spec name, description, or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
          <Button type="submit" variant="secondary" className="px-4 py-2 font-semibold">
            Search
          </Button>
        </form>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-50 dark:border-slate-800 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-200 rounded-xl text-xs font-semibold px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Deprecated">Deprecated</option>
            </select>

            <select
              value={userFilter}
              onChange={(e) => {
                setUserFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-200 rounded-xl text-xs font-semibold px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
            >
              <option value="">All Authors</option>
              {workspaceUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>

            <select
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-200 rounded-xl text-xs font-semibold px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
            >
              <option value="">All Tags</option>
              {tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-200 rounded-xl text-xs font-semibold px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
            >
              <option value="updatedDate">Sort by: Recently Updated</option>
              <option value="createdDate">Sort by: Date Created</option>
              <option value="name">Sort by: Name (A-Z)</option>
            </select>

            <Button
              variant="ghost"
              className="h-9 w-9 !p-0 border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl"
              onClick={fetchApis}
              title="Refresh Catalog"
            >
              <RefreshCw className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            </Button>
          </div>

          {/* Grid/List layout Switcher */}
          <div className="flex border border-slate-200/60 dark:border-slate-800 rounded-xl overflow-hidden p-0.5 bg-slate-50 dark:bg-slate-800 select-none">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <Grid className="h-4.5 w-4.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <List className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Catalog Display */}
      {isLoading ? (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'flex flex-col gap-4'}>
          {viewMode === 'grid' ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <TableRowSkeleton columns={4} />
              <TableRowSkeleton columns={4} />
              <TableRowSkeleton columns={4} />
            </>
          )}
        </div>
      ) : apis.length === 0 ? (
        <EmptyState
          title="No API Specifications Found"
          description="Build a robust specification index by dragging, uploading, or pasting your yaml or json OpenAPI schemas."
          icon={FileCode}
          action={
            isAdmin && (
              <Button size="md" className="font-semibold" onClick={() => navigate('/apis/create')}>
                <FolderPlus className="h-4.5 w-4.5 mr-2" />
                Upload Spec File
              </Button>
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'flex flex-col gap-4'}>
            {apis.map((apiItem) => (
              <ApiCard
                key={apiItem._id}
                api={apiItem}
                viewMode={viewMode}
                onDuplicate={handleDuplicate}
                onDelete={triggerDeleteConfirm}
              />
            ))}
          </div>

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            totalItems={totalApisCount}
            itemsPerPage={9}
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete API Specification"
        message={`Are you sure you want to delete the specification for "${apiToDelete?.name}"? All metadata associated with this API will be deleted permanently.`}
        confirmText="Confirm Delete"
        isLoading={actionLoading}
      />
    </div>
  );
};
