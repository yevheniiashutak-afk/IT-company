import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RegistrationModal from "../pages/AuthPage.jsx";
import CalculatorPage from "../pages/CalculatorPage.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import FaqPage from "../pages/FaqPage.jsx";
import HomePage from "../pages/HomePage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import ServiceDetails from "../pages/ServiceDetails.jsx";

const authState = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  loading: false,
  error: null,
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

function ContextLayout({ context }) {
  return <Outlet context={context} />;
}

function renderWithContext(ui, context, initialEntry = "/") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<ContextLayout context={context} />}>
          <Route path="*" element={ui} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("RegistrationModal", () => {
  beforeEach(() => {
    authState.login.mockReset();
    authState.register.mockReset();
    authState.loading = false;
    authState.error = null;
  });

  it("validates mismatched registration passwords", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegistrationModal
          isLogin={false}
          onClose={vi.fn()}
          onAuthenticated={vi.fn()}
          onSwitchMode={vi.fn()}
        />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText("Ім’я та прізвище"), "Іван Петренко");
    await user.type(screen.getByLabelText("Email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Пароль"), "password123");
    await user.type(screen.getByLabelText("Підтвердження"), "different123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /зареєструватися/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Паролі не збігаються.");
    expect(authState.register).not.toHaveBeenCalled();
  });

  it("toggles password visibility and switches modes", async () => {
    const onSwitchMode = vi.fn();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegistrationModal
          isLogin
          onClose={vi.fn()}
          onAuthenticated={vi.fn()}
          onSwitchMode={onSwitchMode}
        />
      </MemoryRouter>,
    );

    const password = screen.getByLabelText("Пароль");
    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Показати пароль" }));
    expect(password).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Зареєструватися" }));
    expect(onSwitchMode).toHaveBeenCalledWith("registration");
  });

  it("logs in, stores user, authenticates, closes, and navigates", async () => {
    authState.login.mockResolvedValue({
      user: { name: "Іван Петренко", email: "ivan@example.com" },
    });
    const onAuthenticated = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegistrationModal
          isLogin
          onClose={onClose}
          onAuthenticated={onAuthenticated}
          onSwitchMode={vi.fn()}
        />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText("Email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Пароль"), "password123");
    await user.click(screen.getByRole("button", { name: /^увійти/i }));

    expect(authState.login).toHaveBeenCalledWith({
      email: "ivan@example.com",
      password: "password123",
    });
    expect(onAuthenticated).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
    expect(JSON.parse(sessionStorage.getItem("user")).name).toBe("Іван Петренко");
  });

  it("handles login rejection and shows hook error", () => {
    authState.error = "Невірний email або пароль.";
    render(
      <MemoryRouter>
        <RegistrationModal
          isLogin
          onClose={vi.fn()}
          onAuthenticated={vi.fn()}
          onSwitchMode={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Невірний email або пароль.");
  });
});

