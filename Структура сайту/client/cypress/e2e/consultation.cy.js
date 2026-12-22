describe("Заявка на консультацію", () => {
  it("надсилає заявку та отримує успішну відповідь сервера", () => {
    cy.intercept("POST", "/api/consultation").as("consultation");

    cy.visit("/");
    cy.contains("button", "Консультація").click();

    cy.get('input[name="name"]').type("E2E Cypress");
    cy.get('input[name="email"]').type("cypress.e2e@example.test");
    cy.get('input[name="phone"]').type("+380501234567");
    cy.get('input[name="company"]').type("Тестова компанія Cypress");
    cy.get('textarea[name="message"]').type("Перевірка реального E2E-запиту");

    cy.contains("button", "Відправити заявку").click();

    cy.wait("@consultation").its("response.statusCode").should("eq", 201);

    cy.get('[role="status"]').should("contain.text", "Заявку успішно відправлено");
  });
});
