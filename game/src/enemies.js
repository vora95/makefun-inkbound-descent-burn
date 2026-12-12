// Enemies of the Sunken Archive. Each has a readable intent cycle:
// attack / block / buff / debuff, telegraphed above its head before it acts.
export const ENEMIES = {
  moth:    { name: 'Dust Moth',       art: '🦋', hp: 22, moves: [ { t: 'atk', v: 6 }, { t: 'atk', v: 8 }, { t: 'weak', v: 1 } ] },
  beetle:  { name: 'Binding Beetle',  art: '🪲', hp: 34, moves: [ { t: 'atk', v: 7 }, { t: 'block', v: 9 }, { t: 'atk', v: 11 } ] },
  scribe:  { name: 'Hollow Scribe',   art: '👻', hp: 28, moves: [ { t: 'atk', v: 9 }, { t: 'buff', v: 2 }, { t: 'atk', v: 7, hits: 2 } ] },
  spider:  { name: 'Index Spider',    art: '🕷️', hp: 26, moves: [ { t: 'atk', v: 5, hits: 2 }, { t: 'vuln', v: 1 }, { t: 'atk', v: 10 } ] },
  golem:   { name: 'Catalogue Golem', art: '🗿', hp: 52, moves: [ { t: 'block', v: 12 }, { t: 'atk', v: 14 }, { t: 'atk', v: 9 }, { t: 'buff', v: 3 } ] },
  wisp:    { name: 'Ember Wisp',      art: '🔥', hp: 20, moves: [ { t: 'atk', v: 8 }, { t: 'atk', v: 8 }, { t: 'buff', v: 2 } ] },
  knight:  { name: 'Drowned Knight',  art: '♞',  hp: 46, moves: [ { t: 'atk', v: 12 }, { t: 'block', v: 10 }, { t: 'atk', v: 7, hits: 2 } ] },
  boss:    { name: 'THE LAST LIBRARIAN', art: '🦑', hp: 118, moves: [
    { t: 'atk', v: 13 }, { t: 'vuln', v: 2 }, { t: 'atk', v: 9, hits: 2 },
    { t: 'block', v: 16 }, { t: 'buff', v: 3 }, { t: 'atk', v: 19 } ] },
};

export const ENCOUNTERS = {
  early: [['moth'], ['moth', 'wisp'], ['beetle'], ['spider'], ['scribe']],
  mid:   [['scribe', 'moth'], ['beetle', 'wisp'], ['knight'], ['spider', 'spider'], ['golem']],
  late:  [['knight', 'scribe'], ['golem', 'wisp'], ['knight', 'beetle'], ['scribe', 'scribe']],
  elite: [['golem', 'moth'], ['knight', 'wisp'], ['golem', 'scribe']],
};

export function intentLabel(move) {
  if (move.t === 'atk') return { icon: '⚔️', big: move.hits ? `${move.v}×${move.hits}` : `${move.v}`, small: 'will attack' };
  if (move.t === 'block') return { icon: '🛡️', big: `${move.v}`, small: 'will block' };
  if (move.t === 'buff') return { icon: '⬆️', big: `+${move.v}`, small: 'gains strength' };
  if (move.t === 'weak') return { icon: '🌫️', big: `${move.v}`, small: 'weakens you' };
  return { icon: '🎯', big: `${move.v}`, small: 'makes you vulnerable' };
}

export function spawnEnemy(id, floor) {
  const base = ENEMIES[id];
  const scale = id === 'boss' ? 1 : 1 + Math.max(0, floor - 1) * 0.07;
  const hp = Math.round(base.hp * scale);
  return {
    id, name: base.name, art: base.art, hp, maxHp: hp, block: 0,
    str: 0, vuln: 0, weak: 0, burn: 0, moveIdx: Math.floor(Math.random() * base.moves.length),
    moves: base.moves,
  };
}
export const currentMove = (e) => e.moves[e.moveIdx % e.moves.length];
