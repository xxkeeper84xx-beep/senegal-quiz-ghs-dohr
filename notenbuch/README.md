# 📒 Notenbuch – Noten per Sprache

Eine schlanke Notenverwaltung für Lehrkräfte im Stil klassischer Lehrer-Apps, mit **Spracheingabe**:
Noten und Bemerkungen einfach einsprechen, z. B. zwischen zwei Stunden oder im Auto.

## Funktionen
- Beliebig viele **Klassen**, jede mit beliebig vielen **Fächern** (z. B. 7b · Mathe, 7b · Physik, 9a · Deutsch).
  Die Schülerliste pflegst du einmal pro Klasse, sie gilt für alle Fächer.
- Noten 1–6 mit +/−, „2-3“, „2,5“ (Tendenz ±0,33, also 3− = 3,33 – wie bei TeacherTool)
- **Bewertungsschema pro Fach** mit Gewichten als Verhältnis (z. B. Technik: praktische Arbeit 40 : schriftlich 20 : mündlich 15 : Lernverhalten 15 : päd. Ermessen 10)
  und Gruppen („Sonstige Mitarbeit“ = Lernverhalten 1 + Unterrichtsbeteiligung 2); Vorlagen für Mathe, Technik, Wirtschaft, Kunst, Erdkunde, Physik …
- **Notentabelle** wie in TeacherTool: Spalten je Kategorie und Datum, Endnote, Halbjahresschnitt, Kategorie-Ø;
  Spaltenkopf antippen = „Notenreihe“ (Note tippen, springt automatisch zum nächsten Schüler)
- Endnote = Mittel aus 1. und 2. Halbjahr, Zeichen aus dem Schnitt (3,2 → 3, 3,4 → 3−)
- **Unentschuldigt gefehlt = 6** in jedem Fach (Kategorie wählst du selbst), **entschuldigt = „/“** (zählt nicht);
  nachträglich „entschuldigt“ macht aus der 6 ein „/“
- **Teilnehmer pro Kurs** (z. B. Technik nur mit einem Teil der Klasse)
- **Stundenplan** mit Klingelzeiten: Diktat und Auto-Modus wählen automatisch den Kurs, der gerade läuft oder zuletzt war –
  im Auto nach der Stunde reicht „Max zwei plus“. Wahlpflicht-/Kurse mit Schülern aus mehreren Klassen werden als eigene „Klasse“ (z. B. „WP 9“) angelegt.
- **Wochenübersicht** (Mo–Fr, farbig je Klasse, aktuelle Stunde markiert) und „Heute/Morgen“-Liste mit Uhrzeiten und Raum/Ort;
  Fächer ohne Noten (Klassenlehrerstunde, Förderunterricht) stehen nur im Plan und werden beim Diktat übersprungen
- Einrichtungslink (`…/notenbuch/#setup=…`) legt Klassen, Fächer und Stundenplan in einem Schritt an; Noten bleiben erhalten.
  iPhone: Die Home-Bildschirm-App hat einen eigenen Speicher – den Link dort unter *Mehr → Einrichtungslink einfügen* (oder auf der Startseite) einfügen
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

## Bemerkungen, Schülerbogen und Elternbrief

- **Anmerkung zur Note:** Notenzelle antippen → Feld „📝 Anmerkung zur Note“. Noten mit Anmerkung tragen einen Punkt (•).
- **Bemerkungen** gibt es in drei Arten: 📝 Leistung, 🎒 Arbeitsverhalten, 🤝 Sozialverhalten. Eintragen im Notenblatt des Kindes (Name antippen) oder per Diktat:
  „Tom Sozialverhalten hilft anderen“, „Tom Arbeitsverhalten arbeitet konzentriert“, „Tom Hausaufgaben vergessen“. Bei „Tom Bemerkung …“ errät die App die Art; in der Vorschau lässt sie sich ändern.
- **📄 Schülerbogen:** im Notenblatt oder in der Klassenliste. Zeigt alle Kurse des Kindes (auch aus anderen Lerngruppen), Noten, Fehlzeiten, Anmerkungen und Bemerkungen.
- **✉️ Elternbrief:** aus dem Schülerbogen. Abschnitte per Häkchen wählen, Text direkt im Brief ändern, dann 🖨 Drucken / PDF, 📤 Teilen oder als Word-Datei. Name, Schule und Ort unter ⚙️ Mehr → Elternbriefe.

## Fehlzeiten
Die Fehlzeit selbst (Stunden, Entschuldigung der Eltern) bleibt in EduPage. Im Notenbuch zählt nur die Bewertung:
„Ben fehlt“ trägt in jedem Fach eine 6 ein (in der Kategorie, die du nennst oder zuletzt benutzt hast – in der Vorschau änderbar), „Ben fehlt entschuldigt“ ein „/“. Entschuldigen die Eltern später, reicht „Ben entschuldigt“
im Diktat oder ein Tipp in der Liste „offene Fehl-6“ – dann zählt die 6 nicht mehr.

## Nutzung
Ordner per GitHub Pages veröffentlichen und `…/notenbuch/` öffnen, oder `index.html` lokal im Browser öffnen
(für Mikrofon & Offline-Modus wird HTTPS benötigt).
