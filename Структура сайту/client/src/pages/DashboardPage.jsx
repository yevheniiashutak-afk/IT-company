import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import styles from "./DashboardPage.module.css";

function getStoredUser() {
  const storedUser = sessionStorage.getItem("user");
  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser);
  } catch (error) {
    console.error("Не вдалося прочитати дані користувача з sessionStorage.", error);
    return null;
  }
}

export default function DashboardPage() {
  const [user] = useState(getStoredUser);
  const { data, loading, error, request } = useFetch();
  const loadStarted = useRef(false);
  const services = data?.services || [];
  const loadServices = useCallback(async () => {
    const pendingServiceId = sessionStorage.getItem("pendingServiceId");

    if (pendingServiceId) {
      await request({
        url: "/services",
        method: "POST",
        data: { serviceId: pendingServiceId },
      });
      sessionStorage.removeItem("pendingServiceId");
    }

    return request({ url: "/services/mine", method: "GET" });
  }, [request]);

  useEffect(() => {
    if (loadStarted.current) {
      return;
    }

    loadStarted.current = true;
    loadServices().catch(() => {});
  }, [loadServices]);

  const userName =
    user?.name ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "Користувач";
  const initials = userName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => [...part][0].toLocaleUpperCase("uk-UA"))
    .join("");
  const currentDate = new Intl.DateTimeFormat("uk-UA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
    .format(new Date())
    .toLocaleUpperCase("uk-UA");

  return (
    <main className={styles.dashboard}>
      <section className={styles.content} id="overview">
        <header className={styles.topbar}>
          <div className={styles.pageTitle}>Особистий кабінет</div>
          <div className={styles.user}>
            <span className={styles.notification} aria-label="Сповіщення">
              ♧<i />
            </span>
            <span className={styles.userAvatar}>{initials}</span>
            <span className={styles.userName}>
              {userName}
              <small>Користувач</small>
            </span>
            <span className={styles.userArrow} aria-hidden="true">
              ⌄
            </span>
          </div>
        </header>
        <div className={styles.welcome}>
          <div>
            <p className={styles.date}>{currentDate}</p>
            <h1>
              Доброго дня, {userName} <span>✳</span>
            </h1>
            <p>Ось короткий огляд вашого облікового запису.</p>
          </div>
          <Link className={styles.supportButton} to="/">
            На головну <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={styles.metrics}>
          <article className={styles.metric}>
            <span className={styles.metricLabel}>АКТИВНІ ПОСЛУГИ</span>
            <strong>{loading && !data ? "…" : services.length}</strong>
            <span className={styles.metricNote}>
              {services.length === 1 ? "Обрана послуга" : "Обрані послуги"}
            </span>
            <span className={`${styles.metricIcon} ${styles.iconBlue}`}>◷</span>
          </article>
        </div>
        <section className={styles.operations}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Мої послуги</h2>
              <p>Послуги, обрані для цього акаунту</p>
            </div>
            <Link to="/services">Обрати ще ↗</Link>
          </div>
          {loading && !data && <p className={styles.serviceStatus}>Завантаження послуг...</p>}
          {error && (
            <p className={styles.serviceError} role="alert">
              {error}
              <button type="button" onClick={() => loadServices().catch(() => {})}>
                Спробувати ще
              </button>
            </p>
          )}
          {!loading && !error && services.length === 0 && (
            <div className={styles.emptyState}>
              <p>Ви ще не обирали послуги.</p>
              <Link className={styles.supportButton} to="/services">
                Переглянути послуги <span aria-hidden="true">↗</span>
              </Link>
            </div>
          )}
          {services.length > 0 && (
            <ul className={styles.serviceList}>
              {services.map((service) => (
                <li className={styles.selectedService} key={service.id}>
                  <span className={styles.serviceCheck} aria-hidden="true">
                    ✓
                  </span>
                  <span>{service.name}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </main>
  );
}
