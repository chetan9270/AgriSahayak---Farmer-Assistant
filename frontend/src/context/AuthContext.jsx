import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { TOKEN_STORAGE_KEY } from "../api/client";
import { fetchMe, logoutRequest } from "../api/authApi";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const saveSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const res = await fetchMe();
        if (active) {
          setUser(res.data.user);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    restoreSession();

    const handleUnauthorized = () => clearSession();
    window.addEventListener("agrisahayak:unauthorized", handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener("agrisahayak:unauthorized", handleUnauthorized);
    };
  }, [token, clearSession]);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        await logoutRequest();
      }
    } catch {
      // Clear local session even if server logout fails (e.g., expired token)
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        saveSession,
        clearSession,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
