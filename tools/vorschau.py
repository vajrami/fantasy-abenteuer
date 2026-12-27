# Baut aus spiel/ eine einzelne HTML-Datei für die Vorschau.
import re,pathlib
w=pathlib.Path(__file__).resolve().parent.parent/'spiel'
r=lambda p:(w/p).read_text(encoding='utf-8')
js=re.sub(r'^import .*\n','',r('js/regeln.js')+r('js/ansicht.js'),flags=re.M).replace('export ','')
html=f'''<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Die letzte Laterne</title>
<style>{r('css/stil.css')}</style></head><body><main id="spiel"></main><script type="module">
{js}
starte(document.getElementById('spiel'),{r('daten/abenteuer-01.json')},{r('daten/helden.json')},{__import__('json').dumps(r('bilder/karte.svg'))});
</script></body></html>'''
pathlib.Path('/tmp/vorschau.html').write_text(html,encoding='utf-8')
