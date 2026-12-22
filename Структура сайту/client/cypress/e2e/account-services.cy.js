describe("Акаунт і збереження послуг", () => {
  it("реєструє користувача, зберігає послугу та відновлює її після повторного входу", () => {
    const email = `cypress.${Date.now()}@example.test`;
    const password = "E2eTestPass123!";

    cy.intercept("POST", "/api/auth/register").as("register");
    cy.intercept("POST", "/api/services").as("addService");
    cy.intercept("GET", "/api/services/mine").as("myServices");

    cy.visit("/", {
      onBeforeLoad(window) {
        window.localStorage.clear();
      },
    });
    cy.get("header").contains("button", "Реєстрація").click();
    cy.get('input[name="name"]').type("E2E Cypress User");
    cy.get('input[name="email"]').type(email);
    cy.get('input[name="password"]').type(password);
    cy.get('input[name="confirmPassword"]').type(password);
    cy.get('input[name="consent"]').check();
    cy.contains("button", "Зареєструватися").click();

    cy.wait("@register").its("response.statusCode").should("eq", 201);
    cy.location("pathname").should("eq", "/dashboard");
    cy.contains("main", "Особистий кабінет").should("be.visible");
    cy.wait("@myServices");

    cy.get('nav[aria-label="Головна навігація"]').contains("Послуги").click();
    cy.contains("article", "Автоматизація продажів").within(() => {
      cy.contains("button", "Обрати послугу").click();
    });
    cy.wait("@addService").its("response.statusCode").should("eq", 201);
    cy.get('[role="status"]').should("contain.text", "Послугу додано до вашого кабінету.");

    cy.get('nav[aria-label="Головна навігація"]').contains("Кабінет").click();
    cy.wait("@myServices");
    cy.contains("li", "Автоматизація продажів").should("be.visible");

    cy.get("header").contains("button", "Вийти").click();
    cy.location("pathname").should("eq", "/");
    cy.get("header").contains("button", "Увійти").click();
    cy.get('input[name="email"]').type(email);
    cy.get('input[name="password"]').type(password);
    cy.get('[role="dialog"] form').contains("button", "Увійти").click();

    cy.location("pathname").should("eq", "/dashboard");
    cy.wait("@myServices");
    cy.contains("li", "Автоматизація продажів").should("be.visible");
  });

  it("показує повідомлення для неправильного пароля", () => {
    cy.visit("/");
    cy.get("header").contains("button", "Увійти").click();
    cy.get('input[name="email"]').type(`missing.${Date.now()}@example.test`);
    cy.get('input[name="password"]').type("WrongPass123!");
    cy.get('[role="dialog"] form').contains("button", "Увійти").click();

    cy.get('[role="alert"]').should("be.visible").and("contain.text", "Невірний email або пароль.");
  });
});
