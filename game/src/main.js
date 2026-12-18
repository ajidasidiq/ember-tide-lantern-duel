// Ember & Tide — Lantern Duel. Game flow: title, then round after round of
// reading Wren's telegraph, picking a combo, and clashing, until one
// duelist's life lanterns are snuffed. Win and loss screens close the loop.
import { buildLanternDeck, seededRandom, shuffleDeck, suitById } from './deck.js';
import {
  BASE_ENERGY, HAND_SIZE, MAX_COMBO_CARDS, STARTING_LIFE,
  applyDamage, resolveClash, scoreCombo,
} from './rules.js';
import { chooseRivalPlay, telegraphIntent } from './opponent-ai.js';
import {
  buildCardFace, renderComboPreview, renderEnergyOrbs,
  renderLifeBar, renderShieldBadge,
} from './render-table.js';
import { dealIn, floatText, lanternConfetti, pulseElement, shakeTable } from './animations.js';
import { sounds, toggleMute } from './audio.js';
import { bindKeyboard } from './input.js';

const $ = (id) => document.getElementById(id);
const els = {
  stage: $('stage'), round: $('round-banner'), score: $('score-banner'), deck: $('deck-banner'),
  rivalHand: $('rival-hand'), playerHand: $('player-hand'),
  intentText: $('intent-text'), intentHint: $('intent-hint'),
  rivalPlayed: $('rival-played'), playerPlayed: $('player-played'),
  versus: $('versus-badge'), message: $('clash-message'),
  preview: $('combo-preview'), orbs: $('energy-orbs'),
  play: $('play-button'), clear: $('clear-button'), sound: $('sound-button'),
  title: $('title-screen'), end: $('end-screen'),
  endEmoji: $('end-emoji'), endTitle: $('end-title'), endLine: $('end-line'), endStats: $('end-stats'),
  fx: $('fx-layer'),
  rivalFill: $('rival-life-fill'), rivalLabel: $('rival-life-label'), rivalShield: $('rival-shield'),
  playerFill: $('player-life-fill'), playerLabel: $('player-life-label'), playerShield: $('player-shield'),
};

const state = {
  phase: 'title', // title | picking | clashing | ended
  round: 1,
  deck: [],
  discard: [],
  player: freshDuelist(),
  rival: freshDuelist(),
  picks: new Set(),
  energy: BASE_ENERGY,
  rivalPlay: null,
  intent: null,
  score: 0,
  roundsWon: 0,
  bonusDraw: 0,
  random: Math.random,
};

function freshDuelist() {
  return { life: STARTING_LIFE, shield: 0, hand: [] };
}

function drawCards(duelist, count) {
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) {
      state.deck = shuffleDeck(state.discard, state.random);
      state.discard = [];
    }
    if (state.deck.length > 0) duelist.hand.push(state.deck.pop());
  }
}

function pickedCards() {
  return state.player.hand.filter((card) => state.picks.has(card.uid));
}

function spentEnergy() {
  return pickedCards().reduce((sum, card) => sum + card.cost, 0);
}

function startMatch(random = Math.random) {
  state.random = random;
  state.round = 1;
  state.score = 0;
  state.roundsWon = 0;
  state.bonusDraw = 0;
  state.player = freshDuelist();
  state.rival = freshDuelist();
  state.discard = [];
  state.deck = shuffleDeck(buildLanternDeck(), random);
  drawCards(state.player, HAND_SIZE);
  drawCards(state.rival, HAND_SIZE);
  els.title.classList.add('hidden');
  els.end.classList.add('hidden');
  beginRound(true);
}

function beginRound(first = false) {
  state.phase = 'picking';
  state.picks.clear();
  state.energy = BASE_ENERGY + (state.lastLoser === 'player' ? 1 : 0);
  state.rivalPlay = chooseRivalPlay(state.rival.hand, BASE_ENERGY, state.round, state.random);
  state.intent = telegraphIntent(state.rivalPlay);
  els.rivalPlayed.replaceChildren();
  els.playerPlayed.replaceChildren();
  els.message.textContent = first
    ? 'Wren shows her hand and her intent. Counter her suit!'
    : `Round ${state.round} — read the telegraph, then commit.`;
  renderTable(true);
  sounds.deal();
}

