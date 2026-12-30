# Plantlog

Privates Pflanzenjournal mit Vue 3, TypeScript, Pinia, Vue Router, Tailwind 4, date-fns, Firebase Auth und Firestore. [Live öffnen](https://growapp-sleeptimerwin.web.app) · [Bestandsaufnahme, Tests und Roadmap](./PROJEKTSTATUS.md) · [Administration](./FIREBASE_ADMIN.md)

## Lokal mit Testdaten arbeiten

Getestet mit Node 22.14, npm, Firebase CLI 15 und Java 21. Im ersten Terminal im Projektordner ausführen.

```sh
npm ci
npm run emulators
```

Im zweiten Terminal die Prüfungen nacheinander starten. Der Regeltest setzt die Firestore-Daten des lokalen Demo-Projekts zurück. Keine eigenen Daten in diesem Emulator hinterlegen. Cypress startet und beendet Vite selbst.

```sh
npm run check
npm run test:rules
npm run test:e2e
npm audit
```

Für manuelle Tests danach `npm run dev:emulator` starten und [Plantlog lokal](http://127.0.0.1:4173) öffnen. Nur erfundene Anmeldedaten verwenden. Auth läuft auf 9099, Firestore auf 8080, der Emulator-Hub auf 4400. Der Modus emulator verwendet das feste Projekt demo-plantlog und Sitzungsspeicherung für Auth.

## Bedienung

Über **+ Pflanze** Name, Startdatum, Phasendauer, Status und Notizen speichern. Auf dem Smartphone zum Öffnen des Journals die Pflanze antippen. Unter **+ Eintrag** eine Beobachtung, Bewässerung, Düngung oder Pflege mit Datum und Uhrzeit erfassen. Text oder Foto genügt. Die Liste durchsucht Namen und Pflanzennotizen. Das Journal filtert separat nach Text, Kategorie und Datum und lässt sich umgekehrt sortieren.

Archivierte Pflanzen behalten alle Einträge. Unter **Archiv** die Pflanze wiederherstellen. Einzelne archivierte Einträge sind über die Checkbox im jeweiligen Journal erreichbar. Der Webclient kann Pflanzen und Einträge nicht endgültig löschen. Beim Entfernen oder Ersetzen eines Fotos geht das alte Bild mit dem Speichern verloren.

**Datensicherung** exportiert ein unverschlüsseltes JSON-Backup der Pflanzen, Einträge und Fotos einschließlich Archiv. Privat aufbewahren. Chat, Kontodaten und interne Serverzeitstempel sind ausgenommen. Für den Import eine eigene Datei bis 64 MiB auswählen, Vorschau prüfen und bestätigen. Vorhandene IDs werden auch bei abweichenden Inhalten übersprungen. Der Import ergänzt fehlende Daten, ein früherer Bearbeitungsstand wird damit nicht zurückgespielt. Nach einer Unterbrechung kann dieselbe Datei erneut eingelesen werden.

## Konfiguration außerhalb der Emulatoren

`npm run dev` und der reguläre Build verwenden die Firebase-Webkonfiguration aus der lokalen .env mit VITE_FB_API_KEY, VITE_FB_AUTH_DOMAIN, VITE_FB_PROJECT_ID und VITE_FB_APP_ID. Diese Werte werden im Webclient sichtbar. Keine privaten Schlüssel, Passwörter oder Serverzugänge hinterlegen.
