import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";

const authState = vi.hoisted(() => ({
  user: null,
  isAuthenticated: false,
  loading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));

const fetchState = vi.hoisted(() => ({
  data: null,
  loading: false,
  error: null,
  request: vi.fn(),
}));

vi.mock("../hooks/useAuth.js", () => ({
  default: () => authState,
}));

vi.mock("../hooks/useFetch.js", () => ({
  default: () => fetchState,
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
    authState.user = null;
    authState.isAuthenticated = false;
    authState.loading = false;
    authState.login.mockReset();
    authState.register.mockReset();
    authState.logout.mockReset();
    fetchState.data = null;
    fetchState.loading = false;
    fetchState.error = null;
    fetchState.request.mockReset();
  });

  it("renders the home layout and opens the consultation dialog", async () => {
    const user = userEvent.setup();
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: /автоматизуємо бізнес/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Кабінет" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Консультація" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Закрити вікно" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders calculator, FAQ, services, and not-found routes", async () => {
    const calculator = renderApp("/calculator");
    expect(await screen.findByRole("heading", { name: /розрахуйте/i })).toBeInTheDocument();
    calculator.unmount();

    const faq = renderApp("/faq");
    expect(await screen.findByText("З чого починається робота з AutoSoft?")).toBeInTheDocument();
    faq.unmount();

    const services = renderApp("/services");
    expect(await screen.findByRole("heading", { name: "ПОСЛУГИ" })).toBeInTheDocument();
    services.unmount();

    renderApp("/missing");
    expect(
      await screen.findByRole("heading", { name: "Упс! Сторінку не знайдено" }),
    ).toBeInTheDocument();
  });

  it("redirects an unauthenticated dashboard request to the home page", async () => {
    renderApp("/dashboard");

    expect(
      await screen.findByRole("heading", { name: /автоматизуємо бізнес/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Особистий кабінет")).not.toBeInTheDocument();
  });

  it("shows a wait state while restoring a saved session", () => {
    authState.loading = true;
    renderApp("/dashboard");

    expect(screen.getByRole("status")).toHaveTextContent("Перевіряємо авторизацію...");
  });

  it("renders the protected dashboard for an authenticated user", async () => {
    authState.isAuthenticated = true;
    authState.user = { id: 5, name: "Олена Петренко", email: "olena@example.com" };
    fetchState.data = { services: [{ id: 12, name: "CRM" }] };
    renderApp("/dashboard");

    expect(await screen.findByText("Особистий кабінет")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Кабінет" })).toBeInTheDocument();
    expect(screen.getByText("Олена Петренко")).toBeInTheDocument();
    expect(screen.getByText("CRM")).toBeInTheDocument();
  });

  it("opens login and registration dialogs from navigation and logs out", async () => {
    const user = userEvent.setup();
    renderApp("/");

    await user.click(screen.getByRole("button", { name: "Увійти" }));
    expect(screen.getByRole("heading", { name: /увійдіть до/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Зареєструватися" }));
    expect(screen.getByRole("heading", { name: /створіть акаунт/i })).toBeInTheDocument();

    authState.isAuthenticated = true;
    const authenticated = renderApp("/");
    await user.click(screen.getByRole("button", { name: "Вийти" }));
    expect(authState.logout).toHaveBeenCalledOnce();
    authenticated.unmount();
  });
});
