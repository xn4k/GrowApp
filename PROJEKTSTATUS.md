# Plantlog · Lokale Prüfung nach 0.10.0

## Befund und Prioritäten

| Priorität | Befund | Nutzen und Aufwand | Umsetzung |
|---|---|---|---|
| P0 | Git enthielt creds.txt | Hoher Schutz, geringer Aufwand | Aus dem Index entfernt, lokal erhalten, Git- und Vite-Ausschlüsse ergänzt. Historie unverändert. Betroffene Zugangsdaten vor weiterer Verwendung wechseln. |
| P0 | Notizen mutierten den Store vor Bestätigung, Löschung endgültig, veraltete Abrufe nach Kontowechsel möglich | Hoch, mittel | Getrennte Entwürfe, Warnungen beim Verlassen, Archiv, sitzungsgebundene Listener und Versionsvergleich in Firestore-Transaktionen |
| P0 | Frei angegebener Chatname, keine Sendepause und keine Regeltests | Hoch, mittel | Profil und Nachricht atomar prüfen, drei Sekunden pro Konto, Abfragegrenze 50, sechs Emulator-Testgruppen |
| P1 | Ein Notizfeld pro Grow, keine Sicherung | Hoch, größer | Pflanzen vollständig bearbeiten, datierte Einträge, Suche, Archiv, Bilder und validierte JSON-Sicherung |
| P1 | Lange Mobilseite und ständig aktiver Chat | Hoch, mittel | Liste und Detail mobil getrennt, Chat bei Bedarf, native Dialoge, sichtbarer Fokus, Kontraste, Lade- und Fehlerzustände |
| P2 | Ungenutzte parallele Views und Startercode, veraltete Abhängigkeiten | Mittel, gering | Alte App-, Home- und Login-Varianten und Starterkomponenten entfernt. Vite, Vue, Vitest und Lockfile aktualisiert. gRPC für Firestore über npm-Override aktualisiert. |

## Architektur und Grenzen

main.ts initialisiert Pinia und Router. AppExperience kapselt die Navigation. Die geschützte PlannerView kombiniert PlantDetail, JournalEditor und JournalBackup. Auth, Journal und Chat haben separate Stores. Die Datenprüfung liegt in src/utils. Fehlerhafte Dokumente werden gezählt, bleiben unverändert und können die Sicherung blockieren.

Unter users/{uid} stehen das private Profil und die Sammlungen grows, entries und photos. Vorhandene Pflanzen ohne notes oder archived bleiben lesbar. Einträge referenzieren growId und verwenden lokale Kalenderzeit auf Minutenbasis. Pro Eintrag ist ein Foto unter derselben ID möglich. Der Browser verkleinert es auf höchstens 1280 Pixel und 280000 Zeichen als JPEG-Daten-URL. Die Regeln prüfen Format und Länge, der Browser die Dekodierung. Kein Firebase Storage eingebunden. Die Übersicht lädt die Fotos erst auf Abruf.

Die Sicherung liest vom Server und prüft Versionen erneut. Der Import validiert die Datei und neue Fotos vor dem Schreiben. Er verarbeitet bis zu 100 Pflanzen oder fünf Einträge je Transaktion. Bereits abgeschlossene Gruppen bleiben bei Abbruch bestehen. Die Dateigrenze von 64 MiB gilt auch für den Export.

communityMessages ist für Passwort- und Google-Konten vorgesehen. Namen sind nicht eindeutig. Moderatoren dürfen fremde Nachrichten löschen, keine fremden Journale lesen. globalMessages bleibt wegen möglicher früherer E-Mail-Anzeigenamen für Clients gesperrt. Kein Altbestand wurde abgerufen oder migriert.

## Verifikation

- npm run check erfolgreich. Typecheck, Oxlint und ESLint bestanden, 37 Unit-Tests grün. Produktionsbuild erfolgreich mit Größenwarnung für Firestore (525,66 kB, gzip 152,70 kB).
- Sechs Gruppen Firestore-Regeltests bestanden. Eigentümer, fremde Konten, Gäste, Administratoren, Datentypen, Zeitstempel, Fotokonsistenz, Chat und Moderation.
- Vier Cypress-Tests in Electron bestanden. Einstieg, konkurrierende Bearbeitung, Foto nach Neuladen, Archiv, Sicherung und Import, Kontowechsel, Offline-Ereignis, Chat und erneute Anmeldung. Desktop und simulierte Mobilbreiten 390 und 320 Pixel. Kein physisches Smartphone, kein echter Google-Login und kein Langzeit-Netzausfall getestet.
- Cypress-Typecheck, npm audit mit null gemeldeten Schwachstellen und git diff --check bestanden. Lokale Dateinamen und typische Schlüsselmuster geprüft, keine vollständige Prüfung sämtlicher historischen Inhalte.
- Nach Freigabe auf growapp-sleeptimerwin veröffentlicht, einschließlich Firestore-Regeln und Indexen. Startseite, Login, Planner, Manifest und zwei JavaScript-Dateien lieferten HTTP 200 und entsprachen dem lokalen Build. Keine produktiven Nutzerdaten gelesen oder verändert.

## Weiteres Vorgehen

1. Zugangsdaten wechseln, historische Kopien bewerten und über die Übernahme alter Chatnachrichten entscheiden.
2. Große Journale seitenweise laden und Sicherungen aufteilen. Die Ansicht zeigt Einträge portionsweise, der Listener liest noch den gesamten Textbestand.
3. Meldungen, Moderationsprotokoll und serverseitigen Missbrauchsschutz ergänzen. Die Sendepause gilt pro Konto.
4. Das Manifest ist vorhanden. Vor dauerhaftem Offlinebetrieb Gerätefreigabe, Löschung lokaler Daten, Synchronisationskonflikte und echte Mobilgeräte testen. Aktuell bleiben private Daten im geöffneten Tab, Schreibvorgänge benötigen Netz. Siehe [Firebase zum Offline-Cache](https://firebase.google.com/docs/firestore/manage-data/enable-offline), [Transaktionen](https://firebase.google.com/docs/firestore/manage-data/transactions) und [Regeltests](https://firebase.google.com/docs/firestore/security/test-rules-emulator).
