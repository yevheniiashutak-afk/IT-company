import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api.js";
import useAuth from "../hooks/useAuth.js";
import useFetch from "../hooks/useFetch.js";

const axiosMocks = vi.hoisted(() => {
  let requestInterceptor;
  let clientConfig;
  const instance = {
    get: vi.fn(),
    post: vi.fn(),
    request: vi.fn(),
    interceptors: {
      request: {
        use: vi.fn((interceptor) => {
          requestInterceptor = interceptor;
        }),
      },
    },
  };
  const axios = {
    create: vi.fn((config) => {
      clientConfig = config;
      return instance;
    }),
  };

  return {
    axios,
    instance,
    getClientConfig: () => clientConfig,
    getRequestInterceptor: () => requestInterceptor,
  };
});

vi.mock("axios", () => ({ default: axiosMocks.axios }));

describe("API client", () => {
  it("uses the API base URL and adds a bearer token to authenticated requests", () => {
    expect(api).toBe(axiosMocks.instance);
    expect(axiosMocks.getClientConfig()).toMatchObject({ baseURL: "/api" });
    const interceptor = axiosMocks.getRequestInterceptor();
    const config = { headers: {} };

    localStorage.setItem("token", "signed-token");
    expect(interceptor(config)).toBe(config);
    expect(config.headers.Authorization).toBe("Bearer signed-token");

    localStorage.removeItem("token");
    const publicRequest = { headers: {} };
    interceptor(publicRequest);
    expect(publicRequest.headers.Authorization).toBeUndefined();
  });
});

describe("useAuth", () => {
  beforeEach(() => {
    axiosMocks.instance.get.mockReset();
    axiosMocks.instance.post.mockReset();
  });

  it("starts unauthenticated when there is no saved token", () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.loading).toBe(false);
    expect(axiosMocks.instance.get).not.toHaveBeenCalled();
  });

  it("restores the user from a saved token", async () => {
    localStorage.setItem("token", "saved-token");
    axiosMocks.instance.get.mockResolvedValue({
      data: { user: { id: 1, name: "Іван", email: "ivan@example.com" } },
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));
    expect(axiosMocks.instance.get).toHaveBeenCalledWith("/auth/me");
    expect(result.current.user.name).toBe("Іван");
    expect(result.current.loading).toBe(false);
  });

  it("clears an expired token after a 401 response", async () => {
    localStorage.setItem("token", "expired-token");
    axiosMocks.instance.get.mockRejectedValue({
      response: { status: 401, data: { message: "Токен недійсний." } },
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(localStorage.getItem("token")).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.error).toBe("Токен недійсний.");
  });

  it("reports a session-check network error and keeps the token for retry", async () => {
    localStorage.setItem("token", "saved-token");
    axiosMocks.instance.get.mockRejectedValue(new Error("Network down"));

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Network down");
    expect(localStorage.getItem("token")).toBe("saved-token");
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("registers and saves the returned user and token", async () => {
    axiosMocks.instance.post.mockResolvedValue({
      data: { token: "new-token", user: { id: 2, name: "Олена", email: "olena@example.com" } },
    });
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.register({
        name: "Олена",
        email: "olena@example.com",
        password: "password123",
      });
    });

    expect(axiosMocks.instance.post).toHaveBeenCalledWith("/auth/register", {
      name: "Олена",
      email: "olena@example.com",
      password: "password123",
    });
    expect(localStorage.getItem("token")).toBe("new-token");
    expect(result.current.user.name).toBe("Олена");
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("logs in and reports an invalid authentication response", async () => {
    axiosMocks.instance.post.mockResolvedValue({
      data: { token: "login-token", user: { id: 3, email: "user@example.com" } },
    });
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.login({ email: "user@example.com", password: "password123" });
    });
    expect(axiosMocks.instance.post).toHaveBeenCalledWith("/auth/login", {
      email: "user@example.com",
      password: "password123",
    });
    expect(localStorage.getItem("token")).toBe("login-token");

    axiosMocks.instance.post.mockResolvedValue({ data: {} });
    await act(async () => {
      await expect(
        result.current.login({ email: "user@example.com", password: "password123" }),
      ).rejects.toThrow("Сервер не повернув дані авторизації.");
    });
    expect(result.current.error).toBe("Сервер не повернув дані авторизації.");
  });

  it("surfaces authentication API errors and clears state on logout", async () => {
    axiosMocks.instance.post.mockRejectedValue({
      response: { data: { message: "Невірний email або пароль." } },
    });
    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await expect(
        result.current.login({ email: "user@example.com", password: "bad-password" }),
      ).rejects.toBeDefined();
    });
    expect(result.current.error).toBe("Невірний email або пароль.");

    localStorage.setItem("token", "token");
    localStorage.setItem("isLoggedIn", "true");
    act(() => result.current.logout());
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("isLoggedIn")).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
});

describe("useFetch", () => {
  beforeEach(() => {
    axiosMocks.instance.request.mockReset();
  });

  it("automatically loads the configured URL", async () => {
    axiosMocks.instance.request.mockResolvedValue({ data: { services: [{ id: 1 }] } });
    const { result } = renderHook(() => useFetch("/services/mine"));

    await waitFor(() => expect(result.current.data).toEqual({ services: [{ id: 1 }] }));
    expect(axiosMocks.instance.request).toHaveBeenCalledWith({
      method: "GET",
      url: "/services/mine",
    });
    expect(result.current.error).toBeNull();
  });

  it("sends a POST request and exposes the response", async () => {
    axiosMocks.instance.request.mockResolvedValue({ data: { message: "Послугу додано." } });
    const { result } = renderHook(() => useFetch());
    let response;

    await act(async () => {
      response = await result.current.request({
        url: "/services",
        method: "POST",
        data: { serviceId: "sales-automation" },
      });
    });

    expect(axiosMocks.instance.request).toHaveBeenCalledWith({
      method: "POST",
      url: "/services",
      data: { serviceId: "sales-automation" },
    });
    expect(response.message).toBe("Послугу додано.");
    expect(result.current.data).toEqual(response);
  });

  it("stores an API-provided error and returns null", async () => {
    axiosMocks.instance.request.mockRejectedValue({
      response: { data: { message: "Не вдалося завантажити послуги." } },
    });
    const { result } = renderHook(() => useFetch());
    let response;

    await act(async () => {
      response = await result.current.request({ url: "/services/mine" });
    });

    expect(response).toBeNull();
    expect(result.current.error).toBe("Не вдалося завантажити послуги.");
    expect(result.current.loading).toBe(false);
  });

  it("uses the network error message when the server has no message", async () => {
    axiosMocks.instance.request.mockRejectedValue(new Error("Network down"));
    const { result } = renderHook(() => useFetch());

    await act(async () => {
      await result.current.request({ url: "/services/mine" });
    });

    expect(result.current.error).toBe("Network down");
  });
});
