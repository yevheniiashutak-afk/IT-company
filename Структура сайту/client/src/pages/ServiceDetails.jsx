import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import styles from "./ServiceDetailsPage.module.css";

const services = [
  {
    id: "sales-automation",
    name: "Автоматизація продажів",
    description:
      "Налаштування воронок, карток клієнтів, розмежування прав, підключення IP-телефонії.",
    timeline: "5–10 днів",
    price: "від $500",
  },
  {
    id: "api-integrations",
    name: "Інтеграція сервісів (API)",
    description:
      "Зв'язок CRM/сайту з Новою Поштою/Meest, Monobank/LiqPay, Checkbox/Вчасно, Prom/Rozetka.",
    timeline: "2–5 днів",
    price: "від $200",
  },
  {
    id: "inventory-finance",
    name: "Склад та фінанси",
    description: "Оцифровка залишків, собівартості, закупівель, касових операцій, звіти.",
    timeline: "7–14 днів",
    price: "від $650",
  },
  {
    id: "chatbots",
    name: "Розумні чат-боти",
    description:
      "Бот у Telegram/Viber для прийому замовлень, онлайн-запису, нагадувань та розсилок.",
    timeline: "3–7 днів",
    price: "від $350",
  },
  {
    id: "websites",
    name: "Сайти",
    description: "Landing Page або інтернет-магазин із готовими інтеграціями до CRM та складу.",
    timeline: "10–20 днів",
    price: "від $900",
  },
  {
    id: "document-automation",
    name: "Авто-документообіг",
    description: "Автоматична генерація ТТН, рахунків, актів та накладних в 1 клік із шаблонів.",
    timeline: "3–5 днів",
    price: "від $300",
  },
  {
    id: "audit-specification",
    name: "Аудит та розробка ТЗ",
    description: "Аналіз бізнес-процесів «як є» -> «як має бути», складання детальної схеми та ТЗ.",
    timeline: "2–4 дні",
    price: "$300",
  },
];

const packages = [
  {
    id: "package-express-start",
    name: "Express Start",
    price: "$850",
    features: [
      "CRM (до 5 осіб)",
      "2 API-інтеграції (Пошта + Оплата)",
      "Telegram-бот",
      "14 днів гарантії",
    ],
  },
  {
    id: "package-business-pro",
    name: "Business Pro",
    price: "$2,400",
    featured: true,
    features: [
      "Повний аудит та ТЗ",
      "CRM/ERP (Склад + Фінанси)",
      "Комплекс API (Сайт, Пошта, ПРРО, Оплата)",
      "Бот",
      "Авто-документи",
      "1 міс. підтримки 24/7",
    ],
  },
  {
    id: "package-custom-enterprise",
    name: "Custom Enterprise",
    price: "$5,000",
    features: ["Кастомна ERP/B2B-система з нуля", "AI-модулі аналітики", "Виділена Senior-команда"],
  },
];

export default function ServiceDetails() {
  const { openLogin, isLoggedIn, authChecked } = useOutletContext();
  const { request, loading } = useFetch();
  const [selectionMessage, setSelectionMessage] = useState(null);
  const [selectionError, setSelectionError] = useState(null);
  const [packageMessage, setPackageMessage] = useState(null);
  const [packageError, setPackageError] = useState(null);

  const selectOption = async (option, isPackage = false) => {
    const setMessage = isPackage ? setPackageMessage : setSelectionMessage;
    const setError = isPackage ? setPackageError : setSelectionError;
    setMessage(null);
    setError(null);

    if (!authChecked) {
      return;
    }

    if (!isLoggedIn) {
      sessionStorage.setItem("pendingServiceId", option.id);
      openLogin();
      return;
    }

    try {
      const result = await request({
        url: "/services",
        method: "POST",
        data: { serviceId: option.id },
      });
      setMessage(result.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Не вдалося зберегти вибір.",
      );
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.servicesSection} aria-labelledby="services-title">
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>AUTOSOFT · РІШЕННЯ ДЛЯ БІЗНЕСУ</p>
          <h1 id="services-title">ПОСЛУГИ</h1>
          <p className={styles.sectionDescription}>
            Автоматизуємо процеси, інтегруємо сервіси та створюємо рішення для вашої команди.
          </p>
        </div>
        <div className={styles.serviceGrid}>
          {services.map((service, index) => (
            <article className={styles.serviceCard} key={service.name}>
              <span className={styles.serviceIndex}>{String(index + 1).padStart(2, "0")}</span>
              <h2>{service.name}</h2>
              <p className={styles.serviceDescription}>{service.description}</p>
              <div className={styles.serviceMeta}>
                <div>
                  <span>Термін</span>
                  <strong>{service.timeline}</strong>
                </div>
                <div>
                  <span>Ціна</span>
                  <strong>{service.price}</strong>
                </div>
              </div>
              <button
                className={styles.selectButton}
                type="button"
                onClick={() => selectOption(service)}
                disabled={loading || !authChecked}
              >
                {loading ? "Зачекайте..." : "Обрати послугу"}
              </button>
            </article>
          ))}
        </div>
        {(selectionMessage || selectionError) && (
          <p
            className={selectionError ? styles.selectionError : styles.selectionMessage}
            role={selectionError ? "alert" : "status"}
          >
            {selectionError || selectionMessage}
          </p>
        )}
      </section>

      <section className={styles.packagesSection} aria-labelledby="packages-title">
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>ГОТОВІ КОМПЛЕКСНІ РІШЕННЯ</p>
          <h2 id="packages-title">ПАКЕТНІ РІШЕННЯ «ПІД КЛЮЧ»</h2>
        </div>
        <div className={styles.packageGrid}>
          {packages.map((bundle) => (
            <article
              className={`${styles.packageCard} ${bundle.featured ? styles.featuredPackage : ""}`}
              key={bundle.name}
            >
              {bundle.featured && <span className={styles.packageBadge}>ПОПУЛЯРНИЙ</span>}
              <h3>{bundle.name}</h3>
              <p className={styles.packagePrice}>{bundle.price}</p>
              <ul>
                {bundle.features.map((feature) => (
                  <li key={feature}>
                    <span aria-hidden="true">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <button
                className={styles.selectButton}
                type="button"
                onClick={() => selectOption(bundle, true)}
                disabled={loading || !authChecked}
              >
                {loading ? "Зачекайте..." : "Обрати пакет"}
              </button>
            </article>
          ))}
        </div>
        {(packageMessage || packageError) && (
          <p
            className={packageError ? styles.selectionError : styles.selectionMessage}
            role={packageError ? "alert" : "status"}
          >
            {packageError || packageMessage}
          </p>
        )}
      </section>
    </main>
  );
}
