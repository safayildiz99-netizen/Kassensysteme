# vinext-starter

A clean full-stack starter running on
[vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and
Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Linux with `flock`, `curl`, and GNU `timeout`

## Sites Lifecycle

The Sites lifecycle CLI runs the locked dependency install before returning this checkout. Edit the source under `app/`, then checkpoint when a coherent milestone is ready to inspect or share. The remote Sites builder runs `npm run build` against the pushed commit. Do not repeat install or build as a normal pre-checkpoint step.

This starter does not use `wrangler.jsonc`.

`install:ci` is intentionally a single, non-retrying `npm ci`. It refuses a concurrent install for the same project, consumes a matching image-seeded npm cache with `--prefer-offline` while retaining registry fallback for a missing cache object, otherwise downloads and verifies the complete vinext tarball recorded in `package-lock.json`, limits npm to one socket, and terminates a stalled install. `build` applies a short timeout. These helpers target Linux and use GNU `timeout`; they are not native macOS scripts.

Scripts that need writable project-scoped home, npm, XDG, and temporary paths use `scripts/sites-env.sh`. The `dev` and `start` scripts honor the caller's runtime environment and keep Wrangler logs inside the checkout. The generated `.sites-runtime/` directory is disposable and ignored by Git.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

OpenAI workspace sites can read the current user's email from
`oai-authenticated-user-email`.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- Use `chatGPTSignInPath(returnTo)` and `chatGPTSignOutPath(returnTo)` for
  browser links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

## Diagnostic Commands

- `npm run install:ci`: perform the one bounded lockfile install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: start the built Vinext application
- `npm test`: build and verify the rendered development-preview metadata
- `npm run db:generate`: generate Drizzle migrations after schema changes

Use build commands for targeted diagnosis after a remote failure, not as part of the normal checkpoint path.

The timeout defaults can be overridden for a controlled canary with `SITES_INSTALL_TIMEOUT`, `SITES_INSTALL_KILL_AFTER`, `SITES_BUILD_TIMEOUT`, and `SITES_BUILD_KILL_AFTER`. A timeout fails the command; the helpers never retry an unchanged install or build.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)


## V16 Event-Scanner
Neu hinzugefügt wurde ausschließlich ein separater Bereich „Event-Scanner“ für QR-Code, Aztec, Data Matrix, PDF417, Code 128/39 sowie Boarding-Pässe.
Der vorhandene Produkt-Barcode-Scanner wurde bytegenau geprüft und NICHT verändert.

Hinweis Login:
Das Supabase-Projekt „Kassensystem“ war pausiert und wurde wieder gestartet.


## Event-Scanner Update
- Event-Scanner bevorzugt jetzt den nativen Frame-für-Frame BarcodeDetector für deutlich schnellere Scans.
- Fallback über ZXing bleibt für Geräte ohne nativen Detector.
- Unterstützt zusätzlich normale Barcodes: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, ITF, Codabar.
- QR, Aztec, Data Matrix und PDF417 bleiben enthalten.
- Event-/Boarding-Pass-Scans werden im angemeldeten Konto gespeichert und über den vorhandenen Account-Sync auf andere Geräte übertragen.
- Der bestehende Produkt-Barcode-Scanner wurde nicht verändert.


## V17 Eventkasse
- Event ist jetzt ein eigener Laden in der Geschäftsauswahl.
- Zwei klare Schritte: Tickets zuerst speichern, später beim Einlass einlösen.
- Name der Person kann vor dem Speichern eingetragen und später geändert werden.
- QR, Boarding Pass, PDF417, Aztec, Data Matrix und normale Barcodes werden unterstützt.
- Lautes eigenes Scan-Geräusch + Vibration für Speichern, Einlösen, Warnung und Fehler.
- Bereits eingelöste Tickets werden gesperrt. Eine erneute Einlösung ist nur nach ausdrücklicher Bestätigung möglich.
- Einzelne Tickets können direkt gelöscht werden oder auf Handy/iPad durch Wischen nach links.
- Event-Tickets bleiben im Konto gespeichert und werden über den bestehenden Kontosync zwischen Geräten übertragen.
- Der vorhandene Produkt-Barcode-Scanner wurde nicht verändert.


