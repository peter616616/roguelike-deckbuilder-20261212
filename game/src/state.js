// Run state: everything about one voyage, in one plain object the renderer
// reads and the combat rules mutate. No hidden globals elsewhere.
import { makeRng } from './rng.js';
import { starterDeck } from './cards.js';
import { generateMap } from './map.js';

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title',
    act: 1,
    map: generateMap(rng),
    currentNodeId: null,
    visited: [],
    hp: 80, maxHp: 80,
    gold: 99,
    deck: starterDeck(),
    relics: [],
    combat: null,
    reward: null,
    shop: null,
    event: null,
    log: ['The harbour bell tolls. The atlas is blank, and the tide is rising.'],
    fx: [],
    selectedUid: null,
    deckOpen: false,
    helpOpen: false,
    muted: false,
    won: false,
    score: 0,
    stats: { kills: 0, cardsPlayed: 0, rooms: 0, elites: 0, damageDealt: 0 },
  };
}

export function say(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function floater(state, target, text, tone = 'dmg') {
  state.fx.push({ target, text, tone });
}

export function hasRelic(state, id) { return state.relics.includes(id); }

export function heal(state, amount) {
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + amount);
  return state.hp - before;
}

export function gainGold(state, amount) {
  const bonus = hasRelic(state, 'ledger') ? Math.round(amount * 0.4) : 0;
  state.gold += amount + bonus;
  return amount + bonus;
}

export function runScore(state) {
  const s = state.stats;
  return s.rooms * 40 + s.kills * 25 + s.elites * 150 +
    state.deck.length * 5 + state.relics.length * 60 +
    (state.won ? 1000 : 0) + Math.max(0, state.hp) * 2 + state.gold;
}
