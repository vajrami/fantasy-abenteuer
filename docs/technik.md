# Technik

- Webseite: HTML, CSS, JavaScript, ohne Installation für Spieler
- Veröffentlichung: GitHub Pages aus dem Ordner `spiel/`, automatisch bei jeder Änderung auf `main` (`.github/workflows/webseite.yml`). Bei kostenlosem GitHub-Konto muss das Repo dafür öffentlich sein.
- Online-Speicher: Supabase, Tabellen `raeume` und `einstellungen`, Edge Function `spiel`
- Ein Raum pro Spielrunde, Beitritt per Raumcode
- Der Browser braucht keinen Supabase-Schlüssel, er spricht nur mit der Edge Function
