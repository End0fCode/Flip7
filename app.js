// Flip 7 Tracker (iOS-Version mit Liquid Glass) – alle Daten bleiben im localStorage dieses Geräts.
"use strict";

const STORE_KEY = "flip7.v1";
const $view = document.getElementById("view");
const $title = document.getElementById("title");
const $navTitle = document.getElementById("navtitle");
const $back = document.getElementById("back");
const $rulesBtn = document.getElementById("rulesbtn");
const $tabs = document.getElementById("tabs");

// ---------- Speicher ----------
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* kaputte Daten ignorieren */ }
  return { players: [], games: [] };
}
let db = load();
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const playerName = (id) => (db.players.find((p) => p.id === id) || { name: "?" }).name;
const activeGame = () => db.games.find((g) => !g.finishedAt);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Zahlenfarben wie auf den Karten
const DEFAULT_COLORS = ["#7a7a80", "#8a8f99", "#c9a227", "#d6402e", "#2f8f5b", "#2e6fd1", "#8a4fc0",
  "#e0732a", "#16a3a3", "#c2357a", "#3d4bb5", "#7d9a2b", "#b0302a", "#55504a"];
const EDITION_COLORS = {
  flipmas: ["#3a8fb0", "#8c7a66", "#8f9aa3", "#c62b3a", "#3d9bb0", "#4f8f4a", "#a8326f",
    "#d06478", "#8fb35a", "#e2742e", "#d2402e", "#5677c9", "#6b4b35"],
  vengeance: ["#3fa3d0", "#4a4a4a", "#a9ba1e", "#d93a30", "#3fa3d0", "#2f9a48", "#b4338a",
    "#a24d3a", "#78ad2e", "#f08a1c", "#e2392b", "#2f63c6", "#6b5646", "#1f6fd6"],
};
// Tönung je Edition (Knöpfe, Ring, Haken)
const SHORT = { base: "Basisspiel", flipmas: "12 Days of Flipmas", vengeance: "Voll fies" };
const edName = (id) => SHORT[id] || EDITIONS[id].name;
const TINT = { base: "#5b4fe0", flipmas: "#1f6b45", vengeance: "#2a3a9e" };
let NUM_COLORS = DEFAULT_COLORS;
const numCard = (n, cls = "", attrs = "", copies = 0) =>
  `<button class="card num n${n} ${cls}" style="--c:${NUM_COLORS[n] || "#1f1a16"}" ${attrs}><i>${n}</i><b>${n}</b><i>${n}</i>${/\bon\b/.test(cls) ? `<span class="ctick" aria-hidden="true">✓</span>` : ""}${copies ? `<span class="copies">${copies === 2 ? (n === 13 ? "Lucky" : "doppelt") : copies + "×"}</span>` : ""}</button>`;
