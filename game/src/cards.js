// Card and relic catalogue. Every card is plain data; combat.js interprets
// the effect fields, so new cards are one line here and need no new code.
// Fields: dmg (per hit), hits, block, draw, energy, heal, gold,
// status {name, stacks, scope: 'target'|'all'|'self'}, exhaust, retain,
// bonusIf (a status the target must carry for bonusDmg), execute (kill below %).

export const STATUS_INFO = {
  soaked: { label: 'Soaked', icon: '≋', blurb: 'takes 50% more damage', tone: 'soak' },
  rime:   { label: 'Rime',   icon: '❄', blurb: 'deals 30% less damage', tone: 'rime' },
  rot:    { label: 'Brine-rot', icon: '☣', blurb: 'loses HP each turn, then fades', tone: 'rot' },
  kindle: { label: 'Kindle', icon: '♨', blurb: 'burns each turn and grows', tone: 'kindle' },
  might:  { label: 'Might',  icon: '▲', blurb: '+damage on every hit', tone: 'might' },
  frail:  { label: 'Frail',  icon: '▽', blurb: 'gains 30% less Block', tone: 'frail' },
};

const C = (id, name, cost, kind, rarity, art, text, fx, up = {}) =>
  ({ id, name, cost, kind, rarity, art, text, fx, up });