## V17 Build-Fix
Vercel-TypeScript-Fehler `Cannot find name 'managedUsers'` behoben.
Die Eventkasse verwendet jetzt dieselbe vorhandene Kontenliste `visibleManagedUsers`
wie die normale Kontoverwaltung. Scannerlogik wurde dabei nicht geändert.


## Aktuelle Version – Firmenrechte + Firmen-Sync + AirPlay-Kundenmodus
- Login nutzt die aktive Supabase-Synchronisierung.
- Öffentliche Firmenregistrierung entfernt; Firmen werden vom Groß-Admin erstellt.
- Groß-Admin kann pro Firma erlaubte Kassen/Läden festlegen.
- Firmen-Admin und Mitarbeiter derselben Firma teilen Produkte und Kassendaten über die serverseitige Firmensynchronisierung.
- Kundenmodus läuft im selben Fenster und eignet sich für AirPlay/Bildschirmspiegelung.
- Kundenmodus zeigt Artikel, Gesamtbetrag, Zahlungsart, gegebenes Geld und Rückgeld.
- Der vorhandene Produkt-Barcode-Scanner wurde nicht verändert.


## Live-Kundenansicht auf zweitem Gerät
- Zwei Geräte können sich mit demselben Kassenspiel-Konto anmelden.
- Gerät 1 bleibt die Kasse und sendet Warenkorb/Zahlungsstatus automatisch.
- Gerät 2 öffnet direkt nach dem Login „Kundenansicht auf diesem Gerät“.
- Die Kundenansicht empfängt Artikel, Gesamtbetrag, Zahlungsart, gegebenes Geld und Rückgeld live über Supabase.
- Das Kunden-Gerät sendet keine Kassendaten zurück und überschreibt den Warenkorb nicht.
- Der normale Produkt-Barcode-Scanner wurde nicht verändert.


## Live-Kundenansicht – Heartbeat Fix
- Kassen-Gerät sendet den Kundenbildschirm jetzt als dauerhaften Live-Heartbeat.
- Änderungen werden sofort übertragen; unveränderte Daten werden mindestens alle 1,5 Sekunden bestätigt.
- Kunden-Gerät fragt ungefähr alle 350 ms ab.
- Die Anzeige zeigt erst „LIVE“, sobald tatsächlich Kassendaten empfangen wurden.
- Live-Anzeige ist serverseitig auf Firmenebene gruppiert; Konten derselben Firma können dieselbe Kundenanzeige sehen.
- Der normale Produkt-Barcode-Scanner wurde nicht verändert.


## Live-Kundenansicht – Payload Fix
- Große Base64-Logos werden nicht mehr in jedem Live-Heartbeat übertragen.
- Dadurch bleibt der Live-Payload klein genug für Supabase und HTTP 413 wird vermieden.
- Das eigentliche Logo in der Kasse bleibt unverändert.
- Artikel, Gesamtbetrag, Zahlungsart, gegebenes Geld und Rückgeld werden weiterhin live übertragen.
- Produkt-Barcode-Scanner unverändert.


## Kundenanzeige – 50/50 Werbung
- Kundenansicht ist jetzt dauerhaft in zwei gleich große Hälften geteilt.
- Links: Einkauf, Artikel, Gesamtbetrag, Bar/Karte, gegebenes Geld und Rückgeld.
- Rechts: automatisch wechselnde Werbung.
- Produktwerbung wird automatisch aus den Produkten des aktiven Ladens erzeugt.
- Produkte mit Bild werden bevorzugt angezeigt; Name und Preis erscheinen groß.
- In den Einstellungen können zusätzlich YouTube- oder direkte MP4/WebM-URLs hinterlegt werden.
- Videos und Produktwerbung wechseln automatisch.
- Der normale Produkt-Barcode-Scanner wurde nicht verändert.


## Personalisierte Werbung pro Konto
- Werbeeinstellungen sind jetzt an das einzelne Benutzerkonto gebunden.
- Firmen-Admin, Mitarbeiter und andere Konten können unterschiedliche Werbemedien verwenden.
- Gemeinsame Firmenprodukte/Kassendaten bleiben weiterhin gemeinsam.
- In den Einstellungen gibt es „Persönliche Kundenwerbung“.
- Eigene Bilder und Videos können direkt hochgeladen werden.
- Unterstützt: PNG, JPG, WebP, GIF, MP4, WebM und MOV bis 50 MB pro Datei.
- Bis zu 30 eigene Werbemedien pro Konto.
- Der Schalter „Eigene Verkaufsprodukte automatisch bewerben“ entscheidet pro Konto, ob Produkte aus dem Sortiment automatisch in der rechten Werbehälfte erscheinen.
- Hochgeladene Werbemedien werden in Supabase Storage gespeichert; im Konto werden nur kleine URLs/Metadaten gespeichert.
- Werbemedien können einzeln wieder gelöscht werden.
- Kundenanzeige bleibt 50/50: links Einkauf/Zahlung, rechts persönliche Werbung.
- Produkt-Barcode-Scanner wurde nicht verändert.


