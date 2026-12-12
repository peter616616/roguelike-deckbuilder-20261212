// Combat rules: turns, energy, statuses, intents resolving, relic hooks.
// Pure state mutation plus an fx queue (floaters) the renderer animates.
import { CARD_BY_ID, cardFx, cardCost, needsTarget } from './cards.js';
import { encounterFor, intentOf } from './enemies.js';
import { say, floater, hasRelic, heal } from './state.js';

export function startCombat(state, kind, floor) {
  const enemies = encounterFor(state.rng, kind, floor, state.act);
  const combat = {
    kind, floor, enemies,
    hand: [], drawPile: state.rng.shuffle(state.deck.map((c) => ({ ...c }))),
    discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, turn: 0,
    playerBlock: 0, playerStatus: {},
    firstCardPlayed: false, over: false, result: null,
  };
  state.combat = combat;
  state.screen = 'combat';
  state.selectedUid = null;
  if (hasRelic(state, 'compass')) combat.playerBlock += 6;
  if (hasRelic(state, 'anchor')) addStatus(combat.playerStatus, 'might', 2);
  if (hasRelic(state, 'sails')) for (const e of enemies) addStatus(e.status, 'kindle', 2);
  say(state, kind === 'boss'
    ? 'The Sunken Cartographer rises, quill in hand. “You are a footnote.”'
    : `Ambush on the chart: ${enemies.map((e) => e.name).join(', ')}.`);
  beginPlayerTurn(state, true);
  return combat;
}

export function addStatus(status, name, stacks) {
  status[name] = Math.max(0, (status[name] ?? 0) + stacks);
  if (status[name] === 0) delete status[name];
}

function tickDamageStatuses(state, holder, label, targetKey) {
  let died = false;
  if (holder.status.rot) {
    const dmg = holder.status.rot;
    holder.hp -= dmg;
    floater(state, targetKey, `☣ ${dmg}`, 'rot');
    say(state, `${label} rots for ${dmg}.`);
    addStatus(holder.status, 'rot', -1);
  }
  if (holder.status.kindle && holder.hp > 0) {
    const dmg = holder.status.kindle;
    holder.hp -= dmg;
    floater(state, targetKey, `♨ ${dmg}`, 'kindle');
    say(state, `${label} burns for ${dmg}.`);
    if (holder.status.kindle < 9) addStatus(holder.status, 'kindle', 1);
  }
  if (holder.hp <= 0) died = true;
  return died;
}

function decayDurations(status) {
  for (const name of ['soaked', 'rime', 'frail']) {
    if (status[name]) addStatus(status, name, -1);
  }
}

export function drawCards(state, n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = state.rng.shuffle(c.discard);
      c.discard = [];
      say(state, 'The discard pile is shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(state, first = false) {
  const c = state.combat;
  c.turn += 1;
  c.firstCardPlayed = false;
  if (!first) c.playerBlock = 0;
  c.energy = c.maxEnergy + (first && hasRelic(state, 'lantern') ? 1 : 0);
  const playerHolder = { get hp() { return state.hp; }, set hp(v) { state.hp = v; }, status: c.playerStatus };
  if (!first && tickDamageStatuses(state, playerHolder, 'You', 'player')) {
    return finishCombat(state, 'defeat');
  }
  let draw = 5 + (hasRelic(state, 'quill') ? 1 : 0);
  if (first && hasRelic(state, 'bell')) draw += 2;
  drawCards(state, draw);
  say(state, `— Turn ${c.turn}: your move, cartographer. —`);
}

export function effectiveCost(state, card) {
  if (hasRelic(state, 'crown') && state.combat && !state.combat.firstCardPlayed) return 0;
  return cardCost(card);
}

function damageEnemy(state, enemy, raw, sourceLabel) {
  const c = state.combat;
  let dmg = raw + (c.playerStatus.might ?? 0);
  if (c.playerStatus.rime) dmg = Math.floor(dmg * 0.7);
  if (enemy.status.soaked) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  state.stats.damageDealt += through;
  floater(state, enemy.uid, blocked && !through ? `🛡 ${blocked}` : `${through}`, through >= 18 ? 'crit' : 'dmg');
  if (through > 0) say(state, `${sourceLabel} hits ${enemy.name} for ${through}${blocked ? ` (${blocked} blocked)` : ''}.`);
  else if (blocked) say(state, `${enemy.name}'s Block absorbs ${blocked}.`);
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    state.stats.kills += 1;
    if (enemy.elite) state.stats.elites += 1;
    floater(state, enemy.uid, 'SUNK!', 'crit');
    say(state, `${enemy.name} sinks beneath the chart.`);
  }
  return through;
}

