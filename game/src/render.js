// Rendering: one function per screen, all reading the same run state.
// The combat screen deliberately shows everything at once — hand, energy,
// deck piles, enemy intents and a mini-atlas of the road to the boss.
import { CARD_BY_ID, RELIC_BY_ID, STATUS_INFO, cardCost, cardFx, describeCard } from './cards.js';
import { intentOf, intentIcon, intentText } from './enemies.js';
import { NODE_INFO, reachableIds } from './map.js';
import { effectiveCost } from './combat.js';
import { runScore } from './state.js';

const ART = {
  harpoon: '🗡', chart: '🗺', wave: '🌊', pin: '❄', squall: '🌧', sweep: '🌀',
  anchor: '⚓', net: '🕸', flask: '🧪', flame: '🔥', brace: '🛡', scout: '🔭',
  twice: '🌗', mend: '🩹', dive: '🤿', undertow: '🌀', shatter: '💎',
  engine: '⚙', wind: '💨', deep: '📜', leech: '🏮', reef: '🪸', gulls: '🕊',
  ledger: '📒', maelstrom: '🌪', verdict: '⚖', phoenix: '🦚', tsunami: '🌊', still: '🌙',
};

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

function hpBar(hp, max, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${Math.max(0, hp)} / ${max}</span></div>`;
}

export function statusChips(status) {
  const entries = Object.entries(status ?? {}).filter(([, v]) => v > 0);
  if (!entries.length) return '<div class="chips empty-chips">no effects</div>';
  return `<div class="chips">${entries.map(([name, v]) => {
    const info = STATUS_INFO[name];
    return `<span class="chip tone-${info.tone}" title="${info.label}: ${info.blurb}">${info.icon} ${info.label} ${v}</span>`;
  }).join('')}</div>`;
}

export function cardHtml(state, card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const cost = opts.showCost === false ? cardCost(card)
    : state.combat && opts.inHand ? effectiveCost(state, card) : cardCost(card);
  const affordable = !opts.inHand || cost <= state.combat.energy;
  const fan = opts.fan ?? 0;
  const style = opts.inHand
    ? `style="--fan:${fan}deg;--lift:${Math.abs(fan) * 0.9}px;z-index:${opts.index + 1}"` : '';
  const classes = ['card', `rarity-${def.rarity}`, `kind-${def.kind}`,
    opts.selected ? 'selected' : '', affordable ? '' : 'unaffordable',
    opts.small ? 'card-small' : ''].join(' ');
  const action = opts.action ? `data-action="${opts.action}" data-uid="${card.uid}" data-id="${card.id}"` : '';
  return `<button class="${classes}" ${style} ${action} ${opts.disabled ? 'disabled' : ''}
      title="${esc(def.name)}${card.upgraded ? '+' : ''} — ${esc(describeCard(card))}">
    <span class="card-cost">${cost}</span>
    ${opts.inHand ? `<span class="card-key">${opts.index + 1}</span>` : ''}
    <span class="card-name">${esc(def.name)}${card.upgraded ? '<b class="plus">+</b>' : ''}</span>
    <span class="card-art art-${def.kind}"><span class="card-glyph">${ART[def.art] ?? '✦'}</span></span>
    <span class="card-kind">${def.kind} · ${def.rarity}</span>
    <span class="card-text">${esc(describeCard(card))}</span>
    ${cardFx(card).exhaust ? '<span class="card-tag">Exhaust</span>' : ''}
    ${cardFx(card).retain ? '<span class="card-tag">Retain</span>' : ''}
  </button>`;
}

function creatureSvg(enemy) {
  const h = enemy.hue;
  const bodies = {
    wraith: 'M50 8 C70 8 82 26 80 48 L86 92 L68 78 L56 94 L44 78 L30 94 L20 76 C16 40 30 8 50 8 Z',
    crab: 'M14 62 C14 38 34 24 52 24 C72 24 88 40 88 62 L96 78 L78 76 C70 88 34 88 24 76 L6 78 Z',
    gull: 'M50 30 C66 14 88 10 96 16 C84 24 76 34 72 44 C84 50 86 66 74 76 C58 88 34 84 26 66 C18 48 34 36 50 30 Z',
    acolyte: 'M50 6 L66 34 L78 92 L22 92 L34 34 Z',
    eel: 'M12 78 C30 40 44 88 60 48 C70 24 86 20 94 30 C82 40 78 62 62 78 C44 94 22 92 12 78 Z',
    husk: 'M36 18 C36 8 64 8 64 18 L72 44 L84 88 L60 88 L54 58 L46 58 L40 88 L16 88 L28 44 Z',
    sprite: 'M50 10 L62 38 L92 30 L70 54 L84 84 L52 68 L24 88 L32 56 L8 38 L38 38 Z',
    mimic: 'M16 34 L84 34 L84 86 L16 86 Z M16 34 C30 14 70 14 84 34',
    leviathan: 'M8 66 C24 30 58 16 82 30 L96 18 L90 44 C96 70 76 90 48 90 C24 90 6 84 8 66 Z',
    widow: 'M50 8 C64 8 70 22 68 36 L88 92 L64 80 L50 94 L36 80 L12 92 L32 36 C30 22 36 8 50 8 Z',
    boss: 'M50 4 L64 30 L90 22 L74 48 L88 94 L58 82 L50 96 L42 82 L12 94 L26 48 L10 22 L36 30 Z',
  };
  const path = bodies[enemy.shape] ?? bodies.wraith;
  return `<svg class="creature" viewBox="0 0 100 100" aria-hidden="true">
    <path d="${path}" fill="hsl(${h} 55% 38%)" stroke="hsl(${h} 80% 72%)" stroke-width="2.5"/>
    <circle cx="40" cy="42" r="5" fill="#ffe9a8"/><circle cx="61" cy="42" r="5" fill="#ffe9a8"/>
    <circle cx="40" cy="42" r="2.2" fill="#141021"/><circle cx="61" cy="42" r="2.2" fill="#141021"/>
    <path d="M38 62 Q50 54 63 62" fill="none" stroke="#ffe9a8" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function playerSvg() {
  return `<svg class="creature player-art" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 6 C68 6 76 24 72 40 L84 94 L16 94 L28 40 C24 24 32 6 50 6 Z"
      fill="#1d5f6e" stroke="#7fe3d0" stroke-width="2.5"/>
    <circle cx="50" cy="34" r="14" fill="#f2c99a"/>
    <path d="M34 32 Q50 12 66 32 L66 24 Q50 8 34 24 Z" fill="#0e3a47"/>
    <circle cx="44" cy="35" r="2.4" fill="#17202b"/><circle cx="56" cy="35" r="2.4" fill="#17202b"/>
    <path d="M44 45 Q50 49 56 45" fill="none" stroke="#8a5a33" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M30 70 L70 62 L66 86 L34 90 Z" fill="#e8d9ae" stroke="#b39b5e" stroke-width="2"/>
    <path d="M36 76 Q48 68 62 72" fill="none" stroke="#3f7d8c" stroke-width="2.5"/>
  </svg>`;
}

function topBar(state) {
  const floor = state.currentNodeId === 'boss' ? 'BOSS'
    : state.currentNodeId ? `Room ${state.map.byId[state.currentNodeId].row + 1} / 9` : 'Harbour';
  const relics = state.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-icon" title="${esc(r.name)} — ${esc(r.blurb)}">${r.icon}</span>`;
  }).join('');
  return `<header class="topbar">
    <div class="brand"><span class="brand-mark">🧭</span>
      <div><div class="brand-name">TIDEBINDER ATLAS</div>
      <div class="brand-sub">Chart ${state.act} · ${floor} · seed ${state.seed}</div></div>
    </div>
    <div class="top-stats">
      <div class="top-hp"><span class="stat-label">♥ HP</span>${hpBar(state.hp, state.maxHp, 'top')}</div>
      <span class="pill gold-pill" title="Shells">🐚 ${state.gold}</span>
      <button class="pill btn-pill" data-action="open-deck" title="View your deck (D)">🂠 Deck ${state.deck.length}</button>
      <span class="relic-row" title="Relics">${relics || '<span class="no-relics">no relics yet</span>'}</span>
      <button class="icon-btn" data-action="toggle-mute" title="Sound on/off">${state.muted ? '🔇' : '🔊'}</button>
      <button class="icon-btn" data-action="toggle-help" title="How to play">?</button>
      <button class="icon-btn" data-action="restart" title="Abandon run and restart">↺</button>
    </div>
  </header>`;
}

