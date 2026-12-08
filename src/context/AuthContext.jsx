import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import toast from 'react-hot-toast';
import { auth, isFirebaseConfigured } from '../firebase/firebase';
import { authService } from '../services/authService';
import { loadDemoState, resetDemoState } from '../services/demoStore';
import { ROLES, hasPermission } from '../utils/constants';

const AuthContext = createContext(null);

const DEMO_SESSION_KEY = 'smartflow_demo_session';

const DEMO_ROLE_USER_MAP = {
  [ROLES.SUPER_ADMIN]: 'emp-01',
  [ROLES.MANAGER]: 'emp-02',
  [ROLES.SUPERVISOR]: 'emp-05',
  [ROLES.EMPLOYEE]: 'emp-07',
  [ROLES.MAINTENANCE_STAFF]: 'emp-10',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState(() => {
    const saved = localStorage.getItem(DEMO_SESSION_KEY);
    return saved ? 'demo' : isFirebaseConfigured ? 'firebase' : 'demo';
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadDemoUserByRole = useCallback((role = ROLES.SUPER_ADMIN) => {
    const state = loadDemoState();
    const targetId = DEMO_ROLE_USER_MAP[role] || 'emp-01';
    const emp = state.employees.find((e) => e.id === targetId) || state.employees[0];
    const demoProfile = {
      ...emp,
      organizationName: state.organization.name,
      isDemoUser: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ role: emp.role }));
    setMode('demo');
    setUser(demoProfile);
    setAuthError(null);
    return demoProfile;
  }, []);

  useEffect(() => {
    const savedDemo = localStorage.getItem(DEMO_SESSION_KEY);
    if (savedDemo) {
      try {
        const parsed = JSON.parse(savedDemo);
        loadDemoUserByRole(parsed.role || ROLES.SUPER_ADMIN);
      } catch {
        loadDemoUserByRole(ROLES.SUPER_ADMIN);
      }
      setLoading(false);
      return undefined;
    }

    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        setMode('firebase');
        const profile = await authService.fetchMe();
        setUser(profile);
        setAuthError(null);
      } catch (err) {
        setUser(null);
        setAuthError(err.message);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [loadDemoUserByRole]);

  const loginWithFirebase = async (email, password) => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    setLoading(true);
    try {
      const { profile } = await authService.loginFirebase(email, password);
      setMode('firebase');
      setUser(profile);
      setAuthError(null);
      toast.success(`Signed in as ${profile.fullName}`);
      return profile;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const enterDemoMode = (role = ROLES.SUPER_ADMIN) => {
    const profile = loadDemoUserByRole(role);
    toast.success(`Entered Demo Mode as ${profile.role} (${profile.fullName})`);
    return profile;
  };

  const switchDemoRole = (role) => {
    if (mode !== 'demo') return;
    const profile = loadDemoUserByRole(role);
    toast.success(`Switched Demo Role to ${profile.role} (${profile.fullName})`);
  };

  const resetDemoWorkspace = () => {
    resetDemoState();
    if (mode === 'demo') {
      loadDemoUserByRole(user?.role || ROLES.SUPER_ADMIN);
      toast.success('Demo dataset reset to factory defaults.');
    }
  };

  const updateCurrentUserProfile = async (payload) => {
    if (!user) return null;
    const updated = await authService.updateProfile(mode === 'demo', user.id, payload);
    setUser((prev) => ({ ...prev, ...updated }));
    return updated;
  };

  const logout = async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (mode === 'firebase') {
      await authService.logoutFirebase();
    }
    setUser(null);
    toast.success('Signed out');
  };

  const can = useCallback(
    (permission) => {
      if (!user) return false;
      return hasPermission(user.role, permission);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        mode,
        isDemo: mode === 'demo',
        isFirebaseConfigured,
        loading,
        authError,
        loginWithFirebase,
        enterDemoMode,
        switchDemoRole,
        resetDemoWorkspace,
        updateCurrentUserProfile,
        logout,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
}