function applyStatusTo(state, enemy, spec) {
  const targets = spec.scope === 'all' ? aliveEnemies(state) : spec.scope === 'self' ? [] : [enemy].filter(Boolean);
  if (spec.scope === 'self') {
    addStatus(state.combat.playerStatus, spec.name, spec.stacks);
    floater(state, 'player', `${spec.name} +${spec.stacks}`, 'buff');
    say(state, `You gain ${spec.stacks} ${spec.name}.`);
    return;
  }
  for (const t of targets) {
    addStatus(t.status, spec.name, spec.stacks);
    floater(state, t.uid, `${spec.name} +${spec.stacks}`, 'status');
  }
  if (targets.length) say(state, `${spec.stacks} ${spec.name} applied${spec.scope === 'all' ? ' to all enemies' : ` to ${targets[0].name}`}.`);
}

export function aliveEnemies(state) {
  return state.combat.enemies.filter((e) => e.hp > 0);
}

export function playCard(state, uid, targetUid = null) {
  const c = state.combat;
  if (!c || c.over) return { ok: false, why: 'no combat' };
  const idx = c.hand.findIndex((card) => card.uid === uid);
  if (idx < 0) return { ok: false, why: 'card not in hand' };
  const card = c.hand[idx];
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const cost = effectiveCost(state, card);
  if (cost > c.energy) return { ok: false, why: 'not enough energy' };
  let target = targetUid ? c.enemies.find((e) => e.uid === targetUid && e.hp > 0) : null;
  if (needsTarget(card) && !target) return { ok: false, needsTarget: true };
  if (!target && aliveEnemies(state).length === 1) target = aliveEnemies(state)[0];

  c.energy -= cost;
  c.firstCardPlayed = true;
  c.hand.splice(idx, 1);
  state.stats.cardsPlayed += 1;
  state.selectedUid = null;
  say(state, `You play ${def.name}${card.upgraded ? '+' : ''}.`);

  if (fx.block) {
    let block = fx.block;
    if (c.playerStatus.frail) block = Math.floor(block * 0.7);
    c.playerBlock += block;
    floater(state, 'player', `🛡 +${block}`, 'block');
  }
  if (fx.heal) {
    const healed = heal(state, fx.heal);
    if (healed) floater(state, 'player', `+${healed} HP`, 'heal');
  }
  if (fx.gold) {
    state.gold += fx.gold;
    floater(state, 'player', `+${fx.gold} 🐚`, 'gold');
  }
  if (fx.energy) {
    c.energy += fx.energy;
    floater(state, 'player', `+${fx.energy} ⚡`, 'energy');
  }
  if (fx.status) applyStatusTo(state, target, fx.status);
  if (fx.status2) applyStatusTo(state, target, fx.status2);

  if (fx.dmg) {
    const hits = fx.hits ?? 1;
    for (let h = 0; h < hits; h++) {
      const alive = aliveEnemies(state);
      if (!alive.length) break;
      const victims = fx.all ? alive
        : fx.random ? [state.rng.pick(alive)]
        : [target && target.hp > 0 ? target : alive[0]];
      for (const victim of victims) {
        let raw = fx.dmg;
        if (h === 0 && fx.bonusIf && victim.status[fx.bonusIf]) {
          raw += fx.bonusDmg ?? 0;
          floater(state, victim.uid, 'COMBO!', 'crit');
          if (fx.clearBonus) delete victim.status[fx.bonusIf];
        }
        const through = damageEnemy(state, victim, raw, def.name);
        if (fx.lifesteal && through > 0) {
          const healed = heal(state, through);
          if (healed) floater(state, 'player', `+${healed} HP`, 'heal');
        }
        if (fx.execute && victim.hp > 0 && victim.hp / victim.maxHp <= fx.execute) {
          victim.hp = 0;
          if (!victim.counted) { victim.counted = true; state.stats.kills += 1; }
          floater(state, victim.uid, 'EXECUTED', 'crit');
          say(state, `Davy's Verdict: ${victim.name} is struck from the atlas.`);
        }
      }
    }
  }
  if (fx.draw) drawCards(state, fx.draw);

  if (fx.exhaust) c.exhausted.push(card);
  else c.discard.push(card);

  if (aliveEnemies(state).length === 0) return finishCombat(state, 'victory');
  return { ok: true };
}