## Werbeprodukt-Zuordnung – Store Scope Fix
- Automatische Produktwerbung wird strikt auf den aktuell geöffneten Laden begrenzt.
- Bei eigenen Läden werden ausschließlich eigene Produkte dieses Ladens beworben.
- Solange noch kein Laden aus der Live-Kasse übertragen wurde, erscheint keine fremde Standardproduktwerbung.
- Persönliche Bilder/Videos pro Konto bleiben unverändert.
- Produkt-Barcode-Scanner unverändert.


## Update – Laden-Regeln, Bon QR, Produktbarcodes & Restaurant
- Admin kann pro Firma und Laden Kartenzahlung separat erlauben oder deaktivieren.
- Admin kann pro Laden steuern, ob Code-128-Barcode und/oder QR-Code auf dem Bon erscheinen.
- Bon zeigt Barcode und QR-Code visuell an.
- Neuer separater „Bon scannen“-Scanner erkennt QR-Code und Code 128 und öffnet den passenden digitalen Bon.
- Der bestehende Produkt-Barcode-Scanner wurde nicht verändert.
- Jeder manuell neu erstellte Artikel erhält automatisch einen gültigen, eindeutigen EAN-13-Barcode.
- Der erzeugte Produktbarcode wird bereits im Artikel-Dialog als Grafik angezeigt.
- Ein gescannter echter Produktbarcode kann weiterhin übernommen werden.
- Neuer Laden-Typ „Restaurant“ / Gastro ist verfügbar und kann wie andere Läden von Firmen freigegeben werden.


## Update – Restaurant Ultra + Rechte-Fix
- Firmenrechte: eigene, selbst erstellte Läden bleiben beim Bearbeiten der Rechte sichtbar und werden nicht mehr versehentlich entfernt.
- Restaurant wird bestehenden Firmen nicht automatisch freigeschaltet. Es erscheint nur, wenn der Groß-Admin es ausdrücklich erlaubt.
- Der Restaurant-Endpunkt prüft die Freigabe zusätzlich serverseitig.
- Weihnachtsbazar 7G2 ist serverseitig wieder ausschließlich für „Weihnachtsbazar 7G2“ freigegeben.
- Restaurant hat einen eigenen Live-Tischplan.
- Manuelle Raumplanung: Raumgröße ändern, Tische, Küche, Theke und Eingang hinzufügen, frei verschieben und skalieren.
- Tische: Nummer/Name, rund oder rechteckig, Essen & Getränke / nur Getränke / nur Essen.
- Raumscan-Assistent (Beta): Kamera + mehrere Scanpunkte + Geräteausrichtung; daraus wird ein bearbeitbarer Raumplan-Vorschlag erzeugt.
- Live-Tischbestellungen über Supabase zwischen mehreren Konten/Geräten.
- Neue Bestellungen zeigen am betroffenen Tisch ein rotes „1“-Badge.
- Öffnet ein Mitarbeiter den Tisch, wird die Bestellung für diesen Mitarbeiter als gesehen markiert; für andere Mitarbeiter bleibt deren eigener Ungelesen-Status bestehen.
- Bestellstatus: Neu → In Arbeit → Fertig; zusätzlich Storno.
- Menüartikel können direkt im Restaurant angelegt werden.
- Tischabrechnung Bar/Karte; Kartenzahlung respektiert die pro-Laden-Adminregel.
- Bei Barzahlung werden Gegeben/Rückgeld berechnet.
- Bezahlte Restaurant-Tische erzeugen einen normalen Kassenbon und fließen in Umsatz/Vorgänge ein.
- Der bestehende Produkt-Barcode-Scanner wurde nicht verändert.