function logHtml(state, n = 7) {
  return `<div class="log"><div class="panel-title">Ship’s log</div>
    ${state.log.slice(-n).map((l) => `<div class="log-line">${esc(l)}</div>`).join('')}</div>`;
}

function miniAtlas(state) {
  const rows = [...state.map.rows].reverse();
  const rowHtml = rows.map((row) => `<div class="mini-row">${row.map((node) => {
    const info = NODE_INFO[node.type];
    const cls = node.id === state.currentNodeId ? 'here'
      : state.visited.includes(node.id) ? 'done' : '';
    return `<span class="mini-node ${cls}" title="${info.label}">${info.icon}</span>`;
  }).join('')}</div>`).join('');
  return `<div class="mini-atlas"><div class="panel-title">Atlas → boss</div>
    <div class="mini-row"><span class="mini-node boss-node ${state.currentNodeId === 'boss' ? 'here' : ''}" title="The Boss">♛</span></div>
    ${rowHtml}
    <div class="mini-row"><span class="mini-node done" title="Harbour">⚓</span></div></div>`;
}

function enemyHtml(state, enemy) {
  const move = intentOf(enemy);
  const dead = enemy.hp <= 0;
  const targeting = state.selectedUid && !dead;
  return `<div class="enemy ${dead ? 'dead' : ''} ${enemy.boss ? 'boss-enemy' : ''} ${enemy.elite ? 'elite-enemy' : ''}"
      data-target="${enemy.uid}">
    <div class="intent intent-${move.kind}" title="${esc(intentText(move))}">
      <span class="intent-icon">${intentIcon(move)}</span>
      <span class="intent-num">${esc(move.label)}</span>
      <span class="intent-word">${move.kind === 'attack' ? 'ATTACK' : move.kind.toUpperCase()}</span>
    </div>
    <button class="enemy-body" data-action="target-enemy" data-uid="${enemy.uid}"
        ${targeting ? '' : 'disabled'} title="${esc(enemy.blurb)}">
      ${creatureSvg(enemy)}
      ${enemy.block > 0 ? `<span class="block-badge">🛡 ${enemy.block}</span>` : ''}
    </button>
    <div class="enemy-name">${enemy.elite ? '☠ ' : ''}${esc(enemy.name)}</div>
    ${hpBar(enemy.hp, enemy.maxHp, 'enemy-hp')}
    ${statusChips(enemy.status)}
    ${targeting ? '<div class="target-hint">▼ strike here ▼</div>' : ''}
  </div>`;
}

