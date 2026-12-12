// Card pool for Inkbound Descent. Every card is original; effects are data,
// resolved by combat.js. kind: atk | skl | pwr. target: enemy | all | self.
export const CARDS = {
  strike:    { name: 'Ink Strike',    cost: 1, kind: 'atk', art: '🗡️', target: 'enemy', dmg: 6,  text: 'Deal 6 damage.' },
  defend:    { name: 'Parchment Ward',cost: 1, kind: 'skl', art: '🛡️', target: 'self',  block: 5, text: 'Gain 5 Block.' },
  flourish:  { name: 'Flourish',      cost: 1, kind: 'atk', art: '🖋️', target: 'enemy', dmg: 4, draw: 1, text: 'Deal 4 damage. Draw 1 card.' },
  heavy:     { name: 'Falling Tome',  cost: 2, kind: 'atk', art: '📕', target: 'enemy', dmg: 14, text: 'Deal 14 damage.' },
  twin:      { name: 'Twin Quills',   cost: 1, kind: 'atk', art: '✒️', target: 'enemy', dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  sweep:     { name: 'Ink Sweep',     cost: 1, kind: 'atk', art: '🌊', target: 'all',   dmg: 5,  text: 'Deal 5 damage to ALL enemies.' },
  ignite:    { name: 'Ignite Margin', cost: 1, kind: 'atk', art: '🔥', target: 'enemy', dmg: 3, burn: 3, text: 'Deal 3 damage. Apply 3 Burn.' },
  expose:    { name: 'Expose Weakness',cost: 1, kind: 'skl', art: '🔍', target: 'enemy', vuln: 2, text: 'Apply 2 Vulnerable (takes +50% damage).' },
  dim:       { name: 'Dim the Lamps', cost: 1, kind: 'skl', art: '🕯️', target: 'all',   weak: 2, text: 'Apply 2 Weak to ALL enemies (deal −25%).' },
  brace:     { name: 'Iron Binding',  cost: 2, kind: 'skl', art: '⛓️', target: 'self',  block: 13, text: 'Gain 13 Block.' },
  surge:     { name: 'Second Draft',  cost: 0, kind: 'skl', art: '📜', target: 'self',  draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.' },
  ember:     { name: 'Kindled Ember', cost: 0, kind: 'skl', art: '✨', target: 'self',  energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.' },
  mend:      { name: 'Mend the Page', cost: 1, kind: 'skl', art: '💚', target: 'self',  heal: 5, exhaust: true, text: 'Heal 5 HP. Exhaust.' },
  riposte:   { name: 'Riposte Note',  cost: 1, kind: 'atk', art: '⚔️', target: 'enemy', dmg: 5, block: 5, text: 'Deal 5 damage. Gain 5 Block.' },
  execute:   { name: 'Final Sentence',cost: 2, kind: 'atk', art: '☠️', target: 'enemy', dmg: 10, bonusLow: 12, rare: true, text: 'Deal 10 damage. +12 if the enemy is below half HP.' },
  storm:     { name: 'Paper Storm',   cost: 2, kind: 'atk', art: '🌪️', target: 'all',   dmg: 9, rare: true, text: 'Deal 9 damage to ALL enemies.' },
  muse:      { name: 'Summon Muse',   cost: 1, kind: 'pwr', art: '🦉', target: 'self',  str: 2, rare: true, text: 'Power: gain 2 Strength (attacks deal +2).' },
  aegis:     { name: 'Aegis of Vellum',cost: 2, kind: 'pwr', art: '🏰', target: 'self',  plated: 4, rare: true, text: 'Power: gain 4 Block at the start of each turn.' },
  pyre:      { name: 'Living Pyre',   cost: 2, kind: 'pwr', art: '🌋', target: 'self',  thorns: 3, rare: true, text: 'Power: attackers take 3 damage.' },
  footnote:  { name: 'Footnote',      cost: 0, kind: 'atk', art: '📌', target: 'enemy', dmg: 3, text: 'Deal 3 damage.' },
  barricade: { name: 'Stack the Shelves', cost: 1, kind: 'skl', art: '📚', target: 'self', block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' },
  crescendo: { name: 'Crescendo',     cost: 2, kind: 'atk', art: '🎼', target: 'enemy', dmg: 8, energy: 1, rare: true, text: 'Deal 8 damage. Gain 1 Energy.' },
  curse:     { name: 'Blotted Page',  cost: 1, kind: 'skl', art: '🖤', target: 'self',  unplayable: true, text: 'Unplayable. A page the archive refuses to read.' },
};

export const STARTER_DECK = ['strike','strike','strike','strike','defend','defend','defend','defend','flourish','ignite'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => id !== 'curse');

export const RELICS = [
  { id: 'lantern', art: '🏮', name: 'Archivist Lantern', text: 'Draw 1 extra card on turn 1.' },
  { id: 'quill',   art: '🪶', name: 'Phoenix Quill',     text: 'Start each combat with 1 Strength.' },
  { id: 'coin',    art: '🪙', name: 'Sunken Coin',       text: 'Gain 25% more gold.' },
  { id: 'heart',   art: '❤️', name: 'Vellum Heart',      text: '+12 Max HP, heal 12.' },
  { id: 'boots',   art: '🥾', name: 'Flooded Boots',     text: 'Gain 6 Block on turn 1.' },
  { id: 'lens',    art: '🔮', name: 'Seer Lens',         text: 'Enemies start combat with 1 Vulnerable.' },
];

export function cardView(id, extra = '') {
  const c = CARDS[id];
  const rare = c.rare ? ' rare' : '';
  return `<div class="card ${c.kind}${rare} ${extra}" data-card="${id}">
    <div class="cost">${c.cost}</div>
    <div class="cname">${c.name}${c.rare ? ' ★' : ''}</div>
    <div class="art ${c.kind}">${c.art}</div>
    <div class="ctype">${c.kind === 'atk' ? 'Attack' : c.kind === 'skl' ? 'Skill' : 'Power'}</div>
    <div class="ctext">${c.text}</div>
  </div>`;
}
