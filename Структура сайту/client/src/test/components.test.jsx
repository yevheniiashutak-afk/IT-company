import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ConsultationModal from "../components/ConsultationModal.jsx";
import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";
import PriceCalculator from "../components/PriceCalculator.jsx";
import ServiceModal from "../components/ServiceModal.jsx";

const fetchState = vi.hoisted(() => ({
  data: null,
  loading: false,
  error: null,
  request: vi.fn(),
}));

vi.mock("../hooks/useFetch.js", async () => {
  const { useState } = await import("react");

  return {
    default: function useFetchMock() {
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState(null);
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

function renderRouter(ui, initialEntry = "/") {
  return render(<MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>);
}

describe("Navbar", () => {
  it("renders guest navigation and calls the consultation and auth actions", async () => {
    const onConsultation = vi.fn();
    const onLogin = vi.fn();
    const onRegister = vi.fn();
    const user = userEvent.setup();

    renderRouter(
      <Navbar
        onConsultation={onConsultation}
        onLogin={onLogin}
        onRegister={onRegister}
        isLoggedIn={false}
        onLogout={vi.fn()}
      />,
    );

    expect(screen.getByRole("link", { name: /autosOft/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Кабінет" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Консультація" }));
    await user.click(screen.getByRole("button", { name: "Увійти" }));
    await user.click(screen.getByRole("button", { name: /реєстрація/i }));
    expect(onConsultation).toHaveBeenCalledOnce();
    expect(onLogin).toHaveBeenCalledOnce();
    expect(onRegister).toHaveBeenCalledOnce();
  });

  it("shows the cabinet and logout action for an authenticated user", async () => {
    const onLogout = vi.fn();
    const user = userEvent.setup();
    renderRouter(
      <Navbar
        onConsultation={vi.fn()}
        onLogin={vi.fn()}
        onRegister={vi.fn()}
        isLoggedIn
        onLogout={onLogout}
      />,
      "/dashboard",
    );

    expect(screen.getByRole("link", { name: "Кабінет" })).toHaveAttribute("href", "/dashboard");
    await user.click(screen.getByRole("button", { name: "Вийти" }));
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it("marks the service navigation item active on service routes", () => {
    renderRouter(<Navbar isLoggedIn={false} />, "/services/details");
    expect(screen.getByRole("link", { name: "Послуги" }).className).not.toBe("");
  });
});

describe("Footer", () => {
  it("renders the brand, FAQ link, and current year", () => {
    renderRouter(<Footer />);

    expect(screen.getByRole("link", { name: "AutoSoft" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /знайдіть відповідь у faq/i })).toHaveAttribute(
      "href",
      "/faq",
    );
    expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();
  });
});

describe("ConsultationModal", () => {
  beforeEach(() => {
    fetchState.data = null;
    fetchState.loading = false;
    fetchState.error = null;
    fetchState.request.mockReset();
  });

  it("renders all required form fields", () => {
    render(<ConsultationModal onClose={vi.fn()} />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Ваше ім’я")).toBeRequired();
    expect(screen.getByLabelText("Робочий email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Номер телефону")).toBeRequired();
    expect(screen.getByLabelText("Назва компанії")).toBeRequired();
    expect(screen.getByLabelText("Повідомлення")).toBeRequired();
  });

  it("sends consultation details and displays the server success message", async () => {
    fetchState.request.mockResolvedValue({ message: "Заявку успішно відправлено!" });
    const user = userEvent.setup();
    render(<ConsultationModal onClose={vi.fn()} />);

    await user.type(screen.getByLabelText("Ваше ім’я"), "Іван Петренко");
    await user.type(screen.getByLabelText("Робочий email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Номер телефону"), "+380501234567");
    await user.type(screen.getByLabelText("Назва компанії"), "AutoSoft LLC");
    await user.type(screen.getByLabelText("Повідомлення"), "Потрібна CRM");
    await user.click(screen.getByRole("button", { name: /відправити заявку/i }));

    expect(fetchState.request).toHaveBeenCalledWith({
      url: "/consultation",
      method: "POST",
      data: {
        name: "Іван Петренко",
        email: "ivan@example.com",
        phone: "+380501234567",
        company: "AutoSoft LLC",
        message: "Потрібна CRM",
      },
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Заявку успішно відправлено!");
    expect(screen.getByLabelText("Ваше ім’я")).toHaveValue("");
  });

  it("shows a request error", () => {
    fetchState.error = "Не вдалося зберегти заявку.";
    render(<ConsultationModal onClose={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Не вдалося зберегти заявку.");
  });

  it("disables submit while loading and closes from the button or backdrop", async () => {
    fetchState.loading = true;
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<ConsultationModal onClose={onClose} />);

    expect(screen.getByRole("button", { name: "Надсилаємо..." })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Закрити вікно" }));
    fireEvent.mouseDown(screen.getByRole("dialog").parentElement);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("PriceCalculator", () => {
  it("renders the default estimate and updates for selected options", async () => {
    const user = userEvent.setup();
    render(<PriceCalculator />);

    expect(screen.getByRole("region", { name: "Калькулятор вартості" })).toBeInTheDocument();
    expect(screen.getByText(/15\s*000 – 30\s*000 грн/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Яка послуга вас цікавить?"), "integration");
    await user.selectOptions(screen.getByLabelText("Розмір команди або бізнесу"), "enterprise");
    await user.selectOptions(screen.getByLabelText("Рівень автоматизації"), "advanced");
    expect(screen.getByText(/98\s*000 – 197\s*000 грн/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Яка послуга вас цікавить?"), "accounting");
    await user.selectOptions(screen.getByLabelText("Розмір команди або бізнесу"), "medium");
    await user.selectOptions(screen.getByLabelText("Рівень автоматизації"), "basic");
    expect(screen.getByText(/26\s*000 – 52\s*000 грн/i)).toBeInTheDocument();
  });
});

describe("ServiceModal", () => {
  it("renders the selected service title and description", () => {
    render(
      <ServiceModal
        service={{ title: "CRM", description: "Автоматизація CRM" }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "CRM" })).toBeInTheDocument();
    expect(screen.getByText("Автоматизація CRM")).toBeInTheDocument();
  });

  it("closes from the back button, Escape, and backdrop", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ServiceModal
        service={{ title: "CRM", description: "Автоматизація CRM" }}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Повернутися назад" }));
    fireEvent.keyDown(window, { key: "Escape" });
    await user.click(screen.getByRole("dialog").parentElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
