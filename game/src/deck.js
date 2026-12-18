// The four lantern suits and the shared deck both duelists draw from.
// Every suit owns a colour AND a shape, so a card reads at thumbnail size.
export const SUITS = [
  { id: 'ember', name: 'EMBER', glyph: '▲', colour: '#ff7a2f', deep: '#8a2f08', gift: 'BURN +2', beats: 'grove' },
  { id: 'grove', name: 'GROVE', glyph: '◆', colour: '#3ecf6e', deep: '#14532b', gift: 'SHIELD 3', beats: 'gale' },
  { id: 'gale', name: 'GALE', glyph: '■', colour: '#b07dff', deep: '#3d1e73', gift: 'DRAW +1', beats: 'tide' },
  { id: 'tide', name: 'TIDE', glyph: '●', colour: '#38b6ff', deep: '#0b3d63', gift: 'HEAL 2', beats: 'ember' },
];

export function suitById(id) {
  return SUITS.find((suit) => suit.id === id);
}

// What a card costs to play: cheap sparks, pricey lanterns.
export function costOf(value) {
  if (value <= 4) return 1;
  if (value <= 7) return 2;
  return 3;
}

let nextCardUid = 1;

export function buildLanternDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (let value = 2; value <= 9; value += 1) {
      cards.push({
        uid: nextCardUid++,
        suit: suit.id,
        value,
        cost: costOf(value),
      });
    }
  }
  return cards;
}

// Fisher-Yates with an injectable random source, so screenshot staging
// can deal the exact same table every time.
export function shuffleDeck(cards, random = Math.random) {
  const pile = [...cards];
  for (let i = pile.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

// A tiny seeded generator (mulberry32) for reproducible demo tables.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
