import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";

const authState = vi.hoisted(() => ({
  logout: vi.fn(),
  verifySession: vi.fn(),
}));

vi.mock("../hooks/useAuth.js", () => ({
  default: () => authState,
}));

vi.mock("../hooks/useFetch.js", () => ({
  default: () => ({
    data: null,
    loading: false,
    error: null,
    request: vi.fn(),
  }),
}));

function renderApp(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe("App routing and layout", () => {
  beforeEach(() => {
    authState.logout.mockReset();
    authState.verifySession.mockReset();
  });

  it("renders home layout and opens consultation modal", async () => {
    authState.verifySession.mockResolvedValue(null);
    const user = userEvent.setup();
    renderApp("/");
    expect(
      await screen.findByRole("heading", { name: /автоматизуємо бізнес/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Консультація" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("renders calculator, FAQ, services, and 404 routes", async () => {
    authState.verifySession.mockResolvedValue(null);
    const { unmount } = renderApp("/calculator");
    expect(await screen.findByRole("heading", { name: /розрахуйте/i })).toBeInTheDocument();
    unmount();

    const faq = renderApp("/faq");
    expect(await screen.findByText("Відповіді на")).toBeInTheDocument();
    faq.unmount();

    const services = renderApp("/services");
    expect(await screen.findByRole("heading", { name: "ПОСЛУГИ" })).toBeInTheDocument();
    services.unmount();

    renderApp("/missing-page");
    expect(
      await screen.findByRole("heading", { name: "Упс! Сторінку не знайдено" }),
    ).toBeInTheDocument();
  });

  it("redirects unauthenticated dashboard to home", async () => {
    authState.verifySession.mockResolvedValue(null);
    renderApp("/dashboard");
    expect(
      await screen.findByRole("heading", { name: /автоматизуємо бізнес/i }),
    ).toBeInTheDocument();
  });

  it("renders dashboard for an authenticated session", async () => {
    authState.verifySession.mockResolvedValue({ name: "Іван" });
    sessionStorage.setItem("user", JSON.stringify({ name: "Іван", email: "ivan@example.com" }));
    renderApp("/dashboard");
    expect(await screen.findByText("Особистий кабінет")).toBeInTheDocument();
  });

  it("logs out through a verification failure", async () => {
    authState.verifySession.mockRejectedValue(new Error("expired"));
    renderApp("/");
    await screen.findByRole("heading", { name: /автоматизуємо бізнес/i });
    expect(authState.logout).toHaveBeenCalled();
  });

  it("opens auth modal actions from navbar", async () => {
    authState.verifySession.mockResolvedValue(null);
    const user = userEvent.setup();
    renderApp("/");
    await screen.findByRole("heading", { name: /автоматизуємо бізнес/i });
    await user.click(screen.getByRole("button", { name: "Увійти" }));
    expect(await screen.findByRole("heading", { name: /увійдіть до/i })).toBeInTheDocument();
  });
});
