// Motion helpers: floating damage numbers, table shake, and the lantern
// confetti that rains when the duel is won. Pure DOM, no libraries.

export function floatText(host, text, className) {
  const node = document.createElement('div');
  node.className = `floater ${className}`;
  node.textContent = text;
  host.appendChild(node);
  node.addEventListener('animationend', () => node.remove());
}

export function shakeTable(stage) {
  stage.classList.remove('shake');
  // Restart the CSS animation even if it ran a moment ago.
  void stage.offsetWidth;
  stage.classList.add('shake');
}

export function pulseElement(node) {
  node.classList.remove('pulse');
  void node.offsetWidth;
  node.classList.add('pulse');
}

// A burst of glowing lantern dots in the four suit colours.
export function lanternConfetti(host, count = 90) {
  const colours = ['#ff7a2f', '#3ecf6e', '#b07dff', '#38b6ff', '#ffd94d'];
  for (let i = 0; i < count; i += 1) {
    const dot = document.createElement('div');
    dot.className = 'confetti-dot';
    const size = 6 + Math.random() * 10;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.background = colours[i % colours.length];
    dot.style.animationDelay = `${Math.random() * 0.9}s`;
    dot.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
    host.appendChild(dot);
    dot.addEventListener('animationend', () => dot.remove());
  }
}

// Stagger the deal: each card slides in a beat after the one before it.
export function dealIn(cards) {
  cards.forEach((node, index) => {
    node.style.animationDelay = `${index * 90}ms`;
    node.classList.add('dealt');
  });
}