## Update – eigener Werbe-Manager
- Neuer direkter Menüpunkt „📺 Werbung“ in normaler Kasse, Event und Restaurant.
- „🎬 Werbung verwalten“ auch direkt in der Ladenauswahl.
- Bilder und Videos können als Dateien hochgeladen werden.
- Zusätzlich können YouTube-Links sowie direkte MP4/WebM/MOV-Links gespeichert werden.
- Jede Werbung kann „Alle meine Läden“ oder genau einem bestimmten Laden zugeordnet werden.
- Reihenfolge der Werbemedien kann mit ↑ / ↓ geändert werden.
- Werbemedien können einzeln gelöscht werden.
- Automatische Produktwerbung kann separat ein-/ausgeschaltet werden.
- Maximal 30 persönliche Werbemedien pro Konto.
- Die Werbung bleibt pro Konto getrennt.
- Der normale Produkt-Barcode-Scanner wurde nicht verändert.


## Update – Echter Apple RoomPlan / LiDAR Raumscan
- Restaurant bietet jetzt „Echter Raumscan · LiDAR“ als primären Scanmodus.
- Die Web-Kasse erzeugt ein einmaliges, 15 Minuten gültiges Pairing.
- Der QR öffnet eine eigene HTTPS-Pairing-Seite und danach die native KassenSpiel RoomScan-App.
- Der native Companion liegt unter `ios/RoomScanCompanion/`.
- RoomScan verwendet Apples `RoomCaptureView` / RoomPlan auf kompatiblen LiDAR-iPhones und -iPads.
- Übertragen werden gemessene Wände, Türen, Fenster, Öffnungen und erkannte Raumobjekte.
- Erkannte Tische werden mit echten relativen Positionen, Abmessungen, Rotation und RoomPlan-Confidence auf den Restaurantplan gesetzt.
- Eine erkannte Kitchen-Section bzw. Küchen-Geräte erzeugen automatisch den Küchenbereich.
- Eine geeignete Storage-Erkennung kann als Theke vorgeschlagen werden.
- Die größte erkannte Tür/Öffnung wird als Eingang vorgeschlagen.
- Der fertige Scan wird automatisch über Supabase in den Restaurant-Raumplan übernommen.
- Danach bleibt alles im Kassenspiel manuell verschiebbar/korrigierbar.
- Der alte Browser-Scan bleibt nur noch als Fallback ohne LiDAR.
- Der bestehende Produkt-Barcode-Scanner wurde nicht verändert.

### Native RoomScan
`ios/RoomScanCompanion` enthält SwiftUI + RoomPlan Quellcode, URL-Scheme und XcodeGen-Projektdefinition.
Für einen echten Scan muss der Companion einmal über Xcode/TestFlight auf einem unterstützten LiDAR-Gerät installiert werden.


## Update – Kunden-QR-Code pro Kassenbon
- In „Alle Käufe und Bons“ hat jeder Bon jetzt den neuen Button „▦ Kunden-QR-Code“.
- Beim Klick wird ein sicherer, zufälliger öffentlicher Bon-Link erzeugt.
- Der Kunde scannt den QR-Code mit seiner normalen Handykamera.
- Der Kunde benötigt kein Kassenspiel-Konto und keinen Login.
- Die öffentliche Seite zeigt ausschließlich den einen freigegebenen Bon:
  - Ladenname
  - Bonnummer und Datum
  - Artikel, Menge, Einzelpreis und Zeilensumme
  - Gesamtbetrag und enthaltene MwSt.
  - Zahlungsart
  - bei Barzahlung: gegebenes Geld und Rückgeld
  - Rückgabe-/Originalbon-Informationen
- Auf der Kundenseite kann der Bon gedruckt bzw. als PDF gespeichert werden.
- Die öffentlichen Bon-Daten liegen getrennt in `ks_v16_receipt_shares`.
- Zugriff erfolgt nur über einen zufälligen 256-Bit-Token; andere Bons sind darüber nicht auflistbar.
- Produktbilder/Base64 werden nicht in den Kundenbon übertragen, damit die QR-Funktion klein und schnell bleibt.
- Der bestehende Produkt-Barcode-Scanner wurde nicht verändert.


## Update – Restaurant Save Fix + Werbe-Audio / Szenensteuerung

