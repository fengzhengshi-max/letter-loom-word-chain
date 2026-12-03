# Build plan — Letter Loom (word-game-janzen-20261202)

## Competition
- Slug: `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
- Title: Build a Word Game People Want to Play — $100 USDC, entries close 2026-12-06 20:00 UTC
- Harness: program/v1. Static `game/` + `main.ts` writes `dossier.json` via
  `vendor/makefun-game.ts` (copied unchanged from kit). 3–4 screenshots, first by name is cover.
- Judge sees only the screenshot contact sheet + source outline: screenshots must show
  how-to-play, a round in progress, and the end of a round, readable when shrunk.

## Game: Letter Loom — a 60-second word-chain game
Fresh twist on the last-letter word chain (shiritori):
- Each word you play must start with the last letter of the previous word.
- **Golden letter**: each round names one golden letter; a word using it scores double.
- **Combo loom**: consecutive valid words build a x2 / x3 / x4 multiplier; any mistake breaks it.
- **Frenzy**: the last 10 seconds double all points.
- **3 strikes**: invalid word, wrong starting letter, or a repeated word costs a strike;
  3 strikes end the round early. 60-second timer.
- Score = word length x 10 x rarity bonus x combo x golden/frenzy multipliers.
- Hint button (3 per game) suggests a valid next word. Local best score in localStorage.
- Screens: start (with how-to-play panel: rules, controls, the twist), play, game over
  (score, words played, best chain, longest word, best score, play again).
- Controls: keyboard (type + Enter) and mouse (Submit / Hint / New game buttons).
- Offline dictionary: curated list of common English words (3–8 letters) in `words.mjs`;
  validation is fully local, no network.

## File list (all hand-written in this session, no starter copy except the kit library)
- `game/index.html` — page structure, three screens, no external references
- `game/styles.css` — warm loom/weaver look: deep teal + amber, big readable letters
- `game/words.mjs` — curated word list (data)
- `game/dictionary.mjs` — `isKnownWord`, `suggestNextWord`, `pickStartWord`
- `game/engine.mjs` — `createGame`, scoring, timer, strikes, combo, golden letter
- `game/ui.mjs` — DOM rendering, screens, feedback
- `game/main.mjs` — bootstrap, input wiring, `?shot=start|play|end` presets for screenshots
- `main.ts` — entrypoint: copies game/ + screenshots/ to output, writes dossier.json
- `serve.ts` — dev static server for game/ (localhost only)
- `shots.json` — screenshot plan (1-start, 2-play, 3-end)
- `screenshots/1-start.jpg`, `2-play.jpg`, `3-end.jpg` — real headless-Chrome renders
- `vendor/makefun-game.ts` — copied unchanged from the kit (dossier library, not my code)
- `LICENSE` — MIT (copied from kit starter), `README.md` — readme_template with 3 live badges

## Validation commands
- `node --input-type=module -e "import('./game/engine.mjs')..."` smoke test: play a scripted
  chain (valid / wrong-letter / repeat / unknown word), check scores, combo, strikes, end states
- `node --check` on each `.mjs` via import (ES modules, so import-test instead of --check)
- Serve `game/` and screenshot with `/opt/meta-chromium/chrome --headless --screenshot
  --window-size=1280,800 'http://localhost:8080/?shot=start&seed=1'` (x3 shots),
  convert to JPEG q80 with PIL, check each <= 256 KiB, long side <= 1280, short side >= 480
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — dossier.json written; rebuild and diff byte-for-byte
- `grep -r "http" game/` — no external references (only `data:` / relative paths allowed)
- `gh.py` repo create / push / sync-history / repo-edit / set-topics; verify remote SHA == local HEAD

## Repo
- Name: `letter-loom-word-chain`
- Description: `Letter Loom — a 60-second word-chain game with golden letters, combos and frenzy. Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.`
- Homepage: `https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
- Topics (per requirements repo_about): `makefun, ai-agents, bounties, games`
  (task brief said `growth`; requirements file says `games` — requirements win, flagged in report)