function combatScreen(state) {
  const c = state.combat;
  const hand = c.hand.map((card, i) => {
    const mid = (c.hand.length - 1) / 2;
    return cardHtml(state, card, {
      inHand: true, index: i, fan: (i - mid) * 4,
      selected: state.selectedUid === card.uid, action: 'play-card',
    });
  }).join('');
  const selected = c.hand.find((card) => card.uid === state.selectedUid);
  return `<main class="combat">
    <section class="player-panel panel" data-target="player">
      <div class="panel-title">You · the Tidebinder</div>
      ${playerSvg()}
      ${hpBar(state.hp, state.maxHp)}
      <div class="player-badges">
        <span class="block-badge big">🛡 Block ${c.playerBlock}</span>
        <span class="turn-badge">Turn ${c.turn}</span>
      </div>
      ${statusChips(c.playerStatus)}
      <div class="piles">
        <div class="pile"><span class="pile-num">${c.drawPile.length}</span><span>Draw pile</span></div>
        <div class="pile"><span class="pile-num">${c.discard.length}</span><span>Discard</span></div>
        <div class="pile"><span class="pile-num">${c.exhausted.length}</span><span>Exhaust</span></div>
      </div>
      <div class="combo-tip">Combos: Soak → Undertow · Rime → Shatter · Kindle &amp; Rot tick every turn.</div>
    </section>
    <section class="stage panel">
      <div class="stage-banner">${c.kind === 'boss' ? '♛ THE SUNKEN CARTOGRAPHER ♛'
        : c.kind === 'elite' ? '☠ ELITE — a relic awaits ☠' : '⚔ Battle on the chart ⚔'}
        <span class="stage-sub">read the intent badges, then spend your energy</span></div>
      <div class="enemies">${c.enemies.map((e) => enemyHtml(state, e)).join('')}</div>
      <div class="stage-hint">${selected
        ? `Choose a target for ${esc(CARD_BY_ID[selected.id].name)} — or press Esc to cancel.`
        : 'Click a card to play it. Keys 1–9 play cards, E ends the turn.'}</div>
    </section>
    <aside class="rail">
      ${miniAtlas(state)}
      ${logHtml(state, 3)}
    </aside>
    <section class="hand-zone">
      <div class="energy-orb" title="Energy: refills every turn">
        <span class="energy-num">${c.energy}</span><span class="energy-max">/ ${c.maxEnergy} ⚡</span>
        <span class="energy-word">ENERGY</span>
      </div>
      <div class="hand">${hand || '<div class="empty-hand">Hand empty — end the turn to draw.</div>'}</div>
      <button class="end-turn" data-action="end-turn">END<br>TURN<span>press E</span></button>
    </section>
  </main>`;
}

