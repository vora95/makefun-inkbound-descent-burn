// Inkbound Descent — a complete roguelike deckbuilder in one static page.
// Descend 8 floors of the Sunken Archive: read enemy intents, spend energy,
// draft a deck that combos, and face the Last Librarian at the bottom.
import { CARDS, STARTER_DECK, REWARD_POOL, RELICS, cardView } from './cards.js';
import { ENCOUNTERS, spawnEnemy, currentMove, intentLabel } from './enemies.js';
import { generateMap, findNode, NODE_META } from './map.js';

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let S; // run state
let soundOn = true, audioCtx = null;
function beep(freq, dur = 0.09, type = 'triangle', gain = 0.05) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* sound is decoration */ }
}
const sfx = { play: () => beep(520, .08), hit: () => beep(160, .14, 'sawtooth', .06), block: () => beep(300, .1, 'square', .04),
  coin: () => { beep(880, .07); setTimeout(() => beep(1320, .1), 70); }, win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .18), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, .22), i * 160)) };

function newRun() {
  S = {
    hp: 72, maxHp: 72, gold: 99, deck: [...STARTER_DECK], relics: [],
    floors: generateMap(), at: '0-0', screen: 'title', combat: null,
    kills: 0, cardsPlayed: 0, startedAt: Date.now(),
  };
  renderTop();
}
const hasRelic = (id) => S.relics.some((r) => r.id === id);
function gainRelic() {
  const pool = RELICS.filter((r) => !hasRelic(r.id));
  if (!pool.length) return null;
  const r = pick(pool); S.relics.push(r);
  if (r.id === 'heart') { S.maxHp += 12; S.hp += 12; }
  return r;
}
function renderTop() {
  $('#stat-hp').textContent = `♥ ${Math.max(0, S.hp)}/${S.maxHp}`;
  $('#stat-gold').textContent = `◉ ${S.gold}`;
  const node = findNode(S.floors, S.at);
  $('#stat-floor').textContent = `Floor ${node.floor + 1}/8 · The Sunken Archive`;
  $('#stat-deck').textContent = `Deck ${S.deck.length}`;
  $('#relics').innerHTML = S.relics.map((r) => `<span class="relic" title="${r.name}: ${r.text}">${r.art}</span>`).join('');
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), 2600);
}
const ruinsSvg = `<svg class="ruins" viewBox="0 0 1280 720" preserveAspectRatio="none">
  ${[60, 300, 540, 780, 1020].map((x) => `<rect x="${x}" y="120" width="46" height="430" fill="#000" opacity=".45"/><rect x="${x - 12}" y="96" width="70" height="26" fill="#000" opacity=".45"/>`).join('')}
  <circle cx="640" cy="150" r="86" fill="none" stroke="#ffd166" stroke-width="3" opacity=".35"/>
  <circle cx="640" cy="150" r="64" fill="#ff9a3c" opacity=".14"/></svg>`;

/* ============================== TITLE ============================== */
function showTitle() {
  S.screen = 'title'; renderTop();
  stage.innerHTML = `${ruinsSvg}<div class="screen">
    <div style="font-size:74px">✒️🦑📚</div>
    <h1>INKBOUND DESCENT</h1>
    <p>The Sunken Archive is flooding with living ink. You are its last cartographer:
    descend <b>8 floors</b> of branching rooms, draft a deck card by card, read every
    enemy's <b>intent</b> before it strikes — and close the book on <b>The Last Librarian</b>.</p>
    <p>⚔️ Battle &nbsp; 💀 Elite (relic) &nbsp; 🔥 Rest &nbsp; ◉ Shop &nbsp; ❓ Event &nbsp; 🦑 Boss<br>
    3 energy a turn · draw 5 · Block fades each turn · Burn, Vulnerable &amp; Weak decide fights</p>
    <button class="big-btn" id="btn-begin">Begin the Descent ↓</button>
    <p style="font-size:14px;color:#cbb8ff">Mouse + keyboard (1–9 play cards, Space ends turn) · a full run takes ~10 minutes · permadeath, every run different</p>
  </div>`;
  $('#btn-begin').onclick = () => { sfx.play(); showMap(); };
}

