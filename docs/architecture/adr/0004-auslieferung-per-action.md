# ADR 0004: Auslieferung per Action, `index.html` nicht mehr im Repo

Status: entschieden (19.12.2026, Maintainer). Löst ADR 0002 ab (dort Variante b, damals verworfen).

## Kontext

- ADR 0002 nannte als Auslöser für eine Neubewertung: „Konflikte in `index.html` kosten regelmäßig Zeit“. Das ist eingetreten. Seit dem 18.12. lösen Threads Konflikte selbst; fast jeder parallele PR konfligiert in `index.html` (minifiziert seit ADR 0003, also nie von Hand lösbar) und meist zusätzlich in `tools/arch/moves.json`.
- Der Maintainer will dauerhaft weniger Konflikte und hat am 19.12. beide Ursachen zum Umbau freigegeben: `moves.json` wird ein Ordner (eigener PR) und `index.html` wird nicht mehr committet.
- Das zweite Argument von ADR 0002 trägt nicht mehr: `tests/upgrade.mjs` und `tests/pixels.mjs` vergleichen seit #192/#193 ohnehin mit einem frisch gebauten Testbuild von `main` (`tools/old.mjs`), nicht mit der committeten Datei.

## Entscheidung

- **`.github/workflows/deploy.yml`** baut nach jedem Merge auf `main` (und von Hand) `index.html`, prüft sie (`tests/static.mjs`, `tests/prod.mjs` mit echter CSP) und liefert über GitHub Pages aus. Pages-Quelle: **„GitHub Actions“**.
- Ausgeliefert wird nur, was das Spiel braucht: `index.html`, `sw.js`, `manifest.json`, Icons, `fonts/`, `audio/`.
- **`index.html` wird nicht mehr committet** (`.gitignore`), die CI-Prüfung „Bundle aktuell“ entfällt.
- Schlägt Bauen oder Prüfen fehl, wird nichts hochgeladen; `deploy-pages` schaltet erst nach vollständigem Upload um. **Live bleibt dann die alte Version.** Zwei Auslieferungen laufen nie gleichzeitig.
- Fremde Actions sind auf einen Commit festgelegt und mindestens zwei Wochen alt (wie bei Paketen): `upload-pages-artifact` v5.0.0, `deploy-pages` v5.0.1.

## Übergang ohne Ausfall

Wird `index.html` aus `main` gelöscht, während Pages noch „Deploy from a branch“ ist, liefert Pages eine Seite ohne Spiel aus. Deshalb in drei Schritten:

1. **PR „Auslieferung per Action“** (nur `deploy.yml` und dieses ADR): `index.html` bleibt noch im Repo. Solange die Quelle noch „Branch“ ist, überspringt der Workflow das Ausliefern.
2. **Maintainer stellt um:** Settings → Pages → Source: „GitHub Actions“, dann Actions → „Auslieferung“ → „Run workflow“. Live ist danach dieselbe Seite, nur aus der Action gebaut. Kurz zwischen Umstellen und fertigem Lauf gilt: Die installierte App startet ohnehin aus ihrem Speicher, wenn der Server einen Fehler liefert (`sw.js`).
3. **PR „index.html nicht mehr im Repo“**: löscht die Datei, `.gitignore`, CI und Doku. Seine CI prüft die Pages-Quelle und bleibt rot, solange Schritt 2 fehlt. Erst dann mergen.

## Begründung

- Parallele PRs berühren `index.html` nicht mehr; der häufigste Konflikt fällt weg. Quelle und Bundle können nicht auseinanderlaufen.
- Das Risiko aus ADR 0002 („ein zweiter Weg, auf dem das Spiel kaputtgehen kann“) ist begrenzt: Ein Fehler im Workflow verhindert nur das Neue, er nimmt das Alte nicht weg. Die Prüfung vor dem Ausliefern ist dieselbe wie in der PR-CI (`prod.mjs`).

## Konsequenzen

- „Was live ist“ steht nicht mehr wörtlich im Repo. Es ist der Build des `main`-Commits, den der letzte grüne Lauf von „Auslieferung“ nennt. Nachbauen: `node tools/build.mjs` auf diesem Commit.
- Für `file://` und das Artefakt: `index.html` von der Live-Seite speichern oder selbst bauen.
- Lokal nach `git pull` einmal `node tools/build.mjs`, bevor Tests laufen (`tests/static.mjs` und `tests/prod.mjs` lesen die gebaute Datei).
- Schlägt „Auslieferung“ fehl, kommt eine Mail von GitHub; das Spiel bleibt auf dem letzten Stand.