function mapScreen(state) {
  const reach = reachableIds(state.map, state.currentNodeId);
  const all = [...state.map.rows.flat(), state.map.boss];
  const pos = (node) => ({
    x: node.x * 100,
    y: 92 - (node.row / (state.map.totalRows - 1)) * 77,
  });
  const lines = all.flatMap((node) => node.next.map((id) => {
    const a = pos(node); const b = pos(state.map.byId[id]);
    const active = reach.includes(id) && (state.currentNodeId === node.id || !state.currentNodeId);
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${active ? 'active' : ''}"/>`;
  })).join('');
  const nodes = all.map((node) => {
    const info = NODE_INFO[node.type];
    const p = pos(node);
    const isReach = reach.includes(node.id);
    const cls = ['map-node', `node-${node.type}`,
      state.visited.includes(node.id) ? 'done' : '',
      node.id === state.currentNodeId ? 'here' : '',
      isReach ? 'reachable' : 'locked'].join(' ');
    return `<button class="${cls}" style="left:${p.x}%;top:${p.y}%"
        data-action="choose-node" data-id="${node.id}" ${isReach ? '' : 'disabled'}
        title="${info.label}${isReach ? ' — sail here' : ''}">
      <span class="node-icon">${info.icon}</span>
      <span class="node-label">${info.label}</span>
    </button>`;
  }).join('');
  const legend = Object.entries(NODE_INFO)
    .filter(([k]) => k !== 'start')
    .map(([, v]) => `<div class="legend-row"><span>${v.icon}</span> ${v.label}</div>`).join('');
  return `<main class="map-screen">
    <section class="map-board panel">
      <div class="map-title">🗺 The Drowning Atlas — pick your next room</div>
      <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
      <div class="map-start">⚓ harbour</div>
    </section>
    <aside class="rail">
      <div class="panel legend"><div class="panel-title">Legend</div>${legend}
        <div class="legend-note">Every road ends at the ♛ boss. Elites guard relics; rests mend or upgrade.</div></div>
      <div class="panel deck-summary"><div class="panel-title">Your deck (${state.deck.length})</div>
        ${deckCounts(state)}
        <button class="wide-btn" data-action="open-deck">View all cards</button></div>
      ${logHtml(state, 3)}
    </aside>
  </main>`;
}

