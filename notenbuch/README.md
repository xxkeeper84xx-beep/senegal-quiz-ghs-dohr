# 📒 Notenbuch – Noten per Sprache

Eine schlanke Notenverwaltung für Lehrkräfte im Stil klassischer Lehrer-Apps, mit **Spracheingabe**:
Noten und Bemerkungen einfach einsprechen, z. B. zwischen zwei Stunden oder im Auto.

## Funktionen
- Beliebig viele **Klassen**, jede mit beliebig vielen **Fächern** (z. B. 7b · Mathe, 7b · Physik, 9a · Deutsch).
  Die Schülerliste pflegst du einmal pro Klasse, sie gilt für alle Fächer.
- Noten 1–6 mit +/−, „2-3“, „2,5“; Gewichtung pro Fach (Standard: schriftlich 50 % / mündlich 50 %),
  auf Wunsch auf dasselbe Fach in allen Klassen übertragbar
- Schnitt pro Kategorie und gesamt, Kursschnitt, Sortierung nach Schnitt, im Schülerblatt auch die Schnitte der anderen Fächer
- **Stundenplan** mit Klingelzeiten: Diktat und Auto-Modus wählen automatisch den Kurs, der gerade läuft oder zuletzt war –
  im Auto nach der Stunde reicht „Max zwei plus“. Wahlpflicht-/Kurse mit Schülern aus mehreren Klassen werden als eigene „Klasse“ (z. B. „WP 9“) angelegt.
- **Wochenübersicht** (Mo–Fr, farbig je Klasse, aktuelle Stunde markiert) und „Heute/Morgen“-Liste mit Uhrzeiten und Raum/Ort;
  Fächer ohne Noten (Klassenlehrerstunde, Förderunterricht) stehen nur im Plan und werden beim Diktat übersprungen
- Einrichtungslink (`…/notenbuch/#setup=…`) legt Klassen, Fächer und Stundenplan in einem Schritt an; Noten bleiben erhalten
- Bemerkungen (z. B. „Hausaufgaben vergessen“)
- **Diktat**: `9a Deutsch mündlich: Max zwei plus, Lisa Schmidt eins minus` – Klasse und Fach am Satzanfang schalten automatisch um; ein Fach, das es nur in einer Klasse gibt („Technik: …“), reicht allein
  - erkennt Namen auch bei abweichender Schreibweise (Meier/Mayer/Maier, Schmidt/Schmitt)
  - bei doppelten Vornamen wird nachgefragt
  - Vorschau vor dem Speichern, nichts landet ungeprüft im Notenbuch
- **🚗 Auto-Modus**: ein großer Knopf, die App liest die Zusammenfassung vor, Bestätigung per „Ja“ / „Nein“
- Import von Schülerlisten (Copy & Paste oder CSV), Export als CSV (pro Fach oder alle Fächer einer Klasse) und JSON-Backup
- Installierbar als App (Startbildschirm), funktioniert offline

## Datenschutz
Alle Daten bleiben **ausschließlich lokal im Browser des Geräts** (localStorage). Es gibt keinen Server und kein Konto.
Deshalb: regelmäßig *Mehr → Backup exportieren*. Bitte die Vorgaben deiner Schule/deines Landes zur Verarbeitung
von Schülerdaten auf privaten Geräten beachten.

Hinweis zur Spracherkennung: Chrome (Android) und Safari (iOS) schicken das Audio zur Erkennung an Google bzw. Apple.
Wer das vermeiden möchte, sollte Schüler im Diktat nur mit Vornamen nennen oder die Tastatur-Diktierfunktion
mit Offline-Erkennung nutzen.

## Fehlzeiten
Fehlzeiten führt das Notenbuch bewusst **nicht** – sie werden nur in EduPage eingetragen, wo auch die Eltern entschuldigen.
So gibt es nichts doppelt zu pflegen. Sagt man im Diktat „Ben fehlt“, weist die App darauf hin, statt etwas zu speichern.

## Nutzung
Ordner per GitHub Pages veröffentlichen und `…/notenbuch/` öffnen, oder `index.html` lokal im Browser öffnen
(für Mikrofon & Offline-Modus wird HTTPS benötigt).