### Restaurant-Fehler behoben
- Der 500-Fehler beim Speichern des Restaurant-Raumplans kam aus `kassenspiel-restaurant-sync`.
- Ursache: Die Tabelle `ks_v16_restaurant_layouts` besitzt die JSON-Spalte `layout`, die Edge Function schrieb fälschlich nach `payload`.
- Edge Function auf Version 5 aktualisiert: Lesen und Speichern verwenden jetzt `layout`.
- Ein echter Insert/Upsert/Delete-Test gegen die Restaurant-Layout-Tabelle wurde erfolgreich ausgeführt; es blieb kein Testdatensatz zurück.

### Werbung: Dateien statt nur YouTube
- Bilder und Videos können weiterhin direkt vom Gerät / aus der Galerie hochgeladen werden.
- Unterstützt: PNG, JPG, WebP, GIF, MP4, WebM und MOV bis 50 MB.
- YouTube- und direkte Video-Links bleiben optional.

### Vorschau + Lautstärke
- Hochgeladene Videos haben im Werbe-Manager eine echte Vorschau mit Player-Steuerung und Ton.
- YouTube-Videos werden ebenfalls als echter Player in der Vorschau gezeigt.
- Video-Lautstärke pro Werbevideo: 0–100 %.

### Dauer jeder Szene
- Bilder: frei einstellbare Dauer von 2–120 Sekunden.
- Videos:
  - „Wenn Video fertig ist“ → erst danach nächste Szene.
  - „Nach fester Zeit“ → nach frei wählbaren 2–120 Sekunden nächste Szene.
- Produktwerbung läuft standardmäßig 8 Sekunden.

### Video-Ton über andere Szenen weiterlaufen lassen
- Für Videos gibt es „Ton läuft bei den nächsten Bildern weiter“.
- Der Video-/YouTube-Player bleibt dabei im Hintergrund aktiv.
- Bilder und andere Szenen wechseln weiter.
- Wenn dieselbe Videoszene wieder erscheint, wird derselbe weiterlaufende Player wieder sichtbar.
- Pro Konto ist nur ein solcher dauerhafter Video-Ton gleichzeitig aktiv, damit nicht mehrere Videos übereinander spielen.

### Hintergrundmusik
- Separate Hintergrundmusik kann hochgeladen werden: MP3, M4A, AAC, WAV oder OGG bis 50 MB.
- Musik läuft unabhängig vom Szenenwechsel weiter und wird geloopt.
- Eigene Lautstärke 0–100 %.
- Musik kann für alle Läden oder nur einen bestimmten Laden gelten.
- Alternativ kann der Ton eines vorhandenen Werbevideos / YouTube-Videos als Hintergrundton benutzt werden.
- Hintergrundmusik kann ein-/ausgeschaltet oder entfernt werden.

### Kundenanzeige
- Sichtbarer Ton-Schalter auf der Werbehälfte.
- Browser-/Safari-Autoplay-Regeln werden berücksichtigt: nach Nutzeraktivierung kann Ton dauerhaft weiterlaufen.
- Der bestehende 50/50-Aufbau bleibt erhalten.
- Kunden-QR für digitale Kassenbons bleibt erhalten.

### Unverändert
- Der normale Produkt-Barcode-Scanner wurde nicht verändert.
- Produktdaten, Kassenlogik, Event-Scanner, Bon-QR, RoomPlan und bisherige Rechte bleiben erhalten.

## Restaurant Ultra – Komplett-Update
- Tischwechsel und Tische zusammenlegen
- Tischübernahme / Kellner-Zuordnung
- Tischdauer und Reservierungsanzeige im Raumplan
- Vor Ort / Take-away / Lieferung
- Personenzahl, Gänge, Personenzuordnung, Extras und Sonderwünsche
- Küchenstatus pro einzelner Position
- Küchenmonitor mit Wartezeit-Warnung und Küchenbon
- Take-away-Abholmonitor
- Produkte ausverkauft/verfügbar schalten
- Restaurantbestand reduzieren; Storno stellt Bestand wieder her
- Zutaten, Allergene und Einkaufskosten bei Restaurantartikeln
- Rechnung komplett / nach Artikeln / nach Person / freiem Betrag teilen
- mehrere Teilzahlungen, Restbetrag, Trinkgeld und Trinkgeld je Mitarbeiter
- Reservierungen mit Name, Zeit, Personen, Telefon, Notiz und Tisch
- Schichten, Start-/Abschlussbestand, Geldeinlage/-entnahme, Kassenbuch
- Geräteübersicht, Gerätenamen, Sperren/Entsperren, Systemstatus
- Manager-PIN für Storno (nur Hash serverseitig)
- Aktivitätsprotokoll
- JSON-Backup-Export
- Konfliktschutz bei Raumplan/Bestellstatus
- Offline-Warteschlange und spätere Synchronisierung
- Überlastungsgrenze / automatische Bestellpause
- Restaurant-Speicherfehler behoben (`layout` statt `payload`)
- bestehender Produkt-Barcode-Scanner unverändert
- Kunden-QR, digitaler Bon, RoomPlan und Werbe-/Audio-System bleiben enthalten