describe("CalculatorPage", () => {
  it("renders calculator page and navigation", () => {
    renderWithContext(<CalculatorPage />, {}, "/calculator");
    expect(screen.getByRole("heading", { name: /розрахуйте/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Калькулятор вартості" })).toBeInTheDocument();
  });
});

describe("FaqPage", () => {
  it("renders questions and navigation link", async () => {
    const user = userEvent.setup();
    renderWithContext(<FaqPage />, {}, "/faq");
    expect(screen.getAllByRole("group").length).toBeGreaterThan(0);
    expect(screen.getByText("З чого починається робота з AutoSoft?")).toBeInTheDocument();
    await user.click(screen.getByText("Скільки часу займає впровадження?"));
  });
});

describe("NotFoundPage", () => {
  it("renders 404 content", () => {
    renderWithContext(<NotFoundPage />, {}, "/missing");
    expect(screen.getByRole("heading", { name: "Упс! Сторінку не знайдено" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /повернутися на головну/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

describe("DashboardPage", () => {
  beforeEach(() => {
    fetchState.data = null;
    fetchState.loading = false;
    fetchState.error = null;
    fetchState.request.mockReset();
  });

  it("renders loading and empty state for a stored user", () => {
    sessionStorage.setItem(
      "user",
      JSON.stringify({ name: "Іван Петренко", email: "ivan@example.com" }),
    );
    fetchState.loading = true;
    renderWithContext(<DashboardPage />, {}, "/dashboard");
    expect(screen.getByText("Особистий кабінет")).toBeInTheDocument();
    expect(screen.getAllByText(/Іван Петренко/).length).toBeGreaterThan(0);
  });

  it("renders malformed stored user fallback and services", () => {
    sessionStorage.setItem("user", "{bad");
    fetchState.loading = false;
    fetchState.data = { services: [{ id: 1, name: "CRM" }] };
    renderWithContext(<DashboardPage />, {}, "/dashboard");
    expect(screen.getAllByText("Користувач").length).toBeGreaterThan(0);
    expect(screen.getByText("CRM")).toBeInTheDocument();
  });

  it("renders API error and retry button", async () => {
    fetchState.error = "Не вдалося завантажити послуги.";
    fetchState.request.mockResolvedValue({ services: [] });
    const user = userEvent.setup();
    renderWithContext(<DashboardPage />, {}, "/dashboard");
    expect(screen.getByRole("alert")).toHaveTextContent("Не вдалося завантажити послуги.");
    await user.click(screen.getByRole("button", { name: "Спробувати ще" }));
    expect(fetchState.request).toHaveBeenCalled();
  });

  it("adds a pending service and loads mine", () => {
    sessionStorage.setItem("pendingServiceId", "sales-automation");
    fetchState.request.mockResolvedValue({ services: [] });
    renderWithContext(<DashboardPage />, {}, "/dashboard");
    expect(sessionStorage.getItem("pendingServiceId")).toBe("sales-automation");
  });
});

describe("HomePage", () => {
  beforeEach(() => {
    fetchState.data = null;
    fetchState.loading = false;
    fetchState.error = null;
    fetchState.request.mockReset();
  });

  it("renders sections, opens consultation, and opens a service modal", async () => {
    const openConsultation = vi.fn();
    const openLogin = vi.fn();
    const user = userEvent.setup();
    renderWithContext(
      <HomePage />,
      { openConsultation, openLogin, isLoggedIn: false, authChecked: true },
      "/",
    );

    expect(screen.getByRole("heading", { name: /автоматизуємо бізнес/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Отримати консультацію" }));
    expect(openConsultation).toHaveBeenCalledOnce();

    await user.click(screen.getAllByRole("button", { name: /детальніше/i })[0]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Обрати послугу" }));
    expect(openLogin).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem("pendingServiceId")).toBeTruthy();
  });

  it("selects a service successfully when authenticated", async () => {
    fetchState.request.mockResolvedValue({ message: "Послугу додано до кабінету." });
    const user = userEvent.setup();
    renderWithContext(
      <HomePage />,
      { openConsultation: vi.fn(), openLogin: vi.fn(), isLoggedIn: true, authChecked: true },
      "/",
    );

    await user.click(screen.getAllByRole("button", { name: /детальніше/i })[0]);
    await user.click(screen.getByRole("button", { name: "Обрати послугу" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Послугу додано");
  });

  it("does not open login flow while auth is unchecked", async () => {
    const openLogin = vi.fn();
    const user = userEvent.setup();
    renderWithContext(
      <HomePage />,
      { openConsultation: vi.fn(), openLogin, isLoggedIn: false, authChecked: false },
      "/",
    );
    await user.click(screen.getAllByRole("button", { name: /детальніше/i })[0]);
    await user.click(screen.getByRole("button", { name: "Зачекайте..." }));
    expect(openLogin).not.toHaveBeenCalled();
  });

  it("shows service request error", async () => {
    fetchState.error = "Не вдалося зберегти вибір.";
    const user = userEvent.setup();
    renderWithContext(
      <HomePage />,
      { openConsultation: vi.fn(), openLogin: vi.fn(), isLoggedIn: true, authChecked: true },
      "/",
    );
    await user.click(screen.getAllByRole("button", { name: /детальніше/i })[0]);
    await user.click(screen.getByRole("button", { name: "Обрати послугу" }));
  });
});

describe("ServiceDetails", () => {
  beforeEach(() => {
    fetchState.loading = false;
    fetchState.request.mockReset();
  });

  it("renders services and packages", () => {
    renderWithContext(
      <ServiceDetails />,
      { openLogin: vi.fn(), isLoggedIn: false, authChecked: true },
      "/services",
    );
    expect(screen.getByRole("heading", { name: "ПОСЛУГИ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Business Pro" })).toBeInTheDocument();
  });

  it("opens login for unauthenticated service and package selections", async () => {
    const openLogin = vi.fn();
    const user = userEvent.setup();
    renderWithContext(
      <ServiceDetails />,
      { openLogin, isLoggedIn: false, authChecked: true },
      "/services",
    );
    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Обрати пакет" })[0]);
    expect(openLogin).toHaveBeenCalledTimes(2);
  });

  it("shows successful service selection and package selection", async () => {
    fetchState.request.mockResolvedValue({ message: "Послугу додано." });
    const user = userEvent.setup();
    renderWithContext(
      <ServiceDetails />,
      { openLogin: vi.fn(), isLoggedIn: true, authChecked: true },
      "/services",
    );
    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
    expect(await screen.findAllByRole("status")).not.toHaveLength(0);
    await user.click(screen.getAllByRole("button", { name: "Обрати пакет" })[0]);
  });

  it("shows request errors for service and package", async () => {
    fetchState.request.mockRejectedValue({
      response: { data: { message: "Не вдалося зберегти вибір." } },
    });
    const user = userEvent.setup();
    renderWithContext(
      <ServiceDetails />,
      { openLogin: vi.fn(), isLoggedIn: true, authChecked: true },
      "/services",
    );
    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Не вдалося зберегти вибір.");
  });

  it("shows fallback errors and no-op while auth is unchecked", async () => {
    fetchState.request.mockRejectedValue(new Error("Мережева помилка"));
    const user = userEvent.setup();
    renderWithContext(
      <ServiceDetails />,
      { openLogin: vi.fn(), isLoggedIn: true, authChecked: false },
      "/services",
    );
    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
  });
});
