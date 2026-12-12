// Non-combat rooms: rewards, the shop, rests, strange isles, relic caches.
// Each generator returns plain data the renderer draws; choices mutate state.
import { draftChoices, makeCard, RELICS, CARD_BY_ID } from './cards.js';
import { say, gainGold, heal, hasRelic } from './state.js';

export function makeReward(state, kind) {
  const baseGold = kind === 'boss' ? 120 : kind === 'elite' ? state.rng.int(55, 80) : state.rng.int(18, 34);
  const gold = gainGold(state, baseGold);
  const relicChoices = kind === 'elite' || kind === 'boss' ? relicDraft(state, 1) : [];
  return {
    kind, gold,
    cards: draftChoices(state.rng, 3),
    relic: relicChoices[0] ?? null,
    pickedCard: false, pickedRelic: false,
  };
}

export function relicDraft(state, n) {
  const pool = RELICS.filter((r) => !state.relics.includes(r.id));
  return state.rng.sample(pool, Math.min(n, pool.length)).map((r) => r.id);
}

export function grantRelic(state, id) {
  if (!id || state.relics.includes(id)) return;
  state.relics.push(id);
  if (id === 'heart') { state.maxHp += 14; heal(state, 14); }
  say(state, `Relic claimed: ${RELICS.find((r) => r.id === id)?.name ?? id}.`);
}

export function shopPrice(state, base) {
  return hasRelic(state, 'key') ? Math.round(base * 0.75) : base;
}

export function makeShop(state) {
  const cards = draftChoices(state.rng, 4).map((id) => ({
    id, sold: false,
    price: shopPrice(state, { common: 45, uncommon: 75, rare: 130 }[CARD_BY_ID[id].rarity] ?? 60),
  }));
  const relics = relicDraft(state, 2).map((id) => ({
    id, sold: false, price: shopPrice(state, state.rng.int(140, 190)),
  }));
  return {
    cards, relics,
    removePrice: shopPrice(state, 75), removed: false,
    healPrice: shopPrice(state, 40), healed: false,
  };
}

export const EVENTS = [
  {
    id: 'shrine', title: 'The Drowned Shrine',
    body: 'A bell under the water rings once, though nothing touches it. Offerings of shells glitter on the steps.',
    choices: [
      { label: 'Leave 30 shells', detail: 'Heal 16 HP', can: (s) => s.gold >= 30,
        apply: (s) => { s.gold -= 30; heal(s, 16); return 'The bell rings softer. You feel mended.'; } },
      { label: 'Take the offerings', detail: 'Gain 70 shells, take 6 damage', can: () => true,
        apply: (s) => { s.gold += 70; s.hp -= 6; return 'The water objects. Briefly.'; } },
      { label: 'Sail on', detail: 'Nothing happens', can: () => true,
        apply: () => 'Some charts are better left blank.' },
    ],
  },
  {
    id: 'cartographer-ghost', title: 'A Previous Cartographer',
    body: 'Her ghost is still correcting a coastline that no longer exists. She offers to annotate your deck — for a memory.',
    choices: [
      { label: 'Accept her annotations', detail: 'Upgrade a random card, lose 5 max HP', can: (s) => s.deck.some((c) => !c.upgraded),
        apply: (s) => {
          const pool = s.deck.filter((c) => !c.upgraded);
          const card = s.rng.pick(pool); card.upgraded = true;
          s.maxHp -= 5; s.hp = Math.min(s.hp, s.maxHp);
          return `${CARD_BY_ID[card.id].name} is now annotated in ghost-ink.`;
        } },
      { label: 'Trade charts', detail: 'Remove a random card, gain 50 shells', can: (s) => s.deck.length > 5,
        apply: (s) => {
          const i = s.rng.int(0, s.deck.length - 1);
          const [gone] = s.deck.splice(i, 1); s.gold += 50;
          return `${CARD_BY_ID[gone.id].name} sails away with her.`;
        } },
      { label: 'Sail on', detail: 'Nothing happens', can: () => true,
        apply: () => 'She shrugs and returns to her coastline.' },
    ],
  },
  {
    id: 'wreck', title: 'The Wreck of the Meridian',
    body: 'A survey ship, split on a reef that appears on no chart. Something in the hold is still ticking.',
    choices: [
      { label: 'Dive the hold', detail: 'Gain a relic, take 9 damage', can: () => true,
        apply: (s) => {
          const [id] = relicDraft(s, 1); grantRelic(s, id); s.hp -= 9;
          return id ? 'You surface clutching something impossible.' : 'The hold is empty. The ticking stops.';
        } },
      { label: 'Strip the rigging', detail: 'Gain 2 random cards', can: () => true,
        apply: (s) => {
          for (const id of draftChoices(s.rng, 2)) s.deck.push(makeCard(id));
          return 'Useful canvas, useful rope, useful ideas.';
        } },
      { label: 'Sail on', detail: 'Nothing happens', can: () => true,
        apply: () => 'The ticking fades astern.' },
    ],
  },
  {
    id: 'market', title: 'The Floating Market',
    body: 'Lanterns, impossible fruit, a stall selling yesterday’s weather at a discount.',
    choices: [
      { label: 'Buy yesterday’s weather', detail: 'Pay 45 shells, add a rare card', can: (s) => s.gold >= 45,
        apply: (s) => {
          s.gold -= 45;
          const rares = ['maelstrom', 'execution', 'phoenix', 'tsunami', 'stillsea'];
          const id = s.rng.pick(rares); s.deck.push(makeCard(id));
          return `${CARD_BY_ID[id].name} joins your deck, smelling of rain.`;
        } },
      { label: 'Feast', detail: 'Pay 25 shells, heal 12 HP', can: (s) => s.gold >= 25,
        apply: (s) => { s.gold -= 25; heal(s, 12); return 'The fruit tastes like a harbour you once knew.'; } },
      { label: 'Sail on', detail: 'Nothing happens', can: () => true,
        apply: () => 'The lanterns shrink to stars.' },
    ],
  },
];

export function makeEvent(state) {
  const def = state.rng.pick(EVENTS);
  return { def, resolved: null };
}
