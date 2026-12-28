// Speicher ohne Datenbank, nur für Tests und die Vorschau.
// "quests" ist eine einzelne Quest oder { inhalt: ..., 'quest-2': ... }
export function ramSpeicher(quests, kennwort) {
  const raeume = new Map();
  return {
    quests: async () => (quests.titel ? { inhalt: quests } : quests),
    kennwort: async () => kennwort,
    raum: async (code) => structuredClone(raeume.get(code)),
    neu: async (raum) => !raeume.has(raum.code) && !!raeume.set(raum.code, structuredClone(raum)),
    speichere: async (raum, alteVersion) => {
      if (raeume.get(raum.code)?.version !== alteVersion) return false;
      raeume.set(raum.code, structuredClone(raum));
      return true;
    },
  };
}
