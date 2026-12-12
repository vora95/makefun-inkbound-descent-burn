# Inkbound Descent — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/vora95/makefun-inkbound-descent-burn/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/vora95/makefun-inkbound-descent-burn/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

The Sunken Archive is flooding with living ink. You are its last cartographer: descend 8 floors of branching rooms, draft a deck card by card, read every enemy's intent before it strikes — and close the book on The Last Librarian.

## The game

- **A map of rooms that ends a run** — 8 floors of branching nodes (⚔️ battle, 💀 elite, 🔥 rest, ◉ shop, ❓ event) all funneling into the 🦑 boss; permadeath, every run reshuffled.
- **Enemies with readable intents** — every foe telegraphs its next move above its head (⚔️ attack 12, 🛡️ block, ⬆️ strength, 🎯 vulnerable), so each turn is a plan, not a guess.
- **A deck that combos** — 23 original cards: Burn that ticks, Vulnerable (+50% taken), Weak (−25% dealt), Strength, Plated, Thorns, exhaust engines, 0-cost cantrips and rare finishers like Final Sentence.
- **Draft, don't just collect** — pick 1 of 3 after every battle (or skip to stay lean), buy and remove cards at the Ferryman's stall, forge or rest, gamble at events, and claim relics from elites.
- **Energy, hand, piles** — 3 energy a turn, draw 5, Block fades each turn; draw/discard piles and the full deck are always one click away.
- Synthesized WebAudio sound, damage numbers, status chips — no files, no network.

## Controls

- Mouse — click a card, then a target; click glowing map rooms
- Keys `1`–`9` play cards, `Space` ends the turn, `D` deck, `M` map, `R` new run, `Esc` closes overlays

## Run it

```sh
python3 -m http.server 8093 --directory game
# open http://localhost:8093
```

No build step and no network: `game/index.html` plus its ES modules in `game/src/` (`cards.js`, `enemies.js`, `map.js`, `main.js`) are the whole game. Screenshots in `screenshots/` are real renders (see `shots.json` for the `?shot=` scenes).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
