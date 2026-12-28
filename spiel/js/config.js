// Adresse des Spielservers (Supabase Edge Function). Kein Schlüssel nötig.
const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
export const SERVER = lokal ? '/api' : 'https://cujffqdfzgyvatzrjxan.supabase.co/functions/v1/spiel';

// Name des Spiels auf der Startseite
export const SPIEL = { name: 'Im Auftrag des Königs', untertitel: 'Ein Abenteuer für einen Spielleiter und 1 bis 5 Helden' };