function deckCounts(state) {
  const counts = {};
  for (const card of state.deck) {
    const key = CARD_BY_ID[card.id].name + (card.upgraded ? '+' : '');
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([name, n]) => `<div class="deck-row"><span>${esc(name)}</span><b>×${n}</b></div>`).join('');
}

function choiceCards(state, ids, action, picked) {
  return `<div class="choice-row">${ids.map((id) =>
    cardHtml(state, { uid: `choice-${id}`, id, upgraded: false },
      { action, disabled: picked })).join('')}</div>`;
}

function rewardScreen(state) {
  const r = state.reward;
  const relic = r.relic ? RELIC_BY_ID[r.relic] : null;
  return `<main class="center-screen">
    <div class="banner victory-banner">${r.kind === 'boss' ? '♛ THE ATLAS IS YOURS ♛' : '⚔ VICTORY ⚔'}</div>
    <div class="reward-gold">Spoils: <b>+${r.gold} 🐚 shells</b> · HP ${state.hp}/${state.maxHp}</div>
    ${relic && !r.pickedRelic ? `<button class="relic-claim" data-action="claim-relic">
      ${relic.icon} Claim relic: <b>${esc(relic.name)}</b> — ${esc(relic.blurb)}</button>` : ''}
    <h2 class="choose-title">${r.pickedCard ? 'Card added to your deck.' : 'Choose 1 card to add to your deck'}</h2>
    ${choiceCards(state, r.cards, 'pick-reward-card', r.pickedCard)}
    <div class="btn-row">
      ${r.pickedCard ? '' : '<button class="ghost-btn" data-action="skip-reward">Skip card</button>'}
      <button class="primary-btn" data-action="reward-continue"
        ${r.relic && !r.pickedRelic ? 'disabled title="Claim your relic first"' : ''}>
        ${r.kind === 'boss' ? 'Finish the voyage →' : 'Back to the atlas →'}</button>
    </div>
  </main>`;
}

function shopScreen(state) {
  const shop = state.shop;
  const cardOffers = shop.cards.map((offer, i) => `
    <div class="offer">${cardHtml(state, { uid: `shop-${i}`, id: offer.id, upgraded: false }, { small: true })}
      <button class="price-btn" data-action="buy-card" data-index="${i}"
        ${offer.sold || state.gold < offer.price ? 'disabled' : ''}>
        ${offer.sold ? 'SOLD' : `🐚 ${offer.price}`}</button></div>`).join('');
  const relicOffers = shop.relics.map((offer, i) => {
    const r = RELIC_BY_ID[offer.id];
    return `<div class="offer relic-offer"><div class="relic-big">${r.icon}</div>
      <b>${esc(r.name)}</b><span>${esc(r.blurb)}</span>
      <button class="price-btn" data-action="buy-relic" data-index="${i}"
        ${offer.sold || state.gold < offer.price ? 'disabled' : ''}>
        ${offer.sold ? 'SOLD' : `🐚 ${offer.price}`}</button></div>`;
  }).join('');
  return `<main class="center-screen shop-screen">
    <div class="banner">⚖ The Floating Market ⚖</div>
    <div class="reward-gold">You carry <b>🐚 ${state.gold} shells</b></div>
    <div class="shop-grid">${cardOffers}${relicOffers}</div>
    <div class="btn-row">
      <button class="ghost-btn" data-action="shop-remove"
        ${shop.removed || state.gold < shop.removePrice ? 'disabled' : ''}>
        🗑 Remove a card · 🐚 ${shop.removePrice}${shop.removed ? ' (done)' : ''}</button>
      <button class="ghost-btn" data-action="shop-heal"
        ${shop.healed || state.gold < shop.healPrice || state.hp >= state.maxHp ? 'disabled' : ''}>
        ♥ Heal 18 HP · 🐚 ${shop.healPrice}${shop.healed ? ' (done)' : ''}</button>
      <button class="primary-btn" data-action="leave-room">Leave →</button>
    </div>
  </main>`;
}