/* ============================== MAP ============================== */
function showMap() {
  S.screen = 'map'; S.combat = null; renderTop();
  const W = 1060, H = 505, floors = S.floors;
  const pos = (n) => {
    const row = floors[n.floor];
    const x = row.length === 1 ? W / 2 : 150 + (W - 300) * (n.col / (row.length - 1));
    const y = H - 46 - n.floor * ((H - 96) / (floors.length - 1));
    return { x, y };
  };
  const avail = new Set(findNode(floors, S.at).next);
  let edges = '', nodes = '';
  for (const row of floors) for (const n of row) {
    const a = pos(n);
    for (const id of n.next) {
      const b = pos(findNode(floors, id));
      const walked = n.done && findNode(floors, id).done;
      edges += `<line class="edge ${walked ? 'walked' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
    }
  }
  for (const row of floors) for (const n of row) {
    const p = pos(n), meta = NODE_META[n.kind];
    const cls = n.done ? 'done' : avail.has(n.id) ? 'avail' : '';
    const r = n.kind === 'boss' ? 40 : 30;
    nodes += `<g class="node ${cls} ${n.kind}" data-node="${n.id}" transform="translate(${p.x},${p.y})">
      <circle r="${r}"/><text y="1">${n.id === S.at ? '✒️' : meta.art}</text>
      <text class="lbl" y="${r + 15}">${n.id === S.at ? 'YOU ARE HERE' : meta.label.toUpperCase()}</text></g>`;
  }
  stage.innerHTML = `<div id="mapwrap">
    <h2>🗺 THE DESCENT — CHOOSE YOUR NEXT ROOM</h2>
    <div class="sub">♥ ${S.hp}/${S.maxHp} · ◉ ${S.gold} gold · deck of ${S.deck.length} · the glowing rooms are reachable — every path ends at the boss</div>
    <svg id="mapsvg" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg>
    <div class="legend"><span>⚔️ Battle — draft a card</span><span>💀 Elite — win a relic</span><span>🔥 Rest — heal or upgrade</span><span>◉ Shop — buy &amp; remove</span><span>❓ Event — a choice</span><span>🦑 Boss — ends the run</span></div>
  </div>`;
  stage.querySelectorAll('.node.avail').forEach((el) => {
    el.onclick = () => enterNode(el.dataset.node);
  });
}

function enterNode(id) {
  S.at = id;
  const node = findNode(S.floors, id);
  node.done = true; renderTop(); sfx.play();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startCombat(node);
  else if (node.kind === 'rest') showRest();
  else if (node.kind === 'shop') showShop();
  else showEvent();
}

/* ============================== COMBAT ============================== */
function startCombat(node) {
  const floor = node.floor + 1;
  let ids;
  if (node.kind === 'boss') ids = ['boss'];
  else if (node.kind === 'elite') ids = pick(ENCOUNTERS.elite);
  else ids = pick(floor <= 3 ? ENCOUNTERS.early : floor <= 5 ? ENCOUNTERS.mid : ENCOUNTERS.late);
  S.combat = {
    node, enemies: ids.map((id) => spawnEnemy(id, floor)),
    draw: shuffle([...S.deck]), hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: hasRelic('boots') ? 6 : 0,
    str: hasRelic('quill') ? 1 : 0, plated: 0, thorns: 0, weak: 0, vuln: 0,
    turn: 0, selected: -1, log: '', busy: false,
  };
  if (hasRelic('lens')) S.combat.enemies.forEach((e) => e.vuln += 1);
  beginPlayerTurn(true);
}
function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) { c.draw = shuffle(c.discard); c.discard = []; }
    if (c.draw.length && c.hand.length < 10) c.hand.push(c.draw.pop());
  }
}
function beginPlayerTurn(first = false) {
  const c = S.combat;
  c.turn++; c.energy = c.maxEnergy; c.block = first ? c.block : 0;
  if (c.plated) c.block += c.plated;
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  drawCards(5 + (first && hasRelic('lantern') ? 1 : 0));
  c.selected = -1;
  c.log = first ? 'The ink stirs… read their intents, then play your hand.' : `Turn ${c.turn} — your move.`;
  showCombat();
}
function statusChips(e) {
  const chips = [];
  if (e.block) chips.push(`<span class="chip good">🛡️ ${e.block} Block</span>`);
  if (e.str) chips.push(`<span class="chip bad">💪 +${e.str} Strength</span>`);
  if (e.vuln) chips.push(`<span class="chip bad">🎯 ${e.vuln} Vulnerable</span>`);
  if (e.weak) chips.push(`<span class="chip good">🌫️ ${e.weak} Weak</span>`);
  if (e.burn) chips.push(`<span class="chip bad">🔥 ${e.burn} Burn</span>`);
  return chips.join('');
}
function showCombat() {
  S.screen = 'combat'; renderTop();
  const c = S.combat;
  const heroChips = [
    c.block ? `<span class="chip good">🛡️ ${c.block} Block</span>` : '',
    c.str ? `<span class="chip good">💪 +${c.str} Strength</span>` : '',
    c.plated ? `<span class="chip good">🏰 ${c.plated} Plated</span>` : '',
    c.thorns ? `<span class="chip good">🌋 ${c.thorns} Thorns</span>` : '',
    c.weak ? `<span class="chip bad">🌫️ ${c.weak} Weak</span>` : '',
    c.vuln ? `<span class="chip bad">🎯 ${c.vuln} Vulnerable</span>` : '',
  ].join('');
  const enemies = c.enemies.map((e, i) => {
    const mv = intentLabel(currentMove(e));
    const dmg = currentMove(e).t === 'atk' ? Math.max(0, Math.floor((currentMove(e).v + e.str) * (e.weak ? .75 : 1))) : null;
    return `<div class="fighter ${c.selected >= 0 && CARDS[c.hand[c.selected]]?.target === 'enemy' ? 'targetable' : ''}" data-enemy="${i}">
      <div class="intent">${mv.icon} ${dmg !== null ? (currentMove(e).hits ? `${dmg}×${currentMove(e).hits}` : dmg) : mv.big}<small>${mv.small}</small></div>
      <span class="sprite">${e.art}</span><div class="shadow"></div>
      <div class="name">${e.name}${e.block ? `<span class="blockbadge">${e.block}</span>` : ''}</div>
      <div class="hpbar"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i><b>♥ ${Math.max(0, e.hp)}/${e.maxHp}</b></div>
      <div class="statuses">${statusChips(e)}</div>
    </div>`;
  }).join('');
  const hand = c.hand.map((id, i) => {
    const card = CARDS[id];
    const un = card.unplayable || card.cost > c.energy ? 'unplayable' : '';
    const sel = i === c.selected ? 'selected' : '';
    return cardView(id, `${un} ${sel}`).replace('</div>', `<span class="key">${i + 1}</span></div>`);
  }).join('');
  stage.innerHTML = `${ruinsSvg}<div id="combat">
    <div id="turnbanner">${c.node.kind === 'boss' ? '🦑 THE LAST LIBRARIAN' : c.node.kind === 'elite' ? '💀 ELITE' : '⚔️ BATTLE'} · TURN ${c.turn}</div>
    <div id="combatlog">${c.log}</div>
    <div class="fighter" id="hero">
      <span class="sprite">🧙</span><div class="shadow"></div>
      <div class="name">The Cartographer${c.block ? `<span class="blockbadge">${c.block}</span>` : ''}</div>
      <div class="hpbar"><i style="width:${Math.max(0, S.hp / S.maxHp * 100)}%"></i><b>♥ ${Math.max(0, S.hp)}/${S.maxHp}</b></div>
      <div class="statuses">${heroChips}</div>
    </div>
    <div id="enemies">${enemies}</div>
    <div id="energy"><div><b>${c.energy}/${c.maxEnergy}</b><br><small>ENERGY</small></div></div>
    <div class="pile" id="drawpile" title="Draw pile"><div><b>${c.draw.length}</b><br><small>DECK</small></div></div>
    <div class="pile" id="discardpile" title="Discard pile"><div><b>${c.discard.length}</b><br><small>DISCARD</small></div></div>
    <button id="endturn">End Turn ⏭<br><small style="font-size:11px">Space</small></button>
    <div id="hand">${hand}</div>
  </div>`;
  stage.querySelectorAll('#hand .card').forEach((el, i) => { el.onclick = () => clickCard(i); });
  stage.querySelectorAll('[data-enemy]').forEach((el) => { el.onclick = () => clickEnemy(+el.dataset.enemy); });
  $('#endturn').onclick = endTurn;
  $('#drawpile').onclick = () => showPile('Draw pile', c.draw);
  $('#discardpile').onclick = () => showPile('Discard pile', c.discard);
}
function floatText(anchorEl, text, cls = '') {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = `dmgnum ${cls}`; d.textContent = text;
  d.style.left = `${r.left - sr.left + r.width / 2 - 20}px`;
  d.style.top = `${r.top - sr.top + 30}px`;
  stage.appendChild(d); setTimeout(() => d.remove(), 1000);
}
function clickCard(i) {
  const c = S.combat; if (!c || c.busy) return;
  const card = CARDS[c.hand[i]];
  if (card.unplayable) { toast('🖤 The Blotted Page cannot be played.'); return; }
  if (card.cost > c.energy) { toast(`⚡ Not enough energy — ${card.name} costs ${card.cost}.`); return; }
  if (card.target === 'enemy' && c.enemies.length > 1) {
    c.selected = c.selected === i ? -1 : i;
    c.log = c.selected >= 0 ? `🎯 Choose a target for ${card.name}.` : '';
    showCombat(); return;
  }
  playCard(i, 0);
}
function clickEnemy(i) {
  const c = S.combat; if (!c || c.busy || c.selected < 0) return;
  playCard(c.selected, i);
}
function damageEnemy(e, raw) {
  let dmg = Math.max(0, raw + (raw > 0 ? S.combat.str : 0));
  if (S.combat.weak) dmg = Math.floor(dmg * .75);
  if (e.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked; e.hp -= dmg;
  return dmg;
}
function playCard(i, targetIdx) {
  const c = S.combat;
  const id = c.hand[i], card = CARDS[id];
  c.energy -= card.cost; c.hand.splice(i, 1); c.selected = -1; S.cardsPlayed++;
  (card.exhaust || card.kind === 'pwr' ? c.exhaust : c.discard).push(id);
  const targets = card.target === 'all' ? [...c.enemies] : card.target === 'enemy' ? [c.enemies[targetIdx]] : [];
  let dealt = 0;
  for (const e of targets) {
    if (!e) continue;
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h++) {
      let raw = card.dmg || 0;
      if (card.bonusLow && e.hp < e.maxHp / 2) raw += card.bonusLow;
      if (raw) dealt += damageEnemy(e, raw);
    }
    if (card.burn) e.burn += card.burn;
    if (card.vuln) e.vuln += card.vuln;
    if (card.weak) e.weak += card.weak;
  }
  if (card.block) c.block += card.block;
  if (card.energy) c.energy += card.energy;
  if (card.heal) S.hp = Math.min(S.maxHp, S.hp + card.heal);
  if (card.str) c.str += card.str;
  if (card.plated) c.plated += card.plated;
  if (card.thorns) c.thorns += card.thorns;
  if (card.draw) drawCards(card.draw);
  c.log = `${card.art} ${card.name}${dealt ? ` — ${dealt} damage!` : ''}`;
  dealt ? sfx.hit() : card.block ? sfx.block() : sfx.play();
  const dead = c.enemies.filter((e) => e.hp <= 0);
  S.kills += dead.length;
  c.enemies = c.enemies.filter((e) => e.hp > 0);
  showCombat();
  if (dealt) floatText(stage.querySelector('[data-enemy="0"]') || $('#enemies'), `-${dealt}`);
  if (!c.enemies.length) setTimeout(combatWon, 650);
}
function hurtHero(raw) {
  const c = S.combat;
  let dmg = raw;
  if (c.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked; S.hp -= dmg;
  return dmg;
}
function endTurn() {
  const c = S.combat; if (!c || c.busy) return;
  c.busy = true; c.selected = -1;
  c.discard.push(...c.hand); c.hand = [];
  // Burn ticks, then each enemy acts on its telegraphed intent.
  for (const e of c.enemies) if (e.burn) { e.hp -= e.burn; e.burn = Math.max(0, e.burn - 1); }
  S.kills += c.enemies.filter((e) => e.hp <= 0).length;
  c.enemies = c.enemies.filter((e) => e.hp > 0);
  showCombat();
  if (!c.enemies.length) { setTimeout(combatWon, 600); return; }
  let delay = 420;
  c.enemies.forEach((e) => {
    setTimeout(() => {
      if (S.hp <= 0) return;
      const mv = currentMove(e);
      e.block = 0;
      if (mv.t === 'atk') {
        let total = 0;
        for (let h = 0; h < (mv.hits || 1); h++) {
          total += hurtHero(Math.max(0, Math.floor((mv.v + e.str) * (e.weak ? .75 : 1))));
          if (c.thorns) e.hp -= c.thorns;
        }
        c.log = `${e.art} ${e.name} attacks for ${total}!`;
        sfx.hit();
      } else if (mv.t === 'block') { e.block += mv.v; c.log = `${e.art} ${e.name} braces behind ${mv.v} Block.`; sfx.block(); }
      else if (mv.t === 'buff') { e.str += mv.v; c.log = `${e.art} ${e.name} grows stronger (+${mv.v} Strength)!`; }
      else if (mv.t === 'weak') { c.weak += mv.v; c.log = `${e.art} ${e.name} dims your lamps — you are Weak.`; }
      else { c.vuln += mv.v; c.log = `${e.art} ${e.name} marks you Vulnerable!`; }
      if (e.vuln > 0) e.vuln--;
      if (e.weak > 0) e.weak--;
      e.moveIdx++;
      showCombat();
      const heroEl = $('#hero'); if (heroEl) heroEl.classList.add('hit');
    }, delay);
    delay += 620;
  });
  setTimeout(() => {
    c.busy = false;
    if (S.hp <= 0) return showLose();
    S.kills += c.enemies.filter((e) => e.hp <= 0).length;
    c.enemies = c.enemies.filter((e) => e.hp > 0);
    if (!c.enemies.length) return combatWon();
    beginPlayerTurn();
  }, delay + 250);
}
function combatWon() {
  const c = S.combat;
  const isBoss = c.node.kind === 'boss', isElite = c.node.kind === 'elite';
  let gold = isBoss ? 0 : Math.round((isElite ? 38 : 18 + Math.random() * 14) * (hasRelic('coin') ? 1.25 : 1));
  S.gold += gold; sfx.coin();
  if (isBoss) return showWin();
  const relic = isElite ? gainRelic() : null;
  const choices = shuffle([...REWARD_POOL]).slice(0, 3);
  S.screen = 'reward'; renderTop();
  stage.innerHTML = `${ruinsSvg}<div class="screen">
    <h2>🏆 VICTORY! &nbsp;<span style="color:var(--gold)">+◉ ${gold} gold</span></h2>
    ${relic ? `<p style="font-size:20px">${relic.art} Relic claimed: <b>${relic.name}</b> — ${relic.text}</p>` : ''}
    <p>Draft one card into your deck (${S.deck.length} cards) — or skip to keep it lean:</p>
    <div class="choice-row">${choices.map((id) => cardView(id)).join('')}</div>
    <button class="ghost-btn" id="btn-skip">Skip — keep the deck lean →</button>
  </div>`;
  stage.querySelectorAll('.choice-row .card').forEach((el) => {
    el.onclick = () => { S.deck.push(el.dataset.card); toast(`🂡 ${CARDS[el.dataset.card].name} added to your deck.`); sfx.play(); showMap(); };
  });
  $('#btn-skip').onclick = showMap;
}

/* ============================== ROOMS ============================== */
function showRest() {
  S.screen = 'rest'; renderTop();
  const heal = Math.round(S.maxHp * .3);
  stage.innerHTML = `${ruinsSvg}<div class="screen"><div class="panel">
    <h2>🔥 A Dry Reading Nook</h2>
    <p>Above the floodline, a candle still burns. ♥ ${S.hp}/${S.maxHp} · deck of ${S.deck.length}</p>
    <button class="opt-btn" id="rest-heal">🛌 Rest — heal ${heal} HP<small>Wake at ${Math.min(S.maxHp, S.hp + heal)}/${S.maxHp} HP</small></button>
    <button class="opt-btn" id="rest-forge">🔨 Forge — remove a Blotted Page, or gain a random rare card<small>Thin the deck, or sharpen it</small></button>
  </div></div>`;
  $('#rest-heal').onclick = () => { S.hp = Math.min(S.maxHp, S.hp + heal); sfx.coin(); toast(`💚 Healed to ${S.hp}/${S.maxHp}.`); showMap(); };
  $('#rest-forge').onclick = () => {
    const idx = S.deck.indexOf('curse');
    if (idx >= 0) { S.deck.splice(idx, 1); toast('🔨 Blotted Page burned away.'); }
    else { const rare = pick(REWARD_POOL.filter((id) => CARDS[id].rare)); S.deck.push(rare); toast(`🔨 Forged: ${CARDS[rare].name} ★ added.`); }
    sfx.play(); showMap();
  };
}
function showShop() {
  S.screen = 'shop'; renderTop();
  const stock = shuffle([...REWARD_POOL]).slice(0, 3).map((id) => ({ id, price: CARDS[id].rare ? 95 : 55 }));
  const render = () => {
    stage.innerHTML = `${ruinsSvg}<div class="screen">
      <h2>◉ THE FERRYMAN'S STALL</h2>
      <p>“Cards for the drowning, cartographer.” &nbsp; You hold <b style="color:var(--gold)">◉ ${S.gold}</b> · deck of ${S.deck.length}</p>
      <div class="choice-row">${stock.map((s, i) => `<div style="text-align:center">${cardView(s.id, s.sold || S.gold < s.price ? 'unplayable' : '')}
        <button class="ghost-btn" data-buy="${i}" ${s.sold || S.gold < s.price ? 'disabled' : ''} style="margin-top:8px">${s.sold ? 'SOLD' : `Buy ◉ ${s.price}`}</button></div>`).join('')}</div>
      <div style="display:flex;gap:12px">
        <button class="ghost-btn" id="shop-remove" ${S.gold < 60 || S.deck.length <= 5 ? 'disabled' : ''}>🗑 Remove a card — ◉ 60</button>
        <button class="big-btn" id="shop-leave">Leave →</button>
      </div></div>`;
    stage.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
      const s = stock[+b.dataset.buy];
      S.gold -= s.price; s.sold = true; S.deck.push(s.id); sfx.coin(); renderTop(); render();
    });
    const rm = $('#shop-remove');
    if (rm) rm.onclick = () => {
      S.gold -= 60;
      const idx = S.deck.indexOf('curse') >= 0 ? S.deck.indexOf('curse') : S.deck.indexOf('strike') >= 0 ? S.deck.indexOf('strike') : 0;
      toast(`🗑 Removed ${CARDS[S.deck[idx]].name} from your deck.`);
      S.deck.splice(idx, 1); renderTop(); render();
    };
    $('#shop-leave').onclick = showMap;
  };
  render();
}
const EVENTS = [
  { art: '🪞', title: 'The Mirror Shelf', body: 'A mirror shows you holding a card you do not own — yet.',
    a: ['Take the reflection', 'Gain a random rare card, but a Blotted Page slips into your deck.'],
    b: ['Shatter the mirror', 'Gain ◉ 45 gold from the silvered frame.'],
    runA: () => { const r = pick(REWARD_POOL.filter((id) => CARDS[id].rare)); S.deck.push(r, 'curse'); return `★ ${CARDS[r].name} gained… and a Blotted Page.`; },
    runB: () => { S.gold += 45; return '◉ +45 gold.'; } },
  { art: '🌊', title: 'The Flooded Vault', body: 'Gold glints under black water. Something glints back.',
    a: ['Dive for it', 'Lose 8 HP, gain ◉ 80 gold and a relic if one remains.'],
    b: ['Walk on dry', 'Heal 6 HP.'],
    runA: () => { S.hp -= 8; S.gold += 80; const r = gainRelic(); return `◉ +80 gold${r ? ` · ${r.art} ${r.name}` : ''} · −8 HP.`; },
    runB: () => { S.hp = Math.min(S.maxHp, S.hp + 6); return '💚 +6 HP.'; } },
  { art: '🦉', title: 'The Owl Archivist', body: '“A trade, cartographer: your weakest page for my oldest secret.”',
    a: ['Trade a Strike', 'Remove a Strike, gain a random card.'],
    b: ['Ask for directions', 'Heal 10 HP and gain ◉ 25 gold.'],
    runA: () => { const i = S.deck.indexOf('strike'); if (i >= 0) S.deck.splice(i, 1); const c = pick(REWARD_POOL); S.deck.push(c); return `🦉 Traded for ${CARDS[c].name}.`; },
    runB: () => { S.hp = Math.min(S.maxHp, S.hp + 10); S.gold += 25; return '💚 +10 HP · ◉ +25.'; } },
];
function showEvent() {
  S.screen = 'event'; renderTop();
  const ev = pick(EVENTS);
  stage.innerHTML = `${ruinsSvg}<div class="screen"><div class="panel" style="text-align:center">
    <div style="font-size:64px">${ev.art}</div><h2>${ev.title}</h2><p>${ev.body}</p>
    <button class="opt-btn" id="ev-a">${ev.a[0]}<small>${ev.a[1]}</small></button>
    <button class="opt-btn" id="ev-b">${ev.b[0]}<small>${ev.b[1]}</small></button>
  </div></div>`;
  const done = (fn) => () => { const msg = fn(); renderTop(); sfx.coin(); if (S.hp <= 0) return showLose(); toast(msg); showMap(); };
  $('#ev-a').onclick = done(ev.runA);
  $('#ev-b').onclick = done(ev.runB);
}

/* ============================== ENDINGS ============================== */
function runStats() {
  const mins = Math.max(1, Math.round((Date.now() - S.startedAt) / 60000));
  return `deck of ${S.deck.length} · ${S.kills} foes inked out · ${S.cardsPlayed} cards played · ${S.relics.length} relics · ◉ ${S.gold} gold · ${mins} min`;
}
function showWin() {
  S.screen = 'win'; renderTop(); sfx.win();
  stage.innerHTML = `${ruinsSvg}<div class="screen">
    <div style="font-size:84px">🏆✒️🌅</div>
    <h1>THE BOOK IS CLOSED</h1>
    <p>The Last Librarian dissolves into harmless ink. Dawn reaches the archive steps,
    and your map — every card you drafted — is the way out.</p>
    <p style="font-size:19px">♥ ${S.hp}/${S.maxHp} HP remaining · ${runStats()}</p>
    <button class="big-btn" id="btn-again">Descend Again ↻</button>
  </div>`;
  $('#btn-again').onclick = () => { newRun(); showMap(); };
}
function showLose() {
  S.screen = 'lose'; renderTop(); sfx.lose();
  const node = findNode(S.floors, S.at);
  stage.innerHTML = `${ruinsSvg}<div class="screen">
    <div style="font-size:84px">🖤📕🌊</div>
    <h1 style="color:var(--blood)">THE INK TAKES YOU</h1>
    <p>Your story ends on floor ${node.floor + 1} of 8. The archive keeps your deck —
    but the next cartographer starts with a fresh page.</p>
    <p style="font-size:19px">${runStats()}</p>
    <button class="big-btn" id="btn-again">New Run ↻</button>
  </div>`;
  $('#btn-again').onclick = () => { newRun(); showMap(); };
}

/* ============================== OVERLAYS / KEYS ============================== */
function showPile(title, ids) {
  const ov = $('#overlay');
  ov.innerHTML = `<div class="panel" style="max-width:900px;width:100%"><h2>${title} (${ids.length})</h2>
    <div class="deckgrid">${ids.length ? ids.map((id) => cardView(id)).join('') : '<p>Empty.</p>'}</div>
    <div style="text-align:center"><button class="big-btn" id="ov-close">Close</button></div></div>`;
  ov.classList.remove('hidden');
  $('#ov-close').onclick = () => ov.classList.add('hidden');
  ov.onclick = (e) => { if (e.target === ov) ov.classList.add('hidden'); };
}
$('#btn-deckview').onclick = () => showPile('Your Deck', [...S.deck].sort());
$('#btn-mapview').onclick = () => { if (S.screen !== 'map') toast('🗺 Finish this room to choose the next.'); else showMap(); };
$('#btn-sound').onclick = (e) => { soundOn = !soundOn; e.target.textContent = soundOn ? '♪' : '∅'; };
$('#btn-restart').onclick = () => { newRun(); showTitle(); };
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('#overlay').classList.add('hidden'); return; }
  if (e.key === 'd' || e.key === 'D') return showPile('Your Deck', [...S.deck].sort());
  if (e.key === 'm' || e.key === 'M') { if (S.screen === 'map') showMap(); return; }
  if (e.key === 'r' || e.key === 'R') { newRun(); return showTitle(); }
  if (S.screen !== 'combat' || !S.combat) return;
  if (e.code === 'Space') { e.preventDefault(); endTurn(); }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= S.combat.hand.length) clickCard(n - 1);
});

/* ============================== BOOT / SHOT SCENES ============================== */
newRun();
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'map') {
  S.deck.push('heavy', 'expose', 'muse'); S.relics.push(RELICS[0]); S.gold = 164; S.hp = 58;
  const a = findNode(S.floors, S.floors[1][1].id); a.done = true; S.at = a.id;
  const b = findNode(S.floors, a.next[0]); b.done = true; S.at = b.id;
  showMap();
} else if (shot === 'draft') {
  S.deck.push('heavy', 'twin', 'barricade'); S.gold = 187; S.hp = 61; S.relics.push(RELICS[1]);
  S.combat = { node: { kind: 'elite', floor: 4 }, enemies: [] };
  combatWon();
} else if (shot === 'boss' || shot === 'combat') {
  S.deck.push('heavy', 'expose', 'muse', 'storm', 'riposte', 'barricade');
  S.relics.push(RELICS[0], RELICS[3]); S.maxHp = 84; S.hp = shot === 'boss' ? 47 : 63; S.gold = 212;
  const node = shot === 'boss' ? findNode(S.floors, '7-0') : findNode(S.floors, S.floors[3][1].id);
  node.done = true; S.at = node.id;
  startCombat(node);
  // Stage a readable mid-fight: statuses up, a curated hand, energy spent.
  const c = S.combat;
  if (shot === 'combat') c.enemies = [spawnEnemy('knight', 4), spawnEnemy('scribe', 4)];
  c.turn = shot === 'boss' ? 4 : 3; c.energy = 2; c.block = 8; c.str = 2;
  c.hand = shot === 'boss'
    ? ['execute', 'expose', 'defend', 'storm', 'footnote']
    : ['heavy', 'ignite', 'defend', 'flourish', 'muse'];
  c.draw = c.draw.slice(0, 7); c.discard = ['strike', 'defend', 'twin'];
  if (c.enemies[0]) { c.enemies[0].vuln = 2; c.enemies[0].burn = 3; c.enemies[0].hp = Math.round(c.enemies[0].maxHp * .62); }
  if (c.enemies[1]) { c.enemies[1].block = 9; c.enemies[1].str = 2; }
  c.log = shot === 'boss'
    ? '🦑 The Librarian telegraphs a crushing blow — Block, or finish it first.'
    : '🔥 Burn ticks at end of turn · 🎯 Vulnerable takes +50% · spend your 2 energy wisely.';
  showCombat();
} else {
  showTitle();
}
