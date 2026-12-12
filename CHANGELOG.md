# Changelog

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [1.7.1] - 2026-12-12

### Behoben
- Mathearbeit: Formeln, gemischte Zahlen und Lösungswege wurden teils in ein fremdes Raster gezwängt (Klassenname `.mx` war schon für das Album vergeben); jetzt eigene Klasse `.m-nw`
- Vergleichsaufgaben: Ausdruck in eigener Zeile, mittig, mit gezeichnetem Lückenkästchen statt Sonderzeichen
- Hilfetexte stoßen nicht mehr an Knöpfe und Felder, Periodenfeld ohne abgeschnittenen Platzhalter, Bruchstrich mit Abstand zu den Feldern
- Tipps, deren erster Schritt mit Doppelpunkt endet, zeigen den nächsten Schritt mit (außer beim Ordnen)

### Hinzugefügt
- Layout-Test mit den echten Schriften (320 und 390 px, alle Themen und Zustände): Text über Text, Text über Knöpfe und Felder inklusive Schatten, abgeschnittene Platzhalter, Überläufe und Klassen-Kollisionen bei Formeln

## [1.7.0] - 2026-12-12

### Hinzugefügt
- Bereich „Mathearbeit üben“ (Brüche und Dezimalzahlen, Klasse 6), unabhängig vom Einmaleins, mit eigenem Speicher (`einmaleins-mathe-v1`)
- 13 Themen nach der Checkliste der Lehrkraft, jeweils mit Buchverweis, kurzer Erklärung („So geht's“), zufällig erzeugten Aufgaben und Lösungsweg
- Eingaben: Vergleichszeichen, Bruch und gemischte Zahl, Dezimalzahl mit Periodenfeld und Vorschau, Ordnen per Antippen, Zahlenstrahl zum Antippen, Auswahl
- Ampel je Thema aus den letzten 10 Antworten; „Weiter lernen“ führt der Reihe nach durch die Checkliste
- Lernfreundlich gestaltet: kurze Sitzungen (5 bzw. 6 Aufgaben), Tipp ohne Strafe, zweiter Versuch mit Tipp vor der Auflösung, Bruchstreifen zum Anschauen, kein Zeitdruck, freundliche Sprache
- Probearbeit: eine Aufgabe je Thema ohne Hilfen, Auswertung mit allen Lösungswegen am Ende
- Exakte Bruchrechnung (`math/frac.js`), Themenpaket (`math/brueche.js`), Oberfläche (`mathe.js`); Unit-Tests mit 5200 Zufallsaufgaben, E2E-Tests mit echter Bedienung aller Themen

## [1.6.0] - 2026-11-25

### Hinzugefügt
- Seite „So funktioniert's“ (über das „?“ am Album und aus der Aufgaben-Detailansicht): Farben und Stufen, Weg zu Gold mit Pausen, Absteigen bei Fehlern, wann eine Reihe geschafft ist, welche Aufgaben öfter kommen, Wald. Zahlen kommen direkt aus dem Lernmodell.

## [1.5.0] - 2026-11-25

### Hinzugefügt
- Acht neue Bewohner zum Freispielen: Igel (5 Bosse), Frosch (25 im Blitz), Specht (50 Aufgaben Gold), Marienkäfer (alle Teilaufgaben Bronze), Eule (einmal 14 Tage Serie), Biber (1000 Aufgaben), Bär (3 Reihen Gold), Einhorn (alle 155 Aufgaben Gold)
- Weihnachtsmann mit Schlitten und zwei Rentieren (Rudolph vorneweg): fliegt in der Weihnachtszeit über den Himmel, sobald die Tagesrunde des Tages geschafft ist

## [1.4.0] - 2026-11-25

### Hinzugefügt
- Weihnachtswald, automatisch vom 1. Dezember bis 6. Januar: Schnee, Schneekappen, Lichterketten an den Tannen, Geschenke unter blühenden Bäumen, Schneemänner, Rentiere, zugefrorener Bach, ab Heiligabend ein Stern am Nachthimmel
- Fünf freispielbare Motive mit eigenen Farben, Wetter und Deko: Zauberwald (Wald ohne Durst), Süßigkeitenwald (10 fehlerfreie Tagesrunden), Kirschblüten-Garten (4 Reihen Gold), Korallenriff (35 im Blitz), Weltraumgarten (alle Aufgaben mindestens Silber)
- Motivauswahl im Wald-Tab mit Fortschritt für gesperrte Motive; Meldung im Rundenergebnis beim Freischalten
- Neue Felder im Spielstand: `forestTheme`, `themes` (abwärtskompatibel über `migrate()`)

## [1.3.0] - 2026-11-22

### Hinzugefügt
- Wald: Jede Aufgabe ist eine Pflanze, die mit dem Lernstand wächst (Samen, Spross, Jungbaum, Baum, blühend). Bäume für Malaufgaben, Blumen für Teilaufgaben, ein Hain pro Reihe.
- Durstige Pflanzen für Aufgaben, die länger nicht geübt wurden; Gießrunde übt genau diese. Pflanzen sterben nie.
- Bewohner durch Fleiß und Erfolge: Eichhörnchen, Fuchs, Hase, Vögel, Pilze, Schmetterlinge, Bach, Hirsch
- Pixel-Panorama zum Wischen mit Tag, Dämmerung und Nacht nach Uhrzeit; Pflanze antippen zeigt die Aufgabe
- Wald-Vorschau auf der Startseite und Wald-Karte im Rundenergebnis
- E2E-Tests mit Playwright (Handy-Format) für alle Hauptabläufe, in der CI vor dem Deployment

### Geändert
- Gemeinsame Pixel-Helfer in `pixel.js` für Monster-Hüpfen und Wald

## [1.2.2] - 2026-11-21

### Geändert
- Monster-Hüpfen: höher und länger springen (60 statt 46 px, weniger Schwerkraft); auch kurzes Tippen springt mindestens 40 px und damit sicher über ein Monster; etwas gnädigere seitliche Trefferzone

## [1.2.1] - 2026-11-21

### Geändert
- Monster-Hüpfen ruhiger: Starttempo 34 statt 46 px/s, Höchsttempo 50 statt 70 px/s, langsamere Steigerung, Monster laufen gemächlicher

## [1.2.0] - 2026-11-21

### Geändert
- Monster-Hüpfen im Retro-Pixel-Look: Welt in niedriger Auflösung, ganzzahlig und ohne Glättung hochskaliert; Pixel-Sprites für Axolotl, Monster, Münzen, Herzen, Wolken, Hügel, Büsche und Ziegelboden; Pixelschrift „Press Start 2P“ für Texte

## [1.1.0] - 2026-11-21

### Hinzugefügt
- Monster-Hüpfen: Jump and Run nur zum Spaß. Auf das Monster mit der richtigen Zahl springen, über die anderen hinweg. Zählt nicht für Album, Statistik, XP oder Medaillen; gespeichert wird nur der Bestwert.
- Plausible Falschantworten (`distractors()`) im Lernmodell, mit Tests

## [1.0.0] - 2026-11-21

### Hinzugefügt
- Spielmodi Tagesrunde, Blitz, Boss und Reihen-Training für Mal- und Teilaufgaben
- Spaced Repetition pro Aufgabe mit Leitner-Boxen und Gewichtung nach Fehlern und Antwortzeit
- Album, Medaillen, XP, Level, Streak und Statistik
- Installierbare PWA mit Offline-Cache und dauerhaftem Speicher
- Backup als Datei oder Code, Wiederherstellung per Datei oder Code
- Unit-Tests für das Lernmodell, ESLint, CI und automatisches Deployment auf GitHub Pages
