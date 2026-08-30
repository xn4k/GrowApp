describe('Plantlog Einstieg', () => {
  it('zeigt die neue Startseite und öffnet den Login', () => {
    cy.visit('/')
    cy.contains('h1', 'Your grow.')
    cy.contains('a', 'Anmelden').click()
    cy.location('pathname').should('eq', '/login')
    cy.contains('h2', 'Welcome back.')
  })
})
