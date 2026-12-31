import React, { createContext, useContext, useEffect, useState } from 'react';
import { NavItemKey, Organisation, User, Workspace } from '../types';
import { api, setActiveWorkspaceId } from '../api/client';

export type ThemeMode = 'light' | 'dark' | 'premium';
export const THEME_STORAGE_KEY = 'apex3x.theme';
export const DEFAULT_THEME: ThemeMode = 'premium';

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}

interface AppContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  organisation: Organisation;
  updateOrganisation: (data: Partial<Organisation>) => void;
  currentWorkspace: Workspace | null;
  availableWorkspaces: Workspace[];
  currentUser: User | null;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  updateWorkspaceIdentity: (data: Partial<Workspace>) => void;
  activeNav: NavItemKey;
  setActiveNav: (nav: NavItemKey) => void;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  deleteWorkspace: (workspaceId: string) => Promise<void>;
  refreshWorkspaces: () => Promise<void>;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  connectDrawerOpen: boolean;
  setConnectDrawerOpen: (open: boolean) => void;
  notificationDrawerOpen: boolean;
  setNotificationDrawerOpen: (open: boolean) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  subWorkspaceOpen: boolean;
  setSubWorkspaceOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  refreshKey: number;
  triggerRefresh: () => void;
  isLoadingSession: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const INITIAL_ORGANISATION: Organisation = {
  id: 'apex-organisation',
  name: 'APEX',
  shortName: 'APEX',
};

const createEmptyWorkspaceState = (): { current: Workspace | null; available: Workspace[] } => ({
  current: null,
  available: [],
});

const isValidTheme = (value: string | null): value is ThemeMode =>
  value === 'light' || value === 'dark' || value === 'premium';

const readStoredTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

const applyTheme = (theme: ThemeMode) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme !== 'light');
  root.style.colorScheme = theme === 'light' ? 'light' : 'dark';
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme());
  const [organisation, setOrganisation] = useState<Organisation>(INITIAL_ORGANISATION);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(() => createEmptyWorkspaceState().current);
  const [availableWorkspaces, setAvailableWorkspaces] = useState<Workspace[]>(() => createEmptyWorkspaceState().available);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeNav, setActiveNav] = useState<NavItemKey>('dashboard');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [connectDrawerOpen, setConnectDrawerOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [subWorkspaceOpen, setSubWorkspaceOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  };

  const updateOrganisation = (data: Partial<Organisation>) => {
    setOrganisation(previous => ({ ...previous, ...data }));
  };

  const updateWorkspaceIdentity = (data: Partial<Workspace>) => {
    if (!currentWorkspace) return;
    const updated = { ...currentWorkspace, ...data };
    setCurrentWorkspace(updated);
    setAvailableWorkspaces(workspaces => workspaces.map(workspace => workspace.id === updated.id ? updated : workspace));
  };

  const triggerRefresh = () => setRefreshKey(prev => prev + 1);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { ...toast, id }]);
    window.setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id: string) => setToasts(prev => prev.filter(t => t.id !== id));

  const switchWorkspace = async (workspaceId: string) => {
    const target = availableWorkspaces.find(workspace => workspace.id === workspaceId);
    if (!target) return;
    setCurrentWorkspace(target);
    setCurrentUser(previous => previous ? { ...previous, workspaceId: target.id } : previous);
    triggerRefresh();
    addToast({ type: 'info', title: 'Workspace switched', description: `Now operating in ${target.name}.` });
  };

  const deleteWorkspace = async (workspaceId: string) => {
    if (availableWorkspaces.length <= 1) {
      addToast({ type: 'warning', title: 'Cannot delete', description: 'At least one workspace must remain.' });
      return;
    }
    const target = availableWorkspaces.find(w => w.id === workspaceId);
    if (!target) return;

    const remaining = availableWorkspaces.filter(w => w.id !== workspaceId);
    setAvailableWorkspaces(remaining);

    if (currentWorkspace?.id === workspaceId) {
      const next = remaining[0];
      setCurrentWorkspace(next);
      setCurrentUser(previous => previous ? { ...previous, workspaceId: next.id } : previous);
      addToast({ type: 'info', title: 'Workspace deleted', description: `Switched to ${next.name}.` });
    } else {
      addToast({ type: 'success', title: 'Workspace deleted', description: `${target.name} removed.` });
    }
    triggerRefresh();
  };

  const refreshWorkspaces = async () => {
    setAvailableWorkspaces(previous => previous);
  };

  useEffect(() => {
    setActiveWorkspaceId(currentWorkspace?.id || '');
  }, [currentWorkspace?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!localStorage.getItem('apex.session.token') && !sessionStorage.getItem('apex.session.token')) return;
    api.getMe().then(result => {
      if (cancelled) return;
      setCurrentUser(result.user);
      setCurrentWorkspace(result.workspace);
      setAvailableWorkspaces([result.workspace]);
    }).catch(() => {
      if (!cancelled) setCurrentUser(null);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && isValidTheme(event.newValue)) {
        setThemeState(event.newValue);
        applyTheme(event.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setCommandPaletteOpen(previous => !previous);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <AppContext.Provider value={{
      theme,
      setTheme,
      organisation,
      updateOrganisation,
      currentWorkspace,
      availableWorkspaces,
      currentUser,
      setCurrentWorkspace,
      updateWorkspaceIdentity,
      activeNav,
      setActiveNav,
      switchWorkspace,
      deleteWorkspace,
      refreshWorkspaces,
      commandPaletteOpen,
      setCommandPaletteOpen,
      connectDrawerOpen,
      setConnectDrawerOpen,
      notificationDrawerOpen,
      setNotificationDrawerOpen,
      onboardingOpen,
      setOnboardingOpen,
      subWorkspaceOpen,
      setSubWorkspaceOpen,
      toasts,
      addToast,
      removeToast,
      refreshKey,
      triggerRefresh,
      isLoadingSession: false,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