// Sonderkarten (Bonus, Malus, ×2, ÷2, Geschenk, Bust) im selben Kartenformat wie die Zahlen
const MOD_COLORS = { base: "#e0802a", flipmas: "#b8912a", vengeance: "#e2512f", gift: "#3f97d1", bust: "#d6302a" };
const modCard = (m, cls, count, attrs) => {
  const parts = m.label.split(" ");
  const big = parts.pop(), cap = parts.join(" ");
  const color = MOD_COLORS[m.id] || MOD_COLORS[document.documentElement.dataset.ed] || MOD_COLORS.base;
  return `<button class="card num modc ${m.id === "bust" ? "bustc" : ""} ${big.length > 3 ? "long" : ""} ${count ? "on" : ""} ${cls}" style="--c:${color}" ${attrs}>
    <b>${esc(big)}</b>${cap ? `<small>${esc(cap)}</small>` : ""}${count ? `<span class="ctick" aria-hidden="true">✓</span>` : ""}${count > 1 ? `<span class="copies">${count}×</span>` : ""}</button>`;
};
const mini = (n, colors = NUM_COLORS) => `<span class="card mini" style="--c:${colors[n]}"><i>${n}</i><b>${n}</b><i>${n}</i></span>`;
const chev = `<span class="chev" aria-hidden="true"><svg viewBox="0 0 8 14" width="8" height="14"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

function totals(game) {
  const t = Object.fromEntries(game.playerIds.map((id) => [id, 0]));
  for (const r of game.rounds) for (const id of game.playerIds) t[id] += r.scores[id] || 0;
  return t;
}

// Ende prüfen: jemand ≥ Ziel und ein alleiniger Führender → Sieger.
function checkEnd(game) {
  const ed = EDITIONS[game.edition];
  const t = totals(game);
  const max = Math.max(...Object.values(t));
  if (max < ed.target) return { done: false };
  const leaders = game.playerIds.filter((id) => t[id] === max);
  if (leaders.length > 1) return { done: false, tie: leaders };
  return { done: true, winner: leaders[0] };
}

// ---------- Navigation ----------
const stack = [];
function go(fn, ...args) { stack.push([fn, args]); render(); }
function back() { document.body.style.overflow = ""; if (stack.length > 1) stack.pop(); render(); }
function replace(fn, ...args) { stack.pop(); go(fn, ...args); }
function home() { stack.length = 0; go(viewHome); }
function setTheme(edId) {
  const root = document.documentElement;
  if (edId && edId !== "base") root.dataset.ed = edId; else delete root.dataset.ed;
  if (edId && EDITION_COLORS[edId]) root.dataset.cards = "real"; else delete root.dataset.cards;
  NUM_COLORS = (edId && EDITION_COLORS[edId]) || DEFAULT_COLORS;
}
function setTitle(t) { $title.textContent = t; $navTitle.textContent = t; }
function render() {
  const [fn, args] = stack[stack.length - 1];
  const g = typeof args[0] === "string" && db.games.find((x) => x.id === args[0]);
  const edId = g ? g.edition : null;
  setTheme(edId);
  $back.hidden = stack.length <= 1;
  $rulesBtn.style.visibility = fn === viewRules || stack.length <= 1 ? "hidden" : "";
  $rulesBtn.onclick = () => go(viewRules, null, edId || "base");
  const root = stack[0][0];
  const showTabs = stack.length <= 1;
  document.body.classList.toggle("has-tabs", showTabs);
  $tabs.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", TABS[b.dataset.tab] === root));
  $view.onclick = null; $view.oninput = null; $view.onchange = null;
  $view.innerHTML = "";
  fn(...args);
  document.body.classList.toggle("has-dock", !!$view.querySelector(".dock"));
  mountCharts();
  if (typeof updateWake === "function") updateWake(fn === viewGame || fn === viewRound);
  document.body.classList.toggle("tv-on", fn === viewGame);
  $view.querySelectorAll("[data-game]").forEach((el) => el.addEventListener("click", () => go(viewGameDetail, el.dataset.game)));
  window.scrollTo(0, 0);
  onScroll();
}
$back.onclick = back;
const TABS = {};
$tabs.onclick = (e) => {
  const b = e.target.closest("[data-tab]");
  if (!b) return;
  stack.length = 0;
  if (b.dataset.tab === "rules") go(viewRules, null, "base"); else go(TABS[b.dataset.tab]);
};
// Kleiner Titel in der Leiste, sobald der große Titel weggescrollt ist
function onScroll() { document.body.classList.toggle("scrolled", window.scrollY > 40); }
window.addEventListener("scroll", onScroll, { passive: true });

function h(html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html.trim();
  return tpl.content;
}
function on(sel, ev, fn) { $view.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, fn)); }
const ring = (value, pct, size = 84) => {
  const r = 34, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 80 80" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="40" cy="40" r="${r}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="9"/>
    ${pct > 0 ? `<circle cx="40" cy="40" r="${r}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${(c * Math.min(1, pct)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/>` : ""}
    <text x="40" y="48" text-anchor="middle" fill="#fff" class="rd" font-size="${String(value).length > 3 ? 19 : 23}">${value}</text></svg>`;
};

// ---------- Startseite ----------
function viewHome() {
  setTitle("Flip 7");
  const g = activeGame();
  const finished = db.games.filter((x) => x.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
  const gc = g ? (EDITION_COLORS[g.edition] || DEFAULT_COLORS) : DEFAULT_COLORS;
  $view.append(h(`
    <p class="st">${g ? "Weiter geht’s!" : "Wer flippt die 7?"}</p>
    ${g ? `<div class="gh">Laufendes Spiel</div>
      <div class="grp"><div class="cell col">
        <div class="fan">${[3, 7, 12].map((n) => mini(n, gc)).join("")}</div>
        <div><div class="t17b">${esc(edName(g.edition))} · Runde ${g.rounds.length + 1}</div>
          <div class="l2">${g.playerIds.map(playerName).map(esc).join(", ")}</div></div>
        <button class="btn" id="resume" style="--tint:${TINT[g.edition]}">Weiterspielen</button>
      </div></div>` : `<div class="hero-fan" aria-hidden="true">${[3, 12, 7].map((n) => mini(n)).join("")}</div>`}
    <div class="gh">Neues Spiel</div>
    <div class="grp inset60">${Object.values(EDITIONS).map((e) => `
      <button class="cell" data-new="${e.id}" ${e.available ? "" : "disabled"}>
        <span class="sq" style="background:${TINT[e.id] || "#8e8e93"}">${mini(7, EDITION_COLORS[e.id] || DEFAULT_COLORS)}</span>
        <span class="grow t17">${esc(edName(e.id))}</span><span class="l2 zl">Ziel ${e.target}</span>${chev}</button>`).join("")}
    </div>
    ${g ? `<p class="foot">Ein neues Spiel ersetzt das laufende.</p>` : ""}
    <div class="gh">Letzte Spiele</div>
    ${finished.length ? `<div class="grp">${finished.slice(0, 5).map(gameRow).join("")}</div>`
      : `<div class="grp"><div class="cell l2">Noch keine abgeschlossenen Spiele.</div></div>`}
  `));
  on("#resume", "click", () => go(viewGame, g.id));
  on("[data-new]", "click", (e) => {
    const el = e.currentTarget;
    if (g && !el.dataset.armed) {
      el.dataset.armed = "1";
      el.querySelector(".t17").textContent = "Laufendes Spiel verwerfen? Nochmal tippen.";
      setTimeout(() => { if (el.isConnected) render(); }, 3000);
      return;
    }
    if (g) { db.games = db.games.filter((x) => x !== g); save(); }
    go(viewNewGame, null, el.dataset.new);
  });
}
TABS.home = viewHome;

function gameRow(x) {
  const t = totals(x);
  return `<button class="cell" data-game="${x.id}"><span class="dot" style="background:${TINT[x.edition]}"></span><div class="grow">
    <div class="t17">${esc(playerName(x.winnerId))} gewinnt mit ${t[x.winnerId]}</div>
    <div class="l2 s13">${new Date(x.finishedAt).toLocaleDateString("de-DE", { day: "numeric", month: "short" })} · ${esc(edName(x.edition))} · ${x.rounds.length} Runden</div>
  </div>${chev}</button>`;
}


// ---------- Punkteverlauf (Liniendiagramm, ohne Bibliothek) ----------
// Farbe folgt dem Spieler (Position im Spiel), nie dem Rang. Ab Spieler 9: gleiche Farben gestrichelt.
const seriesOf = (i) => ({ c: `var(--s${(i % 8) + 1})`, dash: i >= 8 ? "5 4" : "" });
function roundTable(game) {
  const t = totals(game);
  return `<div class="grp"><div class="rscroll"><table class="rtable">
    <tr><td></td>${game.rounds.map((_, i) => `<td class="l2">R${i + 1}</td>`).join("")}<td class="l2">Σ</td></tr>
    ${game.playerIds.map((id) => `<tr><td class="rname">${esc(playerName(id))}</td>${game.rounds.map((r) =>
      `<td class="${r.hands[id] && r.hands[id].bust ? "x" : ""}">${r.hands[id] && r.hands[id].bust ? "✗" : r.scores[id]}</td>`).join("")}<td class="rsum">${t[id]}</td></tr>`).join("")}
  </table></div></div>`;
}
function chartBlock(game) {
  if (!game.rounds.length) return "";
  const t = totals(game);
  return `<div class="gh">Punkteverlauf</div>
    <div class="grp chart" data-chart="${game.id}">
      <div class="plot"><svg aria-label="Punkteverlauf je Spieler über die Runden" role="img"></svg><div class="tip" hidden></div></div>
      <div class="legend">${game.playerIds.map((id, i) => { const s = seriesOf(i); return `<button data-hl="${id}" style="--c:${s.c}">
        <i class="${s.dash ? "dash" : ""}"></i><span>${esc(playerName(id))}</span><b class="rd">${t[id]}</b></button>`; }).join("")}</div>
    </div>`;
}
function mountCharts() {
  $view.querySelectorAll("[data-chart]").forEach((box) => {
    const game = db.games.find((g) => g.id === box.dataset.chart);
    if (game) mountChart(box, game);
  });
}
function mountChart(box, game) {
  const ed = EDITIONS[game.edition];
  const svg = box.querySelector("svg"), tip = box.querySelector(".tip"), plot = box.querySelector(".plot");
  const ids = game.playerIds, n = game.rounds.length;
  const cum = Object.fromEntries(ids.map((id) => {
    let acc = 0; return [id, [0, ...game.rounds.map((r) => (acc += r.scores[id] || 0))]];
  }));
  const all = ids.flatMap((id) => cum[id]);
  const lo = Math.min(0, ...all), hiRaw = Math.max(ed.target, ...all);
  const step = hiRaw - lo > 400 ? 100 : 50;
  const y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hiRaw / step) * step;
  let sel = null, at = null;
  const direct = ids.length <= 4;
  const below = ids.length > 4; // viele Spieler: Werte unter dem Diagramm statt darüber
  if (below) { tip.classList.add("below"); box.insertBefore(tip, box.querySelector(".legend")); }
  const draw = () => {
    const W = plot.clientWidth, H = plot.clientHeight;
    const m = { l: 34, r: direct ? 74 : 14, t: 12, b: 24 };
    const X = (k) => m.l + (n ? (k / n) * (W - m.l - m.r) : 0);
    const Y = (v) => m.t + (1 - (v - y0) / (y1 - y0)) * (H - m.t - m.b);
    let g = "";
    for (let v = y0; v <= y1; v += step) {
      g += `<line class="grid ${v === 0 ? "zero" : ""}" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/>`;
      g += `<text class="ax" x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    const every = Math.ceil(n / Math.max(1, Math.floor((W - m.l - m.r) / 30)));
    for (let k = 1; k <= n; k++) if ((k % every === 0 && n - k >= every * .6) || k === n) g += `<text class="ax" x="${X(k)}" y="${H - 6}" text-anchor="middle">${k}</text>`;
    g += `<line class="goal" x1="${m.l}" x2="${W - m.r}" y1="${Y(ed.target)}" y2="${Y(ed.target)}"/>
      <text class="ax goal-l" x="${m.l + 4}" y="${Y(ed.target) - 5}">Ziel ${ed.target}</text>`;
    if (at != null) g += `<line class="cross" x1="${X(at)}" x2="${X(at)}" y1="${m.t}" y2="${H - m.b}"/>`;
    const order = ids.map((id, i) => [id, i]).sort((a, b) => (a[0] === sel) - (b[0] === sel));
    for (const [id, i] of order) {
      const s = seriesOf(i), pts = cum[id].map((v, k) => `${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
      const dim = sel && sel !== id ? " dim" : "";
      g += `<polyline class="ln${dim}" points="${pts}" stroke="${s.c}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""}/>`;
      const k = at != null ? at : n;
      g += `<circle class="pt${dim}" cx="${X(k)}" cy="${Y(cum[id][k])}" r="4" fill="${s.c}"/>`;
    }
    if (direct) {
      // Namen am Linienende, gegen Überlappung auseinandergeschoben
      const lab = ids.map((id) => ({ id, y: Y(cum[id][n]) })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < lab.length; i++) lab[i].y = Math.max(lab[i].y, lab[i - 1].y + 14);
      const over = lab.length ? lab[lab.length - 1].y - (H - m.b) : 0;
      if (over > 0) lab.forEach((l) => (l.y -= over));
      for (const l of lab) g += `<text class="end${sel && sel !== l.id ? " dim" : ""}" x="${X(n) + 8}" y="${l.y + 4}">${esc(playerName(l.id).slice(0, 9))}</text>`;
    }
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = g;
    if (at == null) { tip.hidden = true; return; }
    const rows = ids.map((id, i) => [id, i, cum[id][at]]).sort((a, b) => b[2] - a[2]);
    tip.innerHTML = `<div class="tt">${at === 0 ? "Start" : "Nach Runde " + at}</div>` + rows.map(([id, i, v]) => {
      const s = seriesOf(i), d = at ? v - cum[id][at - 1] : 0;
      const hnd = at ? game.rounds[at - 1].hands[id] : null;
      return `<div class="tr"><i class="${s.dash ? "dash" : ""}" style="--c:${s.c}"></i><b class="rd">${v}</b><span>${esc(playerName(id))}</span>${at ? `<em class="${hnd && hnd.bust ? "bust" : ""}">${hnd && hnd.bust ? "Bust" : (d >= 0 ? "+" : "") + d}</em>` : ""}</div>`;
    }).join("");
    tip.hidden = false;
    if (below) return;
    const tw = tip.offsetWidth, x = X(at);
    tip.style.left = `${Math.max(4, Math.min(W - tw - 4, x > W / 2 ? x - tw - 12 : x + 12))}px`;
    tip.style.top = `${m.t}px`;
  };
  const pick = (e) => {
    const r = svg.getBoundingClientRect(), W = r.width, ml = 34, mr = direct ? 74 : 14;
    const k = Math.round(((e.clientX - r.left - ml) / (W - ml - mr)) * n);
    const nk = Math.max(0, Math.min(n, k));
    if (nk !== at) { at = nk; draw(); }
  };
  svg.addEventListener("pointerdown", pick);
  svg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) pick(e); });
  svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { at = null; draw(); } });
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-hl]");
    if (b) { sel = sel === b.dataset.hl ? null : b.dataset.hl; box.querySelectorAll("[data-hl]").forEach((x) => x.classList.toggle("off", !!sel && x.dataset.hl !== sel)); draw(); return; }
    if (!e.target.closest("svg") && at != null) { at = null; draw(); }
  });
  const ro = new ResizeObserver(draw); ro.observe(plot);
}

