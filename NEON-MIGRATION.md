# KassenSpiel – Neon-Migrationsvorschau (17.12.2026)

**Keine fertige Produktionsversion.** Die Haupt-Kassenanmeldung, Kontenverwaltung und persönliche Zustands-Synchronisation wurden auf serverseitiges PostgreSQL umgeschrieben. Weitere APIs (Firmenrechte, Restaurant, Kundenanzeige, öffentliche Bons, RoomScan, Werbung, Systemzentrale) sind in dieser Vorschau bewusst deaktiviert, damit nicht versehentlich Daten in zwei verschiedene Datenbanken geschrieben werden. Die alte Website bleibt unverändert. Kein kostenpflichtiger Tarif ist nötig.

## Datenimport (lokal durch den Projektinhaber)

Die 21 Zieltabelle(n), Fremdschlüssel und 16 zusätzlichen Indizes sind bereits im Neon-Projekt `wandering-base-04699854` vorbereitet. Kontodaten und Backups sind noch nicht importiert. Benötigt werden PostgreSQL-18-Clientwerkzeuge (`psql`, `pg_dump`) und die direkten Verbindungsdaten aus den jeweiligen Projekt-Dashboards; keine Passwörter an ChatGPT schicken. Bei Supabase ist bei fehlendem IPv6 der Session-Pooler möglich, nicht der Transaktions-Pooler. Ob die PostgreSQL-Verbindung während der Egress-Sperre funktioniert, ist nicht geprüft. Nur den eigentlichen KassenSpiel-Tabellensatz importieren, nicht die 7G2-Basar-Daten.

`bash migration/import-local.sh`

Das Skript prüft, dass die vorbereiteten Zieltabelle(n) leer sind, führt einen Datenexport und einen transaktionalen Import durch und vergleicht Zeilenzahlen. Bei Fehlern nicht veröffentlichen. Die Originaldaten werden nicht verändert. Storage-Dateien (Bilder, Werbung) und weitere Edge Functions sind nicht Bestandteil des Imports. Quell- und Zielverbindungsdaten bleiben lokal.

## Lokaler Vorschautest

1. `npm install` (aktualisiert die vorhandene Lockdatei für `pg` und Typen; im Arbeitscontainer war npm-Netzzugriff nicht möglich).
2. `.env.local` mit dem **Neon** `DATABASE_URL` (pooler für Anwendung) und einem neuen, zufälligen `APP_SECRET` von mindestens 32 Zeichen anlegen. Niemals mit `NEXT_PUBLIC_` prefixen oder ins Git-Repository hochladen.
3. `npm run dev`. Mit einem vorhandenen, importierten Konto testen. Kein Standard-Admin wird neu angelegt. Passworthashes mit 120.000 (alte Edge Function) oder 160.000 PBKDF2-Runden werden unterstützt. Alte Sitzungstokens sind wegen neuem Signaturschlüssel ungültig. Bei einem alten schwachen Admin-Passwort vor Produktionsfreigabe ein starkes Passwort setzen.
4. `npm run build`. Erst nach vollständigem Umbau der restlichen APIs, Verifikation aller Funktionen und erfolgreichem Test eine Vercel-Preview, anschließend Produktionsfreigabe.

## Änderungen

- Kein öffentliches Legacy-Import-Endpoint und kein automatisches Wiederherstellen eines Default-Adminpassworts.
- Parametrisierte serverseitige SQL-Abfragen; keine Datenbankzugangsdaten im Client.
- Begrenzung der Loginversuche; zustandsabhängige Synchronisation mit 15 Sekunden statt 3 Sekunden, keine Abfrage in versteckten Tabs.
- Nicht migrierte API-Endpunkte liefern einen eindeutigen Vorschaufehler.

Die TypeScript-Syntax ist separat geprüft; ein vollständiger npm-Build und Live-Login konnten wegen fehlender Abhängigkeiten und nicht importierter Daten nicht getestet werden. Die vollständige Migration ist offen.

## Vorschau 2 – zusätzliche Änderungen

- Firmenverwaltung, Live-Kundenanzeige und öffentliche digitale Bons sind jetzt über eigene serverseitige Neon-API-Routen angebunden. Firmenrechte und Bon-Änderungen werden serverseitig kontrolliert.
- Kundenanzeige: Abfragen alle 3 Sekunden, keine Hintergrundabfragen in versteckten Tabs, nur bei geänderten Nutzdaten schreiben; unveränderte Anzeige liefert nur Metadaten.
- PostgreSQL-Import wurde auf einen lokalen Python-Wrapper umgestellt, der die Projekt-Hosts prüft und keine Passwörter in Befehlsargumenten ausgibt. Auf dem eigenen Computer `bash migration/import-local.sh` ausführen; Python 3 und PostgreSQL 18 Clientwerkzeuge erforderlich.
- Login-Limit-Tabelle ist bereits in Neon vorhanden; Trigger werden erst nach dem Import angelegt, damit historische Zustände nicht durch Trigger während des Imports verändert werden.
- Die vorhandenen Konten, Produkte und Backups sind weiterhin **nicht importiert**. Restaurant, RoomScan, Werbung/Storage und Systemzentrale sind weiterhin absichtlich deaktiviert. Kein Produktionsdeployment. TypeScript-Transpilierung und sechs lokale Smoke-Checks mit simulierter Datenbank erfolgreich; kein vollständiger Build oder echter Anmeldetest. `npm install` erforderlich (Lockdatei muss für pg aktualisiert werden).