function enemyActs(state, enemy) {
  const c = state.combat;
  const move = intentOf(enemy);
  enemy.moveIndex += 1;
  enemy.block = 0;
  if (move.kind === 'block') {
    enemy.block += move.amount;
    floater(state, enemy.uid, `🛡 +${move.amount}`, 'block');
    say(state, `${enemy.name} braces behind ${move.amount} Block.`);
    return;
  }
  if (move.kind === 'buff') {
    addStatus(enemy.status, 'might', move.stacks);
    floater(state, enemy.uid, `Might +${move.stacks}`, 'buff');
    say(state, `${enemy.name} grows stronger (+${move.stacks} Might).`);
    return;
  }
  if (move.kind === 'curse') {
    addStatus(c.playerStatus, move.status, move.stacks);
    floater(state, 'player', `${move.status} +${move.stacks}`, 'status');
    say(state, `${enemy.name} curses you with ${move.stacks} ${move.status}.`);
    return;
  }
  // attack
  for (let h = 0; h < (move.hits ?? 1); h++) {
    if (state.hp <= 0) break;
    let dmg = move.dmg + (enemy.status.might ?? 0);
    if (enemy.status.rime) dmg = Math.floor(dmg * 0.7);
    if (c.playerStatus.soaked) dmg = Math.floor(dmg * 1.5);
    const blocked = Math.min(c.playerBlock, dmg);
    c.playerBlock -= blocked;
    const through = dmg - blocked;
    state.hp -= through;
    floater(state, 'player', through ? `-${through}` : `🛡 ${blocked}`, through >= 14 ? 'crit' : 'hurt');
    say(state, through
      ? `${enemy.name} hits you for ${through}${blocked ? ` (${blocked} blocked)` : ''}.`
      : `${enemy.name}'s blow breaks on your Block.`);
    if (through > 0 && hasRelic(state, 'mirror') && enemy.hp > 0) {
      enemy.hp -= 3;
      floater(state, enemy.uid, '🪞 3', 'dmg');
      if (enemy.hp <= 0 && !enemy.counted) {
        enemy.counted = true; state.stats.kills += 1;
        say(state, `${enemy.name} shatters against the Salt Mirror.`);
      }
    }
  }
}

export function endTurn(state) {
  const c = state.combat;
  if (!c || c.over) return { ok: false };
  state.selectedUid = null;
  const kept = [];
  for (const card of c.hand) {
    if (cardFx(card).retain) kept.push(card);
    else c.discard.push(card);
  }
  c.hand = kept;
  say(state, 'You lower your quill. The sea moves.');

  for (const enemy of aliveEnemies(state)) {
    if (tickDamageStatuses(state, enemy, enemy.name, enemy.uid)) {
      if (!enemy.counted) { enemy.counted = true; state.stats.kills += 1; }
      say(state, `${enemy.name} succumbs and sinks.`);
      continue;
    }
    enemyActs(state, enemy);
    decayDurations(enemy.status);
    if (state.hp <= 0) return finishCombat(state, 'defeat');
  }
  decayDurations(c.playerStatus);
  if (aliveEnemies(state).length === 0) return finishCombat(state, 'victory');
  beginPlayerTurn(state);
  return { ok: true };
}

function finishCombat(state, result) {
  const c = state.combat;
  c.over = true;
  c.result = result;
  if (result === 'victory') {
    if (hasRelic(state, 'pearl')) {
      const healed = heal(state, 4);
      if (healed) say(state, `The Tide Pearl mends you for ${healed}.`);
    }
    say(state, 'Victory. The chart holds — for now.');
  } else {
    state.hp = Math.max(0, state.hp);
    say(state, 'The water closes over the atlas…');
  }
  return { ok: true, result };
}
