import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search, Plus, UserX, UserCheck, Edit2, Trash2, Mail, Lock, User, Shield, Briefcase, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell } from '../components/ui/Table';
import { Pagination } from '../components/ui/Pagination';
import { TableRowSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import api from '../services/api';

// Create schema for Create User
const createUserFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  jobTitle: z.string().optional(),
  role: z.enum(['Admin', 'Editor', 'Viewer']),
});

// Create schema for Edit User
const editUserFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  jobTitle: z.string().optional(),
  role: z.enum(['Admin', 'Editor', 'Viewer']),
});

type CreateUserFormValues = z.infer<typeof createUserFormSchema>;
type EditUserFormValues = z.infer<typeof editUserFormSchema>;

interface WorkspaceUser {
  _id: string;
  name: string;
  email: string;
  jobTitle?: string;
  role: 'Admin' | 'Editor' | 'Viewer';
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = currentUser?.role === 'Admin';

  // Table State
  const [users, setUsers] = useState<WorkspaceUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals Open State
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Active targets
  const [selectedUser, setSelectedUser] = useState<WorkspaceUser | null>(null);

  // Forms
  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { role: 'Viewer', jobTitle: '' },
  });

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserFormSchema),
  });

  // Watch for ?invite=true query parameter on mount
  useEffect(() => {
    if (searchParams.get('invite') === 'true' && isAdmin) {
      setIsInviteOpen(true);
      // Clear the query parameter so modal doesn't re-open
      setSearchParams({});
    }
  }, [searchParams, isAdmin, setSearchParams]);

  // Fetch Users
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '8',
      });
      if (searchTerm) params.append('search', searchTerm);
      if (roleFilter) params.append('role', roleFilter);
      if (statusFilter) params.append('status', statusFilter);

      const response = await api.get(`/users?${params.toString()}`);
      setUsers(response.data.users || []);
      setTotalPages(response.data.pagination?.pages || 1);
      setTotalItems(response.data.pagination?.total || 0);
    } catch (error) {
      console.error('Fetch users error:', error);
      toast('Failed to fetch organization users', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, roleFilter, statusFilter]);

  // Trigger search on submit or input change (we use form submit)
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  // Invite / Create User Action
  const handleInviteSubmit = async (data: CreateUserFormValues) => {
    setActionLoading(true);
    try {
      await api.post('/users', data);
      toast(`Successfully created account for ${data.name}!`, 'success');
      setIsInviteOpen(false);
      createForm.reset();
      fetchUsers();
    } catch (error: any) {
      console.error('Create user submission error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to create user';
      toast(errorMsg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Open edit modal and populate values
  const openEditModal = (user: WorkspaceUser) => {
    setSelectedUser(user);
    editForm.reset({
      name: user.name,
      jobTitle: user.jobTitle || '',
      role: user.role,
    });
    setIsEditOpen(true);
  };

  // Edit User Action
  const handleEditSubmit = async (data: EditUserFormValues) => {
    if (!selectedUser) return;
    setActionLoading(true);
    try {
      await api.put(`/users/${selectedUser._id}`, data);
      toast('User details updated successfully!', 'success');
      setIsEditOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error: any) {
      console.error('Edit user submission error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to update user';
      toast(errorMsg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle user status active/inactive
  const handleToggleStatus = async (user: WorkspaceUser) => {
    try {
      const response = await api.patch(`/users/${user._id}/status`);
      toast(response.data.message, 'success');
      fetchUsers();
    } catch (error: any) {
      console.error('Toggle user status error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to alter user status';
      toast(errorMsg, 'error');
    }
  };

  // Open delete warning dialog
  const openDeleteDialog = (user: WorkspaceUser) => {
    setSelectedUser(user);
    setIsDeleteOpen(true);
  };

  // Delete User Action
  const handleDeleteConfirm = async () => {
    if (!selectedUser) return;
    setActionLoading(true);
    try {
      await api.delete(`/users/${selectedUser._id}`);
      toast('User deleted from organization successfully', 'success');
      setIsDeleteOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error: any) {
      console.error('Delete user error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to delete user';
      toast(errorMsg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Title Header with action buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-soft">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Organization Members</h1>
          <p className="text-sm text-slate-400 font-medium">
            Manage roles, view status toggles, and add workspace contributors.
          </p>
        </div>

        {isAdmin ? (
          <Button
            size="md"
            className="flex items-center gap-2 shadow-sm font-semibold"
            onClick={() => setIsInviteOpen(true)}
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Invite Member</span>
          </Button>
        ) : (
          <span className="text-xs font-extrabold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5 select-none">
            <Shield className="h-3.5 w-3.5" />
            Read Only Mode
          </span>
        )}
      </div>

      {/* Filter and Search Bar Container */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-soft flex flex-col md:flex-row justify-between gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email or job title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
          <Button type="submit" variant="secondary" className="px-4 py-2 font-semibold">
            Search
          </Button>
        </form>

        {/* Status and Role Filters */}
        <div className="flex gap-3">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200/80 text-slate-600 rounded-xl text-xs font-semibold px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
          >
            <option value="">All Roles</option>
            <option value="Admin">Admin</option>
            <option value="Editor">Editor</option>
            <option value="Viewer">Viewer</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200/80 text-slate-600 rounded-xl text-xs font-semibold px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <Button
            variant="ghost"
            className="h-9 w-9 !p-0 border border-slate-100 hover:bg-slate-50 rounded-xl"
            onClick={fetchUsers}
            title="Refresh List"
          >
            <RefreshCw className="h-4 w-4 text-slate-500" />
          </Button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-soft overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col">
            <TableRowSkeleton columns={6} />
            <TableRowSkeleton columns={6} />
            <TableRowSkeleton columns={6} />
            <TableRowSkeleton columns={6} />
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            title="No Users Found"
            description="Invite team members to populate your workspaces and define specific access roles."
            icon={User}
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Email Address</TableHeaderCell>
                <TableHeaderCell>Job Title</TableHeaderCell>
                <TableHeaderCell>Role</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHeader>
              <TableBody>
                {users.map((item) => (
                  <TableRow key={item._id}>
                    <TableCell className="font-semibold text-slate-800">{item.name}</TableCell>
                    <TableCell>{item.email}</TableCell>
                    <TableCell className="italic text-slate-400">
                      {item.jobTitle || 'Not specified'}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg uppercase tracking-wider ${
                          item.role === 'Admin'
                            ? 'bg-purple-50 text-purple-700 border border-purple-100'
                            : item.role === 'Editor'
                            ? 'bg-blue-50 text-blue-700 border border-blue-100'
                            : 'bg-slate-50 text-slate-600 border border-slate-100'
                        }`}
                      >
                        {item.role}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full select-none ${
                          item.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-red-50 text-red-600 border border-red-100'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.status === 'Active' ? 'bg-emerald-500' : 'bg-red-400'
                          }`}
                        />
                        {item.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {isAdmin ? (
                          <>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 !p-0 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-800"
                              onClick={() => openEditModal(item)}
                              title="Edit User"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              className={`h-8 w-8 !p-0 rounded-lg hover:bg-slate-50 ${
                                item.status === 'Active'
                                  ? 'text-yellow-600 hover:text-yellow-700'
                                  : 'text-emerald-600 hover:text-emerald-700'
                              }`}
                              onClick={() => handleToggleStatus(item)}
                              disabled={item._id === currentUser?.id}
                              title={item.status === 'Active' ? 'Deactivate Account' : 'Activate Account'}
                            >
                              {item.status === 'Active' ? (
                                <UserX className="h-3.5 w-3.5" />
                              ) : (
                                <UserCheck className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 !p-0 rounded-lg hover:bg-slate-50 text-red-500 hover:text-red-700"
                              onClick={() => openDeleteDialog(item)}
                              disabled={item._id === currentUser?.id}
                              title="Delete User"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        ) : (
                          <span className="text-[10px] italic text-slate-400">No actions</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={totalItems}
              itemsPerPage={8}
            />
          </>
        )}
      </div>

      {/* Invite Member Modal */}
      <Modal isOpen={isInviteOpen} onClose={() => setIsInviteOpen(false)} title="Invite Team Member">
        <form onSubmit={createForm.handleSubmit(handleInviteSubmit)} className="flex flex-col gap-4">
          <div className="relative">
            <User className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Full Name"
              placeholder="e.g. Alice Smith"
              className="pl-11"
              error={createForm.formState.errors.name?.message}
              {...createForm.register('name')}
            />
          </div>

          <div className="relative">
            <Mail className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Email Address"
              type="email"
              placeholder="alice.smith@acme.com"
              className="pl-11"
              error={createForm.formState.errors.email?.message}
              {...createForm.register('email')}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Temporary Password"
              type="password"
              placeholder="••••••••"
              className="pl-11"
              error={createForm.formState.errors.password?.message}
              {...createForm.register('password')}
            />
          </div>

          <div className="relative">
            <Briefcase className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Job Title (optional)"
              placeholder="e.g. Backend Engineer"
              className="pl-11"
              error={createForm.formState.errors.jobTitle?.message}
              {...createForm.register('jobTitle')}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Workspace Access Role
            </label>
            <div className="relative">
              <Shield className="absolute left-4 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer appearance-none"
                {...createForm.register('role')}
              >
                <option value="Viewer">Viewer (Read-only dashboard permissions)</option>
                <option value="Editor">Editor (Full edit permissions, restricted users admin)</option>
                <option value="Admin">Admin (Complete access settings & user management)</option>
              </select>
            </div>
            {createForm.formState.errors.role?.message && (
              <span className="text-xs text-red-500">{createForm.formState.errors.role.message}</span>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <Button variant="secondary" type="button" onClick={() => setIsInviteOpen(false)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button type="submit" isLoading={actionLoading}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Member Details">
        <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="flex flex-col gap-4">
          <div className="relative">
            <User className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Full Name"
              placeholder="e.g. Alice Smith"
              className="pl-11"
              error={editForm.formState.errors.name?.message}
              {...editForm.register('name')}
            />
          </div>

          <div className="relative">
            <Briefcase className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Job Title"
              placeholder="e.g. Frontend Specialist"
              className="pl-11"
              error={editForm.formState.errors.jobTitle?.message}
              {...editForm.register('jobTitle')}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Workspace Access Role
            </label>
            <div className="relative">
              <Shield className="absolute left-4 top-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer appearance-none"
                {...editForm.register('role')}
              >
                <option value="Viewer">Viewer (Read-only dashboard permissions)</option>
                <option value="Editor">Editor (Full edit permissions, restricted users admin)</option>
                <option value="Admin">Admin (Complete access settings & user management)</option>
              </select>
            </div>
            {editForm.formState.errors.role?.message && (
              <span className="text-xs text-red-500">{editForm.formState.errors.role.message}</span>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <Button variant="secondary" type="button" onClick={() => setIsEditOpen(false)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button type="submit" isLoading={actionLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete User Confirmation */}
      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Member"
        message={`Are you sure you want to remove user "${selectedUser?.name}" (${selectedUser?.email}) from this organization? This will delete the user permanently and terminate all current sessions.`}
        confirmText="Confirm Delete"
        isLoading={actionLoading}
      />
    </div>
  );
};