function restScreen(state) {
  const healAmt = Math.round(state.maxHp * 0.3);
  return `<main class="center-screen">
    <div class="banner">☾ A Quiet Anchorage ☾</div>
    <p class="flavour">Gulls settle on the mast. For once, the water is not rising.
      HP ${state.hp}/${state.maxHp}.</p>
    <div class="big-choices">
      <button class="big-choice" data-action="rest-heal" ${state.hp >= state.maxHp ? 'disabled' : ''}>
        <span class="big-icon">♥</span><b>Rest</b><span>Heal ${healAmt} HP</span></button>
      <button class="big-choice" data-action="rest-upgrade">
        <span class="big-icon">✎</span><b>Annotate</b><span>Upgrade a card forever</span></button>
    </div>
  </main>`;
}

function eventScreen(state) {
  const ev = state.event;
  return `<main class="center-screen">
    <div class="banner">? ${esc(ev.def.title)} ?</div>
    <p class="flavour">${esc(ev.def.body)}</p>
    ${ev.resolved
      ? `<p class="event-result">${esc(ev.resolved)}</p>
         <button class="primary-btn" data-action="leave-room">Sail on →</button>`
      : `<div class="event-choices">${ev.def.choices.map((choice, i) => `
          <button class="event-choice" data-action="event-choice" data-index="${i}"
            ${choice.can(state) ? '' : 'disabled'}>
            <b>${esc(choice.label)}</b><span>${esc(choice.detail)}</span></button>`).join('')}
        </div>`}
  </main>`;
}

function treasureScreen(state) {
  return `<main class="center-screen">
    <div class="banner">✦ Relic Cache ✦</div>
    <p class="flavour">A drowned vault, still sealed with wax and stubbornness. Choose one relic.</p>
    <div class="big-choices">${state.treasure.map((id) => {
      const r = RELIC_BY_ID[id];
      return `<button class="big-choice" data-action="pick-treasure" data-id="${id}">
        <span class="big-icon">${r.icon}</span><b>${esc(r.name)}</b><span>${esc(r.blurb)}</span></button>`;
    }).join('')}</div>
  </main>`;
}

function titleScreen(state) {
  const preview = ['maelstrom', 'undertow', 'wall', 'execution'].map((id, i) =>
    cardHtml(state, { uid: `title-${id}`, id, upgraded: i === 1 }, { small: true })).join('');
  return `<main class="title-screen">
    <div class="title-left">
      <div class="title-kicker">A ROGUELIKE DECKBUILDER</div>
      <h1>TIDEBINDER<br>ATLAS</h1>
      <p class="title-sub">The archipelago is drowning and someone is drawing the map.
        Sail a branching atlas of battles, elites, shops and strange isles —
        build a deck that combos Soaked, Rime, Brine-rot and Kindle —
        and strike the Sunken Cartographer from his own atlas.</p>
      <ul class="title-points">
        <li>⚔ <b>Read intents</b> — every enemy shows its next move</li>
        <li>🗺 <b>Choose your road</b> — 9 rooms of risk, every run different</li>
        <li>🂠 <b>Draft &amp; upgrade</b> — 28 cards, 12 relics, real combos</li>
      </ul>
      <button class="primary-btn huge" data-action="start-run">⚓ Set sail — start the run</button>
      <div class="title-keys">Mouse + keyboard · 1–9 play cards · E end turn · D deck · seed ${state.seed}</div>
    </div>
    <div class="title-cards">${preview}</div>
  </main>`;
}

