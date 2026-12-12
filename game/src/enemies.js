// Enemy bestiary: silhouettes are drawn as inline SVG from `shape`, and each
// foe follows a readable move pattern so its intent badge is a real promise.
const E = (id, name, hp, shape, hue, moves, blurb) =>
  ({ id, name, hp, shape, hue, moves, blurb });

const atk = (dmg, hits = 1, label) => ({ kind: 'attack', dmg, hits, label: label ?? (hits > 1 ? `${dmg}×${hits}` : `${dmg}`) });
const blk = (amount) => ({ kind: 'block', amount, label: `+${amount}` });
const buff = (stacks) => ({ kind: 'buff', status: 'might', stacks, label: `+${stacks} Might` });
const curse = (status, stacks) => ({ kind: 'curse', status, stacks, label: `${stacks} ${status}` });

export const ENEMIES = [
  E('wraith', 'Brine Wraith', 27, 'wraith', 190,
    [atk(6), curse('soaked', 1), atk(9)], 'It drowns you first, then strikes.'),
  E('crab', 'Reefback Crab', 36, 'crab', 14,
    [atk(6), blk(10), atk(8)], 'A walking breakwater with opinions.'),
  E('gull', 'Knife Gull', 21, 'gull', 48,
    [atk(3, 2), atk(7), atk(3, 3)], 'Fast, petty, and armed.'),
  E('acolyte', 'Tide Acolyte', 30, 'acolyte', 265,
    [buff(2), atk(8), curse('frail', 2)], 'Chants the water higher every turn.'),
  E('eel', 'Lantern Eel', 32, 'eel', 160,
    [atk(10), atk(5, 2), blk(7)], 'Its light is the last thing ships see.'),
  E('husk', 'Drowned Husk', 42, 'husk', 130,
    [atk(8), atk(8), atk(13)], 'Slow. Patient. Still wearing the uniform.'),
  E('sprite', 'Rime Sprite', 24, 'sprite', 205,
    [curse('frail', 1), atk(6), atk(6)], 'Freezes your charts shut.'),
  E('mimic', 'Chart Mimic', 37, 'mimic', 32,
    [atk(7), buff(2), atk(11)], 'That island was not on any map.'),
];

export const ELITES = [
  E('leviathan', 'Juvenile Leviathan', 82, 'leviathan', 215,
    [atk(12), atk(6, 2), buff(3), atk(17)], 'Juvenile. Allegedly.'),
  E('widow', 'The Harbour Widow', 72, 'widow', 300,
    [curse('soaked', 2), atk(13), atk(5, 3), blk(14)], 'She collects ships that owe her.'),
];

export const BOSS = E('cartographer', 'The Sunken Cartographer', 172, 'boss', 255,
  [atk(14), curse('soaked', 2), atk(8, 2), buff(3), atk(24), blk(20)],
  'He mapped the drowning. Now he is finishing the atlas — with you in it.');

export function encounterFor(rng, kind, floor, act) {
  const scale = 1 + (floor - 1) * 0.05 + (act - 1) * 0.35;
  const spawn = (def, hpMul = 1) => ({
    uid: `${def.id}-${Math.floor(rng.next() * 1e9)}`,
    defId: def.id, name: def.name, shape: def.shape, hue: def.hue, blurb: def.blurb,
    maxHp: Math.round(def.hp * scale * hpMul),
    hp: Math.round(def.hp * scale * hpMul),
    block: 0, status: {}, moveIndex: rng.int(0, def.moves.length - 1),
    moves: def.moves, elite: kind === 'elite', boss: kind === 'boss',
  });
  // The boss is already tuned for the end of the chart: scale by act only.
  if (kind === 'boss') return [spawn(BOSS, (1 + (act - 1) * 0.35) / scale)];
  if (kind === 'elite') return [spawn(rng.pick(ELITES))];
  const count = floor <= 2 ? rng.int(1, 2)
    : floor <= 5 ? 2
    : rng.chance(0.35) ? 3 : 2;
  const picks = rng.sample(ENEMIES, Math.min(count, ENEMIES.length));
  return picks.map((def) => spawn(def, count === 3 ? 0.75 : count === 1 ? 1.15 : 1));
}

export function intentOf(enemy) {
  return enemy.moves[enemy.moveIndex % enemy.moves.length];
}
export function intentIcon(move) {
  return { attack: '⚔', block: '🛡', buff: '▲', curse: '✦' }[move.kind] ?? '?';
}
export function intentText(move) {
  if (move.kind === 'attack') return `Attacks for ${move.label}`;
  if (move.kind === 'block') return `Gains ${move.amount} Block`;
  if (move.kind === 'buff') return `Gains ${move.stacks} Might`;
  return `Curses you: ${move.label}`;
}
