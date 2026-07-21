import { create } from 'zustand';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Editor' | 'Viewer';
  status: 'Active' | 'Inactive';
  jobTitle?: string;
  profilePicture?: string;
}

export interface Organization {
  id: string;
  name: string;
}

export interface Workspace {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  organization: Organization | null;
  workspace: Workspace | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (token: string, user: User, organization: Organization, workspace: Workspace) => void;
  updateUser: (user: Partial<User>) => void;
  setWorkspace: (workspace: Workspace) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('token'),
  user: null,
  organization: null,
  workspace: null,
  isAuthenticated: !!localStorage.getItem('token'),
  isLoading: true,

  setAuth: (token, user, organization, workspace) => {
    localStorage.setItem('token', token);
    set({
      token,
      user,
      organization,
      workspace,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  updateUser: (updatedUserFields) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...updatedUserFields } : null,
    }));
  },

  setWorkspace: (workspace) => {
    set({ workspace });
  },

  logout: () => {
    localStorage.removeItem('token');
    set({
      token: null,
      user: null,
      organization: null,
      workspace: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  setLoading: (loading) => {
    set({ isLoading: loading });
  },
}));
