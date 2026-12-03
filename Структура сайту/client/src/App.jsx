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
import useAuth from "./hooks/useAuth.js";
import RegistrationModal from "./pages/AuthPage.jsx";
import CalculatorPage from "./pages/CalculatorPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import FaqPage from "./pages/FaqPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ServiceDetails from "./pages/ServiceDetails.jsx";

function SiteLayout() {
  const [activeModal, setActiveModal] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const { logout, verifySession } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }, []);

  useEffect(() => {
    verifySession()
      .then((user) => setIsLoggedIn(Boolean(user)))
      .catch(() => {
        logout();
        setIsLoggedIn(false);
      })
      .finally(() => setAuthChecked(true));
  }, [logout, verifySession]);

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
        isLoggedIn={isLoggedIn}
        onLogout={() => {
          logout();
          setIsLoggedIn(false);
          navigate("/");
        }}
      />
      <Outlet
        context={{
          openConsultation: () => openModal("consultation"),
          openRegistration: () => openModal("registration"),
          openLogin: () => openModal("login"),
          authChecked,
          isLoggedIn,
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
          onAuthenticated={() => setIsLoggedIn(true)}
          onSwitchMode={(mode) => setActiveModal(mode)}
        />
      )}
    </>
  );
}

function AuthenticatedDashboard() {
  const { authChecked, isLoggedIn } = useOutletContext();

  if (!authChecked) {
    return <p>Перевіряємо сесію...</p>;
  }

  return isLoggedIn ? <DashboardPage /> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServiceDetails />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="dashboard" element={<AuthenticatedDashboard />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
