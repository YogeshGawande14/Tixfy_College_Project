import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PortalAPI } from '../api';
import {
  clearCustomerSession,
  clearPortalSession,
  getCustomerUser,
  getPortalUser,
  isStaffPortalPath,
  setStoredCustomerUser,
  setStoredPortalUser,
} from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customerUser, setCustomerUser] = useState(() => getCustomerUser());
  const [portalUser, setPortalUser] = useState(() => getPortalUser());

  const syncFromStorage = useCallback(() => {
    setCustomerUser(getCustomerUser());
    setPortalUser(getPortalUser());
  }, []);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === 'bms_user') {
        syncFromStorage();
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', syncFromStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', syncFromStorage);
    };
  }, [syncFromStorage]);

  const loginCustomer = useCallback((user) => {
    const safeUser = setStoredCustomerUser(user);
    setPortalUser(null);
    setCustomerUser(safeUser);
    return safeUser;
  }, []);

  const loginPortal = useCallback((user) => {
    const safeUser = setStoredPortalUser(user);
    setCustomerUser(null);
    setPortalUser(safeUser);
    return safeUser;
  }, []);

  const logout = useCallback(async (pathname = window.location.pathname) => {
    PortalAPI.logout().catch(() => {});
    if (isStaffPortalPath(pathname)) {
      const current = getPortalUser();
      clearPortalSession();
      setPortalUser(null);
      return current?.role === 'THEATRE_ADMIN' ? '/theatre-admin' : '/admin-login';
    }
    clearCustomerSession();
    setCustomerUser(null);
    return '/';
  }, []);

  const getActiveUser = useCallback(
    (pathname = window.location.pathname) =>
      isStaffPortalPath(pathname) ? portalUser : customerUser,
    [customerUser, portalUser]
  );

  return (
    <AuthContext.Provider
      value={{
        customerUser,
        portalUser,
        loginCustomer,
        loginPortal,
        logout,
        getActiveUser,
        syncFromStorage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