function renderTable(deal = false) {
  els.round.textContent = `ROUND ${state.round}`;
  els.score.textContent = `SCORE ${state.score} · WON ${state.roundsWon}`;
  els.deck.textContent = `DECK ${state.deck.length}`;
  renderLifeBar(els.rivalFill, els.rivalLabel, state.rival, STARTING_LIFE);
  renderLifeBar(els.playerFill, els.playerLabel, state.player, STARTING_LIFE);
  renderShieldBadge(els.rivalShield, state.rival.shield);
  renderShieldBadge(els.playerShield, state.player.shield);
  els.intentText.textContent = state.intent ? state.intent.text : '—';
  els.intentHint.textContent = state.intent ? state.intent.hint : '—';

  const committed = new Set((state.rivalPlay?.cards || []).map((card) => card.uid));
  els.rivalHand.replaceChildren(...state.rival.hand.map((card) => {
    const node = buildCardFace(card, { small: true });
    node.disabled = true;
    if (state.phase === 'clashing' && committed.has(card.uid)) node.classList.add('committed');
    return node;
  }));

  const spent = spentEnergy();
  const playerNodes = state.player.hand.map((card, index) => {
    const node = buildCardFace(card, { keyHint: String(index + 1) });
    if (state.picks.has(card.uid)) node.classList.add('picked');
    const affordable = state.picks.has(card.uid)
      || (spent + card.cost <= state.energy && state.picks.size < MAX_COMBO_CARDS);
    if (!affordable) node.classList.add('unaffordable');
    node.addEventListener('click', () => togglePick(card));
    return node;
  });
  els.playerHand.replaceChildren(...playerNodes);
  if (deal) dealIn([...els.rivalHand.children, ...playerNodes]);

  renderEnergyOrbs(els.orbs, state.energy, spent);
  const scored = scoreCombo(pickedCards(), state.intent?.suit.id);
  renderComboPreview(els.preview, scored, state.picks.size);
  els.play.disabled = state.phase !== 'picking' || state.picks.size === 0;
}

function togglePick(card) {
  if (state.phase !== 'picking') return;
  if (state.picks.has(card.uid)) {
    state.picks.delete(card.uid);
    sounds.unpick();
  } else if (state.picks.size >= MAX_COMBO_CARDS || spentEnergy() + card.cost > state.energy) {
    sounds.denied();
    els.message.textContent = state.picks.size >= MAX_COMBO_CARDS
      ? 'A combo holds at most 3 lanterns.'
      : 'Not enough energy for that lantern.';
    return;
  } else {
    state.picks.add(card.uid);
    sounds.pick();
  }
  renderTable();
}

function grantGift(winner, suitId) {
  const duelist = winner === 'player' ? state.player : state.rival;
  const name = winner === 'player' ? 'You gain' : 'Wren gains';
  if (suitId === 'tide') {
    duelist.life = Math.min(STARTING_LIFE, duelist.life + 2);
    return `${name} HEAL 2`;
  }
  if (suitId === 'grove') {
    duelist.shield += 3;
    return `${name} SHIELD 3`;
  }
  if (suitId === 'gale') {
    if (winner === 'player') state.bonusDraw += 1;
    else drawCards(state.rival, 1);
    return `${name} DRAW +1`;
  }
  if (suitId === 'ember') return `${name} BURN +2 damage`;
  return '';
}

function commitClash() {
  if (state.phase !== 'picking' || state.picks.size === 0) return;
  state.phase = 'clashing';
  const mine = pickedCards();
  const hers = state.rivalPlay.cards;
  const outcome = resolveClash(mine, hers, state.intent.suit.id, null);

  els.rivalPlayed.replaceChildren(...hers.map((card) => buildCardFace(card, { small: true })));
  els.playerPlayed.replaceChildren(...mine.map((card) => buildCardFace(card, { small: true })));
  pulseElement(els.versus);
  renderTable();

  const hurtRival = applyDamage(state.rival, outcome.damageToRival);
  const hurtPlayer = applyDamage(state.player, outcome.damageToPlayer);
  state.score += hurtRival.through * 10 + (outcome.winner === 'player' ? 25 : 0);
  if (outcome.winner === 'player') state.roundsWon += 1;
  state.lastLoser = outcome.winner === 'player' ? 'rival' : outcome.winner === 'rival' ? 'player' : null;

  let giftLine = '';
  if (outcome.winner !== 'tie') giftLine = grantGift(outcome.winner, outcome.gift);

  const clashLine = `Your ${outcome.player.power} vs her ${outcome.rival.power}`;
  if (outcome.winner === 'player') {
    els.message.textContent = `${clashLine} — you win the clash! ${giftLine}`;
    floatText(els.fx, `-${outcome.damageToRival} ♥`, 'hurt-rival');
    sounds.clashWin();
  } else if (outcome.winner === 'rival') {
    els.message.textContent = `${clashLine} — Wren takes it. ${giftLine}`;
    floatText(els.fx, `-${outcome.damageToPlayer} ♥`, 'hurt-player');
    shakeTable(els.stage);
    sounds.clashLose();
  } else {
    els.message.textContent = `${clashLine} — dead tie, sparks fly both ways!`;
    floatText(els.fx, 'TIE -2 ♥', 'hurt-rival');
    shakeTable(els.stage);
    sounds.tieSpark();
  }
  if (hurtRival.soaked || hurtPlayer.soaked) {
    els.message.textContent += ' Shield soaked some of it.';
  }
  renderTable();

  window.setTimeout(() => finishRound(mine, hers), 2100);
}

