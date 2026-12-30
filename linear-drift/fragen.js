// Fragen der Sicherung. Lösungen, Fehlernamen und Erklärungen stehen nur verschlüsselt in loesungen.js.
'use strict';
const SICHERUNG = {
 "punkt": [
  {
   "t": "Punkt ablesen",
   "f": "",
   "g": {
    "p": [
     3,
     -2
    ]
   },
   "q": "Wo liegt der Punkt P?",
   "a": [
    "(−2 | 3)",
    "(3 | −2)",
    "(3 | 2)",
    "(−3 | −2)"
   ],
   "art": "punkt"
  },
  {
   "t": "Punkt eintragen",
   "f": "P(−2 | 4)",
   "q": "Wie kommst du vom Nullpunkt zu P?",
   "a": [
    "2 nach rechts, 4 nach oben",
    "4 nach links, 2 nach oben",
    "2 nach links, 4 nach oben",
    "2 nach unten, 4 nach rechts"
   ],
   "art": "punkt"
  },
  {
   "t": "Begründen",
   "f": "Mia sagt: „(2 | 5) und (5 | 2) sind derselbe Punkt.“",
   "q": "Was sagst du dazu?",
   "a": [
    "Stimmt nicht. Die erste Zahl ist immer x.",
    "Stimmt. Es sind dieselben Zahlen.",
    "Stimmt. Beide liegen rechts oben.",
    "Stimmt nicht. (5 | 2) gibt es nicht."
   ],
   "art": "punkt"
  }
 ],
 "prop": [
  {
   "t": "Rechnen",
   "f": "4 Hefte kosten 8 €.",
   "q": "Was kosten 7 Hefte?",
   "a": [
    "11 €",
    "56 €",
    "16 €",
    "14 €"
   ],
   "art": "prop"
  },
  {
   "t": "Erkennen",
   "f": "",
   "q": "Was ist proportional?",
   "a": [
    "Alter und Körpergröße",
    "Taxi mit Grundpreis: km und Preis",
    "Äpfel (kg) und Preis bei festem Kilopreis",
    "Zahl der Helfer und Arbeitszeit"
   ],
   "art": "prop"
  },
  {
   "t": "Begründen",
   "f": "2 Karten kosten 10 €, 4 Karten kosten 18 €.",
   "q": "Ist das proportional?",
   "a": [
    "Ja. Mehr Karten kosten mehr.",
    "Nein. Doppelt so viele Karten müssten 20 € kosten.",
    "Ja. Beide Zahlen werden größer.",
    "Nein. Der Preis müsste kleiner werden."
   ],
   "art": "prop"
  }
 ],
 "anti": [
  {
   "t": "Rechnen",
   "f": "3 Pumpen brauchen 8 Stunden.",
   "q": "Wie lange brauchen 6 Pumpen?",
   "a": [
    "16 Stunden",
    "5 Stunden",
    "24 Stunden",
    "4 Stunden"
   ],
   "art": "anti"
  },
  {
   "t": "Erkennen",
   "f": "",
   "q": "Was ist antiproportional?",
   "a": [
    "Zahl der Helfer und Arbeitszeit",
    "Liter und Preis beim Tanken",
    "Alter und Taschengeld",
    "Gefahrene km und Rest im Tank"
   ],
   "art": "anti"
  },
  {
   "t": "Begründen",
   "f": "Tabelle: 2 → 12, 4 → 6, 6 → 4",
   "q": "Ist das antiproportional?",
   "a": [
    "Ja. Die Zahlen werden kleiner.",
    "Ja. x · y ergibt immer 24.",
    "Nein. 12 : 2 ist nicht 6 : 4.",
    "Nein. Von 12 bis 6 sind es 6, von 6 bis 4 nur 2."
   ],
   "art": "anti"
  }
 ],
 "dreisatz": [
  {
   "t": "Entscheiden",
   "f": "5 Maler brauchen 6 Tage. Wie lange brauchen 3 Maler?",
   "q": "Womit rechnest du?",
   "a": [
    "proportional: weniger Maler, weniger Tage",
    "proportional: mehr Maler, mehr Tage",
    "antiproportional: weniger Maler, mehr Tage",
    "mit keinem von beiden"
   ],
   "art": "dreisatz"
  },
  {
   "t": "Rechnen",
   "f": "6 Brötchen kosten 3 €.",
   "q": "Was kosten 10 Brötchen?",
   "a": [
    "5 €",
    "7 €",
    "20 €",
    "1,80 €"
   ],
   "art": "dreisatz"
  },
  {
   "t": "Fehler finden",
   "f": "4 Helfer brauchen 6 Stunden. Tom rechnet für 2 Helfer: 6 : 2 = 3 Stunden.",
   "q": "Was sagst du dazu?",
   "a": [
    "Richtig. Halb so viele, halb so lange.",
    "Falsch. Es sind 8 Stunden.",
    "Falsch. Es bleiben 6 Stunden.",
    "Falsch. Weniger Helfer brauchen länger: 12 Stunden."
   ],
   "art": "dreisatz"
  }
 ],
 "funk": [
  {
   "t": "Tabelle prüfen",
   "f": "1 → 4, 2 → 6, 1 → 5",
   "q": "Ist das eine Funktion?",
   "a": [
    "Ja. Jede Zeile hat ein x und ein y.",
    "Nein. Die y-Werte sind verschieden.",
    "Nein. Zu x = 1 gehören zwei y-Werte.",
    "Ja. Die Zahlen werden größer."
   ],
   "art": "funk"
  },
  {
   "t": "Gleiches y",
   "f": "1 → 3, 2 → 3, 4 → 3",
   "q": "Ist das eine Funktion?",
   "a": [
    "Nein. Die 3 kommt mehrmals vor.",
    "Ja. Jedes x hat genau ein y.",
    "Nein. Die 3 fehlt bei x.",
    "Ja, weil alle Zahlen klein sind."
   ],
   "art": "funk"
  },
  {
   "t": "Alltag",
   "f": "",
   "q": "Was ist eine Funktion?",
   "a": [
    "Alter → Name in der Klasse",
    "Note → Kind in der Klasse",
    "Schuhgröße → Schüler der Schule",
    "Uhrzeit → Temperatur an einem Ort"
   ],
   "art": "funk"
  }
 ],
 "start": [
  {
   "t": "Startwert finden",
   "f": "Zu x = 0, 1, 2, 3 gehört y = 4, 7, 10, 13.",
   "q": "Was ist der Startwert?",
   "a": [
    "4",
    "3",
    "7",
    "0"
   ],
   "art": "start"
  },
  {
   "t": "Text zu Gleichung",
   "f": "Taxi: 5 € Grundpreis und 2 € pro km",
   "q": "Welche Gleichung passt? x: km, y: Preis in €",
   "a": [
    "y = 5x + 2",
    "y = 2x + 5",
    "y = 7x",
    "y = 2x"
   ],
   "art": "start"
  },
  {
   "t": "Begründen",
   "f": "Taxi A: 3 € pro km. Taxi B: 4 € Grundpreis und 3 € pro km.",
   "q": "Welcher Preis ist proportional zu den km?",
   "a": [
    "Nur B. Dort gibt es zwei Preise.",
    "Beide. Mehr km kosten mehr.",
    "Nur A. Bei 0 km kostet A auch 0 €.",
    "Keiner von beiden."
   ],
   "art": "start"
  }
 ],
 "wert": [
  {
   "t": "Einsetzen",
   "f": "y = 3x + 4",
   "q": "Wie groß ist y für x = 2?",
   "a": [
    "10",
    "9",
    "18",
    "36"
   ],
   "art": "wert"
  },
  {
   "t": "Minuszahl einsetzen",
   "f": "y = 2x + 5",
   "q": "Wie groß ist y für x = −3?",
   "a": [
    "11",
    "4",
    "1",
    "−1"
   ],
   "art": "wert"
  },
  {
   "t": "Begründen",
   "f": "Ben rechnet für y = −2x + 1 und x = 3: „−2 · 3 + 1 = −7“",
   "q": "Was sagst du dazu?",
   "a": [
    "Richtig.",
    "Falsch. Es kommt 7 heraus.",
    "Falsch. −6 + 1 ist −5.",
    "Falsch. Es kommt −8 heraus."
   ],
   "art": "wert"
  }
 ],
 "probe": [
  {
   "t": "Punktprobe",
   "f": "y = 2x + 1",
   "q": "Welcher Punkt liegt auf dem Graphen?",
   "a": [
    "(7 | 3)",
    "(3 | 7)",
    "(3 | 6)",
    "(2 | 1)"
   ],
   "art": "probe"
  },
  {
   "t": "Linear?",
   "f": "",
   "q": "Zu x = 0, 1, 2, 3: Welche y-Werte sind linear?",
   "a": [
    "1, 2, 4, 8",
    "0, 1, 4, 9",
    "3, 4, 6, 9",
    "2, 5, 8, 11"
   ],
   "art": "probe"
  },
  {
   "t": "Begründen",
   "f": "Liegt (2 | 5) auf y = 3x − 2?",
   "q": "Was ist richtig?",
   "a": [
    "Nein. 3 · 2 − 2 = 4, nicht 5.",
    "Ja. 2 und 5 passen in die Gleichung.",
    "Ja, denn 3 + 2 = 5.",
    "Nein. 3 · 5 − 2 = 13, nicht 2."
   ],
   "art": "probe"
  }
 ],
 "steil": [
  {
   "t": "Steigt oder fällt?",
   "f": "",
   "q": "Welche Gerade fällt?",
   "a": [
    "y = 2x − 5",
    "y = −2x + 5",
    "y = 5x + 2",
    "y = x − 3"
   ],
   "art": "steil"
  },
  {
   "t": "Wer ist steiler?",
   "f": "",
   "q": "Welche Gerade ist am steilsten?",
   "a": [
    "y = 3x",
    "y = x + 9",
    "y = −4x",
    "y = −x"
   ],
   "art": "steil"
  },
  {
   "t": "Begründen",
   "f": "Ali sagt: „y = 2x + 5 ist steiler als y = 4x + 1, weil 5 größer als 1 ist.“",
   "q": "Was sagst du dazu?",
   "a": [
    "Stimmt nicht. Für die Steigung zählt die Zahl vor dem x.",
    "Stimmt. 5 ist die größte Zahl.",
    "Stimmt nicht. Beide sind gleich steil.",
    "Stimmt. Der Startwert macht die Gerade steil."
   ],
   "art": "steil"
  }
 ],
 "dreieck": [
  {
   "t": "Steigungsdreieck",
   "f": "3 nach rechts, 6 nach oben",
   "q": "Wie groß ist die Steigung?",
   "a": [
    "m = 6",
    "m = 0,5",
    "m = 9",
    "m = 2"
   ],
   "art": "dreieck"
  },
  {
   "t": "Am Graphen ablesen",
   "f": "",
   "g": {
    "m": -2,
    "b": 1
   },
   "q": "Wie groß ist die Steigung?",
   "a": [
    "m = 2",
    "m = 1",
    "m = −2",
    "m = −0,5"
   ],
   "art": "dreieck"
  },
  {
   "t": "Begründen",
   "f": "Lea zeichnet an dieselbe Gerade ein größeres Steigungsdreieck.",
   "q": "Was passiert mit m?",
   "a": [
    "m wird größer.",
    "m bleibt gleich. Hoch und rechts wachsen gleich stark.",
    "m wird kleiner.",
    "m kann man dann nicht ablesen."
   ],
   "art": "dreieck"
  }
 ],
 "mb": [
  {
   "t": "m und b ablesen",
   "f": "y = −3x + 4",
   "q": "Was ist richtig?",
   "a": [
    "m = 4 und b = −3",
    "m = 3 und b = 4",
    "m = −3x und b = 4",
    "m = −3 und b = 4"
   ],
   "art": "mb"
  },
  {
   "t": "y-Achse",
   "f": "y = 2x − 5",
   "q": "Wo schneidet die Gerade die y-Achse?",
   "a": [
    "bei −5",
    "bei 5",
    "bei 2",
    "bei −2"
   ],
   "art": "mb"
  },
  {
   "t": "Begründen",
   "f": "y = 3x + 2 und y = 3x − 4",
   "q": "Wie liegen die beiden Geraden?",
   "a": [
    "Sie schneiden sich auf der y-Achse.",
    "Parallel. Sie haben dieselbe Steigung.",
    "Die erste ist steiler.",
    "Eine steigt, eine fällt."
   ],
   "art": "mb"
  }
 ],
 "zeichnen": [
  {
   "t": "Beginnen",
   "f": "Du zeichnest y = 2x − 3.",
   "q": "Welchen Punkt trägst du zuerst ein?",
   "a": [
    "(−3 | 0)",
    "(0 | 2)",
    "(0 | −3)",
    "(2 | −3)"
   ],
   "art": "zeichnen"
  },
  {
   "t": "Weitergehen",
   "f": "Du zeichnest y = −2x + 4 und stehst bei (0 | 4).",
   "q": "Wie gehst du weiter?",
   "a": [
    "1 nach rechts, 2 nach unten",
    "1 nach rechts, 2 nach oben",
    "2 nach rechts, 1 nach unten",
    "2 nach links, 4 nach oben"
   ],
   "art": "zeichnen"
  },
  {
   "t": "Fehler finden",
   "f": "Tim zeichnet y = x + 3 durch (0 | 3) und (1 | 3).",
   "q": "Was sagst du dazu?",
   "a": [
    "Richtig. Vor dem x steht keine Zahl.",
    "Falsch. Er muss bei (3 | 0) beginnen.",
    "Falsch. Bei x = 1 muss y = 1 sein.",
    "Falsch. Bei x = 1 muss y = 4 sein."
   ],
   "art": "zeichnen"
  }
 ],
 "graph": [
  {
   "t": "Steigende Gerade",
   "f": "",
   "g": {
    "m": 2,
    "b": -1
   },
   "q": "Welche Gleichung passt zum Graphen?",
   "a": [
    "y = −x + 2",
    "y = −2x − 1",
    "y = 2x − 1",
    "y = 2x + 1"
   ],
   "art": "graph"
  },
  {
   "t": "Fallende Gerade",
   "f": "",
   "g": {
    "m": -1,
    "b": 3
   },
   "q": "Welche Gleichung passt zum Graphen?",
   "a": [
    "y = x + 3",
    "y = −x + 3",
    "y = 3x − 1",
    "y = −3x + 3"
   ],
   "art": "graph"
  },
  {
   "t": "Begründen",
   "f": "Eine Gerade geht durch (0 | 2) und (1 | 5).",
   "q": "Woran erkennst du m?",
   "a": [
    "m = 5, das ist der zweite y-Wert.",
    "m = 2, das steht auf der y-Achse.",
    "m = 7, denn 2 + 5 = 7.",
    "Von 2 bis 5 sind es 3 nach oben, also m = 3."
   ],
   "art": "graph"
  }
 ],
 "gleich": [
  {
   "t": "Lösen",
   "f": "3x + 4 = 19",
   "q": "Wie groß ist x?",
   "a": [
    "x = 5",
    "x = 15",
    "x = 12",
    "x = 45"
   ],
   "art": "gleich"
  },
  {
   "t": "Erster Schritt",
   "f": "2x − 6 = 10",
   "q": "Was rechnest du zuerst auf beiden Seiten?",
   "a": [
    "− 6",
    "+ 6",
    ": 6",
    "− 2"
   ],
   "art": "gleich"
  },
  {
   "t": "Begründen",
   "f": "Ist x = 3 die Lösung von 4x − 5 = 7?",
   "q": "Wie prüfst du das?",
   "a": [
    "4 + 3 − 5 = 2. Stimmt nicht.",
    "43 − 5 = 38. Stimmt nicht.",
    "Einsetzen: 4 · 3 − 5 = 7. Stimmt.",
    "Das kann man nicht prüfen."
   ],
   "art": "gleich"
  }
 ],
 "sach": [
  {
   "t": "Text zu Gleichung",
   "f": "Kerze: 12 cm hoch, jede Stunde 2 cm kürzer",
   "q": "Welche Gleichung passt? x: Stunden, y: Höhe in cm",
   "a": [
    "y = −2x + 12",
    "y = 12x − 2",
    "y = 2x + 12",
    "y = 10x"
   ],
   "art": "sach"
  },
  {
   "t": "Rechnen",
   "f": "Kletterhalle: 6 € Eintritt, 3 € pro Stunde",
   "q": "Was kosten 4 Stunden?",
   "a": [
    "12 €",
    "36 €",
    "27 €",
    "18 €"
   ],
   "art": "sach"
  },
  {
   "t": "Deuten",
   "f": "y = 0,5x + 8 ist der Preis für eine Pizza mit x Belägen.",
   "q": "Was bedeutet die 8?",
   "a": [
    "Jeder Belag kostet 8 €.",
    "Man darf 8 Beläge nehmen.",
    "Die Pizza ohne Belag kostet 8 €.",
    "Die Pizza kostet immer 8 €."
   ],
   "art": "sach"
  }
 ],
 "mess": [
  {
   "t": "Änderung bestimmen",
   "f": "2 Becher sind 12 cm hoch, 5 Becher sind 18 cm hoch.",
   "q": "Wie viel kommt pro Becher dazu?",
   "a": [
    "6 cm",
    "2 cm",
    "3 cm",
    "3,6 cm"
   ],
   "art": "mess"
  },
  {
   "t": "Vorhersagen",
   "f": "Höhe eines Stapels: y = 2x + 8",
   "q": "Wie hoch sind 10 Becher?",
   "a": [
    "20 cm",
    "100 cm",
    "82 cm",
    "28 cm"
   ],
   "art": "mess"
  },
  {
   "t": "Begründen",
   "f": "Messpunkte liegen nicht genau auf einer Geraden.",
   "q": "Was ist richtig?",
   "a": [
    "Man zeichnet eine Gerade, die möglichst nah an allen Punkten liegt.",
    "Man verbindet die Punkte im Zickzack.",
    "Dann hat man falsch gemessen.",
    "Man nimmt nur die ersten zwei Punkte."
   ],
   "art": "mess"
  }
 ],
 "tarif": [
  {
   "t": "Vergleichen",
   "f": "A: 5 € und 1 € pro km. B: 2 € pro km",
   "q": "Was ist bei 3 km günstiger?",
   "a": [
    "A, denn 1 € pro km ist weniger.",
    "B: 6 € statt 8 €",
    "Beide kosten gleich viel.",
    "A: 6 € statt 8 €"
   ],
   "art": "tarif"
  },
  {
   "t": "Schnittpunkt",
   "f": "Die Graphen zweier Tarife schneiden sich bei (5 | 10).",
   "q": "Was heißt das?",
   "a": [
    "Bei 10 km kosten beide 5 €.",
    "Ab 5 km kostet es nichts mehr.",
    "Bei 5 km kosten beide 10 €.",
    "Beide kosten immer 10 €."
   ],
   "art": "tarif"
  },
  {
   "t": "Empfehlen",
   "f": "A: 5 € und 1 € pro km. B: 2 € pro km. Gleich teuer bei 5 km.",
   "q": "Wem empfiehlst du A?",
   "a": [
    "Allen, die mehr als 5 km fahren.",
    "Allen, die weniger als 5 km fahren.",
    "Allen. A ist immer billiger.",
    "Niemandem. A hat einen Grundpreis."
   ],
   "art": "tarif"
  }
 ],
 "A": [
  {
   "t": "Startwert",
   "f": "y = 3x − 2",
   "q": "Wo schneidet die Gerade die y-Achse?",
   "a": [
    "bei 3",
    "bei 2",
    "bei −3",
    "bei −2"
   ],
   "art": "mb"
  },
  {
   "t": "Graph",
   "f": "",
   "g": {
    "m": 2,
    "b": -1
   },
   "q": "Welche Gleichung passt zum Graphen?",
   "a": [
    "y = −x + 2",
    "y = −2x − 1",
    "y = 2x − 1",
    "y = 2x + 1"
   ],
   "art": "graph"
  },
  {
   "t": "Wert berechnen",
   "f": "y = −2x + 6",
   "q": "Wie groß ist y für x = 4?",
   "a": [
    "14",
    "2",
    "−2",
    "−14"
   ],
   "art": "wert"
  },
  {
   "t": "Text zu Gleichung",
   "f": "Taxi: 3 € Grundpreis und 2 € pro km",
   "q": "Welche Gleichung passt? x: km, y: Preis in €",
   "a": [
    "y = 3x + 2",
    "y = 2x + 3",
    "y = 5x",
    "y = 2x − 3"
   ],
   "art": "sach"
  },
  {
   "t": "Begründen",
   "f": "Ali sagt: „y = 2x + 5 ist steiler als y = 4x + 1, weil 5 größer als 1 ist.“",
   "q": "Was sagst du dazu?",
   "a": [
    "Stimmt nicht. Für die Steigung zählt die Zahl vor dem x.",
    "Stimmt. 5 ist die größte Zahl.",
    "Stimmt nicht. Beide sind gleich steil.",
    "Stimmt. Der Startwert macht die Gerade steil."
   ],
   "art": "steil"
  }
 ],
 "B": [
  {
   "t": "Startwert",
   "f": "y = 2x − 5",
   "q": "Wo schneidet die Gerade die y-Achse?",
   "a": [
    "bei −5",
    "bei 5",
    "bei 2",
    "bei −2"
   ],
   "art": "mb"
  },
  {
   "t": "Graph",
   "f": "",
   "g": {
    "m": -2,
    "b": 3
   },
   "q": "Welche Gleichung passt zum Graphen?",
   "a": [
    "y = 3x − 2",
    "y = 2x + 3",
    "y = −2x − 3",
    "y = −2x + 3"
   ],
   "art": "graph"
  },
  {
   "t": "Wert berechnen",
   "f": "y = −3x + 5",
   "q": "Wie groß ist y für x = 2?",
   "a": [
    "−1",
    "11",
    "1",
    "−11"
   ],
   "art": "wert"
  },
  {
   "t": "Text zu Gleichung",
   "f": "Kerze: 12 cm hoch, jede Stunde 2 cm kürzer",
   "q": "Welche Gleichung passt? x: Stunden, y: Höhe in cm",
   "a": [
    "y = −2x + 12",
    "y = 12x − 2",
    "y = 2x + 12",
    "y = 10x"
   ],
   "art": "sach"
  },
  {
   "t": "Begründen",
   "f": "Lea sagt: „y = −3x + 8 steigt, weil 8 positiv ist.“",
   "q": "Was sagst du dazu?",
   "a": [
    "Stimmt. 8 ist positiv.",
    "Stimmt nicht. Vor dem x steht −3, also fällt die Gerade.",
    "Stimmt. Alle Geraden mit Plus steigen.",
    "Stimmt nicht. Die Gerade ist waagerecht."
   ],
   "art": "steil"
  }
 ],
 "zuo": [
  {
   "t": "Punkt ablesen",
   "f": "",
   "g": {
    "p": [
     3,
     -2
    ]
   },
   "q": "Wo liegt der Punkt P?",
   "a": [
    "(−2 | 3)",
    "(3 | −2)",
    "(3 | 2)",
    "(−3 | −2)"
   ],
   "art": "punkt"
  },
  {
   "t": "Proportional",
   "f": "4 Hefte kosten 8 €.",
   "q": "Was kosten 7 Hefte?",
   "a": [
    "11 €",
    "56 €",
    "16 €",
    "14 €"
   ],
   "art": "prop"
  },
  {
   "t": "Antiproportional",
   "f": "3 Pumpen brauchen 8 Stunden.",
   "q": "Wie lange brauchen 6 Pumpen?",
   "a": [
    "16 Stunden",
    "5 Stunden",
    "24 Stunden",
    "4 Stunden"
   ],
   "art": "anti"
  },
  {
   "t": "Entscheiden",
   "f": "5 Maler brauchen 6 Tage. Wie lange brauchen 3 Maler?",
   "q": "Womit rechnest du?",
   "a": [
    "proportional: weniger Maler, weniger Tage",
    "proportional: mehr Maler, mehr Tage",
    "antiproportional: weniger Maler, mehr Tage",
    "mit keinem von beiden"
   ],
   "art": "dreisatz"
  },
  {
   "t": "Funktion",
   "f": "1 → 4, 2 → 6, 1 → 5",
   "q": "Ist das eine Funktion?",
   "a": [
    "Ja. Jede Zeile hat ein x und ein y.",
    "Nein. Die y-Werte sind verschieden.",
    "Nein. Zu x = 1 gehören zwei y-Werte.",
    "Ja. Die Zahlen werden größer."
   ],
   "art": "funk"
  }
 ]
};
const EINSCHAETZUNG = ["sicher","fast sicher","noch nicht sicher"];
// Ergänzt die Fragen eines Satzes um die Lösungen, sobald sie freigegeben sind.
function loesungDazu(satz, loesung) {
  SICHERUNG[satz].forEach((f, i) => Object.assign(f, loesung[i]));
}
