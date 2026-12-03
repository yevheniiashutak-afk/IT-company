import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import useAuth from "../hooks/useAuth.js";
import useFetch from "../hooks/useFetch.js";

const axiosMock = vi.hoisted(() => {
  const fn = vi.fn();
  fn.api = {
    post: vi.fn(),
    get: vi.fn(),
  };
  fn.create = vi.fn(() => fn.api);
  return fn;
});

vi.mock("axios", () => ({ default: axiosMock }));

describe("useFetch", () => {
  beforeEach(() => {
    axiosMock.mockReset();
  });

  it("runs string and object requests, stores data, and refetches", async () => {
    axiosMock.mockResolvedValue({ data: { services: [{ id: 1 }] } });
    sessionStorage.setItem("token", "test-token");
    const { result } = renderHook(() => useFetch());

    await act(async () => {
      await result.current.request("/services/mine");
    });
    expect(axiosMock).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/services/mine",
        headers: { Authorization: "Bearer test-token" },
        method: "GET",
      }),
    );
    expect(result.current.data).toEqual({ services: [{ id: 1 }] });

    await act(async () => {
      await result.current.refetch();
    });
    expect(axiosMock).toHaveBeenCalledTimes(2);
  });

  it("handles 404 and regular request errors", async () => {
    axiosMock.mockRejectedValue({ response: { status: 404 } });
    const { result } = renderHook(() => useFetch());

    await act(async () => {
      await expect(result.current.request("/missing")).rejects.toBeDefined();
    });
    expect(result.current.error).toContain("Маршрут API не знайдено");

    await act(async () => {
      await expect(result.current.refetch()).rejects.toThrow();
    });
  });

  it("rejects refetch before the first request", async () => {
    const { result } = renderHook(() => useFetch());
    await expect(result.current.refetch()).rejects.toThrow("Ще немає запиту");
  });

  it("auto-requests a provided URL and handles errors", async () => {
    axiosMock.mockResolvedValue({ data: { ok: true } });
    const { result } = renderHook(() => useFetch("/consultation", { method: "POST" }));
    await waitFor(() => expect(axiosMock).toHaveBeenCalled());
    expect(result.current.data).toEqual({ ok: true });
  });
});

describe("useAuth", () => {
  const api = axiosMock.api;

  beforeEach(() => {
    axiosMock.create.mockClear();
    axiosMock.create.mockReturnValue(api);
    api.post.mockReset();
    api.get.mockReset();
  });

  it("registers and stores a token, rejects missing token", async () => {
    api.post.mockResolvedValue({
      data: { token: "secret", user: { name: "Іван", email: "ivan@example.com" } },
    });
    const { result } = renderHook(() => useAuth());

    let data;
    await act(async () => {
      data = await result.current.register({
        name: "Іван",
        email: "ivan@example.com",
        password: "password123",
      });
    });
    expect(data.token).toBe("secret");
    expect(sessionStorage.getItem("token")).toBe("secret");

    api.post.mockResolvedValue({ data: {} });
    await act(async () => {
      await expect(
        result.current.login({ email: "ivan@example.com", password: "password123" }),
      ).rejects.toThrow();
    });
  });

  it("handles authentication API errors", async () => {
    api.post.mockRejectedValue({ response: { data: { message: "Невірні дані" } } });
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await expect(
        result.current.login({ email: "a@b.com", password: "12345678" }),
      ).rejects.toBeDefined();
    });
    expect(result.current.error).toBe("Невірні дані");
  });

  it("verifies a session and stores user", async () => {
    sessionStorage.setItem("token", "existing-token");
    api.get.mockResolvedValue({
      data: { user: { id: 1, name: "Іван", email: "ivan@example.com" } },
    });
    const { result } = renderHook(() => useAuth());

    let user;
    await act(async () => {
      user = await result.current.verifySession();
    });
    expect(user.name).toBe("Іван");
    expect(JSON.parse(sessionStorage.getItem("user")).email).toBe("ivan@example.com");
  });

  it("returns null without token and clears state on logout", async () => {
    sessionStorage.clear();
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      expect(await result.current.verifySession()).toBeNull();
      result.current.logout();
    });
    expect(result.current.user).toBeNull();
  });

  it("rejects verifySession when server omits user", async () => {
    sessionStorage.setItem("token", "existing-token");
    api.get.mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await expect(result.current.verifySession()).rejects.toThrow();
    });
  });

  it("handles verifySession API errors", async () => {
    sessionStorage.setItem("token", "existing-token");
    api.get.mockRejectedValue({ message: "Network down" });
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await expect(result.current.verifySession()).rejects.toBeDefined();
    });
    expect(result.current.error).toBe("Network down");
  });
});