function finishRound(mine, hers) {
  const mineUids = new Set(mine.map((card) => card.uid));
  const hersUids = new Set(hers.map((card) => card.uid));
  state.discard.push(...mine, ...hers);
  state.player.hand = state.player.hand.filter((card) => !mineUids.has(card.uid));
  state.rival.hand = state.rival.hand.filter((card) => !hersUids.has(card.uid));

  if (state.rival.life <= 0 || state.player.life <= 0) {
    endMatch(state.rival.life <= 0);
    return;
  }
  drawCards(state.player, HAND_SIZE - state.player.hand.length + state.bonusDraw);
  state.bonusDraw = 0;
  drawCards(state.rival, HAND_SIZE - state.rival.hand.length);
  state.round += 1;
  beginRound();
}

function endMatch(playerWon) {
  state.phase = 'ended';
  renderTable();
  els.endEmoji.textContent = playerWon ? '🏆' : '🌧';
  els.endTitle.textContent = playerWon ? 'YOU WIN!' : 'WREN WINS';
  els.endLine.textContent = playerWon
    ? "Wren's lanterns gutter out. The night is yours, spark-chaser."
    : 'Your lanterns dim one by one. Wren keeps the night — this time.';
  els.endStats.innerHTML = [
    ['SCORE', state.score],
    ['ROUNDS', state.round],
    ['CLASHES WON', state.roundsWon],
    ['LIFE LEFT', `${state.player.life} ♥`],
  ].map(([label, value]) => `<div class="end-stat"><b>${value}</b>${label}</div>`).join('');
  els.end.classList.remove('hidden');
  if (playerWon) {
    lanternConfetti(els.fx);
    sounds.fanfare();
  } else {
    sounds.dirge();
  }
}

// ---- wiring ----
$('start-button').addEventListener('click', () => startMatch());
$('again-button').addEventListener('click', () => startMatch());
els.play.addEventListener('click', commitClash);
els.clear.addEventListener('click', () => { state.picks.clear(); renderTable(); });
function flipSound() {
  els.sound.textContent = toggleMute() ? 'SOUND OFF (M)' : 'SOUND ON (M)';
}
els.sound.addEventListener('click', flipSound);
bindKeyboard({
  pickSlot(index) {
    if (state.phase === 'title') return;
    const card = state.player.hand[index];
    if (card) togglePick(card);
  },
  confirm() {
    if (state.phase === 'title' || state.phase === 'ended') startMatch();
    else commitClash();
  },
  restart() { startMatch(); },
  toggleSound: flipSound,
  clearPicks() { state.picks.clear(); renderTable(); },
});

// ---- staged tables for screenshots and demos (?shot=table|win|loss) ----
// Real game states dealt from a seed, so a screenshot is an honest render.
function stageShot(kind) {
  startMatch(seededRandom(20261218));
  state.round = 3;
  state.score = 145;
  state.roundsWon = 2;
  state.player.life = 17;
  state.rival.life = 13;
  state.rival.shield = 3;
  // Pick the two strongest affordable countering lanterns to preview.
  const counterSuit = state.intent.counter.id;
  const sorted = [...state.player.hand].sort((a, b) => {
    const aBonus = a.suit === counterSuit ? 100 : 0;
    const bBonus = b.suit === counterSuit ? 100 : 0;
    return (b.value + bBonus) - (a.value + aBonus);
  });
  for (const card of sorted) {
    if (state.picks.size >= 2) break;
    if (spentEnergy() + card.cost <= state.energy) state.picks.add(card.uid);
  }
  els.message.textContent = 'Counter her suit, stack a combo, then CLASH!';
  renderTable(false);
  if (kind === 'win' || kind === 'loss') {
    state.round = 6;
    state.score = kind === 'win' ? 385 : 190;
    state.roundsWon = kind === 'win' ? 5 : 2;
    state.player.life = kind === 'win' ? 9 : 0;
    state.rival.life = kind === 'win' ? 0 : 11;
    endMatch(kind === 'win');
  }
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot === 'table' || shot === 'win' || shot === 'loss') {
  stageShot(shot);
} else {
  // Behind the title card, a real dealt table glows.
  startMatch(seededRandom(777));
  state.phase = 'title';
  els.title.classList.remove('hidden');
  renderTable(false);
}
