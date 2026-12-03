// Letter Loom UI: screens, chain tiles, timer bar, score, feedback.
// The engine owns the rules; this file only turns state into DOM.
import {
  MAX_HINTS,
  MAX_STRIKES,
  gameSummary,
  inFrenzy,
  timeLeftMs,
} from './engine.mjs';
import { requiredLetter } from './dictionary.mjs';

const BEST_KEY = 'letter-loom-best-score';

export function loadBestScore() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    if (score > loadBestScore()) window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or no storage: the score still shows for this round.
  }
}

function el(id) {
  return document.getElementById(id);
}

function showScreen(name) {
  for (const screen of document.querySelectorAll('.screen')) {
    screen.classList.toggle('active', screen.id === `screen-${name}`);
  }
}

/** Render the played chain as word tiles, newest last, with the start word marked. */
export function renderChain(game) {
  const list = el('chain');
  list.innerHTML = '';
  game.chain.forEach((word, i) => {
    const tile = document.createElement('li');
    tile.className = 'chain-word' + (i === 0 ? ' chain-start' : '');
    tile.textContent = word;
    list.appendChild(tile);
    if (i < game.chain.length - 1) {
      const arrow = document.createElement('li');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      list.appendChild(arrow);
    }
  });
}

function renderStrikes(game) {
  el('strikes').textContent = '✕'.repeat(game.strikes) + '·'.repeat(MAX_STRIKES - game.strikes);
  el('strikes').classList.toggle('danger', game.strikes >= 2);
}

export function renderHud(game, nowMs = Date.now()) {
  const seconds = Math.ceil(timeLeftMs(game, nowMs) / 1000);
  el('timer').textContent = `${seconds}s`;
  el('timer').classList.toggle('frenzy', inFrenzy(game, nowMs));
  el('timer-bar').style.width = `${(timeLeftMs(game, nowMs) / game.durationMs) * 100}%`;
  el('timer-bar').classList.toggle('frenzy', inFrenzy(game, nowMs));
  el('score').textContent = String(game.score);
  el('combo').textContent = game.streak >= 3 ? `COMBO x${game.streak >= 9 ? 4 : game.streak >= 6 ? 3 : 2}` : '—';
  el('combo').classList.toggle('hot', game.streak >= 3);
  el('next-letter').textContent = requiredLetter(game.lastWord).toUpperCase();
  el('golden-letter').textContent = game.goldenLetter.toUpperCase();
  el('hint-count').textContent = `${game.hintsLeft}/${MAX_HINTS}`;
  el('frenzy-badge').hidden = !inFrenzy(game, nowMs);
  renderStrikes(game);
  renderChain(game);
}

function renderFeedback(game) {
  const box = el('feedback');
  if (!game.lastEvent) {
    box.textContent = '';
    return;
  }
  box.textContent = game.lastEvent.message;
  box.className = `feedback ${game.lastEvent.kind}`;
}

export function renderStart(game) {
  showScreen('start');
  el('start-golden').textContent = game.goldenLetter.toUpperCase();
  el('start-word').textContent = game.startWord;
  el('start-letter').textContent = requiredLetter(game.startWord).toUpperCase();
  el('best-score').textContent = String(loadBestScore());
}

export function renderPlay(game, nowMs = Date.now()) {
  showScreen('play');
  renderHud(game, nowMs);
  renderFeedback(game);
}

export function renderEnd(game) {
  showScreen('end');
  const s = gameSummary(game);
  const previousBest = loadBestScore();
  saveBestScore(s.score);
  el('final-score').textContent = String(s.score);
  el('final-words').textContent = String(s.wordsPlayed);
  el('final-streak').textContent = String(s.bestStreak);
  el('final-longest').textContent = s.longestWord;
  el('final-best').textContent = String(loadBestScore());
  el('end-reason').textContent =
    s.endReason === 'time' ? "Time's up — the loom rests." : 'Three strikes — the thread snapped.';
  el('end-chain').textContent = s.chain.join(' → ');
  const badge = el('end-badge');
  if (s.score > previousBest && s.score > 0) {
    badge.textContent = '★ NEW BEST SCORE ★';
    badge.hidden = false;
  } else {
    badge.hidden = true;
  }
}

export function render(game, nowMs = Date.now()) {
  if (game.status === 'ready') renderStart(game);
  else if (game.status === 'playing') renderPlay(game, nowMs);
  else renderEnd(game);
}
