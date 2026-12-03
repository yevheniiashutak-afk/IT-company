import { useCallback, useState } from "react";
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Не вдалося виконати запит.";
}

export default function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const authenticate = async (endpoint, credentials) => {
    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post(endpoint, credentials);
      if (!data?.token) {
        throw new Error("Сервер не повернув токен авторизації.");
      }

      sessionStorage.setItem("token", data.token);
      localStorage.removeItem("token");
      setUser(data.user || null);
      return data;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    } finally {
      setLoading(false);
    }
  };

  const login = (credentials) => authenticate("/auth/login", credentials);
  const register = (details) => authenticate("/auth/register", details);

  const verifySession = useCallback(async () => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      return null;
    }

    try {
      const { data } = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data?.user) {
        throw new Error("Сервер не повернув дані користувача.");
      }

      sessionStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      throw requestError;
    }
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setError(null);
  }, []);

  return { user, loading, error, login, register, logout, verifySession };
}
