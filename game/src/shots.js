// Deterministic screenshot scenes (?seed=7&shot=combat|map|reward|boss).
// Each one drives the real run state into a representative mid-game moment;
// nothing here draws anything the game itself would not draw.
import { makeCard } from './cards.js';
import { startCombat } from './combat.js';
import { makeReward } from './rooms.js';
import { say } from './state.js';

function midRunDeck(state) {
  const ids = ['jab', 'jab', 'chart', 'chart', 'surge', 'rimepin', 'drench',
    'undertow', 'shatter', 'twice', 'net', 'deepchart', 'kindle', 'wall', 'scout'];
  state.deck = ids.map((id, i) => {
    const card = makeCard(id, `shot-${i}-${id}`);
    if (id === 'undertow' || id === 'jab') card.upgraded = true;
    return card;
  });
  state.relics = ['compass', 'lantern', 'pearl', 'anchor'];
  state.gold = 187;
  state.hp = 61; state.maxHp = 80;
  state.visited = state.map.rows.slice(0, 3).map((row) => row[1].id);
  state.currentNodeId = state.map.rows[3][1].id;
  state.stats.rooms = 4; state.stats.kills = 9; state.stats.elites = 1;
}

function arrangeHand(state, ids) {
  const c = state.combat;
  const byId = new Map();
  for (const card of [...c.hand, ...c.drawPile, ...c.discard]) {
    if (!byId.has(card.id)) byId.set(card.id, []);
    byId.get(card.id).push(card);
  }
  c.hand = ids.map((id) => {
    const existing = byId.get(id)?.shift();
    return existing ?? makeCard(id, `shot-hand-${id}`);
  });
  const inHand = new Set(c.hand.map((card) => card.uid));
  const rest = state.deck.filter((card) => !inHand.has(card.uid));
  c.drawPile = rest.slice(0, 6);
  c.discard = rest.slice(6);
}

export function applyShot(state, shot) {
  if (!shot) return false;
  midRunDeck(state);
  if (shot === 'map') {
    state.screen = 'map';
    state.currentNodeId = state.map.rows[2][1].id;
    state.visited = [state.map.rows[0][1].id, state.map.rows[1][2].id, state.map.rows[2][1].id];
    say(state, 'Victory. The chart holds — for now.');
    say(state, 'Spoils gathered. The elite road glitters to the east.');
    return true;
  }
  if (shot === 'reward') {
    state.reward = makeReward(state, 'elite');
    state.reward.cards = ['maelstrom', 'undertow', 'stillsea'];
    state.reward.relic = 'crown';
    state.screen = 'reward';
    return true;
  }
  if (shot === 'boss') {
    state.currentNodeId = 'boss';
    state.visited = state.map.rows.map((row) => row[1].id);
    state.hp = 41;
    startCombat(state, 'boss', 9);
    const boss = state.combat.enemies[0];
    boss.hp = 121; boss.status = { soaked: 2, kindle: 4 };
    boss.moveIndex = 4; // the 26-damage slam is telegraphed
    state.combat.turn = 5;
    state.combat.playerBlock = 12;
    state.combat.playerStatus = { might: 2 };
    arrangeHand(state, ['shatter', 'wall', 'surge', 'kindle', 'chart', 'scout']);
    state.combat.energy = 3;
    say(state, 'The Cartographer raises his quill for a killing stroke.');
    return true;
  }
  // default: the cover — a full mid-battle moment
  startCombat(state, 'battle', 4);
  const [first, second] = state.combat.enemies;
  if (first) { first.hp = Math.round(first.maxHp * 0.55); first.status = { soaked: 2, kindle: 3 }; first.moveIndex = 0; }
  if (second) { second.hp = Math.round(second.maxHp * 0.8); second.status = { rime: 2, rot: 3 }; second.moveIndex = 0; }
  state.combat.enemies = state.combat.enemies.slice(0, 2);
  state.combat.turn = 3;
  state.combat.playerBlock = 9;
  state.combat.playerStatus = { might: 2 };
  arrangeHand(state, ['undertow', 'drench', 'twice', 'net', 'deepchart', 'jab']);
  state.combat.energy = 3;
  const undertow = state.combat.hand[0];
  state.selectedUid = undertow.uid;
  say(state, 'Drenching Squall soaks the whole reef.');
  say(state, 'Undertow+ will hit the Soaked foe for double. Choose the target.');
  return true;
}
