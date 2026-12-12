// The descent map: 8 floors of branching rooms ending in the boss.
// Node kinds: battle ⚔, elite 💀, rest 🔥, shop ◉, event ❓, boss 🦑.
export const NODE_META = {
  battle: { art: '⚔️', label: 'Battle' },
  elite:  { art: '💀', label: 'Elite' },
  rest:   { art: '🔥', label: 'Rest' },
  shop:   { art: '◉',  label: 'Shop' },
  event:  { art: '❓', label: 'Event' },
  boss:   { art: '🦑', label: 'BOSS' },
  start:  { art: '✒️', label: 'You' },
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function generateMap() {
  const floors = [];
  const width = [1, 3, 3, 3, 3, 3, 2, 1]; // last floor is the boss
  for (let f = 0; f < width.length; f++) {
    const row = [];
    for (let i = 0; i < width[f]; i++) {
      let kind;
      if (f === 0) kind = 'start';
      else if (f === width.length - 1) kind = 'boss';
      else if (f === 1) kind = 'battle';
      else if (f === 6) kind = i === 0 ? 'rest' : 'elite';
      else kind = pick(['battle', 'battle', 'battle', 'event', 'shop', 'elite', 'rest']);
      row.push({ id: `${f}-${i}`, floor: f, col: i, kind, done: f === 0, next: [] });
    }
    floors.push(row);
  }
  // Connect each node to 1–2 nodes on the next floor (nearest columns).
  for (let f = 0; f < floors.length - 1; f++) {
    for (const node of floors[f]) {
      const targets = floors[f + 1]
        .map((n) => ({ n, d: Math.abs(n.col / Math.max(1, floors[f + 1].length - 1 || 1) - node.col / Math.max(1, floors[f].length - 1 || 1)) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(targets[0].n.id);
      if (targets[1] && Math.random() < 0.65) node.next.push(targets[1].n.id);
    }
    // Guarantee every next-floor node is reachable from somewhere.
    for (const n of floors[f + 1]) {
      if (!floors[f].some((p) => p.next.includes(n.id))) {
        pick(floors[f]).next.push(n.id);
      }
    }
  }
  return floors;
}

export const findNode = (floors, id) => floors.flat().find((n) => n.id === id);
