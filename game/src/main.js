// Boot and wiring: owns the run state, routes every click and key into the
// rules modules, re-renders, and animates the fx queue as floating numbers.
import { seedFromUrl } from './rng.js';
import { newRun, say, heal, hasRelic } from './state.js';
import { renderApp } from './render.js';
import { startCombat, playCard, endTurn } from './combat.js';
import { makeReward, makeShop, makeEvent, relicDraft, grantRelic } from './rooms.js';
import { makeCard, needsTarget, CARD_BY_ID } from './cards.js';
import { bindKeyboard } from './input.js';
import { applyShot } from './shots.js';
import { sfx, setMuted } from './audio.js';

const app = document.getElementById('app');
const floatLayer = document.getElementById('floaters');
let state = newRun(seedFromUrl());

const params = new URLSearchParams(location.search);
if (params.get('shot')) applyShot(state, params.get('shot'));

function render() {
  app.innerHTML = renderApp(state);
  drainFx();
}

function drainFx() {
  const fx = state.fx.splice(0);
  fx.forEach((item, i) => {
    const anchor = document.querySelector(`[data-target="${item.target}"]`);
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `floater tone-${item.tone}`;
    el.textContent = item.text;
    el.style.left = `${rect.left + rect.width / 2 + (i % 3 - 1) * 34}px`;
    el.style.top = `${rect.top + rect.height * 0.32}px`;
    el.style.animationDelay = `${i * 90}ms`;
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 1500 + i * 90);
  });
}

function afterCombat(result) {
  const kind = state.combat.kind;
  if (result === 'defeat') {
    state.won = false;
    state.screen = 'end';
    sfx.defeat();
    return;
  }
  sfx.victory();
  state.reward = makeReward(state, kind);
  state.screen = 'reward';
}

function tryPlay(uid) {
  const card = state.combat?.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (needsTarget(card) && state.combat.enemies.filter((e) => e.hp > 0).length > 1
      && state.selectedUid !== uid) {
    state.selectedUid = uid;
    sfx.click();
    render();
    return;
  }
  const target = state.combat.enemies.find((e) => e.hp > 0);
  const result = playCard(state, uid, target?.uid);
  if (result.ok) {
    sfx.playCard(); sfx.hit();
    if (result.result) afterCombat(result.result);
  } else if (result.why === 'not enough energy') {
    say(state, 'Not enough energy for that card.');
    sfx.hurt();
  }
  render();
}

function chooseNode(id) {
  const node = state.map.byId[id];
  if (!node) return;
  state.currentNodeId = id;
  state.visited.push(id);
  state.stats.rooms += 1;
  sfx.click();
  const floor = node.row + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(state, node.type, floor);
  } else if (node.type === 'shop') {
    state.shop = makeShop(state);
    state.screen = 'shop';
    say(state, 'The Floating Market unfurls its awnings.');
  } else if (node.type === 'rest') {
    state.screen = 'rest';
  } else if (node.type === 'event') {
    state.event = makeEvent(state);
    state.screen = 'event';
  } else if (node.type === 'treasure') {
    state.treasure = relicDraft(state, 3);
    state.screen = 'treasure';
    if (!state.treasure.length) { state.gold += 80; state.screen = 'map'; }
  }
  render();
}

function leaveRoom() {
  state.screen = 'map';
  state.picker = null;
  render();
}

