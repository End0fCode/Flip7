// Wertungslogik je Edition. Jede Edition beschreibt ihre Karten und rechnet
// aus einer Hand (Karten, die ein Spieler am Rundenende vor sich hat) die Punkte.
//
// Eine Hand sieht so aus:
// { bust: bool, numbers: [Zahl, ...], mods: ["+2", "x2", ...], manual: Zahl|null }
// Ist manual gesetzt, zählt nur dieser Wert (direkte Punkteeingabe).

// Gemeinsame Rechnung für Basisspiel und Flipmas:
// Zahlen addieren → bei ×2 verdoppeln → Bonus-/Geschenkkarten addieren → Flip 7 +15.
function scoreClassic(ed, hand) {
  if (hand.manual != null) return hand.manual;
  if (hand.bust) return 0;
  let sum = hand.numbers.reduce((a, b) => a + b, 0);
  if (hand.mods.includes("x2")) sum *= 2;
  for (const m of hand.mods) {
    const def = ed.mods.find((d) => d.id === m);
    if (def && def.add) sum += def.add;
  }
  if (ed.isFlip7(hand)) sum += 15;
  return sum;
}

const live = (hand) => !hand.bust && hand.manual == null;

const EDITIONS = {
  base: {
    id: "base",
    name: "Flip 7 (Basisspiel)",
    target: 200,
    available: true,
    numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    maxCopies: 1, // gleiche Zahl doppelt = Bust
    mods: [
      { id: "+2", label: "+2", add: 2 },
      { id: "+4", label: "+4", add: 4 },
      { id: "+6", label: "+6", add: 6 },
      { id: "+8", label: "+8", add: 8, max: 2 },
      { id: "+10", label: "+10", add: 10 },
      { id: "x2", label: "×2", multiplier: true },
    ],
    isFlip7: (hand) => live(hand) && new Set(hand.numbers).size >= 7,
    score(hand) { return scoreClassic(this, hand); },
  },
  vengeance: {
    id: "vengeance",
    name: "Voll fies",
    target: 200,
    available: true,
    numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    // Lucky 13: eine zweite 13 ist erlaubt, beide zählen Punkte und für den Flip 7.
    maxCopiesFor: (n) => (n === 13 ? 2 : 1),
    copyHint: "13 zweimal antippen = Lucky 13 plus zweite 13. Unlucky 7: nur eintragen, was am Ende noch liegt.",
    mods: [
      { id: "-2", label: "−2", sub: 2 },
      { id: "-4", label: "−4", sub: 4 },
      { id: "-6", label: "−6", sub: 6 },
      { id: "-8", label: "−8", sub: 8 },
      { id: "-10", label: "−10", sub: 10 },
      { id: "/2", label: "÷2", half: true },
    ],
    options: [
      { id: "mega", label: "Mega-Fies-Variante",
        hint: "Minuspunkte möglich, Malus auch gegen Verzockte, Flip 7 kann 15 Punkte bei jemand anderem abziehen" },
    ],
    // Mega-Fies: Maluskarten zählen auch bei Bust
    modsWhenBust: (opts) => !!(opts && opts.mega),
    isFlip7: (hand) => live(hand) && hand.numbers.length >= 7,
    // Reihenfolge laut Anleitung: Zahlen addieren → ÷2 (abgerundet) → Minuspunkte → nicht unter 0 → Flip 7 +15
    score(hand, opts = {}) {
      if (hand.manual != null) return hand.manual;
      const mega = !!opts.mega;
      const minus = hand.mods.reduce((a, m) => a + ((this.mods.find((d) => d.id === m) || {}).sub || 0), 0);
      if (hand.bust) return mega ? -minus : 0;
      const flip7 = this.isFlip7(hand);
      // Die Null: alle Zahlenkarten sind 0 wert, außer bei einem Flip 7
      let sum = hand.numbers.includes(0) && !flip7 ? 0 : hand.numbers.reduce((a, b) => a + b, 0);
      if (hand.mods.includes("/2")) sum = Math.floor(sum / 2);
      sum -= minus;
      if (!mega) sum = Math.max(0, sum);
      if (flip7 && !(mega && hand.flip7Target)) sum += 15;
      return sum;
    },
  },
  flipmas: {
    id: "flipmas",
    name: "12 Days of Flipmas",
    target: 200,
    available: true,
    numbers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    // Mit Geschenkpapier darf eine Zahl doppelt liegen; beide zählen Punkte und für den Flip 7.
    maxCopies: 2,
    copyHint: "Zahl zweimal antippen = verpackte doppelte Karte (Geschenkpapier)",
    mods: [
      { id: "+2", label: "+2", add: 2 },
      { id: "+4", label: "+4", add: 4 },
      { id: "+6", label: "+6", add: 6 },
      { id: "+8", label: "+8", add: 8 },
      { id: "+10", label: "+10", add: 10 },
      { id: "x2", label: "×2", multiplier: true },
      // Geschenkkarte: Spieler steigt aus und bekommt +10 extra (nicht verdoppelt). Höchstens eine pro Spieler.
      { id: "gift", label: "Geschenk +10", add: 10, wide: true },
    ],
    isFlip7: (hand) => live(hand) && hand.numbers.length >= 7,
    score(hand) { return scoreClassic(this, hand); },
  },
};

function emptyHand() {
  return { bust: false, numbers: [], mods: [], manual: null, flip7Target: null };
}

// Punkte aller Spieler einer Runde, inkl. Effekte zwischen Spielern
// (Mega-Fies: Flip 7 zieht einem anderen Spieler 15 Punkte ab).
function roundScores(ed, hands, playerIds, opts = {}) {
  const scores = Object.fromEntries(playerIds.map((id) => [id, ed.score(hands[id], opts)]));
  for (const id of playerIds) {
    const h = hands[id];
    if (h.flip7Target && opts.mega && ed.isFlip7(h) && scores[h.flip7Target] != null) scores[h.flip7Target] -= 15;
  }
  return scores;
}

if (typeof module !== "undefined") module.exports = { EDITIONS, emptyHand, roundScores };
