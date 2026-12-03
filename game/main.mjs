// Letter Loom bootstrap: wires the screens, keyboard and mouse to the engine.
// URL presets (?shot=start|play|end&seed=N) render fixed states for screenshots:
// they are real runs of the same game code, not mockups.
import {
  ROUND_SECONDS,
  createGame,
  inFrenzy,
  startGame,
  submitWord,
  tick,
  useHint,
} from './engine.mjs';
import { renderEnd, renderPlay, renderStart } from './ui.mjs';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');

let game = createGame({ seed });
let timerId = null;

const input = document.getElementById('word-input');
const form = document.getElementById('word-form');

function stopTimer() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = window.setInterval(() => {
    if (game.status !== 'playing') {
      stopTimer();
      return;
    }
    tick(game);
    renderPlay(game);
    if (game.status === 'over') {
      stopTimer();
      renderEnd(game);
      input.disabled = true;
    }
  }, 100);
}

function playWord() {
  const word = input.value.trim();
  input.value = '';
  input.focus();
  if (!word || game.status !== 'playing') return;
  submitWord(game, word);
  if (game.status === 'over') {
    stopTimer();
    renderEnd(game);
    input.disabled = true;
    return;
  }
  renderPlay(game);
}

function beginRound() {
  stopTimer();
  game = createGame({ seed: (seed + Date.now()) % 2147483647 });
  startGame(game);
  input.disabled = false;
  input.value = '';
  input.focus();
  renderPlay(game);
  startTimer();
}

// --- Screenshot presets: deterministic states, same code path as real play. ---
function applyShotPreset() {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'start') {
    game = createGame({ seed });
    renderStart(game);
    return true;
  }
  if (shot === 'play') {
    game = createGame({ seed });
    startGame(game, 0);
    // A scripted mid-round: six valid words, combo building, ~32s left.
    // Seed 7 starts on "autumn", so the chain opens with an N word.
    const scripted = ['neighbor', 'river', 'rabbit', 'table', 'eagle', 'earth'];
    let now = 0;
    for (const word of scripted) {
      now += 4000;
      submitWord(game, word, now);
    }
    // Freeze the clock at 28 seconds left, against the real clock: the
    // 500 ms frenzy checker re-renders with Date.now(), so the start time
    // must sit 32 seconds in the real past, not in the scripted past.
    game.startedAtMs = Date.now() - (ROUND_SECONDS - 28) * 1000;
    renderPlay(game);
    return true;
  }
  if (shot === 'end') {
    game = createGame({ seed });
    startGame(game, 0);
    const scripted = ['neighbor', 'river', 'rabbit', 'table', 'eagle', 'earth', 'house', 'engine'];
    let now = 0;
    for (const word of scripted) {
      now += 3000;
      submitWord(game, word, now);
    }
    // End on time: jump the clock past the round.
    tick(game, game.startedAtMs + ROUND_SECONDS * 1000 + 1000);
    renderEnd(game);
    return true;
  }
  return false;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  playWord();
});

document.getElementById('hint-button').addEventListener('click', () => {
  if (game.status !== 'playing') return;
  const hint = useHint(game);
  if (hint) {
    input.value = hint;
    input.focus();
    input.select();
  }
  renderPlay(game);
});

document.getElementById('start-button').addEventListener('click', beginRound);
document.getElementById('again-button').addEventListener('click', beginRound);
document.getElementById('how-button').addEventListener('click', () => {
  document.getElementById('how-to').hidden = !document.getElementById('how-to').hidden;
});

// Keep the frenzy badge honest even between ticks.
window.setInterval(() => {
  if (game.status === 'playing' && inFrenzy(game)) renderPlay(game);
}, 500);

if (!applyShotPreset()) {
  game = createGame({ seed });
  renderStart(game);
}
