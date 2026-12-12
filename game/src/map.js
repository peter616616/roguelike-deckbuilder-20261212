// The atlas itself: a branching chart of rooms that always ends at the boss.
// Rows run bottom (the harbour) to top (the Sunken Cartographer).
export const NODE_INFO = {
  battle: { icon: '⚔', label: 'Battle' },
  elite:  { icon: '☠', label: 'Elite' },
  rest:   { icon: '☾', label: 'Rest' },
  shop:   { icon: '⚖', label: 'Shop' },
  event:  { icon: '?', label: 'Strange Isle' },
  treasure: { icon: '✦', label: 'Relic Cache' },
  boss:   { icon: '♛', label: 'THE BOSS' },
  start:  { icon: '⚓', label: 'Harbour' },
};

const ROW_PLANS = [
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle', 'shop'],
  ['battle', 'elite', 'battle', 'event'],
  ['shop', 'battle', 'rest', 'battle'],
  ['elite', 'battle', 'treasure', 'battle'],
  ['battle', 'event', 'elite', 'shop'],
  ['battle', 'battle', 'rest', 'elite'],
  ['rest', 'rest', 'shop', 'rest'],
];

export function generateMap(rng) {
  const rows = ROW_PLANS.map((plan, r) =>
    rng.shuffle(plan).map((type, i) => ({
      id: `r${r}n${i}`, row: r, col: i, type,
      x: plan.length === 1 ? 0.5 : 0.12 + (0.76 * i) / (plan.length - 1) + (rng.next() - 0.5) * 0.05,
      next: [], done: false,
    })));
  const boss = { id: 'boss', row: ROW_PLANS.length, col: 0, type: 'boss', x: 0.5, next: [], done: false };
  const all = [...rows.flat(), boss];
  const byId = Object.fromEntries(all.map((n) => [n.id, n]));

  for (let r = 0; r < rows.length; r++) {
    const here = rows[r];
    const above = r + 1 < rows.length ? rows[r + 1] : [boss];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // No orphan rooms: every node above must be reachable from somewhere.
    for (const target of above) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
    for (const node of here) node.next = [...new Set(node.next)];
  }
  return { rows, boss, byId, totalRows: ROW_PLANS.length + 1 };
}

export function reachableIds(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  return map.byId[currentId]?.next ?? [];
}
