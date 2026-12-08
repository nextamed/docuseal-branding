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

## Entscheidung · 2026-12-08 · Widerruf-Link (§ 356a BGB)

Link „Vertrag widerrufen“ auf allen Empfängerseiten und in der Dokumenten-Mail, Ziel
https://okorn.biz/widerruf (WordPress-Erweiterung okorn-widerruf, Speicherung, Bestätigung und
Zuordnung dort). Bewusst ohne Override von layouts/form und layouts/plain, weil diese sich
zwischen 3.2.4 und 3.3.1 ändern; stattdessen die schon überschriebenen Logo-Partials und das
upstream leere submissions/_preview_tags. Vertragsnummer OKV-<Vorgangs-ID> in Link und Mail.
Beleg: tests/widerruf.test.mjs, Render-Test im Wegwerf-Container auf clserve1 (siehe PR).

## Offene Nachweise

Rails-Integration, visuelle Empfängeroberflächen und Wiederherstellung bei einem
Upstreamwechsel bleiben konkrete Betriebsprüfungen mit Testdaten. Ein grüner
Offlinecheck schließt diese Punkte nicht ab.