const actions = {
  'start-run': () => { state.screen = 'map'; sfx.turn(); render(); },
  'restart': () => {
    const seed = Math.floor(Math.random() * 900000) + 1000;
    state = newRun(seed);
    state.screen = 'map';
    render();
  },
  'deeper': () => {
    const act = state.act + 1;
    const keep = {
      deck: state.deck, relics: state.relics, gold: state.gold,
      maxHp: state.maxHp, stats: state.stats,
    };
    state = newRun(state.seed + act * 7919);
    Object.assign(state, keep, { act, hp: keep.maxHp });
    state.screen = 'map';
    say(state, `Chart ${act}: the water is deeper here, and so are the teeth.`);
    render();
  },
  'choose-node': (el) => chooseNode(el.dataset.id),
  'play-card': (el) => tryPlay(el.dataset.uid),
  'target-enemy': (el) => {
    if (!state.selectedUid) return;
    const result = playCard(state, state.selectedUid, el.dataset.uid);
    if (result.ok) {
      sfx.playCard(); sfx.heavyHit();
      if (result.result) afterCombat(result.result);
    }
    render();
  },
  'end-turn': () => {
    if (state.screen !== 'combat') return;
    const hpBefore = state.hp;
    const result = endTurn(state);
    if (state.hp < hpBefore) sfx.hurt(); else sfx.turn();
    if (result.result) afterCombat(result.result);
    render();
  },
  'pick-reward-card': (el) => {
    if (state.reward.pickedCard) return;
    state.deck.push(makeCard(el.dataset.id));
    state.reward.pickedCard = true;
    say(state, `${CARD_BY_ID[el.dataset.id].name} joins your deck.`);
    sfx.coin();
    render();
  },
  'skip-reward': () => { state.reward.pickedCard = true; render(); },
  'claim-relic': () => {
    grantRelic(state, state.reward.relic);
    state.reward.pickedRelic = true;
    sfx.victory();
    render();
  },
  'reward-continue': () => {
    if (state.reward.kind === 'boss') {
      state.won = true;
      state.screen = 'end';
    } else state.screen = 'map';
    render();
  },
  'buy-card': (el) => {
    const offer = state.shop.cards[Number(el.dataset.index)];
    if (!offer || offer.sold || state.gold < offer.price) return;
    state.gold -= offer.price;
    offer.sold = true;
    state.deck.push(makeCard(offer.id));
    sfx.coin();
    render();
  },
  'buy-relic': (el) => {
    const offer = state.shop.relics[Number(el.dataset.index)];
    if (!offer || offer.sold || state.gold < offer.price) return;
    state.gold -= offer.price;
    offer.sold = true;
    grantRelic(state, offer.id);
    sfx.coin();
    render();
  },
  'shop-remove': () => { state.picker = 'remove'; render(); },
  'shop-heal': () => {
    if (state.gold < state.shop.healPrice) return;
    state.gold -= state.shop.healPrice;
    state.shop.healed = true;
    heal(state, 18);
    sfx.heal();
    render();
  },
  'rest-heal': () => {
    const healed = heal(state, Math.round(state.maxHp * 0.3));
    say(state, `You rest and mend ${healed} HP.`);
    sfx.heal();
    leaveRoom();
  },
  'rest-upgrade': () => { state.picker = 'upgrade'; render(); },
  'event-choice': (el) => {
    const choice = state.event.def.choices[Number(el.dataset.index)];
    if (!choice || !choice.can(state)) return;
    state.event.resolved = choice.apply(state);
    if (state.hp <= 0) { state.won = false; state.screen = 'end'; sfx.defeat(); }
    render();
  },
  'pick-treasure': (el) => {
    grantRelic(state, el.dataset.id);
    sfx.victory();
    leaveRoom();
  },
  'picker-pick': (el) => {
    const card = state.deck.find((c) => c.uid === el.dataset.uid);
    if (!card) return;
    if (state.picker === 'upgrade' && !card.upgraded) {
      card.upgraded = true;
      say(state, `${CARD_BY_ID[card.id].name}+ — annotated in bright ink.`);
      state.picker = null;
      sfx.heal();
      leaveRoom();
    } else if (state.picker === 'remove') {
      if (state.gold < state.shop.removePrice) return;
      state.gold -= state.shop.removePrice;
      state.shop.removed = true;
      state.deck = state.deck.filter((c) => c.uid !== card.uid);
      say(state, `${CARD_BY_ID[card.id].name} is struck from the deck.`);
      state.picker = null;
      sfx.coin();
      render();
    }
  },
  'leave-room': leaveRoom,
  'open-deck': () => { state.deckOpen = true; render(); },
  'close-modal': (el, event) => {
    if (event.target !== el && !el.classList.contains('icon-btn')) return;
    state.deckOpen = false;
    state.helpOpen = false;
    if (state.picker === 'remove') state.picker = null;
    else if (state.picker === 'upgrade') { state.picker = null; }
    render();
  },
  'toggle-help': () => { state.helpOpen = !state.helpOpen; render(); },
  'toggle-mute': () => {
    state.muted = !state.muted;
    setMuted(state.muted);
    render();
  },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(el, event);
});

bindKeyboard((cmd) => {
  if (cmd.type === 'play-index' && state.screen === 'combat' && !state.deckOpen) {
    const card = state.combat.hand[cmd.index];
    if (card) tryPlay(card.uid);
  } else if (cmd.type === 'end-turn') actions['end-turn']();
  else if (cmd.type === 'toggle-deck') { state.deckOpen = !state.deckOpen; render(); }
  else if (cmd.type === 'toggle-mute') actions['toggle-mute']();
  else if (cmd.type === 'escape') {
    state.selectedUid = null; state.deckOpen = false; state.helpOpen = false;
    if (state.picker) state.picker = null;
    render();
  } else if (cmd.type === 'confirm' && state.screen === 'title') actions['start-run']();
});

// Exposed for local play-testing in the console; harmless in production.
window.__tidebinder = { get state() { return state; }, hasRelic };

render();
