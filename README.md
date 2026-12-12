# Tidebinder Atlas

Chart a drowning archipelago one card at a time — a complete roguelike deckbuilder that runs in the browser with no build step and no network requests.

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/peter616616/roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/peter616616/roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

![Combat: a fanned hand, energy orb, enemy intent badges and the mini-atlas](screenshots/1-combat.jpg)

## The game

You are the Tidebinder, a cartographer sailing a branching atlas of nine rooms —
battles, elites, rests, a floating market, strange isles and relic caches — that
always ends at the Sunken Cartographer, who is finishing his atlas with you in it.

- **Read the intents.** Every enemy wears a badge showing exactly what it will do
  next: attack for 11, gain Block, grow Might, curse you. Plan around it.
- **Build a deck that combos.** 28 cards and 12 relics. Soak a foe, then Undertow
  hits it twice as hard; freeze it with Rime, then Shatter; let Kindle grow while
  Brine-rot fades; stack Might under multi-hit cards; execute the wounded.
- **Choose your road.** Draft one of three cards after every victory, buy and
  remove cards at the shop, rest to heal or upgrade, gamble on strange isles,
  and take elite fights for relics. Every run is seeded and reproducible
  (`?seed=7`), and winning lets you sail a harder Chart 2 with the same deck.

![The branching atlas map](screenshots/2-map.jpg)

## How to play

- **Mouse:** click a glowing room to sail there; click a card to play it
  (targeted cards then ask you to click an enemy); click **END TURN**.
- **Keyboard:** `1`–`9` play hand cards, `E` or `Space` ends the turn,
  `D` views your deck, `M` mutes, `Esc` cancels or closes.
- You draw 5 cards and get **3 ⚡ Energy** each turn. Block absorbs damage and
  vanishes at the start of your next turn. Statuses: Soaked (+50% damage taken),
  Rime (−30% damage dealt), Brine-rot and Kindle (damage over time),
  Might (+damage per hit), Frail (−30% Block gained).

![Drafting a reward card and claiming a relic](screenshots/3-reward.jpg)

## Run it

Any static server works; there is no build step and the game loads nothing
from the network:

```sh
cd game
python3 -m http.server 8080
# then open http://localhost:8080 in desktop Chrome
```

Deterministic scenes for screenshots: `index.html?seed=7&shot=combat`
(also `shot=map`, `shot=reward`, `shot=boss`).

![The boss: the Sunken Cartographer telegraphs a 24-damage slam](screenshots/4-boss.jpg)

## Design notes

- **Everything visible at once.** The combat screen shows the fanned hand, the
  energy orb, draw/discard/exhaust piles, enemy intent badges, status chips and
  a mini-atlas of the road to the boss — the whole game state at a glance,
  readable even shrunk to a thumbnail.
- **Data-driven cards.** Every card and relic is one line of data in
  `game/src/cards.js`; `combat.js` interprets the effect fields, and card text
  is generated from the live numbers so upgraded cards never lie.
- **One job per file.** `rng.js` (seeded randomness), `cards.js`, `enemies.js`
  (bestiary + intent patterns), `map.js` (the branching atlas), `state.js`,
  `combat.js` (turn rules), `rooms.js` (shop/rest/events/rewards),
  `render.js` (one function per screen), `input.js`, `audio.js`
  (WebAudio-synthesised sound, no audio files), `shots.js`, `main.js`.
- **Balance was bot-tested.** A greedy automated player wins roughly 4 runs in
  10 and reaches the boss in most of them; the boss is the wall, as it should be.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
kit's `buildDossier` from `vendor/makefun-game.ts`:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/rogue-out node main.ts
```

MIT licensed — see [LICENSE](LICENSE).
