# Stand, Entscheidungen und Erkenntnisse

## Quellen

- Aktueller Code-/Upstreamstand: Dockerfile und README.md.
- Betriebsanleitung: README.md, Update-Prozess und Coolify-Cutover.
- Tatsächlicher Betriebsstand: vor Eingriff am Dienst lesen; hier kein Live-Nachweis.

## Entscheidung · 2026-10-02 · Repo-Standard

Gemeinsamen Kern mit Overlay-Profil einführen; vorhandenes Docker-Build bleibt
die Lieferprüfung. Neue Offline-Fixtures prüfen den echten eingebetteten JS-Block.
Beleg: AGENTS.md, ai/repo-standard.json und tests/overlay.test.mjs in diesem Change.

## Erkenntnis · 2026-10-02 · Image-Rückweg

README nennt beim Rückweg `docuseal/docuseal:latest`. Das ist ein veränderlicher
Tag und kein belegter Vorgängerstand. Für künftige Betriebsänderungen vorherigen
Digest festhalten und Datenkompatibilität prüfen. Beleg: README, Abschnitt Rollback;
Dockerfile pinnt demgegenüber einen konkreten Upstream. Keine Live-Rücknahme getestet.

## Entscheidung · 2026-12-08/09 · Widerruf-Link (§ 356a BGB)

Link „Vertrag widerrufen“ zur Widerrufsfunktion https://okorn.biz/widerruf (WordPress-Erweiterung
okorn-widerruf, Speicherung, Bestätigung und Zuordnung dort) und Vertragsnummer OKV-<Vorgangs-ID>
in der Dokumenten-Mail. Erste Fassung als Hinweiszeile mit goldenem Knopf unter dem Logo; Sebi am
09.12.: „viel zu deutlich, viel zu hässlich. Das muss in den Footer und das muss kleiner.“ Seitdem
kleiner Link unter der Attribution auf Signatur- und Abschlussseiten. Bewusst kein Override von
layouts/form und layouts/plain (ändern sich zwischen 3.2.4 und 3.3.1) und keiner von _attribution
oder _powered_by; stattdessen je eine angehängte Zeile an drei upstream-gleiche completed-Views.
Gleichzeitig logo.png mit echtem Alphakanal, weil der weiße Kasten auf dem DocuSeal-Hintergrund
auffiel. Beleg: tests/widerruf.test.mjs, Render-Test im Wegwerf-Container auf clserve1 (siehe PR #10).

Nachtrag 09.12.: Sebi wollte die Attribution heller, ganz unten oder weg. Weg geht nicht
(LICENSE_ADDITIONAL_TERMS: Attribution in interaktiven Oberflächen behalten; nur DocuSeal Pro
erlaubt White-Label). Jetzt steht der Widerruf-Link zuerst, darunter die unveränderte Attribution
in einem Wrapper mit 12 px und Deckkraft 0,6. Der Link selbst ist nicht mehr gedämpft, sondern
OKorn-Gold mit Rahmen: § 356a Abs. 1 S. 3 BGB verlangt „hervorgehoben platziert“, und der vzbv hat
im Oktober 2026 einen grauen Footer-Link „Vertrag widerrufen“ abgemahnt. Footer bleibt zulässig,
wenn der Link sich farblich klar abhebt (IHK-Merkblatt, BT-Drs. 21/1856 S. 37). Keine Rechtsberatung,
sondern Stand der veröffentlichten Hinweise. Am selben Tag ergänzt: Link auch auf den übrigen Seiten unter
/s/<slug> (wartet auf die andere Partei, abgelehnt, abgelaufen, weitergeleitet, archiviert), weil Sebi
ihn auf der Warteseite vermisste; archiviert kann ein Vorgang auch nach der Unterschrift werden.

## Upstreamwechsel · 2026-12-22 · 3.2.4 auf 3.4.4

Auftrag Sebi 22.12.2026: DocuSeal aktualisieren, die eigenen optischen Änderungen erhalten. Overrides neu vom
Tag 3.4.4 gezogen und die OKorn-Teile wieder eingesetzt, Übersicht in README unter „Upstream-Historie“. Neu ist
`shared/_html_title.html.erb`, weil die Tab-Titel der Empfängerseiten upstream jetzt aus diesem Partial kommen; damit
heißt auch die Startseite eines Vorlagenlinks „… | OKorn Immobilien“ (vorher „… | DocuSeal“). Der Widerruf-Link steht
auf der Signaturseite vor der Abfrage `turbo_native_app?` und erscheint so auch in der DocuSeal-App, in der Upstream
die Attribution selbst ausblendet.

Geprüft am 22.12. auf clserve1, ohne Netz nach außen:
- Altes und neues Image nebeneinander mit synthetischen Daten, 12 Seiten je Desktop und Handy: Logo, Farben, Größen,
  Reihenfolge, Texte und Knopfbeschriftung gleich, Unterschied nur der Tab-Titel oben. Editor-Logo nach Turbo-Wechsel
  und nach Neuladen richtig.
- Unterschrift im Browser bis zum Abschluss mit dem Knopf nach § 312j, Dokument und Prüfprotokoll erzeugt, Mail mit
  Vertragsnummer und Link.
- Kopie der echten Datenbank: neun Migrationen unter einer Sekunde, Zählungen gleich, alle 348 Empfängerseiten 200 mit
  Link und Attribution, API-Felder von Vorlagen, Vorgängen und Unterzeichnern unverändert. Kopie danach gelöscht.

PR #9 (Beweisprotokoll, Kopfzeilen-Button) baut auf 3.3.1 auf und ist hier nicht enthalten; vor einem Merge muss er
auf 3.4.4 nachgezogen werden.

## Offene Nachweise

Rails-Integration, visuelle Empfängeroberflächen und Wiederherstellung bei einem
Upstreamwechsel bleiben konkrete Betriebsprüfungen mit Testdaten. Ein grüner
Offlinecheck schließt diese Punkte nicht ab.
