describe("Публічні сторінки", () => {
  it("переходить між послугами, FAQ і калькулятором", () => {
    cy.visit("/");

    cy.get('nav[aria-label="Головна навігація"]').contains("Послуги").click();
    cy.location("pathname").should("eq", "/services");
    cy.get("main").find("h1").should("contain.text", "ПОСЛУГИ");

    cy.get('nav[aria-label="Головна навігація"]').contains("FAQ").click();
    cy.location("pathname").should("eq", "/faq");
    cy.contains("summary", "Скільки часу займає впровадження?").click();
    cy.contains("details", "Скільки часу займає впровадження?").find("p").should("be.visible");

    cy.visit("/");
    cy.contains("a", "Розрахувати").click();
    cy.location("pathname").should("eq", "/calculator");
    cy.get('[aria-label="Калькулятор вартості"]').should("be.visible");
  });

  it("перераховує вартість після зміни параметрів", () => {
    cy.visit("/calculator");

    cy.get('[aria-label="Калькулятор вартості"]').within(() => {
      cy.contains("strong", "15 000 – 30 000 грн").should("be.visible");
      cy.get("select").eq(1).select("large");
      cy.get("select").eq(2).select("advanced");
      cy.contains("strong", "54 000 – 108 000 грн").should("be.visible");
    });
  });

  it("перенаправляє неавторизованого користувача з кабінету", () => {
    cy.visit("/dashboard", {
      onBeforeLoad(window) {
        window.localStorage.clear();
      },
    });

    cy.location("pathname").should("eq", "/");
  });
});
