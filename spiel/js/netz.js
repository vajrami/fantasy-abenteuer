// Schickt eine Anfrage an den Spielserver. Fehler kommen immer als lesbarer deutscher Satz.
export class Netzfehler extends Error {
  constructor(text, status = 0) { super(text); this.status = status; }
}
export const sendeAn = (adresse) => async (anfrage) => {
  let r, daten;
  try {
    r = await fetch(adresse, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(anfrage), signal: AbortSignal.timeout(12000),
    });
    daten = await r.json();
  } catch {
    throw new Netzfehler('Keine Verbindung zum Spiel. Prüfe dein Internet.');
  }
  if (!r.ok) throw new Netzfehler(daten.fehler || 'Der Spielserver antwortet nicht richtig.', r.status);
  return daten;
};
