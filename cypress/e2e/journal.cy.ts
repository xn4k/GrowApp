const stamp = Date.now()
const password = 'Test-only-' + stamp
const email = (user: string) => user + stamp + '@example.invalid'

function register(user: string) {
  cy.contains('button', 'Registrieren', { timeout: 20000 }).click()
  cy.get('#display-name').type(user)
  cy.get('#email').type(email(user))
  cy.get('#password').type(password, { log: false })
  cy.contains('button', 'Account erstellen').click()
  cy.contains('h1', 'Mein Growboard', { timeout: 20000 })
}

function save() {
  cy.get('dialog button[type=submit]').click()
  cy.get('dialog', { timeout: 15000 }).should('not.exist')
}
function fits() {
  cy.document().then((doc) =>
    expect(doc.documentElement.scrollWidth).to.be.at.most(doc.documentElement.clientWidth),
  )
}

describe('Plantlog mit lokalen Auth- und Firestore-Emulatoren', () => {
  beforeEach(() => {
    cy.visit('/planner')
    cy.location('pathname', { timeout: 30000 }).should('eq', '/login')
    // A production build must never receive test credentials.
    cy.get('.firebase-emulator-warning').should('exist')
  })
  it('Behält lokale Eingaben bei einer parallelen Änderung, ohne die Serverversion zu überschreiben', () => {
    cy.viewport(1130,800)
    cy.intercept('POST', '**/accounts:signUp*').as('signup')
    register('Parallel')
    cy.contains('button','Pflanze anlegen').click()
    cy.get('#grow-name').type('Salbei')
    save()
    cy.contains('Pflanze bearbeiten').click()
    cy.get('#plant-notes').type('Mein Entwurf')
    cy.wait('@signup').then(({response})=>{
      const uid=response?.body.localId
      expect(uid).to.be.a('string')
      const url='http://127.0.0.1:8080/v1/projects/demo-plantlog/databases/(default)/documents/users/'+uid+'/grows'
      const headers={Authorization:'Bearer owner'}
      cy.request({url,headers}).then(({body})=>{
        const id=body.documents[0].name.split('/').pop()
        cy.request({
          method:'PATCH', url:url+'/'+id+'?updateMask.fieldPaths=notes&updateMask.fieldPaths=updatedAt', headers,
          body:{fields:{notes:{stringValue:'Vom zweiten Gerät'},updatedAt:{timestampValue:'2024-01-02T00:00:00Z'}}},
        })
      })
    })
    cy.contains('Vom zweiten Gerät')
    cy.get('dialog button[type=submit]').click()
    cy.contains('inzwischen geändert')
    cy.get('#plant-notes').should('have.value','Mein Entwurf')
    cy.get('[aria-label="Schließen"]').click()
    cy.reload()
    cy.contains('Vom zweiten Gerät',{timeout:15000})
    cy.get('[aria-label="Abmelden"]').click()
    cy.contains('a','Anmelden')
  })
  it('Desktop · Pflanze, Foto, Bearbeitung, Archiv, Backup und Kontowechsel', () => {
    cy.viewport(1240, 850)
    register('Garten')
    cy.contains('button', '+ Pflanze').should('be.enabled').click()
    cy.get('#grow-name').type('Minze')
    cy.get('#plant-notes').type('Küchenfenster')
    save()
    cy.contains('button', 'Pflanze bearbeiten').click()
    cy.get('#grow-name').type(' Nord')
    cy.get('#grow-status').select('planned')
    save()
    cy.get('#plant-name').should('have.text', 'Minze Nord')
    cy.contains('button', '+ Eintrag').click()
    cy.get('#entry-text').type('Erstes Blatt')
    cy.get('#entry-kind').select('water')
    cy.get('#entry-photo').selectFile({
      contents: Cypress.Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
      fileName: 'blatt.png',
      mimeType: 'image/png',
    })
    cy.get('dialog img').should('be.visible')
    save()
    cy.reload()
    cy.contains('button', 'Foto anzeigen', { timeout: 20000 }).click()
    cy.get('.timeline img').should('have.prop', 'naturalWidth', 1)
    cy.contains('.timeline button', 'Bearbeiten').click()
    cy.get('#entry-text').type(' wächst')
    save()
    cy.contains('Erstes Blatt wächst')
    cy.get('input[aria-label="Journal durchsuchen"]').type('xyz')
    cy.contains('Keine passenden Einträge')
    cy.get('input[aria-label="Journal durchsuchen"]').clear()
    cy.get('select[aria-label="Status filtern"]').select('running')
    cy.contains('Keine passenden Pflanzen')
    cy.contains('Filter zurücksetzen').click()
    fits()
    cy.scrollTo('top')
    cy.screenshot('desktop-journal', { capture: 'fullPage' })
    cy.contains('.timeline button', 'Archivieren').click()
    cy.contains('Archivierte Einträge (1)').click()
    cy.contains('.timeline button', 'Wiederherstellen').click()
    cy.contains('Erstes Blatt wächst')
    cy.contains('button', 'Pflanze archivieren').click()
    cy.contains('button', 'Archiv (1)').click()
    cy.contains('button', 'Pflanze wiederherstellen').click()
    cy.get('#plant-name').should('have.text', 'Minze Nord')
    cy.contains('button', 'Datensicherung').click()
    cy.contains('Backup herunterladen').click()
    cy.contains('Download gestartet')
    const file = 'cypress/downloads/plantlog-' + new Date().toISOString().slice(0, 10) + '.json'
    cy.readFile(file).then((data) => {
      expect(data.grows).to.have.length(1)
      expect(data.entries[0].photo).to.match(/^data:image\/jpeg/)
      expect(JSON.stringify(data)).not.to.contain(email('Garten'))
    })
    cy.get('input[type=file]').selectFile(file)
    cy.contains('Import bestätigen').should('be.disabled')
    cy.get('[aria-label="Schließen"]').click()
    cy.get('[aria-label="Abmelden"]').click()
    cy.contains('a', 'Anmelden').click()
    register('Terrasse')
    cy.contains('Deine erste Pflanze')
    cy.contains('Minze Nord').should('not.exist')
    cy.contains('Datensicherung').click()
    cy.get('input[type=file]').selectFile(file)
    cy.contains('Import bestätigen').click()
    cy.contains('2 Datensätze importiert')
    cy.get('[aria-label="Schließen"]').click()
    cy.contains('Erstes Blatt wächst')
    cy.contains('Foto anzeigen').click()
    cy.get('.timeline img').should('have.prop', 'naturalWidth', 1)
    cy.get('[aria-label="Abmelden"]').click()
    cy.contains('a', 'Anmelden')
  })
  it('Smartphone · Entwurf, Suche, Chat, Abmeldung und erneuter Login', () => {
    cy.viewport(390, 844)
    register('Mobile')
    cy.contains('button', 'Pflanze anlegen').click()
    cy.get('#grow-name').type('Basilikum')
    cy.once('window:confirm', () => false)
    cy.get('[aria-label="Schließen"]').click()
    cy.get('#grow-name').should('have.value', 'Basilikum')
    cy.window().then((win) => win.dispatchEvent(new Event('offline')))
    cy.contains('Offline.')
    cy.contains('button', '+ Pflanze').should('be.disabled')
    cy.get('dialog button[type=submit]').should('be.disabled')
    cy.window().then((win) => win.dispatchEvent(new Event('online')))
    fits()
    save()
    cy.contains('button', '+ Eintrag').click()
    cy.get('#entry-text').type('Heute gegossen')
    save()
    cy.contains('Heute gegossen').should('be.visible')
    fits()
    cy.screenshot('mobil-journal', { capture: 'fullPage' })
    cy.contains('Zur Pflanzenliste').click()
    cy.get('[aria-label="Pflanzen durchsuchen"]').type('basi')
    cy.contains('button', 'Basilikum').click()
    cy.contains('button', 'Community').click()
    cy.get('#chat-message').type('Hallo vom Balkon')
    cy.contains('button', 'Senden').click()
    cy.get('#chat-message').should('have.value', '')
    cy.contains('article', 'Hallo vom Balkon').should('be.visible')
    fits()
    cy.get('[aria-label="Nachricht von Mobile löschen"]').click()
    cy.contains('Hallo vom Balkon').should('not.exist')
    cy.get('[aria-label="Abmelden"]').click()
    cy.contains('a', 'Anmelden').click()
    cy.get('#email').type(email('Mobile'))
    cy.get('#password').type(password, { log: false })
    cy.contains('button', 'Growboard öffnen').click()
    cy.contains('button', 'Basilikum', { timeout: 15000 }).click()
    cy.contains('Heute gegossen').should('be.visible')
    cy.viewport(320, 680)
    fits()
    cy.get('[aria-label="Abmelden"]').click()
    cy.contains('a', 'Anmelden')
  })
})
