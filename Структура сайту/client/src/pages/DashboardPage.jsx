import { Link, useOutletContext } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import styles from "./DashboardPage.module.css";

const transactions = [
  ["17 жовт. 2026", "Оплата підписки", "AutoSoft Pro", "Активна", "₴ 1 490"],
  ["14 жовт. 2026", "Автоматизація продажів", "Впровадження", "Завершено", "₴ 8 500"],
  ["08 жовт. 2026", "Інтеграція CRM", "Додаткова послуга", "Завершено", "₴ 2 800"],
  ["01 жовт. 2026", "Оплата підписки", "AutoSoft Pro", "Завершено", "₴ 1 490"],
];

export default function DashboardPage() {
  const { isAuthenticated, user, openLogin } = useOutletContext();
  const {
    data: servicesData,
    loading: servicesLoading,
    error: servicesError,
  } = useFetch(isAuthenticated ? "/services/mine" : null);
  const displayName = user?.name?.trim() || user?.email || "Користувач";
  const firstName = displayName.split(/\s+/)[0];
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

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
              {displayName}
              <small>Власник акаунта</small>
            </span>
            <span className={styles.userArrow} aria-hidden="true">
              ⌄
            </span>
          </div>
        </header>
        <div className={styles.welcome}>
          <div>
            <p className={styles.date}>СУБОТА, 17 ЖОВТНЯ 2026</p>
            <h1>
              Доброго дня, {firstName} <span>✳</span>
            </h1>
            <p>Ось короткий огляд вашого облікового запису.</p>
          </div>
          <Link className={styles.supportButton} to="/">
            На головну <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={styles.metrics}>
          <article className={styles.metric}>
            <span className={styles.metricLabel}>ЗАВДАННЯ В РОБОТІ</span>
            <strong>07</strong>
            <span className={styles.metricNote}>2 очікують на вас</span>
            <span className={`${styles.metricIcon} ${styles.iconYellow}`}>◷</span>
          </article>
        </div>
        <section className={styles.myServices} aria-labelledby="my-services-title">
          <div className={styles.myServicesHeader}>
            <div>
              <h2 id="my-services-title">Мої вибрані послуги</h2>
              <p>Послуги та пакети, збережені у вашому обліковому записі.</p>
            </div>
          </div>
          {!isAuthenticated ? (
            <div className={styles.servicesMessage}>
              <p>Увійдіть, щоб переглянути вибрані послуги.</p>
              <button type="button" onClick={openLogin}>
                Увійти
              </button>
            </div>
          ) : servicesLoading ? (
            <p className={styles.servicesMessage}>Завантаження послуг...</p>
          ) : servicesError ? (
            <p className={styles.servicesError} role="alert">
              {servicesError}
            </p>
          ) : servicesData?.services?.length ? (
            <ul className={styles.serviceList}>
              {servicesData.services.map((service) => (
                <li className={styles.serviceItem} key={service.id}>
                  <strong>{service.name}</strong>
                  {service.createdAt && (
                    <small>Додано {new Date(service.createdAt).toLocaleDateString("uk-UA")}</small>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.servicesMessage}>
              Ви ще не вибрали послуг. Перегляньте <Link to="/services">каталог послуг</Link>.
            </p>
          )}
        </section>
        <section className={styles.operations}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Останні операції</h2>
              <p>Історія оплат і замовлених послуг</p>
            </div>
            <a href="#transactions">
              Переглянути всі <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>ДАТА</th>
                  <th>ОПЕРАЦІЯ</th>
                  <th>ДЕТАЛІ</th>
                  <th>СТАТУС</th>
                  <th>СУМА</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(([date, title, detail, status, amount]) => (
                  <tr key={`${date}-${title}`}>
                    <td>{date}</td>
                    <td className={styles.operationName}>{title}</td>
                    <td>{detail}</td>
                    <td>
                      <span
                        className={status === "Активна" ? styles.statusActive : styles.statusDone}
                      >
                        {status}
                      </span>
                    </td>
                    <td className={styles.amount}>{amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    </main>
  );
}
