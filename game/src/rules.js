// Combo maths: how a chosen set of lanterns becomes clash power.
// A combo scores its raw values, then earns bonuses for shape:
// pairs, triples, runs, flushes, and countering the rival's suit.
import { suitById } from './deck.js';

export const MAX_COMBO_CARDS = 3;
export const BASE_ENERGY = 4;
export const STARTING_LIFE = 24;
export const HAND_SIZE = 5;

// The suit that dominates a combo: the one holding the most cards,
// ties broken by the single highest card.
export function dominantSuit(cards) {
  const tally = new Map();
  for (const card of cards) {
    const row = tally.get(card.suit) || { count: 0, top: 0 };
    row.count += 1;
    row.top = Math.max(row.top, card.value);
    tally.set(card.suit, row);
  }
  let best = null;
  for (const [suit, row] of tally) {
    if (!best || row.count > best.count || (row.count === best.count && row.top > best.top)) {
      best = { suit, count: row.count, top: row.top };
    }
  }
  return best ? best.suit : null;
}

function valueGroups(cards) {
  const groups = new Map();
  for (const card of cards) groups.set(card.value, (groups.get(card.value) || 0) + 1);
  return [...groups.values()];
}

function isRunOfThree(cards) {
  if (cards.length !== 3) return false;
  const values = [...new Set(cards.map((card) => card.value))].sort((a, b) => a - b);
  return values.length === 3 && values[2] - values[0] === 2;
}

// Score one combo. `counterTarget` is the suit being countered, if any:
// a combo whose dominant suit beats it earns the counter bonus.
export function scoreCombo(cards, counterTarget = null) {
  const parts = [];
  const raw = cards.reduce((sum, card) => sum + card.value, 0);
  parts.push({ label: 'Lanterns', points: raw });

  const groups = valueGroups(cards);
  if (groups.includes(3)) parts.push({ label: 'Triple +10', points: 10 });
  else if (groups.includes(2)) parts.push({ label: 'Pair +4', points: 4 });

  if (isRunOfThree(cards)) parts.push({ label: 'Run +8', points: 8 });

  const suit = dominantSuit(cards);
  const flushCount = cards.filter((card) => card.suit === suit).length;
  if (flushCount >= 2) {
    parts.push({ label: `Flush ${suitById(suit).glyph} +${(flushCount - 1) * 3}`, points: (flushCount - 1) * 3 });
  }

  if (counterTarget && suit && suitById(suit).beats === counterTarget) {
    parts.push({ label: 'COUNTER +5', points: 5 });
  }

  return {
    power: parts.reduce((sum, part) => sum + part.points, 0),
    parts,
    dominant: suit,
    cost: cards.reduce((sum, card) => sum + card.cost, 0),
  };
}

// Settle a clash. The stronger combo wounds the other duelist by the
// margin; a dead tie sparks both. The winning suit then grants its gift.
export function resolveClash(playerCards, rivalCards, playerTarget, rivalTarget) {
  const player = scoreCombo(playerCards, rivalTarget);
  const rival = scoreCombo(rivalCards, playerTarget);
  const margin = player.power - rival.power;
  const outcome = {
    player,
    rival,
    winner: margin > 0 ? 'player' : margin < 0 ? 'rival' : 'tie',
    damageToRival: 0,
    damageToPlayer: 0,
    gift: null,
  };
  if (outcome.winner === 'tie') {
    outcome.damageToPlayer = 2;
    outcome.damageToRival = 2;
    return outcome;
  }
  const winningSuit = outcome.winner === 'player' ? player.dominant : rival.dominant;
  outcome.gift = winningSuit;
  let damage = Math.min(11, Math.abs(margin) + 2);
  if (winningSuit === 'ember') damage += 2;
  if (outcome.winner === 'player') outcome.damageToRival = damage;
  else outcome.damageToPlayer = damage;
  return outcome;
}

// Shield lanterns soak damage before life does.
export function applyDamage(duelist, amount) {
  const soaked = Math.min(duelist.shield, amount);
  duelist.shield -= soaked;
  const through = amount - soaked;
  duelist.life = Math.max(0, duelist.life - through);
  return { soaked, through };
}
