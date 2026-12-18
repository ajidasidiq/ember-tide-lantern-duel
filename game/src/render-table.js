// Building the table: card faces, life bars, energy orbs and banners.
// Rendering only — every rule lives in rules.js, every choice in main.js.
import { suitById } from './deck.js';

// One readable card face: huge value, big suit shape, cost orbs, gift word.
export function buildCardFace(card, options = {}) {
  const suit = suitById(card.suit);
  const node = document.createElement('button');
  node.type = 'button';
  node.className = `card suit-${card.suit}${options.small ? ' card-small' : ''}`;
  node.dataset.uid = String(card.uid);
  node.style.setProperty('--suit', suit.colour);
  node.style.setProperty('--suit-deep', suit.deep);
  node.setAttribute('aria-label', `${suit.name} ${card.value}, cost ${card.cost}`);

  const corner = document.createElement('span');
  corner.className = 'card-corner';
  corner.textContent = `${card.value}${suit.glyph}`;

  const bigValue = document.createElement('span');
  bigValue.className = 'card-value';
  bigValue.textContent = String(card.value);

  const bigGlyph = document.createElement('span');
  bigGlyph.className = 'card-glyph';
  bigGlyph.textContent = suit.glyph;

  const suitName = document.createElement('span');
  suitName.className = 'card-suit-name';
  suitName.textContent = suit.name;

  const foot = document.createElement('span');
  foot.className = 'card-foot';
  const orbs = document.createElement('span');
  orbs.className = 'cost-orbs';
  orbs.textContent = '●'.repeat(card.cost);
  orbs.title = `Cost ${card.cost} energy`;
  const gift = document.createElement('span');
  gift.className = 'card-gift';
  gift.textContent = suit.gift;
  foot.append(orbs, gift);

  node.append(corner, bigGlyph, bigValue, suitName, foot);
  if (options.keyHint) {
    const hint = document.createElement('span');
    hint.className = 'card-key';
    hint.textContent = options.keyHint;
    node.appendChild(hint);
  }
  return node;
}

export function renderLifeBar(fillNode, labelNode, duelist, maxLife) {
  const pct = Math.max(0, Math.min(100, (duelist.life / maxLife) * 100));
  fillNode.style.width = `${pct}%`;
  fillNode.classList.toggle('life-low', pct <= 30);
  labelNode.textContent = `${duelist.life} / ${maxLife}`;
}

export function renderEnergyOrbs(host, energy, spent) {
  host.replaceChildren();
  for (let i = 0; i < energy; i += 1) {
    const orb = document.createElement('span');
    orb.className = `energy-orb${i < spent ? ' orb-spent' : ''}`;
    host.appendChild(orb);
  }
}

export function renderShieldBadge(node, shield) {
  node.textContent = shield > 0 ? `🛡 ${shield}` : '';
  node.classList.toggle('shield-on', shield > 0);
}

// The live combo preview: every bonus named, so each pick teaches the game.
export function renderComboPreview(host, scored, cardCount) {
  if (cardCount === 0) {
    host.innerHTML = '<span class="preview-empty">Pick 1–3 lanterns — pair, run, flush and counter all stack</span>';
    return;
  }
  const chips = scored.parts
    .map((part) => `<span class="preview-chip">${part.label}</span>`)
    .join('');
  host.innerHTML = `${chips}<span class="preview-total">POWER ${scored.power}</span>`;
}
