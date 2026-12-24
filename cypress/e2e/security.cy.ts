/** The policy is added at build time, so only a run against the built app can check it. */

describe('Content-Security-Policy', () => {
  it('denies by default and refuses untrusted markup', () => {
    cy.visit('/')
    cy.contains('h1', 'Find your flight')

    cy.get('meta[http-equiv="Content-Security-Policy"]')
      .should('have.attr', 'content')
      .and('contain', "default-src 'none'")
      .and('contain', "require-trusted-types-for 'script'")

    cy.window().then((win) => {
      const probe = win.document.createElement('div')
      // The error belongs to the page's own realm, so match its text, not its class.
      let refusal = ''
      try {
        probe.innerHTML = '<img src="x">'
      } catch (error) {
        refusal = String(error)
      }
      expect(refusal).to.contain('TrustedHTML')
      expect(probe.childElementCount).to.equal(0)
    })
  })
})