// ---------- Verlauf ----------
function playerStats(games) {
  const st = {};
  for (const g of games) {
    const ed = EDITIONS[g.edition], t = totals(g);
    for (const id of g.playerIds) {
      const p = st[id] || (st[id] = { id, games: 0, wins: 0, rounds: 0, points: 0, busts: 0, flip7: 0, best: 0 });
      p.games++; if (g.winnerId === id) p.wins++;
      for (const r of g.rounds) {
        const hnd = r.hands[id] || {}, sc = r.scores[id] || 0;
        p.rounds++; p.points += sc; p.best = Math.max(p.best, sc);
        if (hnd.bust) p.busts++;
        if (hnd.numbers && !hnd.bust && hnd.manual == null && ed.isFlip7(hnd)) p.flip7++;
      }
      p.total = (p.total || 0) + t[id];
    }
  }
  return Object.values(st).sort((a, b) => b.wins - a.wins || b.points / (b.rounds || 1) - a.points / (a.rounds || 1));
}
function viewHistory() {
  setTitle("Verlauf");
  const finished = db.games.filter((x) => x.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
  const stats = playerStats(finished);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  $view.append(h(`
    <p class="st">${finished.length} ${finished.length === 1 ? "Spiel" : "Spiele"} gespielt${finished.length ? ` · ${finished.reduce((a, g) => a + g.rounds.length, 0)} Runden` : ""}</p>
    ${stats.length ? `<div class="gh">Spieler</div><div class="grp inset58">${stats.map((p, i) => `
      <div class="cell pstat"><span class="rk ${i === 0 && p.wins ? "on" : ""}">${i + 1}</span>
        <div class="grow"><div class="ph1"><span class="t17 ell">${esc(playerName(p.id))}</span><span class="wins"><b class="rd">${p.wins}</b> ${p.wins === 1 ? "Sieg" : "Siege"} · ${p.games} ${p.games === 1 ? "Spiel" : "Spiele"}</span></div>
          <div class="kv">
            <span><b class="rd">${p.rounds ? Math.round(p.points / p.rounds) : 0}</b>Ø Runde</span>
            <span><b class="rd">${p.best}</b>Beste</span>
            <span><b class="rd">${pct(p.busts, p.rounds)}%</b>Bust</span>
            <span><b class="rd">${p.flip7}</b>Flip 7</span>
          </div></div>
      </div>`).join("")}</div>
      <p class="foot">Ø Runde = durchschnittliche Punkte pro Runde, Bust = Anteil der Runden mit Bust.</p>` : ""}
    <div class="gh">Alle Spiele</div>
    ${finished.length ? `<div class="grp">${finished.map(gameRow).join("")}</div><p class="foot">Antippen zeigt den Punkteverlauf.</p>`
      : `<div class="grp"><div class="cell l2">Noch keine abgeschlossenen Spiele.</div></div>`}
  `));
}
function viewGameDetail(gameId) {
  const game = db.games.find((g) => g.id === gameId);
  if (!game) return home();
  const t = totals(game), ed = EDITIONS[game.edition];
  setTitle(new Date(game.finishedAt || game.startedAt).toLocaleDateString("de-DE", { day: "numeric", month: "long" }));
  const order = [...game.playerIds].sort((a, b) => t[b] - t[a]);
  const hands = game.rounds.flatMap((r) => Object.values(r.hands));
  const busts = hands.filter((x) => x.bust).length;
  const f7 = hands.filter((x) => x.numbers && !x.bust && x.manual == null && ed.isFlip7(x)).length;
  let best = { v: -Infinity };
  game.rounds.forEach((r, i) => game.playerIds.forEach((id) => { if ((r.scores[id] || 0) > best.v) best = { v: r.scores[id] || 0, id, i }; }));
  $view.append(h(`
    <p class="st">${esc(edName(game.edition))}${game.options && game.options.mega ? " · Mega-Fies" : ""} · ${game.rounds.length} Runden</p>
    <div class="win-card slim"><div class="t1">Gewonnen</div><div class="wn">${esc(playerName(game.winnerId))}</div><div class="t3">mit ${t[game.winnerId]} Punkten</div></div>
    <div class="facts">
      <div><b class="rd">${best.v > -Infinity ? best.v : 0}</b><span>Beste Runde${best.id ? `<br>${esc(playerName(best.id))}, R${best.i + 1}` : ""}</span></div>
      <div><b class="rd">${f7}</b><span>Flip 7</span></div>
      <div><b class="rd">${busts}</b><span>Busts</span></div>
    </div>
    ${chartBlock(game)}
    <div class="gh">Endstand</div>
    <div class="grp inset58">${order.map((id, i) => `<div class="cell"><span class="rk ${i === 0 ? "on" : ""}">${i + 1}</span>
      <span class="grow t17">${esc(playerName(id))}</span><span class="sc rd">${t[id]}</span></div>`).join("")}</div>
    <div class="gh">Alle Runden</div>${roundTable(game)}
  `));
}
TABS.history = viewHistory;

// ---------- Regeln ----------
// Erstes Argument null, damit render() kein Spiel sucht; Farbschema setzt die Ansicht selbst.
function viewRules(_, edId) {
  setTitle("Regeln");
  const ids = Object.keys(RULES).filter((id) => EDITIONS[id]);
  const short = { base: "Basis", flipmas: "Flipmas", vengeance: "Voll fies" };
  const show = (id) => {
    edId = id;
    stack[stack.length - 1][1] = [null, id];
    setTheme(id);
    $view.innerHTML = "";
    $view.append(h(`
      <div class="seg sticky-seg glass">${ids.map((x) => `<button data-r="${x}" class="${x === id ? "on" : ""}">${esc(short[x] || EDITIONS[x].name)}</button>`).join("")}</div>
      ${RULES[id].map((sec) => `<div class="gh">${esc(sec.h)}</div><section class="grp rule">
        ${(sec.p || []).map((t) => `<p>${esc(t)}</p>`).join("")}
        ${sec.list ? `<ul>${sec.list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        ${sec.ex ? `<div class="rule-ex"><span>Beispiel</span>${esc(sec.ex)}</div>` : ""}
      </section>`).join("")}
      <p class="foot">Kurzfassung zum Nachschlagen. Im Zweifel gilt die gedruckte Anleitung.</p>
    `));
    window.scrollTo(0, 0);
  };
  $view.onclick = (e) => { const b = e.target.closest("[data-r]"); if (b && b.dataset.r !== edId) show(b.dataset.r); };
  show(RULES[edId] ? edId : "base");
}
TABS.rules = viewRules;

// Zweimal-tippen-Bestätigung statt confirm()-Dialog
function confirmInline(sel, text) {
  const el = $view.querySelector(sel);
  if (el.dataset.armed) return true;
  el.dataset.armed = "1";
  el.dataset.orig = el.textContent;
  el.textContent = text;
  setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = el.dataset.orig; } }, 3000);
  return false;
}

// Nach dem Hinzufügen bleibt der Cursor im Namensfeld (Tastatur bleibt offen).
function keepTyping() {
  const f = $view.querySelector("#name");
  if (f) f.focus({ preventScroll: true });
}

// ---------- Spieler ----------
function viewPlayers() {
  setTitle("Spieler");
  $view.append(h(`
    <p class="st">${db.players.length} in eurer Runde</p>
    <div class="grp"><div class="cell"><input type="text" id="name" placeholder="Neuer Spieler" maxlength="20" class="grow plain" autocomplete="off" autocapitalize="words" enterkeyhint="next">
      <button class="pill" id="add">Hinzufügen</button></div></div>
    <div class="gh">Alle Spieler</div>
    <div class="grp inset60">${db.players.length ? db.players.map((p) => `
      <div class="cell"><span class="avatar">${esc(p.name.slice(0, 1).toUpperCase())}</span><span class="grow t17">${esc(p.name)}</span>
      <button class="link danger" data-del="${p.id}">Löschen</button></div>`).join("")
      : `<div class="cell l2">Noch keine Spieler.</div>`}</div>
  `));
  const add = () => {
    const name = $view.querySelector("#name").value.trim();
    if (!name) return;
    db.players.push({ id: uid(), name });
    save(); render();
    keepTyping();
  };
  on("#add", "click", add);
  on("#add", "pointerdown", (e) => e.preventDefault());
  on("#name", "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
  on("[data-del]", "click", (e) => {
    const id = e.currentTarget.dataset.del;
    const used = db.games.some((g) => g.playerIds.includes(id));
    if (used) { e.currentTarget.textContent = "In Spielen"; e.currentTarget.disabled = true; return; }
    db.players = db.players.filter((p) => p.id !== id);
    save(); render();
  });
}
TABS.players = viewPlayers;

// ---------- Neues Spiel ----------
function viewNewGame(_, edition) {
  setTitle("Neues Spiel");
  const sel = { edition: edition && EDITIONS[edition] ? edition : "base", players: [], options: {} };
  const draw = () => {
    setTheme(sel.edition);
    $view.innerHTML = "";
    $view.append(h(`
      <div class="gh">Edition</div>
      <div class="grp">${Object.values(EDITIONS).map((e) => `
        <button class="cell" data-ed="${e.id}" ${e.available ? "" : "disabled"}>
          <span class="dot" style="background:${TINT[e.id] || "#8e8e93"}"></span>
          <span class="grow t17">${esc(edName(e.id))}</span><span class="l2 zl">Ziel ${e.target}</span>
          <span class="tick">${sel.edition === e.id ? "✓" : ""}</span></button>`).join("")}
      </div>
      ${(EDITIONS[sel.edition].options || []).map((o) => `
        <div class="grp" style="margin-top:12px"><button class="cell" data-opt="${o.id}">
          <span class="grow"><span class="t17">${esc(o.label)}</span><span class="l2 s13 block">${esc(o.hint)}</span></span>
          <span class="tgl ${sel.options[o.id] ? "" : "off"}"></span></button></div>`).join("")}
      <div class="gh">Spieler · Tipp-Reihenfolge</div>
      <div class="grp inset60">${db.players.map((p) => {
          const i = sel.players.indexOf(p.id);
          return `<button class="cell" data-p="${p.id}"><span class="avatar ${i >= 0 ? "on" : ""}">${i >= 0 ? i + 1 : esc(p.name.slice(0, 1).toUpperCase())}</span>
            <span class="grow t17">${esc(p.name)}</span><span class="tick">${i >= 0 ? "✓" : ""}</span></button>`;
        }).join("")}
        <div class="cell"><span class="avatar add">+</span><input type="text" id="name" placeholder="Neuer Spieler" maxlength="20" class="grow plain" autocomplete="off" autocapitalize="words" enterkeyhint="next">
          <button class="pill" id="add">Dazu</button></div>
      </div>
      <p class="foot">Die erste Person gibt in Runde 1.</p>
      <div class="dock"><button class="btn glass-tint" id="start" ${sel.players.length < 2 ? "disabled" : ""}>
        Spiel starten · ${sel.players.length} Spieler</button></div>
    `));
    on("[data-ed]", "click", (e) => { sel.edition = e.currentTarget.dataset.ed; sel.options = {}; draw(); });
    on("[data-opt]", "click", (e) => { const o = e.currentTarget.dataset.opt; sel.options[o] = !sel.options[o]; draw(); });
    on("[data-p]", "click", (e) => {
      const id = e.currentTarget.dataset.p;
      const i = sel.players.indexOf(id);
      i >= 0 ? sel.players.splice(i, 1) : sel.players.push(id);
      const y = window.scrollY; draw(); window.scrollTo(0, y);
    });
    const add = () => {
      const name = $view.querySelector("#name").value.trim();
      if (!name) return;
      const p = { id: uid(), name };
      db.players.push(p); sel.players.push(p.id); save();
      const y = window.scrollY; draw(); window.scrollTo(0, y);
      keepTyping();
    };
    on("#add", "click", add);
    on("#add", "pointerdown", (e) => e.preventDefault());
    on("#name", "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
    on("#start", "click", () => {
      const game = { id: uid(), edition: sel.edition, options: { ...sel.options }, playerIds: [...sel.players], rounds: [], startedAt: Date.now() };
      db.games.push(game); save();
      stack.length = 0; stack.push([viewHome, []]); go(viewGame, game.id);
    });
  };
  draw();
}

// ---------- Spielstand ----------
function viewGame(gameId) {
  const game = db.games.find((g) => g.id === gameId);
  if (!game) return home();
  const ed = EDITIONS[game.edition];
  setTitle(`Runde ${game.rounds.length + 1}`);
  const t = totals(game);
  const max = Math.max(...Object.values(t));
  const last = game.rounds[game.rounds.length - 1];
  const dealer = game.playerIds[game.rounds.length % game.playerIds.length];
  const end = checkEnd(game);
  const order = [...game.playerIds].sort((a, b) => t[b] - t[a]);
  const lead = order[0], second = order[1];
  $view.append(h(`
    <p class="st">${esc(edName(game.edition))}${game.options && game.options.mega ? " · Mega-Fies" : ""} · ${esc(playerName(dealer))} gibt</p>
    ${end.tie ? `<div class="notice">Gleichstand an der Spitze (${end.tie.map(playerName).map(esc).join(", ")}). Es geht in eine weitere Runde.</div>` : ""}
    <div class="lead-card">
      ${ring(t[lead], t[lead] / ed.target)}
      <div>${game.rounds.length ? `
        ${t[lead] === t[second] ? `<div class="t1">Gleichstand an der Spitze</div>
        <div class="t2">Noch ${Math.max(0, ed.target - t[lead])} bis ${ed.target}</div>
        <div class="t3">${order.filter((id) => t[id] === t[lead]).map(playerName).map(esc).join(", ")}</div>` : `
        <div class="t1">${esc(playerName(lead))} führt</div>
        <div class="t2">Noch ${Math.max(0, ed.target - t[lead])} bis ${ed.target}</div>
        <div class="t3">${t[lead] - t[second]} vor ${esc(playerName(second))}</div>`}` : `
        <div class="t1">Los geht’s</div><div class="t2">Ziel ${ed.target} Punkte</div>
        <div class="t3">${game.playerIds.length} Spieler</div>`}</div>
    </div>
    <div class="gh">Rangliste</div>
    <div class="grp inset58">${order.map((id, i) => {
      const lr = last ? (last.hands[id] && last.hands[id].bust ? "Bust" : "+" + last.scores[id]) : "";
      const pct = Math.max(0, Math.min(100, (t[id] / ed.target) * 100));
      return `<div class="cell pr ${t[id] === max && max > 0 ? "lead" : ""}">
        <span class="rk">${i + 1}</span>
        <div class="grow nm"><div class="t17">${esc(playerName(id))}${id === dealer ? `<span class="dealer">gibt</span>` : ""}</div>
          ${lr ? `<div class="s13 ${lr === "Bust" ? "bust" : "l2"}">${lr === "Bust" ? "Bust" : lr + " in Runde " + game.rounds.length}</div>` : ""}
          <div class="bar"><i style="width:${pct}%"></i></div></div>
        <span class="sc rd">${t[id]}</span></div>`;
    }).join("")}</div>
    ${game.rounds.length >= 2 ? chartBlock(game) : ""}
    ${game.rounds.length ? `<div class="gh">Bisherige Runden</div>${roundTable(game)}` : ""}
    <div class="grp" style="margin-top:22px">
      ${game.rounds.length ? `<button class="cell link" id="undo"><span class="grow">Letzte Runde korrigieren</span>${chev}</button>` : ""}
      <button class="cell link danger" id="abort"><span class="grow">Spiel abbrechen</span></button>
    </div>
    <div class="dock"><button class="btn glass-tint" id="round">Runde ${game.rounds.length + 1} eintragen</button></div>
    <div class="tableview" aria-hidden="true">
      <div class="tv-head"><span>Runde ${game.rounds.length + 1} · ${esc(edName(game.edition))} · Ziel ${ed.target}</span><span>${esc(playerName(dealer))} gibt</span></div>
      <div class="tv-grid ${order.length > 5 ? "two" : ""}" style="--rows:${order.length > 5 ? Math.ceil(order.length / 2) : order.length}">${order.map((id, i) => `
        <div class="tv-row ${t[id] === max && max > 0 ? "lead" : ""}"><span class="tv-rk">${i + 1}</span>
          <div class="tv-nm"><span>${esc(playerName(id))}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, (t[id] / ed.target) * 100))}%"></i></div></div>
          <span class="tv-sc rd">${t[id]}</span></div>`).join("")}</div>
    </div>
  `));
  on("#round", "click", () => go(viewRound, game.id, null));
  on("#undo", "click", () => go(viewRound, game.id, game.rounds.length - 1));
  on("#abort", "click", (e) => {
    const el = e.currentTarget.querySelector(".grow");
    if (!e.currentTarget.dataset.armed) {
      e.currentTarget.dataset.armed = "1"; el.textContent = "Wirklich abbrechen? Nochmal tippen.";
      return;
    }
    db.games = db.games.filter((g) => g !== game); save(); home();
  });
}

// ---------- Runde erfassen ----------
// Kompakte Liste (Reihenfolge ab links vom Geber), Karten im Glas-Sheet,
// Bust mit einem Tipp, erfasste Spieler werden abgehakt.
function viewRound(gameId, editIndex) {
  const game = db.games.find((g) => g.id === gameId);
  const ed = EDITIONS[game.edition];
  const opts = game.options || {};
  const editing = editIndex != null;
  const roundIdx = editing ? editIndex : game.rounds.length;
  setTitle(editing ? `Runde ${roundIdx + 1} korrigieren` : `Runde ${roundIdx + 1}`);
  const n = game.playerIds.length;
  const dealerPos = roundIdx % n;
  const order = Array.from({ length: n }, (_, k) => game.playerIds[(dealerPos + 1 + k) % n]);
  const dealer = game.playerIds[dealerPos];

  const hands = {};
  const done = new Set();
  for (const id of game.playerIds) {
    const prev = editing && game.rounds[editIndex].hands[id];
    hands[id] = prev ? JSON.parse(JSON.stringify(prev)) : emptyHand();
    if (editing) done.add(id);
  }
  const mode = Object.fromEntries(game.playerIds.map((id) => [id, hands[id].manual != null ? "manual" : "cards"]));
  let sheet = null; // id des Spielers, dessen Sheet offen ist

  const summary = (hand) => {
    if (hand.manual != null) return `Punkte direkt: ${hand.manual}`;
    if (hand.bust) return "Bust";
    const parts = [...hand.numbers].sort((x, y) => x - y).join(", ");
    const mods = hand.mods.map((m) => (ed.mods.find((d) => d.id === m) || { label: m }).label).join(" ");
    return [parts, mods].filter(Boolean).join(" · ") || "Antippen zum Erfassen";
  };
  const nextOpen = (fromId) => {
    const i = order.indexOf(fromId);
    for (let k = 1; k <= n; k++) {
      const id = order[(i + k) % n];
      if (!done.has(id) && id !== fromId) return id;
    }
    return null;
  };

  const sheetInner = (id) => {
    const hand = hands[id];
    const counts = {};
    hand.numbers.forEach((x) => (counts[x] = (counts[x] || 0) + 1));
    const nxt = nextOpen(id);
    const f7 = ed.isFlip7(hand);
    const open = order.filter((p) => !done.has(p) && p !== id).length;
    const disMod = hand.bust && !(ed.modsWhenBust && ed.modsWhenBust(opts));
    return `
        <div class="grab"></div>
        <div class="shn"><button class="gb glass" data-close aria-label="Schließen">✕</button>
          <div class="shn-mid"><b class="ell">${esc(playerName(id))}</b>
            <span class="shn-sub">${hand.bust ? `<span class="badge bust-b">Bust</span>` : f7 ? (opts.mega
              // Mega-Fies: Wahl über die native Auswahl im Badge, damit sich das Layout nicht verschiebt
              ? `<label class="badge f7pick">Flip 7 ${hand.flip7Target ? "−15 " + esc(playerName(hand.flip7Target)) : "+15"} ▾
                  <select data-f7sel aria-label="Flip 7 Punkte"><option value="" ${!hand.flip7Target ? "selected" : ""}>+15 für ${esc(playerName(id))}</option>
                  ${game.playerIds.filter((p) => p !== id).map((p) => `<option value="${p}" ${hand.flip7Target === p ? "selected" : ""}>−15 für ${esc(playerName(p))}</option>`).join("")}</select></label>`
              : `<span class="badge">Flip 7 +15</span>`) : `${open ? `noch ${open} offen` : "letzte Person"}`}</span></div>
          <span class="rd player-score">${ed.score(hand, opts)}</span>
          <button class="gb ok" data-done aria-label="Fertig">✓</button></div>
        <div class="seg"><button data-mode="cards" class="${mode[id] === "cards" ? "on" : ""}">Karten</button>
          <button data-mode="manual" class="${mode[id] === "manual" ? "on" : ""}">Punkte direkt</button></div>
        ${mode[id] === "manual" ? `
          <div class="grp fill"><div class="pad-show ${hand.manual == null ? "empty" : ""}">${hand.manual ?? "Punkte"}</div>
          <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-key="${d}">${d}</button>`).join("")}
            ${opts.mega ? `<button data-key="neg" aria-label="Plus/Minus">±</button>` : `<button data-key="clr">C</button>`}
            <button data-key="0">0</button><button data-key="del" aria-label="Löschen">⌫</button></div></div>
        ` : `
          <div class="grp fill"><div class="grid">${ed.numbers.map((x) => numCard(x, counts[x] ? "on" : "", `data-num="${x}" ${hand.bust ? "disabled" : ""}`, counts[x] > 1 ? counts[x] : 0)).join("")}
            <div class="gsep"><span>Zusatzkarten</span></div>
            ${ed.mods.map((m, i) => {
              const c = hand.mods.filter((x) => x === m.id).length;
              return modCard(m, i === 0 ? "first" : "", c, `data-mod="${m.id}" ${disMod ? "disabled" : ""}`);
            }).join("")}
            ${modCard({ id: "bust", label: "Bust" }, "", hand.bust ? 1 : 0, "data-bust")}</div>
          ${ed.copyHint ? `<p class="hint">${esc(ed.copyHint)}</p>` : ""}</div>`}
        <button class="btn" ${nxt ? `data-next="${nxt}"` : "data-finish"}>${nxt ? `Weiter zu ${esc(playerName(nxt))}` : editing ? "Änderung speichern" : "Runde speichern"}</button>`;
  };

  // Gerüst einmal aufbauen; danach nur Liste bzw. Sheet-Inhalt austauschen (kein Flackern)
  $view.innerHTML = "";
  $view.append(h(`<p class="st">${esc(edName(game.edition))} · ${esc(playerName(dealer))} gibt</p><div id="rl"></div>
    <div class="dock"><button class="btn glass-tint" id="save"></button></div>
    <div id="sh"></div>`));
  const $rl = $view.querySelector("#rl");
  const $sh = $view.querySelector("#sh");
  const $save = $view.querySelector("#save");
  const openCount = () => order.filter((id) => !done.has(id)).length;

  const renderList = () => {
    const sc = roundScores(ed, hands, game.playerIds, opts);
    $rl.innerHTML = `<div class="gh">Reihenfolge ab ${esc(playerName(order[0]))}</div><div class="grp inset58">${order.map((id) => {
      const hand = hands[id];
      return `<div class="cell rrow ${done.has(id) ? "done" : ""}">
        <button class="rmain" data-open="${id}">
          <span class="check">${done.has(id) ? "✓" : ""}</span>
          <span class="grow rtext"><span class="t17">${esc(playerName(id))}${id === dealer ? `<span class="dealer">gibt</span>` : ""}</span>
            <span class="s13 l2 ell">${esc(summary(hand))}</span></span>
          <span class="rscore rd">${done.has(id) ? sc[id] : "–"}</span>
        </button>
        <button class="qbust ${hand.bust ? "on" : ""}" data-qbust="${id}" aria-label="Bust für ${esc(playerName(id))}">Bust</button>
      </div>`;
    }).join("")}</div>`;
    const open = openCount();
    delete $save.dataset.armed;
    const first = order.find((id) => !done.has(id));
    if (!editing && first) { $save.dataset.go = first; $save.textContent = `${open === n ? "Los geht’s mit" : "Weiter mit"} ${playerName(first)} · noch ${open} offen`; }
    else { delete $save.dataset.go; $save.textContent = editing ? "Änderung speichern" : "Runde speichern"; }
  };

  const renderSheet = (fresh = false) => {
    document.body.style.overflow = sheet ? "hidden" : "";
    if (!sheet) { $sh.innerHTML = ""; return; }
    const panel = $sh.querySelector(".sheet");
    if (panel && !fresh) { const y = panel.scrollTop; panel.innerHTML = sheetInner(sheet); panel.scrollTop = y; return; }
    const animate = !panel;
    $sh.innerHTML = `<div class="backdrop ${animate ? "anim" : ""}" data-close></div>
      <div class="sheet ${animate ? "anim" : ""}" role="dialog">${sheetInner(sheet)}</div>`;
    if (!animate) $sh.querySelector(".sheet").scrollTop = 0;
  };
  const refresh = () => { renderList(); renderSheet(); };
  // Wer gerade "Punkte direkt" nutzt, bekommt beim nächsten (noch leeren) Spieler gleich wieder das Ziffernfeld.
  let lastMode = "cards";
  const untouched = (hand) => !hand.bust && hand.manual == null && !hand.numbers.length && !hand.mods.length;
  const openSheet = (id) => {
    if (untouched(hands[id])) mode[id] = lastMode;
    sheet = id; renderList(); renderSheet(true);
  };

  // Ein einziger Klick-Handler für alles (Event-Delegation)
  $view.onclick = (e) => {
    const t = (sel) => e.target.closest(sel);
    let el;
    if ((el = t("[data-open]"))) { openSheet(el.dataset.open); return; }
    if ((el = t("[data-qbust]"))) {
      const hand = hands[el.dataset.qbust];
      hand.bust = !hand.bust;
      if (hand.bust) { hand.manual = null; mode[el.dataset.qbust] = "cards"; done.add(el.dataset.qbust); }
      renderList(); return;
    }
    if ((el = t("#save"))) { if (el.dataset.go) openSheet(el.dataset.go); else saveRound(); return; }
    if (!sheet) return;
    const id = sheet, hand = hands[id];
    if (t("[data-close]")) { sheet = null; refresh(); return; }
    if (t("[data-done]")) { done.add(id); sheet = null; refresh(); return; }
    if ((el = t("[data-next]"))) { done.add(id); openSheet(el.dataset.next); return; }
    if (t("[data-finish]")) { done.add(id); return saveRound(); }
    if ((el = t("[data-mode]"))) {
      mode[id] = lastMode = el.dataset.mode;
      if (mode[id] === "cards") hand.manual = null;
      refresh(); return;
    }
    if ((el = t("[data-key]"))) {
      const k = el.dataset.key;
      const cur = hand.manual;
      if (k === "neg") { if (cur) hand.manual = -cur; }
      else if (k === "clr") hand.manual = null;
      else {
        const neg = cur < 0;
        let digits = cur == null ? "" : String(Math.abs(cur));
        if (k === "del") digits = digits.slice(0, -1);
        else if (digits.length < 3) digits = (digits === "0" ? "" : digits) + k;
        hand.manual = digits ? (neg ? -1 : 1) * Number(digits) : null;
      }
      refresh(); return;
    }
    if ((el = t("[data-num]"))) {
      const x = Number(el.dataset.num);
      const c = hand.numbers.filter((y) => y === x).length;
      if (c < (ed.maxCopiesFor ? ed.maxCopiesFor(x) : ed.maxCopies || 1)) hand.numbers.push(x);
      else hand.numbers = hand.numbers.filter((y) => y !== x);
      refresh(); return;
    }
    if ((el = t("[data-mod]"))) {
      const m = el.dataset.mod;
      const c = hand.mods.filter((x) => x === m).length;
      const max = (ed.mods.find((d) => d.id === m) || {}).max || 1;
      if (c < max) hand.mods.push(m); else hand.mods = hand.mods.filter((x) => x !== m);
      refresh(); return;
    }
    if (t("[data-bust]")) { hand.bust = !hand.bust; refresh(); return; }
  };

  $view.onchange = (e) => {
    if (!sheet || !e.target.matches("[data-f7sel]")) return;
    hands[sheet].flip7Target = e.target.value || null;
    refresh();
  };

  function saveRound() {
    const open = openCount();
    if (!editing && open && !confirmInline("#save", `${open} ohne Eingabe zählen 0. Nochmal tippen.`)) return;
    const round = { hands, scores: roundScores(ed, hands, game.playerIds, opts) };
    if (editing) game.rounds[editIndex] = round; else game.rounds.push(round);
    const end = checkEnd(game);
    if (end.done) { game.finishedAt = Date.now(); game.winnerId = end.winner; }
    save();
    $view.onclick = null; $view.onchange = null;
    document.body.style.overflow = "";
    if (end.done) { stack.length = 0; stack.push([viewHome, []]); go(viewWinner, game.id); }
    else back();
  }
  renderList();
}

// ---------- Einstellungen ----------
const SET_KEY = "flip7.settings";
const settings = (() => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; } })();
function applyAppearance() {
  const m = settings.theme || "auto";
  if (m === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = m;
  const dark = m === "dark" || (m === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#000000" : "#f2f2f7";
}
applyAppearance();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyAppearance);
// Android/Chrome bieten die Installation per Ereignis an; iOS nur über „Teilen → Zum Home-Bildschirm“.
let installEvt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (stack.length && stack[stack.length - 1][0] === viewSettings) render(); });
window.addEventListener("appinstalled", () => { installEvt = null; if (stack.length && stack[stack.length - 1][0] === viewSettings) render(); });
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function viewSettings() {
  setTitle("Optionen");
  const theme = settings.theme || "auto";
  const installed = isStandalone();
  const share = `<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>`;
  $view.append(h(`
    <p class="st">Alles bleibt auf diesem Gerät</p>
    <div class="gh">Darstellung</div>
    <div class="grp">${[["auto", "Automatisch", "Wie das iPhone"], ["light", "Hell", ""], ["dark", "Dunkel", ""]].map(([id, label, sub]) => `
      <button class="cell" data-theme="${id}"><span class="grow t17">${label}${sub ? `<span class="l2 s13 block">${sub}</span>` : ""}</span><span class="tick">${theme === id ? "✓" : ""}</span></button>`).join("")}
    </div>
    <div class="gh">Am Tisch</div>
    <div class="grp">${[["wake", "Display bleibt an", "Während eines Spiels"], ["confetti", "Konfetti beim Sieg", ""]].map(([k, label, sub]) => `
      <button class="cell" data-set="${k}"><span class="grow t17">${label}${sub ? `<span class="l2 s13 block">${sub}</span>` : ""}</span><span class="tgl ${opt(k) ? "" : "off"}"></span></button>`).join("")}
    </div>
    <div class="gh">App</div>
    <div class="grp">
      ${installed ? `<div class="cell"><span class="grow t17">Als App installiert</span><span class="tick">✓</span></div>`
        : installEvt ? `<button class="cell link" id="install"><span class="grow">Als App installieren</span>${chev}</button>`
        : `<div class="cell col"><span class="t17b">Als App installieren</span>
            <ol class="steps">${isIOS() ? `<li>In Safari unten auf Teilen ${share} tippen</li><li>„Zum Home-Bildschirm“ wählen</li><li>„Als Web-App öffnen“ anlassen und „Hinzufügen“ tippen</li>`
              : `<li>Im Browser-Menü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen</li>`}</ol></div>`}
      <div class="cell"><span class="grow t17">Ohne Internet nutzbar</span><span class="l2" id="offline">wird geprüft …</span></div>
    </div>
    <p class="foot">Installiert startet Flip 7 wie eine normale App vom Home-Bildschirm, im Vollbild und komplett offline. Es gibt keinen Server und keine Anmeldung.</p>
    <div class="gh">Daten</div>
    <div class="grp">
      <div class="cell"><span class="grow t17">Spieler</span><span class="l2">${db.players.length}</span></div>
      <div class="cell"><span class="grow t17">Gespeicherte Spiele</span><span class="l2">${db.games.length}</span></div>
    </div>
    <p class="foot">Gespeichert im Speicher dieser App auf diesem Gerät. Wer die App vom Home-Bildschirm löscht, löscht auch die Daten.</p>
  `));
  on("[data-theme]", "click", (e) => {
    settings.theme = e.currentTarget.dataset.theme;
    localStorage.setItem(SET_KEY, JSON.stringify(settings));
    applyAppearance(); const y = scrollY; render(); scrollTo(0, y);
  });
  on("[data-set]", "click", (e) => {
    const k = e.currentTarget.dataset.set;
    settings[k] = !opt(k);
    localStorage.setItem(SET_KEY, JSON.stringify(settings));
    const y = scrollY; render(); scrollTo(0, y);
    if (k === "confetti" && settings[k]) confetti();
  });
  on("#install", "click", async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice.catch(() => {});
    installEvt = null; render();
  });
  // Offline-Bereitschaft: Service Worker aktiv und alle Dateien im Cache
  const $o = $view.querySelector("#offline");
  (async () => {
    let ok = false;
    try {
      if ("serviceWorker" in navigator && "caches" in window) {
        const reg = await navigator.serviceWorker.getRegistration();
        const keys = await caches.keys();
        ok = !!(reg && reg.active) && keys.some((k) => k.startsWith("flip7-ios-"));
      }
    } catch (e) { ok = false; }
    if ($o.isConnected) $o.textContent = ok ? "Bereit ✓" : "Nach dem ersten Laden";
  })();
}
TABS.settings = viewSettings;


