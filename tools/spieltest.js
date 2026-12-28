// Spieltest im echten Browser: ein Spielleiter und mehrere Handys gleichzeitig, am Testserver.
// node tools/spieltest.js [Zahl der Helden, 1 bis 5] [Ordner für Bilder]
// Braucht Playwright (in der Cloud-Umgebung schon da). Läuft nicht bei node --test mit.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const anzahl = Number(process.argv[2] || 3);
assert.ok(anzahl >= 1 && anzahl <= 5, 'Bitte 1 bis 5 Helden angeben.');
const ordner = path.resolve(process.argv[3] || '/tmp/spieltest');
const port = process.env.PORT || '8123';
const seite = `http://localhost:${port}/`;
const NAMEN = ['Ada', 'Bruno', 'Cleo', 'Dorin', 'Edda'];
fs.mkdirSync(ordner, { recursive: true });

const server = spawn(process.execPath, [path.join(import.meta.dirname, 'server.js')], { env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] });
// Gleich zuhören, sonst wird ein früher Absturz des Servers verpasst.
const bereit = new Promise((gut, schlecht) => { server.stdout.once('data', gut); server.once('exit', () => schlecht(new Error(`Testserver startet nicht. Ist Port ${port} belegt?`))); });
bereit.catch(() => {});
const browser = await chromium.launch();
const fehler = [], geraete = [];

async function handy(name) {
  // Jedes Handy hat seinen eigenen Speicher, wie im echten Leben.
  const kontext = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 740 } });
  const p = await kontext.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => fehler.push(`${name}: ${e.message}`));
  const g = {
    name, p,
    knopf: (text, genau = true) => p.getByRole('button', { name: text, exact: genau }).first().click(),
    tab: (text) => p.locator('nav button', { hasText: text }).click(),
    bild: async (was) => {
      await p.screenshot({ path: path.join(ordner, `${was}-${name}.png`), fullPage: true });
      const breite = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (breite > 0) fehler.push(`${name}, ${was}: Seite ist ${breite} px zu breit`);
    },
  };
  geraete.push(g);
  return g;
}
const schritt = (text) => console.log(`✓ ${text}`);

try {
  await bereit;

  const leiter = await handy('Leiter');
  await leiter.p.goto(seite);
  await leiter.knopf('Ich bin der Spielleiter');
  await leiter.p.locator('#kennwort').fill('test');
  await leiter.knopf('Weiter');
  const code = (await leiter.p.locator('.einladung .code').textContent()).trim();
  schritt(`Raum ${code} angelegt`);

  const helden = [];
  for (const name of NAMEN.slice(0, anzahl)) {
    const g = await handy(name);
    await g.p.goto(`${seite}?raum=${code}`);
    await g.knopf('Weiter');
    await g.p.locator('#name').fill(name);
    await g.p.locator('.heldenwahl button:enabled').first().click();
    await g.knopf('Mitspielen');
    await g.p.getByText('Du bist dabei.').waitFor();
    helden.push(g);
  }
  await leiter.p.getByText(`Dabei: ${anzahl} von 5`).waitFor();
  schritt(`${anzahl} Helden beigetreten`);
  await leiter.bild('1-lobby');
  await leiter.knopf('Quest starten');
  await Promise.all(helden.map((g) => g.p.getByText('Du bist dabei.').waitFor({ state: 'detached' })));
  schritt('Quest läuft auf allen Handys');

  // Jeder Held bekommt seine eigene geheime Nachricht. Kein anderer darf sie erhalten.
  await leiter.tab('Post');
  for (const g of helden) {
    await leiter.knopf(g.name);
    await leiter.knopf('Geheim', false);
    await leiter.p.locator('#entwurf').fill(`Geheim nur für ${g.name}`);
    await leiter.knopf(`An ${g.name} senden`);
    await leiter.p.locator('article.brief', { hasText: `Geheim nur für ${g.name}` }).waitFor();
    // Der Empfänger bleibt stehen, damit die nächste geheime Nachricht nicht an alle geht.
    await leiter.p.getByRole('button', { name: `An ${g.name} senden`, exact: true }).waitFor();
  }
  for (const g of helden) {
    await g.tab('Post');
    await g.p.locator('button.brief.zu').first().waitFor();
    assert.equal(await g.p.locator('button.brief.zu').count(), 1, `${g.name} hat nicht genau eine neue Nachricht`);
    await g.bild('2-post-zu');
    await g.p.locator('button.brief.zu').click();
    await g.p.getByText(`Geheim nur für ${g.name}`).waitFor();
    // Auch in den Daten vom Server darf nichts Fremdes stehen, nicht nur auf dem Bildschirm.
    const roh = await g.p.evaluate(async () => (await fetch('/api', {
      method: 'POST', body: JSON.stringify({ art: 'stand', ...JSON.parse(localStorage.getItem('koenig-platz')) }),
    })).text());
    for (const x of helden) assert.equal(roh.includes(`Geheim nur für ${x.name}`), x === g, `Falsche Post in den Daten von ${g.name} (${x.name})`);
  }
  await leiter.p.waitForFunction((n) => [...document.querySelectorAll('article.brief small')].filter((x) => /, gelesen$/.test(x.textContent)).length === n, anzahl);
  schritt('Geheime Post kommt nur beim Richtigen an, der Leiter sieht "gelesen"');

  // Flüstern zurück und Verbindung kurz weg
  const erster = helden[0];
  await erster.p.locator('#fluestern').fill('Ich traue dem König nicht');
  await erster.knopf('Flüstern');
  await leiter.p.getByText('Ich traue dem König nicht').waitFor();
  schritt('Flüstern kommt beim Leiter an');
  await erster.p.context().setOffline(true);
  await erster.p.getByText('Keine Verbindung').waitFor();
  await leiter.knopf(erster.name);
  await leiter.p.locator('#entwurf').fill('Während du weg warst');
  await leiter.knopf(`An ${erster.name} senden`);
  await erster.p.context().setOffline(false);
  await erster.p.locator('button.brief.zu').first().waitFor({ timeout: 15000 });
  schritt('Post kommt nach einem Verbindungsabbruch nach');

  for (const g of helden) for (const t of ['Held', 'Post', 'Würfeln', 'Dorf']) { await g.tab(t); await g.bild(`3-${t}`); }
  for (const t of ['Jetzt', 'Orte', 'Spielfeld', 'Helden', 'Post', 'Regeln']) { await leiter.tab(t); await leiter.bild(`3-${t}`); }
  assert.deepEqual(fehler, [], 'Fehler auf den Seiten');
  schritt('Alle Ansichten ohne Fehler und nicht zu breit');
  console.log(`\nBestanden mit ${anzahl} Helden. Bilder: ${ordner}`);
} catch (e) {
  for (const g of geraete) await g.p.screenshot({ path: path.join(ordner, `fehler-${g.name}.png`) }).catch(() => {});
  console.error(`\n✗ ${e.message}\n${fehler.join('\n')}\nBilder: ${ordner}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}