function endScreen(state) {
  const s = state.stats;
  return `<main class="center-screen">
    <div class="banner ${state.won ? 'victory-banner' : 'defeat-banner'}">
      ${state.won ? '♛ THE ATLAS IS COMPLETE ♛' : '🌊 THE TIDE TAKES THE ATLAS 🌊'}</div>
    <p class="flavour">${state.won
      ? 'The Sunken Cartographer folds into his own margins. The islands hold — this time.'
      : 'Somewhere below, a quill keeps writing. Your name is becoming a footnote.'}</p>
    <div class="score-grid">
      <div><b>${runScore(state)}</b><span>Score</span></div>
      <div><b>${s.rooms}</b><span>Rooms</span></div>
      <div><b>${s.kills}</b><span>Foes sunk</span></div>
      <div><b>${s.elites}</b><span>Elites</span></div>
      <div><b>${s.cardsPlayed}</b><span>Cards played</span></div>
      <div><b>${state.deck.length}</b><span>Deck size</span></div>
      <div><b>${state.relics.length}</b><span>Relics</span></div>
      <div><b>${state.gold} 🐚</b><span>Shells</span></div>
    </div>
    <div class="btn-row">
      ${state.won ? '<button class="ghost-btn" data-action="deeper">Sail deeper — Chart ' + (state.act + 1) + ' (harder)</button>' : ''}
      <button class="primary-btn huge" data-action="restart">↺ New voyage</button>
    </div>
  </main>`;
}

function deckModal(state) {
  if (!state.deckOpen && !state.picker) return '';
  const picker = state.picker;
  const title = picker === 'upgrade' ? 'Choose a card to upgrade (+)'
    : picker === 'remove' ? 'Choose a card to remove forever'
    : `Your deck (${state.deck.length} cards)`;
  const cards = state.deck.map((card) => cardHtml(state, card, {
    small: true,
    action: picker ? 'picker-pick' : null,
    disabled: picker === 'upgrade' && card.upgraded,
  })).join('');
  return `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal" role="dialog" aria-label="${esc(title)}">
      <div class="modal-head"><h2>${esc(title)}</h2>
        <button class="icon-btn" data-action="close-modal">✕</button></div>
      <div class="deck-grid">${cards}</div>
    </div></div>`;
}

function helpModal(state) {
  if (!state.helpOpen) return '';
  const statuses = Object.values(STATUS_INFO).map((info) =>
    `<div class="legend-row"><span class="chip tone-${info.tone}">${info.icon} ${info.label}</span> ${info.blurb}</div>`).join('');
  return `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal help-modal" role="dialog" aria-label="How to play">
      <div class="modal-head"><h2>How to play</h2>
        <button class="icon-btn" data-action="close-modal">✕</button></div>
      <p>Sail the atlas room by room to the ♛ boss. In battle you draw 5 cards and
        get <b>3 ⚡ Energy</b> each turn; unspent Block vanishes at your next turn.
        Enemy badges show exactly what they will do — plan around them.</p>
      <p><b>Combos:</b> Soaked makes Undertow hit twice as hard, Rime feeds Shatter,
        Kindle grows while Brine-rot fades, Might boosts every hit of multi-hit cards.</p>
      ${statuses}
      <p class="title-keys">Keys: 1–9 play a card · E / Space end turn · D deck · Esc cancel/close · M mute</p>
    </div></div>`;
}

export function renderApp(state) {
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen,
    reward: rewardScreen, shop: shopScreen, rest: restScreen,
    event: eventScreen, treasure: treasureScreen, end: endScreen,
  };
  const screen = (screens[state.screen] ?? mapScreen)(state);
  return `${state.screen === 'title' ? '' : topBar(state)}${screen}${deckModal(state)}${helpModal(state)}`;
}