// ---------- Am Tisch: Display an, Konfetti ----------
const opt = (k) => settings[k] !== false; // Standard: an
// Display bleibt an, solange ein Spiel oder die Erfassung offen ist
let wakeLock = null, wantWake = false;
async function updateWake(want) {
  wantWake = want && opt("wake");
  try {
    if (wantWake && !wakeLock && "wakeLock" in navigator && document.visibilityState === "visible") {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!wantWake && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && wantWake) updateWake(true); });

function confetti() {
  if (!opt("confetti") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.className = "confetti";
  document.body.appendChild(cv);
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const cs = getComputedStyle(document.documentElement);
  const cols = ["--s1", "--s2", "--s3", "--s4", "--s5", "--s6", "--s7", "--s8", "--tint"].map((v) => cs.getPropertyValue(v).trim()).filter(Boolean);
  const P = Array.from({ length: 170 }, (_, i) => ({
    x: W / 2 + (Math.random() - .5) * 60, y: H * .32,
    vx: (Math.random() - .5) * 13, vy: -6 - Math.random() * 11,
    w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .35,
    c: cols[i % cols.length], card: i % 9 === 0,
  }));
  const t0 = performance.now();
  const tick = (t) => {
    const k = (t - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.max(0, Math.min(1, 4.2 - k));
    for (const p of P) {
      p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      const sx = Math.cos(p.r * 2);
      if (p.card) { // kleine Flip-7-Karte
        ctx.fillStyle = "#fffdf6"; ctx.strokeStyle = p.c; ctx.lineWidth = 1.5;
        ctx.scale(sx, 1); ctx.fillRect(-7, -10, 14, 20); ctx.strokeRect(-7, -10, 14, 20);
        ctx.fillStyle = p.c; ctx.font = "800 11px ui-rounded, system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("7", 0, 1);
      } else { ctx.fillStyle = p.c; ctx.scale(sx, 1); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      ctx.restore();
    }
    if (k < 4.2) requestAnimationFrame(tick); else cv.remove();
  };
  requestAnimationFrame(tick);
}

// ---------- Sieger ----------
function viewWinner(gameId) {
  const game = db.games.find((g) => g.id === gameId);
  const t = totals(game);
  setTitle("Spielende");
  const order = [...game.playerIds].sort((a, b) => t[b] - t[a]);
  $view.append(h(`
    <div class="win-card">
      <div class="fan big">${[12, 7].map((n) => mini(n)).join("")}</div>
      <div class="t1">Gewonnen</div>
      <div class="wn">${esc(playerName(game.winnerId))}</div>
      <div class="t3">${t[game.winnerId]} Punkte nach ${game.rounds.length} Runden</div>
    </div>
    <div class="gh">Endstand</div>
    <div class="grp inset58">${order.map((id, i) => `<div class="cell"><span class="rk ${i === 0 ? "on" : ""}">${i + 1}</span>
      <span class="grow t17">${esc(playerName(id))}</span><span class="sc rd">${t[id]}</span></div>`).join("")}</div>
    ${chartBlock(game)}
    <div class="gh">Alle Runden</div>${roundTable(game)}
    <div class="grp" style="margin-top:22px">
      <button class="cell link" id="again"><span class="grow">Revanche mit gleichen Spielern</span>${chev}</button>
      <button class="cell link" id="home"><span class="grow">Zur Startseite</span>${chev}</button>
    </div>
  `));
  on("#again", "click", () => {
    // Geber rotiert: Liste um eins verschieben
    const ids = [...game.playerIds.slice(1), game.playerIds[0]];
    const g = { id: uid(), edition: game.edition, options: { ...(game.options || {}) }, playerIds: ids, rounds: [], startedAt: Date.now() };
    db.games.push(g); save();
    stack.length = 0; stack.push([viewHome, []]); go(viewGame, g.id);
  });
  setTimeout(confetti, 250);
  on("#home", "click", home);
}

home();
