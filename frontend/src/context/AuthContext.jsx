import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { setUnauthorizedHandler } from '../api/axios';
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
} from '../services/auth.service';

const AuthContext = createContext(null);

function categorizeAuthError(error) {
  if (!error?.response) {
    return {
      type: 'network',
      status: null,
      message: error?.message || 'Unable to connect to the server. Please check your network.',
    };
  }

  const status = error.response.status;
  const message =
    error.response.data?.message || error.message || 'An unexpected server error occurred.';

  if (status === 401 || status === 403) {
    return {
      type: 'auth',
      status,
      message,
    };
  }

  return {
    type: 'server',
    status,
    message,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [membership, setMembership] = useState(null);
  const [college, setCollege] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tracks the latest auth mutation/check so stale /auth/me responses cannot overwrite newer state
  const sessionVersionRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearAuthState = useCallback(() => {
    setUser(null);
    setMembership(null);
    setCollege(null);
  }, []);

  const applySessionData = useCallback((data) => {
    setUser(data?.user ?? null);
    setMembership(data?.membership ?? null);
    setCollege(data?.college ?? null);
  }, []);

  const invalidateSession = useCallback(
    (expiredError) => {
      if (!isMountedRef.current) return;
      sessionVersionRef.current += 1;
      clearAuthState();
      setIsLoading(false);
      setError({
        type: 'auth',
        status: 401,
        message:
          expiredError?.response?.data?.message ||
          'Your session has expired or is no longer valid. Please sign in again.',
      });
    },
    [clearAuthState]
  );

  useEffect(() => {
    setUnauthorizedHandler(invalidateSession);
    return () => setUnauthorizedHandler(null);
  }, [invalidateSession]);

  const applyRestoredSession = useCallback(
    (requestVersion, responseBody) => {
      if (!isMountedRef.current || requestVersion !== sessionVersionRef.current) {
        return null;
      }
      applySessionData(responseBody?.data);
      setError(null);
      return responseBody;
    },
    [applySessionData]
  );

  const handleRestoreError = useCallback(
    (requestVersion, err, clearOnError) => {
      if (!isMountedRef.current || requestVersion !== sessionVersionRef.current) {
        return null;
      }
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        clearAuthState();
        setError(null);
        return null;
      }
      if (clearOnError) {
        clearAuthState();
      }
      setError(categorizeAuthError(err));
      return null;
    },
    [clearAuthState]
  );

  const refreshUser = useCallback(async () => {
    const requestVersion = ++sessionVersionRef.current;
    try {
      const responseBody = await getCurrentUser();
      return applyRestoredSession(requestVersion, responseBody);
    } catch (err) {
      return handleRestoreError(requestVersion, err, false);
    }
  }, [applyRestoredSession, handleRestoreError]);

  useEffect(() => {
    const requestVersion = ++sessionVersionRef.current;

    getCurrentUser()
      .then((responseBody) => applyRestoredSession(requestVersion, responseBody))
      .catch((err) => handleRestoreError(requestVersion, err, true))
      .finally(() => {
        if (isMountedRef.current && requestVersion === sessionVersionRef.current) {
          setIsLoading(false);
        }
      });
  }, [applyRestoredSession, handleRestoreError]);

  const login = useCallback(
    async (credentials) => {
      const requestVersion = ++sessionVersionRef.current;
      setError(null);

      try {
        const responseBody = await loginRequest(credentials);
        if (!isMountedRef.current) return responseBody;

        sessionVersionRef.current = Math.max(sessionVersionRef.current, requestVersion) + 1;
        applySessionData(responseBody?.data);
        setIsLoading(false);
        return responseBody;
      } catch (err) {
        if (isMountedRef.current) {
          setError(categorizeAuthError(err));
        }
        throw err;
      }
    },
    [applySessionData]
  );

  const logout = useCallback(async () => {
    const requestVersion = ++sessionVersionRef.current;
    setError(null);

    try {
      const responseBody = await logoutRequest();
      if (!isMountedRef.current) return responseBody;

      sessionVersionRef.current = Math.max(sessionVersionRef.current, requestVersion) + 1;
      clearAuthState();
      setIsLoading(false);
      return responseBody;
    } catch (err) {
      // Do not clear auth state when logout fails; backend session may still be active
      if (isMountedRef.current) {
        setError(categorizeAuthError(err));
      }
      throw err;
    }
  }, [clearAuthState]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const isAuthenticated = Boolean(user);

  const value = useMemo(
    () => ({
      user,
      membership,
      college,
      isLoading,
      error,
      isAuthenticated,
      login,
      logout,
      refreshUser,
      clearError,
    }),
    [
      user,
      membership,
      college,
      isLoading,
      error,
      isAuthenticated,
      login,
      logout,
      refreshUser,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext };
