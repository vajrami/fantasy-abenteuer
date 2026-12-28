// Adresse des Spielservers (Supabase Edge Function). Kein Schlüssel nötig.
const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
export const SERVER = lokal ? '/api' : 'https://cujffqdfzgyvatzrjxan.supabase.co/functions/v1/spiel';
