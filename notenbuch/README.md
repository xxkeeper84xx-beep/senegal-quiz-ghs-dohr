# 📒 Notenbuch – Noten per Sprache

Eine schlanke Notenverwaltung für Lehrkräfte im Stil klassischer Lehrer-Apps, mit **Spracheingabe**:
Noten, Fehlzeiten und Bemerkungen einfach einsprechen, z. B. zwischen zwei Stunden oder im Auto.

## Funktionen
- Klassen, Schüler, Noten (1–6 mit +/−, „2-3“, „2,5“), gewichtete Kategorien (Standard: schriftlich 50 % / mündlich 50 %)
- Schnitt pro Kategorie und gesamt, Klassenschnitt, Sortierung nach Schnitt
- Anwesenheit (fehlt / verspätet / entschuldigt) mit Tagesansicht
- Bemerkungen (z. B. „Hausaufgaben vergessen“)
- **Diktat**: `Mündlich: Max zwei plus, Lisa Schmidt eins minus, Ben fehlt entschuldigt`
  - erkennt Namen auch bei abweichender Schreibweise (Meier/Mayer/Maier, Schmidt/Schmitt)
  - bei doppelten Vornamen wird nachgefragt
  - Vorschau vor dem Speichern, nichts landet ungeprüft im Notenbuch
- **🚗 Auto-Modus**: ein großer Knopf, die App liest die Zusammenfassung vor, Bestätigung per „Ja“ / „Nein“
- Import von Schülerlisten (Copy & Paste oder CSV), Export als CSV (Excel) und JSON-Backup
- Installierbar als App (Startbildschirm), funktioniert offline

## Datenschutz
Alle Daten bleiben **ausschließlich lokal im Browser des Geräts** (localStorage). Es gibt keinen Server und kein Konto.
Deshalb: regelmäßig *Mehr → Backup exportieren*. Bitte die Vorgaben deiner Schule/deines Landes zur Verarbeitung
von Schülerdaten auf privaten Geräten beachten.

Hinweis zur Spracherkennung: Chrome (Android) und Safari (iOS) schicken das Audio zur Erkennung an Google bzw. Apple.
Wer das vermeiden möchte, sollte Schüler im Diktat nur mit Vornamen nennen oder die Tastatur-Diktierfunktion
mit Offline-Erkennung nutzen.

## EduPage
EduPage hat **keine offizielle, offene Schnittstelle**, die eine Browser-App direkt ansprechen darf. Ein Abgleich ist nur über
einen kleinen Zusatzdienst möglich, der sich mit **deinen eigenen EduPage-Zugangsdaten** anmeldet
(z. B. mit der inoffiziellen Bibliothek `edupage-api`) und die Fehlzeiten/Entschuldigungen abholt bzw. einträgt.
Das ist inoffiziell, kann bei EduPage-Änderungen brechen und sollte mit der Schulleitung abgestimmt sein.

Bis dahin: Schülerlisten aus EduPage per Copy & Paste übernehmen; in *Anwesenheit → EduPage-Abgleich* werden alle
noch nicht übertragenen Fehlzeiten gelistet.

## Nutzung
Ordner per GitHub Pages veröffentlichen und `…/notenbuch/` öffnen, oder `index.html` lokal im Browser öffnen
(für Mikrofon & Offline-Modus wird HTTPS benötigt).
