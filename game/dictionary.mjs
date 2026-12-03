// Letter Loom dictionary: word lookup, chain rules and hints.
// All validation is local: no network, no fetch, just the curated word list.
import { WORDS, WORD_SET } from './words.mjs';

// Letters that pay a rarity bonus inside a word.
export const RARE_LETTERS = new Set(['j', 'q', 'x', 'z']);
export const UNCOMMON_LETTERS = new Set(['k', 'v', 'w', 'y']);

/** A small deterministic PRNG (mulberry32) so seeded games replay the same way. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** True when the word is in the game's dictionary (3-8 letters, a-z only). */
export function isKnownWord(word) {
  if (typeof word !== 'string') return false;
  const w = word.trim().toLowerCase();
  if (w.length < 3 || w.length > 8) return false;
  if (!/^[a-z]+$/.test(w)) return false;
  return WORD_SET.has(w);
}

/** The letter the next word must start with: the last letter of the last played word. */
export function requiredLetter(lastWord) {
  return lastWord.slice(-1);
}

/**
 * Check a candidate word against the chain.
 * Returns { ok: true } or { ok: false, reason } where reason is one of
 * 'unknown' (not in the dictionary), 'wrong-letter' (does not start with the
 * required letter) or 'repeat' (already played this round).
 */
export function checkWord(candidate, lastWord, usedWords) {
  const word = String(candidate || '').trim().toLowerCase();
  if (!isKnownWord(word)) return { ok: false, word, reason: 'unknown' };
  if (lastWord && word[0] !== requiredLetter(lastWord)) {
    return { ok: false, word, reason: 'wrong-letter', expected: requiredLetter(lastWord) };
  }
  if (usedWords.has(word)) return { ok: false, word, reason: 'repeat' };
  return { ok: true, word };
}

/** Rarity bonus points for a word: rare letters pay extra. */
export function rarityBonus(word) {
  let bonus = 0;
  for (const ch of word) {
    if (RARE_LETTERS.has(ch)) bonus += 8;
    else if (UNCOMMON_LETTERS.has(ch)) bonus += 3;
  }
  return bonus;
}

/** Pick a random start word whose last letter has plenty of follow-ups. */
export function pickStartWord(random) {
  const pool = WORDS.filter((w) => w.length >= 5 && w.length <= 6);
  return pool[Math.floor(random() * pool.length)];
}

/** Pick the round's golden letter: a common-ish letter, never a rare one. */
export function pickGoldenLetter(random) {
  const letters = 'abcdefghilmnoprst';
  return letters[Math.floor(random() * letters.length)];
}

/**
 * Suggest a valid next word for a hint: prefers longer words, then ones that
 * use the golden letter. Returns null when no unused word fits.
 */
export function suggestNextWord(lastWord, usedWords, goldenLetter) {
  const need = requiredLetter(lastWord);
  const options = WORDS.filter((w) => w[0] === need && !usedWords.has(w));
  if (options.length === 0) return null;
  options.sort((a, b) => {
    const ga = a.includes(goldenLetter) ? 1 : 0;
    const gb = b.includes(goldenLetter) ? 1 : 0;
    if (gb !== ga) return gb - ga;
    return b.length - a.length;
  });
  return options[0];
}
