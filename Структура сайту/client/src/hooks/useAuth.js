import { useCallback, useEffect, useState } from "react";
import { api, getApiErrorMessage } from "../api.js";

export default function useAuth() {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      return undefined;
    }

    let active = true;
    api
      .get("/auth/me")
      .then(({ data }) => {
        if (active) {
          setUser(data.user);
          setIsAuthenticated(true);
        }
      })
      .catch((requestError) => {
        if (!active) {
          return;
        }

        setError(getApiErrorMessage(requestError));
        setIsAuthenticated(false);
        if (requestError.response?.status === 401) {
          localStorage.removeItem("token");
          setUser(null);
          setIsAuthenticated(false);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const authenticate = useCallback(async (endpoint, credentials) => {
    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post(endpoint, credentials);
      if (!data?.token || !data?.user) {
        throw new Error("Сервер не повернув дані авторизації.");
      }

      localStorage.setItem("token", data.token);
      setUser(data.user);
      setIsAuthenticated(true);
      return data;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(
    (credentials) => authenticate("/auth/login", credentials),
    [authenticate],
  );
  const register = useCallback(
    (details) => authenticate("/auth/register", details),
    [authenticate],
  );

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("isLoggedIn");
    setUser(null);
    setIsAuthenticated(false);
    setError(null);
  }, []);

  return { user, isAuthenticated, loading, error, login, register, logout };
}
