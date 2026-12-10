import { useEffect, useState } from "react";
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import ConsultationModal from "./components/ConsultationModal.jsx";
import Footer from "./components/Footer.jsx";
import Header from "./components/Navbar.jsx";
import RegistrationModal from "./pages/AuthPage.jsx";
import CalculatorPage from "./pages/CalculatorPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import FaqPage from "./pages/FaqPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ServiceDetails from "./pages/ServiceDetails.jsx";
import useAuth from "./hooks/useAuth.js";

function SiteLayout() {
  const [activeModal, setActiveModal] = useState(null);
  const { user, isAuthenticated, loading: authLoading, login, register, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname !== "/") {
      setActiveModal(null);
    }
  }, [pathname]);

  const openModal = (modal) => {
    if (pathname !== "/") {
      navigate("/");
    }
    setActiveModal(modal);
  };

  return (
    <>
      <Header
        onConsultation={() => openModal("consultation")}
        onLogin={() => openModal("login")}
        onRegister={() => openModal("registration")}
        isLoggedIn={isAuthenticated}
        onLogout={() => {
          logout();
          navigate("/");
        }}
      />
      <Outlet
        context={{
          openConsultation: () => openModal("consultation"),
          openRegistration: () => openModal("registration"),
          openLogin: () => openModal("login"),
          isAuthenticated,
          authLoading,
          user,
        }}
      />
      <Footer />
      {pathname === "/" && activeModal === "consultation" && (
        <ConsultationModal onClose={() => setActiveModal(null)} />
      )}
      {pathname === "/" && (activeModal === "registration" || activeModal === "login") && (
        <RegistrationModal
          isLogin={activeModal === "login"}
          onClose={() => setActiveModal(null)}
          onAuthenticate={activeModal === "login" ? login : register}
          onSwitchMode={(mode) => setActiveModal(mode)}
        />
      )}
    </>
  );
}

function RequireAuth() {
  const context = useOutletContext();
  const { isAuthenticated, authLoading } = context;

  if (authLoading) {
    return <main role="status">Перевіряємо авторизацію...</main>;
  }

  return isAuthenticated ? <Outlet context={context} /> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServiceDetails />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<DashboardPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
