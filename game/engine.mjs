// Letter Loom engine: the 60-second word-chain round, pure state, no DOM.
// Scoring: length x 10 + rarity bonus, times the combo multiplier, times 2 for
// a word using the golden letter, times 2 again during the final-10-seconds frenzy.
// A mistake (unknown word, wrong starting letter, repeat) costs a strike and
// breaks the combo. Three strikes, or the timer, end the round.
import {
  checkWord,
  pickGoldenLetter,
  pickStartWord,
  rarityBonus,
  requiredLetter,
  seededRandom,
  suggestNextWord,
} from './dictionary.mjs';

export const ROUND_SECONDS = 60;
export const FRENZY_SECONDS = 10;
export const MAX_STRIKES = 3;
export const MAX_HINTS = 3;
export const HINT_COST = 15;

/** Combo multiplier from the current valid-word streak: 1, 2, 3, then 4. */
export function comboMultiplier(streak) {
  if (streak >= 9) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

/** Points for one accepted word, before the caller adds them to the score. */
export function scoreWord(word, streak, goldenLetter, frenzy) {
  const base = word.length * 10 + rarityBonus(word);
  let points = base * comboMultiplier(streak);
  if (word.includes(goldenLetter)) points *= 2;
  if (frenzy) points *= 2;
  return points;
}

/** Start a fresh round. `seed` makes the start word and golden letter replayable. */
export function createGame({ seed = 1, durationSeconds = ROUND_SECONDS } = {}) {
  const random = seededRandom(seed);
  const startWord = pickStartWord(random);
  return {
    status: 'ready', // ready | playing | over
    seed,
    startWord,
    goldenLetter: pickGoldenLetter(random),
    lastWord: startWord,
    chain: [startWord],
    usedWords: new Set([startWord]),
    score: 0,
    streak: 0,
    bestStreak: 0,
    strikes: 0,
    hintsLeft: MAX_HINTS,
    wordsPlayed: 0,
    longestWord: startWord,
    durationMs: durationSeconds * 1000,
    startedAtMs: null,
    endReason: null, // 'time' | 'strikes'
    lastEvent: null, // { kind, word, points, message } for the UI to show
  };
}

export function startGame(game, nowMs = Date.now()) {
  game.status = 'playing';
  game.startedAtMs = nowMs;
  game.lastEvent = { kind: 'start', message: `Chain from "${game.startWord}" — next word starts with "${requiredLetter(game.startWord).toUpperCase()}"!` };
  return game;
}

/** Milliseconds left on the clock; 0 once the round is over. */
export function timeLeftMs(game, nowMs = Date.now()) {
  if (game.status === 'ready') return game.durationMs;
  if (game.status === 'over') return 0;
  return Math.max(0, game.durationMs - (nowMs - game.startedAtMs));
}

/** True during the final stretch, when every word pays double. */
export function inFrenzy(game, nowMs = Date.now()) {
  return game.status === 'playing' && timeLeftMs(game, nowMs) <= FRENZY_SECONDS * 1000;
}

function endGame(game, reason) {
  game.status = 'over';
  game.endReason = reason;
  game.lastEvent = {
    kind: 'end',
    message: reason === 'time' ? "Time! The loom stops." : 'Three strikes — the thread snaps.',
  };
  return game;
}

/** Advance the clock; ends the round when time runs out. Returns true if it ended. */
export function tick(game, nowMs = Date.now()) {
  if (game.status !== 'playing') return false;
  if (timeLeftMs(game, nowMs) <= 0) {
    endGame(game, 'time');
    return true;
  }
  return false;
}

/**
 * Play a word. On success adds points and grows the chain; on failure adds a
 * strike, breaks the combo, and may end the round on the third strike.
 */
export function submitWord(game, candidate, nowMs = Date.now()) {
  if (game.status !== 'playing') return { ok: false, reason: 'not-playing' };
  if (tick(game, nowMs)) return { ok: false, reason: 'time-up' };

  const check = checkWord(candidate, game.lastWord, game.usedWords);
  if (!check.ok) {
    game.strikes += 1;
    game.streak = 0;
    const messages = {
      unknown: `"${check.word || candidate}" is not in the loom's dictionary.`,
      repeat: `"${check.word}" is already woven in. Try a fresh word!`,
    };
    const message =
      check.reason === 'wrong-letter'
        ? `It must start with "${check.expected.toUpperCase()}" — the last letter of "${game.lastWord}".`
        : messages[check.reason];
    game.lastEvent = { kind: 'strike', word: check.word, message, strikes: game.strikes };
    if (game.strikes >= MAX_STRIKES) endGame(game, 'strikes');
    return { ok: false, reason: check.reason, strikes: game.strikes, ended: game.status === 'over' };
  }

  const word = check.word;
  const streak = game.streak + 1;
  const points = scoreWord(word, streak, game.goldenLetter, inFrenzy(game, nowMs));
  game.score += points;
  game.streak = streak;
  game.bestStreak = Math.max(game.bestStreak, streak);
  game.wordsPlayed += 1;
  game.chain.push(word);
  game.usedWords.add(word);
  game.lastWord = word;
  if (word.length > game.longestWord.length) game.longestWord = word;
  game.lastEvent = {
    kind: 'word',
    word,
    points,
    combo: comboMultiplier(streak),
    golden: word.includes(game.goldenLetter),
    message: `+${points} — "${word}" weaves in!`,
  };
  return { ok: true, word, points, score: game.score, streak };
}

/**
 * Spend a hint: reveals a valid next word and deducts HINT_COST points
 * (never below zero). Returns the suggested word, or null when out of hints.
 */
export function useHint(game) {
  if (game.status !== 'playing' || game.hintsLeft <= 0) return null;
  const word = suggestNextWord(game.lastWord, game.usedWords, game.goldenLetter);
  if (!word) return null;
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - HINT_COST);
  game.lastEvent = { kind: 'hint', word, message: `Hint: try "${word}" (−${HINT_COST} pts).` };
  return word;
}

/** Summary numbers for the game-over screen. */
export function gameSummary(game) {
  return {
    score: game.score,
    wordsPlayed: game.wordsPlayed,
    bestStreak: game.bestStreak,
    longestWord: game.longestWord,
    strikes: game.strikes,
    endReason: game.endReason,
    chain: [...game.chain],
  };
}
