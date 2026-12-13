import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

const fetchState = vi.hoisted(() => ({
  data: null,
  loading: false,
  error: null,
  request: vi.fn(),
}));

vi.mock("../hooks/useFetch.js", async () => {
  const { useEffect, useState } = await import("react");

  return {
    default: function useFetchMock(url = null) {
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState(null);

      useEffect(() => {
        if (url) {
          setLoading(true);
          fetchState
            .request({ url })
            .then(setData)
            .catch((requestError) => {
              setError(requestError.message);
            })
            .finally(() => setLoading(false));
        }
      }, [url]);

      const request = async (config) => {
        setLoading(true);
        setError(null);
        try {
          const result = await fetchState.request(config);
          setData(result);
          return result;
        } catch (requestError) {
          setError(requestError.response?.data?.message || requestError.message);
          return null;
        } finally {
          setLoading(false);
        }
      };

      return {
        data: fetchState.data ?? data,
        loading: fetchState.loading || loading,
        error: fetchState.error ?? error,
        request,
      };
    },
  };
});

function ContextLayout({ context }) {
  return <Outlet context={context} />;
}

function renderWithContext(ui, context = {}, initialEntry = "/") {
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

function renderAuthModal(props) {
  return render(
    <MemoryRouter>
      <RegistrationModal
        onClose={vi.fn()}
        onAuthenticate={vi.fn().mockResolvedValue({})}
        onSwitchMode={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  );
}

describe("RegistrationModal", () => {
  it("rejects registration when the passwords do not match", async () => {
    const onAuthenticate = vi.fn();
    const user = userEvent.setup();
    renderAuthModal({ isLogin: false, onAuthenticate });

    await user.type(screen.getByLabelText("Ім’я та прізвище"), "Іван Петренко");
    await user.type(screen.getByLabelText("Email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Пароль"), "password123");
    await user.type(screen.getByLabelText("Підтвердження"), "different123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /зареєструватися/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Паролі не збігаються.");
    expect(onAuthenticate).not.toHaveBeenCalled();
  });

  it("submits valid registration, closes, and navigates to dashboard", async () => {
    const onAuthenticate = vi.fn().mockResolvedValue({ token: "jwt" });
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderAuthModal({ isLogin: false, onAuthenticate, onClose });

    await user.type(screen.getByLabelText("Ім’я та прізвище"), "Іван Петренко");
    await user.type(screen.getByLabelText("Email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Пароль"), "password123");
    await user.type(screen.getByLabelText("Підтвердження"), "password123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /зареєструватися/i }));

    expect(onAuthenticate).toHaveBeenCalledWith({
      name: "Іван Петренко",
      email: "ivan@example.com",
      password: "password123",
    });
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it("submits login credentials and shows server errors", async () => {
    const onAuthenticate = vi.fn().mockRejectedValue({
      response: { data: { message: "Невірний email або пароль." } },
    });
    const user = userEvent.setup();
    renderAuthModal({ isLogin: true, onAuthenticate });

    await user.type(screen.getByLabelText("Email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Пароль"), "password123");
    await user.click(screen.getByRole("button", { name: /^увійти/i }));

    expect(onAuthenticate).toHaveBeenCalledWith({
      email: "ivan@example.com",
      password: "password123",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Невірний email або пароль.");
  });

  it("toggles password visibility and switches between login and registration", async () => {
    const onSwitchMode = vi.fn();
    const user = userEvent.setup();
    renderAuthModal({ isLogin: true, onSwitchMode });

    const password = screen.getByLabelText("Пароль");
    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Показати пароль" }));
    expect(password).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Зареєструватися" }));
    expect(onSwitchMode).toHaveBeenCalledWith("registration");
  });
});

describe("CalculatorPage", () => {
  it("renders the calculator and home navigation", () => {
    renderWithContext(<CalculatorPage />, {}, "/calculator");

    expect(screen.getByRole("heading", { name: /розрахуйте/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Калькулятор вартості" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /на головну/i })).toHaveAttribute("href", "/");
  });
});

describe("FaqPage", () => {
  it("renders FAQ questions and allows a detail to open", async () => {
    const user = userEvent.setup();
    renderWithContext(<FaqPage />, {}, "/faq");

    expect(screen.getByRole("region", { name: "Часті питання" })).toBeInTheDocument();
    expect(screen.getByText("З чого починається робота з AutoSoft?")).toBeInTheDocument();
    const answer = screen.getByText("Скільки часу займає впровадження?");
    await user.click(answer);
    expect(screen.getByRole("link", { name: /повернутися на головну/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

describe("NotFoundPage", () => {
  it("shows a 404 message and a link home", () => {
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
    fetchState.request.mockResolvedValue(null);
  });

  it("loads and displays services for the authenticated user", async () => {
    fetchState.request.mockResolvedValue({
      services: [{ id: 1, name: "Автоматизація продажів", createdAt: "2026-12-01T10:00:00Z" }],
    });
    renderWithContext(
      <DashboardPage />,
      { isAuthenticated: true, user: { name: "Іван Петренко", email: "ivan@example.com" } },
      "/dashboard",
    );

    expect(await screen.findByText("Автоматизація продажів")).toBeInTheDocument();
    expect(screen.getByText("Іван Петренко")).toBeInTheDocument();
    expect(fetchState.request).toHaveBeenCalledWith({ url: "/services/mine" });
  });

  it("shows a loading state while user services are being fetched", () => {
    fetchState.loading = true;
    renderWithContext(
      <DashboardPage />,
      { isAuthenticated: true, user: { name: "Іван" } },
      "/dashboard",
    );

    expect(screen.getByText("Завантаження послуг...")).toBeInTheDocument();
  });

  it("shows an empty state and links to the services page", async () => {
    fetchState.request.mockResolvedValue({ services: [] });
    renderWithContext(
      <DashboardPage />,
      { isAuthenticated: true, user: { name: "Іван" } },
      "/dashboard",
    );

    expect(await screen.findByRole("link", { name: "каталог послуг" })).toHaveAttribute(
      "href",
      "/services",
    );
  });

  it("shows API errors and prompts guests to log in", async () => {
    fetchState.error = "Не вдалося завантажити послуги.";
    const openLogin = vi.fn();
    const view = renderWithContext(
      <DashboardPage />,
      { isAuthenticated: true, user: { name: "Іван" }, openLogin },
      "/dashboard",
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Не вдалося завантажити послуги.");
    view.unmount();

    fetchState.error = null;
    renderWithContext(
      <DashboardPage />,
      { isAuthenticated: false, user: null, openLogin },
      "/dashboard",
    );
    expect(screen.getByText("Увійдіть, щоб переглянути вибрані послуги.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Увійти" }));
    expect(openLogin).toHaveBeenCalledOnce();
  });
});

describe("HomePage", () => {
  it("renders sections, opens the consultation callback, and shows a service modal", async () => {
    const openConsultation = vi.fn();
    const user = userEvent.setup();
    renderWithContext(<HomePage />, { openConsultation }, "/");

    expect(screen.getByRole("heading", { name: /автоматизуємо бізнес/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /п’ять кроків до ефективного бізнесу/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /отримати консультацію/i }));
    expect(openConsultation).toHaveBeenCalledOnce();

    await user.click(screen.getAllByRole("button", { name: /детальніше/i })[0]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("ServiceDetails", () => {
  beforeEach(() => {
    fetchState.data = null;
    fetchState.loading = false;
    fetchState.error = null;
    fetchState.request.mockReset();
  });

  it("renders service and package options", () => {
    renderWithContext(
      <ServiceDetails />,
      { isAuthenticated: false, openLogin: vi.fn() },
      "/services",
    );

    expect(screen.getByRole("heading", { name: "ПОСЛУГИ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Business Pro" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Обрати послугу" })).toHaveLength(7);
    expect(screen.getAllByRole("button", { name: "Обрати пакет" })).toHaveLength(3);
  });

  it("asks unauthenticated visitors to log in before selecting", async () => {
    const openLogin = vi.fn();
    const user = userEvent.setup();
    renderWithContext(<ServiceDetails />, { isAuthenticated: false, openLogin }, "/services");

    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Обрати пакет" })[0]);
    expect(openLogin).toHaveBeenCalledTimes(2);
    expect(fetchState.request).not.toHaveBeenCalled();
  });

  it("saves a service or package and displays the server response", async () => {
    fetchState.request.mockResolvedValue({ message: "Послугу додано до вашого кабінету." });
    const user = userEvent.setup();
    renderWithContext(
      <ServiceDetails />,
      { isAuthenticated: true, openLogin: vi.fn() },
      "/services",
    );

    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
    expect(fetchState.request).toHaveBeenLastCalledWith({
      url: "/services",
      method: "POST",
      data: { serviceId: "sales-automation" },
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Послугу додано");

    await user.click(screen.getAllByRole("button", { name: "Обрати пакет" })[0]);
    expect(fetchState.request).toHaveBeenLastCalledWith({
      url: "/services",
      method: "POST",
      data: { serviceId: "package-express-start" },
    });
  });

  it("displays errors returned by the service API", async () => {
    fetchState.request.mockRejectedValue({
      response: { data: { message: "Не вдалося додати послугу." } },
    });
    const user = userEvent.setup();
    renderWithContext(
      <ServiceDetails />,
      { isAuthenticated: true, openLogin: vi.fn() },
      "/services",
    );

    await user.click(screen.getAllByRole("button", { name: "Обрати послугу" })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Не вдалося додати послугу.");
  });
});
