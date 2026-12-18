# ADR 0003: Produktionsbundle mit Minify

Status: entschieden (18.12.2026, Maintainer). Ändert `target.md` (esbuild-Optionen) und das Größenbudget.

## Kontext

- Das Budget (750 KB roh, 195 KB gzip) war am 18.12. bis auf 9 KB roh und 7 KB gzip ausgeschöpft: `index.html` 758 925 B roh, 192 433 B gzip.
- Als Nächstes kommen die Sprengkammern (Kettenreaktion, Backlog-Idee 7) mit grob 20 KB Code und Kammerdaten.
- Der Maintainer hat drei Wege abgewogen: Minify einschalten, dafür etwas streichen, Budget anheben. Entschieden: Minify.

## Entscheidung

- Der **Produktionsbuild** (`index.html`) läuft mit `minifyWhitespace` und `minifySyntax`. **Keine** Umbenennung (`minifyIdentifiers` bleibt aus): Namen in Fehlermeldungen und im Fehlerprotokoll bleiben lesbar.
- Der **Testbuild** (`dist/index.test.html`) bleibt unminifiziert. Die Test-API `window.__lv` und die Ausdrücke in `__ev` hängen an den Quellnamen und an Deklarationen, die `minifySyntax` zusammenlegen oder einsetzen könnte.
- **Budget gesenkt** auf 530 KB roh und 178 KB gzip (`tests/static.mjs`). Stand nach dem Umstellen: 514 429 B roh, 169 615 B gzip. Der Rest von rund 16 KB roh und 8 KB gzip ist für die Sprengkammern vorgesehen. Danach gilt die Ratsche wie bisher.

## Begründung

- Verhaltensneutral: Leerraum und Syntax-Vereinfachungen ändern die Semantik nicht. Geprüft mit `tests/prod.mjs` (Chromium und Firefox, echte CSP), `tests/upgrade.mjs`, `tests/offline.mjs`; Golden Master und Bildvergleich laufen auf dem Testbuild und sind unverändert.
- Spart 32 % roh und 12 % gzip, ohne Spielinhalt zu streichen oder die Ratsche zu brechen.

## Konsequenzen

- Prod- und Testbuild unterscheiden sich jetzt auch in der Form. `tests/prod.mjs` ist der Test, der das ausgelieferte Bundle startet; er bleibt Pflicht in der CI.
- Zeilennummern in Fehlermeldungen aus dem Produktionsbuild sind wenig aussagekräftig (fast alles steht in wenigen Zeilen). Funktionsnamen im Stack bleiben erhalten.
- Diffs von `index.html` sind unlesbar; sie waren schon zugeklappt (ADR 0002).
