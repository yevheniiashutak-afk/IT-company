import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import mysql from "mysql2/promise";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

export const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const SERVICE_CATALOG = new Map([
  ["sales-automation", "Автоматизація продажів"],
  ["accounting-implementation", "Запровадження обліку"],
  ["lighting", "Світлотехніка"],
  ["system-integration", "Інтеграція систем"],
  ["analytics-reporting", "Аналітика та звітність"],
  ["technical-support", "Технічна підтримка"],
  ["api-integrations", "Інтеграція сервісів (API)"],
  ["inventory-finance", "Склад та фінанси"],
  ["chatbots", "Розумні чат-боти"],
  ["websites", "Сайти"],
  ["document-automation", "Авто-документообіг"],
  ["audit-specification", "Аудит та розробка ТЗ"],
  ["package-express-start", "Пакет Express Start ($850)"],
  ["package-business-pro", "Пакет Business Pro ($2,400)"],
  ["package-custom-enterprise", "Пакет Custom Enterprise ($5,000)"],
]);
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "it_company",
  waitForConnections: true,
  connectionLimit: 10,
});

app.use(cors());
app.use(express.json());

function createAuthToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "1h" });
}

function requireAuth(req, res, next) {
  const authorization = req.get("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Для доступу потрібно увійти в акаунт." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (typeof payload !== "object" || !Number.isSafeInteger(payload.userId)) {
      return res.status(401).json({ message: "Токен недійсний або термін його дії минув." });
    }

    req.authUserId = payload.userId;
    return next();
  } catch {
    return res.status(401).json({ message: "Токен недійсний або термін його дії минув." });
  }
}

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedEmail || typeof password !== "string" || password.length < 6) {
    return res.status(400).json({
      message: "Вкажіть email і пароль довжиною щонайменше 6 символів.",
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const normalizedName = typeof name === "string" ? name.trim() : null;
    const [result] = await db.execute(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [normalizedName, normalizedEmail, passwordHash],
    );
    const user = { id: result.insertId, name: normalizedName, email: normalizedEmail };

    return res.status(201).json({ token: createAuthToken(user.id), user });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Користувач із таким email вже існує." });
    }

    console.error("Помилка реєстрації:", error);
    return res.status(500).json({ message: "Не вдалося зареєструвати користувача." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  try {
    const [rows] = await db.execute(
      "SELECT id, name, email, password FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail],
    );
    const storedUser = rows[0];
    const passwordMatches = storedUser && typeof password === "string"
      ? await bcrypt.compare(password, storedUser.password)
      : false;

    if (!passwordMatches) {
      return res.status(401).json({ message: "Невірний email або пароль." });
    }

    const user = { id: storedUser.id, name: storedUser.name, email: storedUser.email };
    return res.json({ token: createAuthToken(user.id), user });
  } catch (error) {
    console.error("Помилка входу:", error);
    return res.status(500).json({ message: "Не вдалося виконати вхід." });
  }
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, name, email FROM users WHERE id = ? LIMIT 1",
      [req.authUserId],
    );
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ message: "Обліковий запис для цього токена не знайдено." });
    }

    return res.json({ user });
  } catch (error) {
    console.error("Помилка перевірки токена:", error);
    return res.status(500).json({ message: "Не вдалося перевірити авторизацію." });
  }
});

app.post("/api/services", requireAuth, async (req, res) => {
  const { serviceId } = req.body;
  const serviceName = typeof serviceId === "string" ? SERVICE_CATALOG.get(serviceId) : null;

  if (!serviceName) {
    return res.status(400).json({ message: "Оберіть послугу зі списку." });
  }

  try {
    const [existing] = await db.execute(
      "SELECT id FROM user_services WHERE user_id = ? AND service_key = ? LIMIT 1",
      [req.authUserId, serviceId],
    );

    if (existing.length > 0) {
      return res.status(200).json({
        message: "Ця послуга вже є у вашому кабінеті.",
        alreadySelected: true,
      });
    }

    const [result] = await db.execute(
      "INSERT INTO user_services (user_id, service_key, service_name) VALUES (?, ?, ?)",
      [req.authUserId, serviceId, serviceName],
    );

    return res.status(201).json({
      message: "Послугу додано до вашого кабінету.",
      service: { id: result.insertId, serviceId, name: serviceName },
    });
  } catch (error) {
    console.error("Помилка збереження послуги:", error);
    return res.status(500).json({ message: "Не вдалося додати послугу." });
  }
});

app.get("/api/services/mine", requireAuth, async (req, res) => {
  try {
    const [services] = await db.execute(
      `SELECT id, service_key AS serviceId, service_name AS name, created_at AS createdAt
       FROM user_services
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.authUserId],
    );

    return res.json({ services });
  } catch (error) {
    console.error("Помилка отримання послуг користувача:", error);
    return res.status(500).json({ message: "Не вдалося завантажити ваші послуги." });
  }
});

app.post("/api/consultation", async (req, res) => {
  const { name, email, phone, company, message } = req.body;

  if (![name, email, phone, company, message].every((value) => typeof value === "string" && value.trim())) {
    return res.status(400).json({ message: "Заповніть усі поля заявки на консультацію." });
  }

  try {
    await db.execute(
      `INSERT INTO consultations (name, phone, email, service, company, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), phone.trim(), email.trim(), "", company.trim(), message.trim()],
    );

    return res.status(201).json({ message: "Заявку успішно відправлено!" });
  } catch (error) {
    console.error("Помилка збереження заявки:", error);
    return res.status(500).json({ message: "Не вдалося зберегти заявку." });
  }
});

async function startServer() {
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    console.error("У server/.env потрібно задати JWT_SECRET довжиною щонайменше 32 символи.");
    process.exitCode = 1;
    return;
  }

  try {
    await db.query("SELECT 1");
    app.listen(PORT, () => {
      console.log(`Сервер запущено на порту ${PORT}`);
      console.log(`Підключено до MySQL бази "${process.env.DB_NAME || "it_company"}"`);
    });
  } catch (error) {
    console.error("Не вдалося підключитися до MySQL. Перевірте налаштування у server/.env.", error);
    await db.end();
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  startServer();
}