## Kassenspiel 1.0 – Stabilisierung & Systemzentrale

### Systemzentrale
- Neuer Button „🛠 System“ in Ladenauswahl, normaler Kasse, Event und Restaurant.
- Übersicht für Tagesumsatz, heutige Bons/Rückgaben, Restaurant-Umsatz, Trinkgeld, offene Bestellungen, Top-Artikel und Warnungen.
- Versionsanzeige: **Kassenspiel 1.0.0**.
- Live-Status für Browser/Internet, Supabase-Dienste, Kundenanzeige, Werbung, digitale Bon-QRs und RoomScan.

### Einrichtungsassistent
- Firmen-Admins/Groß-Admins werden beim ersten Start durch sechs Schritte geführt.
- Ladenname, Standardladen, Zahlungs-/Bonregeln, Druckerrollen, Restaurant und Abschluss.
- Der Abschluss erzeugt zusätzlich ein manuelles Sicherungs-Backup.

### Backups & Wiederherstellung
- Serverseitige Backups in Supabase.
- Täglicher automatischer Supabase-Cron-Job – funktioniert auch wenn kein Browser geöffnet ist.
- Automatische Backups werden auf die letzten 14 Versionen pro Firma begrenzt.
- Manuelle Backups und JSON-Export.
- Wiederherstellung nur für Firmen-/Groß-Admins.
- Vor einer Wiederherstellung wird automatisch eine zusätzliche Sicherheitssicherung erzeugt.

### Offline / Notfall
- Deutliche Offline-Warnleiste.
- Restaurant nutzt die bestehende Offline-Warteschlange und synchronisiert queuebare Aktionen nach Wiederverbindung.
- Testmodus wird ebenfalls dauerhaft sichtbar angezeigt.

### Testmodus
- Normale Verkäufe, Rückgaben und Restaurant-Testbestellungen können simuliert werden.
- Im Testmodus werden keine echten Umsätze, Bons oder Lagerabgänge gespeichert.
- Restaurant-Testbestellungen/-zahlungen bleiben lokal und können keine echten Restaurantbestellungen verändern.

### Papierkorb
- Eigene Produkte und Restaurant-Raumelemente können in den Papierkorb verschoben werden.
- Wiederherstellung aus der Systemzentrale.
- Papierkorb-Einträge erhalten eine 30-Tage-Ablauffrist.
- Endgültiges Löschen nur für Admins.

### Benachrichtigungszentrale
- Warnungen für Offline, Testmodus, neue Restaurantbestellungen, niedrigen Bestand, bevorstehende Reservierungen und fehlende Backups.
- Serverseitige, firmengetrennte Benachrichtigungstabelle und gelesen/ungelesen-Status.

### Drucker
- Logische Zuordnung für Kundenbon, Küche und Bar.
- Browser-Druck-Test direkt aus dem Einrichtungsassistenten.
- Da Browser keine universelle direkte ESC/POS-/Netzwerkdrucker-Steuerung erlauben, läuft der tatsächliche Ausdruck über den Betriebssystem-/Browser-Druckdialog.

### Sicherheit
- Neue Ops-/Backup-/Papierkorb-/Benachrichtigungstabellen: RLS aktiv, Browserrollen haben keinen direkten Zugriff.
- Zugriff ausschließlich über die authentifizierte Edge Function `kassenspiel-ops-sync`.
- Bestehende Firmen-/Restaurantrechte bleiben erhalten.

### Integrität
- Normaler Produkt-Barcode-Scanner wurde nicht verändert.
- Kunden-QR für digitale Bons bleibt erhalten.
- Restaurant Ultra, RoomPlan/LiDAR und Werbung/Audio bleiben enthalten.
