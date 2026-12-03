import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import ConsultationModal from "../components/ConsultationModal.jsx";
import PriceCalculator from "../components/PriceCalculator.jsx";
import ServiceModal from "../components/ServiceModal.jsx";

const fetchState = vi.hoisted(() => ({
  request: vi.fn(),
  loading: false,
  error: null,
}));

vi.mock("../hooks/useFetch.js", () => ({
  default: () => fetchState,
}));

function renderRouter(ui, initialEntry = "/") {
  return render(<MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>);
}

describe("Navbar", () => {
  it("renders navigation, calls actions, and switches logged-in controls", async () => {
    const onConsultation = vi.fn();
    const onLogin = vi.fn();
    const onRegister = vi.fn();
    const onLogout = vi.fn();
    const user = userEvent.setup();

    const { rerender } = renderRouter(
      <Navbar
        onConsultation={onConsultation}
        onLogin={onLogin}
        onRegister={onRegister}
        isLoggedIn={false}
        onLogout={onLogout}
      />,
    );

    expect(screen.getByRole("link", { name: /autosOft/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Консультація" }));
    await user.click(screen.getByRole("button", { name: "Увійти" }));
    await user.click(screen.getByRole("button", { name: /реєстрація/i }));
    expect(onConsultation).toHaveBeenCalledOnce();
    expect(onLogin).toHaveBeenCalledOnce();
    expect(onRegister).toHaveBeenCalledOnce();

    rerender(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Navbar
          onConsultation={onConsultation}
          onLogin={onLogin}
          onRegister={onRegister}
          isLoggedIn
          onLogout={onLogout}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Кабінет" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Вийти" }));
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it("marks service routes as active", () => {
    renderRouter(<Navbar isLoggedIn={false} />, "/services/sales");
    expect(screen.getByRole("link", { name: "Послуги" })).toHaveClass(/active|_active_/);
  });
});

describe("Footer", () => {
  it("renders brand, links, and current year", () => {
    renderRouter(<Footer />);
    expect(screen.getByRole("link", { name: "AutoSoft" })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();
  });
});

describe("ConsultationModal", () => {
  beforeEach(() => {
    fetchState.request.mockReset();
    fetchState.loading = false;
    fetchState.error = null;
  });

  it("submits valid form data and shows success", async () => {
    fetchState.request.mockResolvedValue({ message: "ok" });
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<ConsultationModal onClose={onClose} />);

    await user.type(screen.getByLabelText("Ваше ім’я"), "Іван Петренко");
    await user.type(screen.getByLabelText("Робочий email"), "ivan@example.com");
    await user.type(screen.getByLabelText("Номер телефону"), "+380501234567");
    await user.type(screen.getByLabelText("Назва компанії"), "Auto LLC");
    await user.type(screen.getByLabelText("Повідомлення"), "Потрібна CRM");
    await user.click(screen.getByRole("button", { name: /відправити заявку/i }));

    expect(fetchState.request).toHaveBeenCalledWith({
      url: "/consultation",
      method: "POST",
      data: {
        name: "Іван Петренко",
        email: "ivan@example.com",
        phone: "+380501234567",
        company: "Auto LLC",
        message: "Потрібна CRM",
      },
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Заявку успішно відправлено!");
  });

  it("shows hook errors and closes by close button or backdrop", () => {
    fetchState.error = "Не вдалося зберегти заявку.";
    const onClose = vi.fn();
    render(<ConsultationModal onClose={onClose} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Не вдалося зберегти заявку.");
    fireEvent.mouseDown(screen.getByRole("dialog").parentElement);
    fireEvent.click(screen.getByRole("button", { name: "Закрити вікно" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("shows loading state", () => {
    fetchState.loading = true;
    render(<ConsultationModal onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Надсилання..." })).toBeDisabled();
  });
});

describe("PriceCalculator", () => {
  it("renders options and recalculates price for selected values", async () => {
    const user = userEvent.setup();
    render(<PriceCalculator />);

    expect(screen.getByRole("region", { name: "Калькулятор вартості" })).toBeInTheDocument();
    expect(screen.getByText(/15\s*000 – 30\s*000 грн/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Яка послуга вас цікавить?"), "integration");
    await user.selectOptions(screen.getByLabelText("Розмір команди або бізнесу"), "enterprise");
    await user.selectOptions(screen.getByLabelText("Рівень автоматизації"), "advanced");
    expect(screen.getByText(/98\s*000\s*–\s*197\s*000 грн/i)).toBeInTheDocument();
  });
});

describe("ServiceModal", () => {
  it("renders props, handles close events and selection states", () => {
    const onClose = vi.fn();
    const onSelect = vi.fn();
    const service = { title: "CRM", description: "Автоматизація CRM" };
    render(
      <ServiceModal
        service={service}
        onClose={onClose}
        onSelect={onSelect}
        selecting={false}
        selectionMessage={null}
        selectionError={null}
      />,
    );

    expect(screen.getByRole("heading", { name: "CRM" })).toBeInTheDocument();
    expect(screen.getByText("Автоматизація CRM")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Обрати послугу" }));
    fireEvent.click(screen.getByRole("button", { name: "Повернутися назад" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders loading, success, and error states", () => {
    const { rerender } = render(
      <ServiceModal
        service={{ title: "CRM", description: "CRM description" }}
        onClose={vi.fn()}
        onSelect={vi.fn()}
        selecting
        selectionMessage="Послугу додано"
        selectionError="Помилка"
      />,
    );
    expect(screen.getByRole("button", { name: "Зачекайте..." })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Послугу додано");
    expect(screen.getByRole("alert")).toHaveTextContent("Помилка");

    rerender(
      <ServiceModal
        service={{ title: "CRM", description: "CRM description" }}
        onClose={vi.fn()}
        onSelect={vi.fn()}
        selecting={false}
        selectionMessage={null}
        selectionError={null}
      />,
    );
  });
});
