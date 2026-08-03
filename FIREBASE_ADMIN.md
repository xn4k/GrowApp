# Firebase-Administration

Die App erkennt Administratoren über ein geschütztes Firestore-Dokument. Der Client kann
diese Rolle weder anlegen noch verändern.

## Ersten Administrator anlegen

1. In der Firebase Console das Projekt `sleeptimerwin` öffnen.
2. Unter **Firestore Database** die Collection `admins` anlegen.
3. Als Dokument-ID die Firebase-Auth-UID des Administrators verwenden.
4. Das boolesche Feld `enabled` mit dem Wert `true` hinzufügen.
5. Danach aus Plantlog aus- und wieder einloggen.

Die UID steht in der Firebase Console unter **Authentication → Users**.

## Rules und Indexe veröffentlichen

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Die Regeln erlauben Administratoren, Nachrichten aus `globalMessages` zu löschen.
Normale Mitglieder dürfen nur ihre eigenen Nachrichten löschen. Niemand kann sich über
den Browser selbst zum Administrator machen.
