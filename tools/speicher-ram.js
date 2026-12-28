// Speicher ohne Datenbank, nur für Tests und die Vorschau.
export function ramSpeicher(inhalt, kennwort) {
  const raeume = new Map();
  return {
    inhalt: async () => inhalt,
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