export const CARDS = [
  // ---- starter deck ----
  C('jab', 'Harpoon Jab', 1, 'attack', 'starter', 'harpoon',
    'Deal 7 damage.', { dmg: 7 }, { dmg: 10 }),
  C('chart', 'Bulwark Chart', 1, 'skill', 'starter', 'chart',
    'Gain 6 Block.', { block: 6 }, { block: 9 }),
  C('surge', 'Tide Surge', 1, 'attack', 'starter', 'wave',
    'Deal 4 damage. Draw 1 card.', { dmg: 4, draw: 1 }, { dmg: 7, draw: 1 }),
  C('rimepin', 'Rime Pin', 1, 'attack', 'starter', 'pin',
    'Deal 3 damage. Apply 2 Rime.', { dmg: 3, status: { name: 'rime', stacks: 2, scope: 'target' } },
    { dmg: 5, status: { name: 'rime', stacks: 3, scope: 'target' } }),

  // ---- common rewards ----
  C('drench', 'Drenching Squall', 1, 'skill', 'common', 'squall',
    'Apply 2 Soaked to ALL enemies.', { status: { name: 'soaked', stacks: 2, scope: 'all' } },
    { status: { name: 'soaked', stacks: 3, scope: 'all' } }),
  C('sweep', 'Breakwater Sweep', 1, 'attack', 'common', 'sweep',
    'Deal 5 damage to ALL enemies.', { dmg: 5, all: true }, { dmg: 8, all: true }),
  C('anchor', 'Drop Anchor', 2, 'attack', 'common', 'anchor',
    'Deal 14 damage.', { dmg: 14 }, { dmg: 19 }),
  C('net', 'Kelp Net', 1, 'skill', 'common', 'net',
    'Gain 7 Block. Apply 1 Rime to ALL enemies.',
    { block: 7, status: { name: 'rime', stacks: 1, scope: 'all' } },
    { block: 10, status: { name: 'rime', stacks: 2, scope: 'all' } }),
  C('flask', 'Brine Flask', 1, 'attack', 'common', 'flask',
    'Apply 4 Brine-rot.', { status: { name: 'rot', stacks: 4, scope: 'target' } },
    { status: { name: 'rot', stacks: 6, scope: 'target' } }),
  C('kindle', 'Kindle the Sails', 1, 'attack', 'common', 'flame',
    'Deal 3 damage. Apply 3 Kindle.', { dmg: 3, status: { name: 'kindle', stacks: 3, scope: 'target' } },
    { dmg: 5, status: { name: 'kindle', stacks: 4, scope: 'target' } }),
  C('brace', 'Brace for Swell', 1, 'skill', 'common', 'brace',
    'Gain 9 Block. Exhaust.', { block: 9, exhaust: true }, { block: 13, exhaust: true }),
  C('scout', 'Crow’s-Nest Scout', 0, 'skill', 'common', 'scout',
    'Draw 2 cards. Exhaust.', { draw: 2, exhaust: true }, { draw: 3, exhaust: true }),
  C('twice', 'Double Tide', 1, 'attack', 'common', 'twice',
    'Deal 4 damage twice.', { dmg: 4, hits: 2 }, { dmg: 6, hits: 2 }),
  C('mend', 'Patch the Hull', 1, 'skill', 'common', 'mend',
    'Heal 5 HP. Gain 4 Block.', { heal: 5, block: 4 }, { heal: 8, block: 6 }),
  C('salvage', 'Salvage Dive', 1, 'skill', 'common', 'dive',
    'Gain 18 shells. Draw 1 card.', { gold: 18, draw: 1 }, { gold: 28, draw: 1 }),

  // ---- uncommon: the combo pieces ----
  C('undertow', 'Undertow', 1, 'attack', 'uncommon', 'undertow',
    'Deal 7 damage. If the target is Soaked, deal 7 more.',
    { dmg: 7, bonusIf: 'soaked', bonusDmg: 7 }, { dmg: 9, bonusIf: 'soaked', bonusDmg: 10 }),
  C('shatter', 'Shatter the Rime', 2, 'attack', 'uncommon', 'shatter',
    'Deal 8 damage. If the target has Rime, deal 12 more and clear it.',
    { dmg: 8, bonusIf: 'rime', bonusDmg: 12, clearBonus: true },
    { dmg: 10, bonusIf: 'rime', bonusDmg: 16, clearBonus: true }),
  C('riptide', 'Riptide Engine', 1, 'power', 'uncommon', 'engine',
    'Gain 2 Might.', { status: { name: 'might', stacks: 2, scope: 'self' } },
    { status: { name: 'might', stacks: 3, scope: 'self' } }),
  C('secondwind', 'Second Wind', 0, 'skill', 'uncommon', 'wind',
    'Gain 2 Energy. Exhaust.', { energy: 2, exhaust: true }, { energy: 3, exhaust: true }),
  C('deepchart', 'Deep Chart', 1, 'skill', 'uncommon', 'deep',
    'Draw 3 cards. Discard nothing — the sea provides.', { draw: 3 }, { draw: 4 }),
  C('leech', 'Lantern Leech', 1, 'attack', 'uncommon', 'leech',
    'Deal 6 damage. Heal HP equal to unblocked damage.',
    { dmg: 6, lifesteal: true }, { dmg: 9, lifesteal: true }),
  C('wall', 'Living Reef Wall', 2, 'skill', 'uncommon', 'reef',
    'Gain 14 Block. Retain.', { block: 14, retain: true }, { block: 19, retain: true }),
  C('barrage', 'Gull Barrage', 2, 'attack', 'uncommon', 'gulls',
    'Deal 3 damage 4 times to random enemies.', { dmg: 3, hits: 4, random: true },
    { dmg: 4, hits: 4, random: true }),
  C('frostbite', 'Frostbite Ledger', 1, 'attack', 'uncommon', 'ledger',
    'Deal 5 damage. Apply 2 Rime and 2 Brine-rot.',
    { dmg: 5, status: { name: 'rime', stacks: 2, scope: 'target' }, status2: { name: 'rot', stacks: 2, scope: 'target' } },
    { dmg: 7, status: { name: 'rime', stacks: 3, scope: 'target' }, status2: { name: 'rot', stacks: 3, scope: 'target' } }),

  // ---- rare finishers ----
  C('maelstrom', 'Maelstrom', 3, 'attack', 'rare', 'maelstrom',
    'Deal 11 damage to ALL enemies. Apply 2 Soaked to ALL.',
    { dmg: 11, all: true, status: { name: 'soaked', stacks: 2, scope: 'all' } },
    { dmg: 15, all: true, status: { name: 'soaked', stacks: 3, scope: 'all' } }),
  C('execution', 'Davy’s Verdict', 2, 'attack', 'rare', 'verdict',
    'Deal 10 damage. Execute a target below 30% HP.',
    { dmg: 10, execute: 0.3 }, { dmg: 14, execute: 0.4 }),
  C('phoenix', 'Ember Phoenix Chart', 2, 'power', 'rare', 'phoenix',
    'Gain 3 Might. Heal 6 HP.', { heal: 6, status: { name: 'might', stacks: 3, scope: 'self' } },
    { heal: 10, status: { name: 'might', stacks: 4, scope: 'self' } }),
  C('tsunami', 'Charted Tsunami', 3, 'attack', 'rare', 'tsunami',
    'Deal 24 damage. Draw 2 cards.', { dmg: 24, draw: 2 }, { dmg: 32, draw: 2 }),
  C('stillsea', 'The Still Sea', 2, 'skill', 'rare', 'still',
    'Gain 12 Block. Apply 3 Rime to ALL enemies. Draw 1.',
    { block: 12, draw: 1, status: { name: 'rime', stacks: 3, scope: 'all' } },
    { block: 16, draw: 2, status: { name: 'rime', stacks: 4, scope: 'all' } }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function starterDeck() {
  return ['jab', 'jab', 'jab', 'jab', 'chart', 'chart', 'chart', 'chart', 'surge', 'rimepin']
    .map((id, i) => makeCard(id, `start-${i}`));
}

let uid = 0;
export function makeCard(id, fixedUid) {
  return { uid: fixedUid ?? `c${++uid}-${id}`, id, upgraded: false };
}

export function cardFx(card) {
  const def = CARD_BY_ID[card.id];
  return card.upgraded ? { ...def.fx, ...def.up } : def.fx;
}
export function cardCost(card) {
  const def = CARD_BY_ID[card.id];
  return card.upgraded && def.up.cost !== undefined ? def.up.cost : def.cost;
}
export function needsTarget(card) {
  const fx = cardFx(card);
  return Boolean((fx.dmg && !fx.all && !fx.random) ||
    (fx.status && fx.status.scope === 'target') ||
    (fx.status2 && fx.status2.scope === 'target') || fx.execute);
}
export function rewardPool(rng, ownedIds) {
  const roll = rng.next();
  const rarity = roll < 0.12 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common';
  const pool = CARDS.filter((c) => c.rarity === rarity);
  return rng.pick(pool).id;
}
export function draftChoices(rng, n = 3) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 60) {
    const id = rewardPool(rng);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

export const RELICS = [
  { id: 'compass', name: 'Brass Compass', icon: '🧭', blurb: 'Start each combat with 6 Block.' },
  { id: 'lantern', name: 'Storm Lantern', icon: '🏮', blurb: '+1 Energy on your first turn.' },
  { id: 'quill', name: 'Gull-Feather Quill', icon: '🪶', blurb: 'Draw 1 extra card each turn.' },
  { id: 'anchor', name: 'Pocket Anchor', icon: '⚓', blurb: 'Gain 2 Might at combat start.' },
  { id: 'pearl', name: 'Tide Pearl', icon: '🦪', blurb: 'Heal 4 HP after every victory.' },
  { id: 'sails', name: 'Ember Sails', icon: '⛵', blurb: 'Enemies start with 2 Kindle.' },
  { id: 'ledger', name: 'Shell Ledger', icon: '🐚', blurb: 'Gain 40% more shells.' },
  { id: 'mirror', name: 'Salt Mirror', icon: '🪞', blurb: 'Reflect 3 damage when hit.' },
  { id: 'heart', name: 'Kraken Heart', icon: '🫀', blurb: '+14 max HP, heal 14.' },
  { id: 'key', name: 'Drowned Key', icon: '🗝', blurb: 'Shop prices are 25% lower.' },
  { id: 'bell', name: 'Harbour Bell', icon: '🔔', blurb: 'Start each combat: draw 2 extra.' },
  { id: 'crown', name: 'Coral Crown', icon: '👑', blurb: 'Your first card each turn costs 0.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Card text is generated from the live effect numbers, so an upgraded card
// always describes exactly what it will do.
export function describeCard(card) {
  const fx = cardFx(card);
  const parts = [];
  if (fx.dmg) {
    let sentence = `Deal ${fx.dmg} damage`;
    if (fx.hits && fx.hits > 1) sentence += ` ${fx.hits} times`;
    if (fx.all) sentence += ' to ALL enemies';
    if (fx.random) sentence += ' to random enemies';
    parts.push(sentence + '.');
    if (fx.bonusIf) {
      parts.push(`If the target is ${STATUS_INFO[fx.bonusIf].label}, deal ${fx.bonusDmg} more${fx.clearBonus ? ' and clear it' : ''}.`);
    }
    if (fx.execute) parts.push(`Execute a target below ${Math.round(fx.execute * 100)}% HP.`);
    if (fx.lifesteal) parts.push('Heal HP equal to unblocked damage.');
  }
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  for (const spec of [fx.status, fx.status2]) {
    if (!spec) continue;
    const label = STATUS_INFO[spec.name].label;
    if (spec.scope === 'self') parts.push(`Gain ${spec.stacks} ${label}.`);
    else if (spec.scope === 'all') parts.push(`Apply ${spec.stacks} ${label} to ALL enemies.`);
    else parts.push(`Apply ${spec.stacks} ${label}.`);
  }
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.gold) parts.push(`Gain ${fx.gold} shells.`);
  return parts.join(' ');
}
