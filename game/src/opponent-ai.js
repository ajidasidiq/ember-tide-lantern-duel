// Wren, the rival lantern-keeper. She commits to a combo at the start of
// each round and telegraphs it honestly: her dominant suit and a power
// band. Reading that telegraph and countering it is the heart of the game.
import { suitById } from './deck.js';
import { MAX_COMBO_CARDS, scoreCombo } from './rules.js';

// Every affordable subset of a hand, smallest first.
export function affordableCombos(hand, energy) {
  const combos = [];
  const walk = (start, picked, spent) => {
    if (picked.length > 0) combos.push([...picked]);
    if (picked.length === MAX_COMBO_CARDS) return;
    for (let i = start; i < hand.length; i += 1) {
      if (spent + hand[i].cost > energy) continue;
      picked.push(hand[i]);
      walk(i + 1, picked, spent + hand[i].cost);
      picked.pop();
    }
  };
  walk(0, [], 0);
  return combos;
}

// Wren weighs raw power, keeps a little energy thrift, and values the
// gift her suit would grant. Early rounds she plays loosely; as the duel
// deepens she sharpens toward her best line.
export function chooseRivalPlay(hand, energy, round, random = Math.random) {
  const options = affordableCombos(hand, energy).map((cards) => {
    const scored = scoreCombo(cards);
    const giftValue = { ember: 2, tide: 2, grove: 2.5, gale: 1.5 }[scored.dominant] || 0;
    return { cards, scored, worth: scored.power + giftValue - scored.cost * 0.4 };
  });
  options.sort((a, b) => b.worth - a.worth);
  const sharpness = Math.min(1, 0.35 + round * 0.12);
  const poolSize = Math.max(1, Math.round(options.length * (1 - sharpness) * 0.45));
  const pick = options[Math.floor(random() * Math.min(poolSize, options.length))];
  return pick;
}

// The honest telegraph shown to the player before they commit.
export function telegraphIntent(rivalPlay) {
  const suit = suitById(rivalPlay.scored.dominant);
  const power = rivalPlay.scored.power;
  const low = Math.max(2, power - 2);
  const high = power + 2;
  const counter = ['ember', 'grove', 'gale', 'tide']
    .map(suitById)
    .find((candidate) => candidate.beats === suit.id);
  return {
    suit,
    low,
    high,
    counter,
    text: `Wren telegraphs ${suit.glyph} ${suit.name} · power ${low}–${high}`,
    hint: `Counter with ${counter.glyph} ${counter.name} for +5`,
  };
}
