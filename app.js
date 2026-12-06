/* Vänd på ordet — byt första ljudet och hör ett nytt ord bli till.
   Kotten visar ett ord i bild och säger det. Under bilden står ordet med första ljudet
   i en egen ruta, och i bricklådan ligger brickor med första ljud: några bildar riktiga ord
   (hatt, katt, ratt, natt), några blir inget ord alls (batt, patt). Barnet drar en bricka
   till ordet, hör det nya ordet och hittar till slut alla ord i familjen.
   Tränar: fonemisk medvetenhet — fonembyte (byta ut första ljudet), steget efter rim och
   stavelser. Lgr22: språk och kommunikation, bokstäver och ljud.
   Ingen förlust, ingen tidspress, ingen text att läsa (bilden och rösten bär). Allt i canvas. */
'use strict';

const cv = document.getElementById('c');
// Skolappar's snippet (class mode): a round is one word family, its level the family's number
const report = (name, value) => window.skolappar?.event(name, value);
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#bfe3ef', sky2: '#e6f3e4', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  pine: '#5f8f5b', pineD: '#47713f', trunk: '#9a7038',
  wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e', sunD: '#f0b62e',
  slot: 'rgba(120,110,95,.16)', slotEdge: 'rgba(95,85,70,.38)', glow: '#ffe9a3'
};

/* ---------------- ord ---------------- */
/* Varje familj har en gemensam ordstam (rime) och fyra första ljud. Bara några brickor
   bildar riktiga ord; de andra (fake) blir nonsensord som appen vänligt vinkar av. */
const FAM = [
  {
    rime: 'us', fake: ['p', 't'],
    ord: [
      { ord: 'mus', onset: 'm', bild: 'mus' },
      { ord: 'hus', onset: 'h', bild: 'hus' },
      { ord: 'grus', onset: 'gr', bild: 'grus' },
      { ord: 'ljus', onset: 'lj', bild: 'ljus' }
    ]
  },
  {
    rime: 'att', fake: ['b', 'p'],
    ord: [
      { ord: 'hatt', onset: 'h', bild: 'hatt' },
      { ord: 'katt', onset: 'k', bild: 'katt' },
      { ord: 'ratt', onset: 'r', bild: 'ratt' },
      { ord: 'natt', onset: 'n', bild: 'natt' }
    ]
  },
  {
    rime: 'o', fake: ['d', 't'],
    ord: [
      { ord: 'ko', onset: 'k', bild: 'ko' },
      { ord: 'sko', onset: 'sk', bild: 'sko' },
      { ord: 'bo', onset: 'b', bild: 'bo' },
      { ord: 'bro', onset: 'br', bild: 'bro' }
    ]
  }
];
const ALLA_ORD = [];
FAM.forEach(f => f.ord.forEach(o => ALLA_ORD.push(o)));

const ROST = {
  start: 'Vänd på ordet!',
  fraga: 'Byt första ljudet!',
  nej: 'Hm. Det blev inget ord. Prova en annan!',
  alla: 'Du hittade alla ord!',
  klar: 'Bra jobbat! Alla ord är hittade.'
};

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', fam: 0, word: null, found: [], tray: [], misses: 0,
  t: 0, hits: [], conf: [], pop: -9, drag: null, until: 0, dans: 0, free: -9
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function familj() { return FAM[Math.min(G.fam, FAM.length - 1)]; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.top = H * (L.portrait ? 0.058 : 0.062);
  L.titleFs = clamp(Math.min(W * 0.038, H * 0.028), 13, 22);
  L.medY = H * (L.portrait ? 0.125 : 0.115);
  L.medR = clamp(Math.min(W, H) * 0.026, 10, 22);

  // ordkortet
  L.cardW = L.portrait ? Math.min(W * 0.76, H * 0.40, 470) : Math.min(W * 0.40, H * 0.50, 430);
  L.cardH = L.cardW * 1.02;
  L.cardX = W / 2;
  L.cardY = L.portrait ? H * 0.185 : Math.max(H * 0.155, L.medY + L.medR + 14);
  L.cardBot = L.cardY + L.cardH;

  // ordet under bilden
  L.tileW = L.cardW * 0.25;
  L.tileH = L.cardW * 0.20;
  L.wordY = L.cardY + L.cardH * 0.845;
  L.rimeFs = clamp(L.cardW * 0.20, 24, 60);
  L.onsetFs = clamp(L.tileH * 0.62, 18, 46);

  // bricklådan
  L.trayY = L.cardBot + (L.portrait ? H * 0.045 : H * 0.035);
  L.trayH = Math.max(90, H - L.trayY - H * 0.055);
  const n = Math.max(1, G.tray.length);
  L.gap = clamp(W * 0.018, 8, 18);
  L.brickW = Math.min((W * 0.88 - (n - 1) * L.gap) / n, L.trayH * 0.62, 132);
  L.brickH = L.brickW * 0.92;
  L.brickY = L.trayY + L.trayH * 0.52;
  L.brickX = (i) => {
    const total = n * L.brickW + (n - 1) * L.gap;
    return W / 2 - total / 2 + L.brickW / 2 + i * (L.brickW + L.gap);
  };
  L.brickFS = L.brickW * 0.46;
  L.trayX = W / 2 - (n * L.brickW + (n - 1) * L.gap) / 2 - Math.max(12, L.brickW * 0.16);
  L.trayW = (n * L.brickW + (n - 1) * L.gap) + Math.max(24, L.brickW * 0.32);

  // Kotten
  L.kW = clamp(Math.min(W * (L.portrait ? 0.15 : 0.16), H * 0.20), 64, 190);
  L.kNav = true;
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.06, 'sine', 0.026),
  lyft: () => tone(660, 0.07, 'triangle', 0.03),
  plats: () => { tone(784, 0.11, 'triangle', 0.045); tone(1046, 0.12, 'triangle', 0.035, 0.06); },
  fel: () => { tone(400, 0.12, 'sine', 0.03, 0, 300); tone(300, 0.13, 'sine', 0.022, 0.11, 230); },
  hint: () => { tone(880, 0.1, 'sine', 0.03); tone(1174, 0.12, 'sine', 0.03, 0.12); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- tecknade saker (ruta -50..50) ---------------- */
const RITA = {
  mus() {
    ctx.strokeStyle = '#b9aeb2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 18); ctx.quadraticCurveTo(40, 22, 30, -8); ctx.stroke();
    el(2, 14, 24, 15, '#b9b3b8');
    el(-16, 2, 13, 13, '#c7c1c6');
    el(-24, -8, 9, 9, '#c7c1c6');
    el(-27, -10, 5, 5, '#e0b3b8');
    el(8, 15, 16, 10, '#d3cdd2');
    el(-20, 0, 2.6, 3, COL.ink);
    el(-29, 6, 3, 2.6, '#e895a0');
  },
  hus() {
    rr(-30, -6, 60, 44, 3); ctx.fillStyle = '#f7ece0'; ctx.fill();
    tri([-38, -4], [0, -42], [38, -4], COL.coralD);
    rr(-9, 14, 18, 24, 3); ctx.fillStyle = '#a9793f'; ctx.fill();
    el(4, 26, 1.8, 1.8, COL.star);
    rr(11, 2, 14, 12, 2); ctx.fillStyle = '#bfe0e8'; ctx.fill();
    ctx.strokeStyle = '#f7ece0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(18, 14); ctx.moveTo(11, 8); ctx.lineTo(25, 8); ctx.stroke();
    rr(16, -38, 10, 16, 2); ctx.fillStyle = '#c9a17e'; ctx.fill();
  },
  grus() {
    el(0, 28, 46, 13, '#cfc8bb');
    ctx.beginPath();
    ctx.moveTo(-44, 30); ctx.quadraticCurveTo(-28, -12, -6, -20);
    ctx.quadraticCurveTo(18, -28, 44, 30);
    ctx.closePath(); ctx.fillStyle = '#b8b1a7'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, 30); ctx.quadraticCurveTo(-16, 2, 2, -6);
    ctx.quadraticCurveTo(20, -12, 32, 30);
    ctx.closePath(); ctx.fillStyle = '#c8c2b8'; ctx.fill();
    const sten = [[-26, 14, 7], [-8, 4, 6], [8, 10, 8], [24, 20, 6], [-16, 24, 5], [2, 24, 4], [18, 30, 5], [-32, 24, 4]];
    sten.forEach(([x, y, r], i) => {
      el(x, y, r, r * 0.8, i % 2 ? '#9c958c' : '#d8d2c8');
      el(x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.25, 'rgba(255,255,255,.5)');
    });
  },
  ljus() {
    el(0, -18, 26, 30, 'rgba(255,220,120,.22)');
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.quadraticCurveTo(10, -30, 4, -18);
    ctx.quadraticCurveTo(0, -11, -4, -18);
    ctx.quadraticCurveTo(-10, -30, 0, -44);
    ctx.closePath(); ctx.fillStyle = '#ffb347'; ctx.fill();
    el(0, -25, 3.4, 5.5, '#fff3b0');
    rr(-1.6, -18, 3.2, 9, 1); ctx.fillStyle = '#4a423c'; ctx.fill();
    rr(-13, -10, 26, 48, 6); ctx.fillStyle = '#fff3dc'; ctx.fill();
    rr(-13, -10, 26, 11, 5); ctx.fillStyle = '#f0e0be'; ctx.fill();
    rr(-13, 30, 26, 8, 4); ctx.fillStyle = '#e6d3ad'; ctx.fill();
  },
  hatt() {
    el(0, 24, 46, 9, '#3b352f');
    el(0, 21, 46, 7, '#5c534b');
    rr(-27, -40, 54, 60, 7); ctx.fillStyle = '#4a423c'; ctx.fill();
    rr(-27, 4, 54, 15, 3); ctx.fillStyle = COL.coral; ctx.fill();
    rr(-20, -34, 7, 24, 3); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
  },
  katt() {
    el(0, 16, 25, 18, '#c9a17e');
    ctx.strokeStyle = '#b48c69'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 20); ctx.quadraticCurveTo(44, 14, 34, -6); ctx.stroke();
    el(0, -14, 21, 19, '#d6ad88');
    tri([-20, -22], [-14, -46], [-2, -26], '#d6ad88');
    tri([20, -22], [14, -46], [2, -26], '#d6ad88');
    tri([-17, -24], [-14, -38], [-6, -26], '#e8b3a8');
    tri([17, -24], [14, -38], [6, -26], '#e8b3a8');
    el(-8, -16, 3.4, 4, COL.ink); el(8, -16, 3.4, 4, COL.ink);
    el(0, -8, 3, 2.4, '#c9756e');
    ctx.strokeStyle = '#8d6a4c'; ctx.lineWidth = 2;
    [-1, 1].forEach(s => {
      ctx.beginPath(); ctx.moveTo(s * 6, -8); ctx.lineTo(s * 24, -12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 6, -6); ctx.lineTo(s * 24, -4); ctx.stroke();
    });
  },
  ratt() {
    // a steering wheel: an open ring with a grip, three spokes and a hub
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a423c'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(0, 2, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#6d645b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 2, 34, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
    ctx.strokeStyle = '#4a423c'; ctx.lineWidth = 8;
    [0, Math.PI, Math.PI * 0.5].forEach(a => {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, 2 + Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 32, 2 + Math.sin(a) * 32);
      ctx.stroke();
    });
    el(0, 2, 13, 11, '#4a423c');
    el(0, 2, 5, 4.5, '#c9c2b8');
  },
  natt() {
    rr(-44, -40, 88, 80, 13); ctx.fillStyle = '#2f3b5c'; ctx.fill();
    el(8, -4, 20, 20, '#ffe9a3');
    el(16, -10, 17, 17, '#2f3b5c');
    [[-24, -18, 7], [-8, -26, 5], [-30, 6, 4], [24, 20, 4.5], [-14, 24, 3.5]].forEach(([x, y, r]) => {
      starPath(x, y, r); ctx.fillStyle = '#fff6d8'; ctx.fill();
    });
    el(-4, 26, 22, 4, 'rgba(255,255,255,.10)');
  },
  ko() {
    ctx.fillStyle = '#e6e0d4';
    [-28, -16, 10, 22].forEach(x => { rr(x, 26, 9, 20, 3); ctx.fill(); ctx.strokeStyle = '#8a7f75'; ctx.lineWidth = 2; ctx.stroke(); });
    ctx.fillStyle = '#4a423c';
    [-28, -16, 10, 22].forEach(x => { rr(x, 40, 9, 6, 2); ctx.fill(); });
    rr(-36, -4, 66, 38, 15); ctx.fillStyle = '#f6f2ea'; ctx.fill();
    ctx.strokeStyle = '#8a7f75'; ctx.lineWidth = 2.5; ctx.stroke();
    el(0, 32, 7, 5, '#f0b7bd');
    el(-16, 8, 11, 9, '#4a423c');
    el(12, 0, 8, 7, '#4a423c');
    el(2, 20, 6, 4.5, '#4a423c');
    ctx.beginPath(); ctx.ellipse(38, -16, 16, 13, 0, 0, Math.PI * 2); ctx.fillStyle = '#f6f2ea'; ctx.fill();
    ctx.strokeStyle = '#8a7f75'; ctx.lineWidth = 2.5; ctx.stroke();
    el(46, -12, 8, 6, '#e8b3a8');
    el(36, -20, 2.4, 2.8, COL.ink);
    tri([30, -30], [26, -40], [34, -34], '#d8c9a8');
    tri([46, -30], [50, -40], [41, -34], '#d8c9a8');
    ctx.strokeStyle = '#b9ad99'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -2); ctx.quadraticCurveTo(-46, 6, -42, 22); ctx.stroke();
    el(-42, 24, 4, 4, '#4a423c');
    el(40, -8, 3.4, 2.4, '#d9a3a8');
  },
  sko() {
    rr(-40, 8, 80, 16, 8); ctx.fillStyle = '#4a423c'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-36, 10);
    ctx.lineTo(-32, -18);
    ctx.quadraticCurveTo(-28, -34, -8, -30);
    ctx.lineTo(2, -2);
    ctx.quadraticCurveTo(30, 0, 40, 10);
    ctx.closePath(); ctx.fillStyle = COL.coral; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-32, -18);
    ctx.quadraticCurveTo(-28, -34, -8, -30);
    ctx.lineTo(-4, -14);
    ctx.closePath(); ctx.fillStyle = COL.coralD; ctx.fill();
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(-12, -18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, -12); ctx.lineTo(-8, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-4, 2); ctx.stroke();
  },
  bo() {
    el(0, 16, 44, 24, '#b58a52');
    el(0, 10, 34, 15, '#7d5a34');
    el(-12, 6, 8, 10, '#fffaf3');
    el(12, 6, 8, 10, '#fffaf3');
    el(-12, 8, 2, 2, '#dcd2c2'); el(12, 8, 2, 2, '#dcd2c2');
    el(-14, -2, 2.4, 1.6, '#e8c8a0'); el(6, 2, 2, 1.4, '#e8c8a0');
    ctx.strokeStyle = '#93683c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + i * Math.PI / 7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 24, 14 + Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 44, 20 + Math.sin(a) * 20);
      ctx.stroke();
    }
    el(0, 6, 20, 4, 'rgba(0,0,0,.12)');
  },
  bro() {
    rr(-48, 20, 96, 26, 5); ctx.fillStyle = '#8fd0e8'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-36, 30); ctx.quadraticCurveTo(-20, 26, -4, 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 38); ctx.quadraticCurveTo(22, 34, 38, 38); ctx.stroke();
    rr(-44, -8, 88, 12, 3); ctx.fillStyle = COL.wood; ctx.fill();
    rr(-44, -8, 88, 4, 2); ctx.fillStyle = COL.woodL; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-34, 4);
    ctx.quadraticCurveTo(0, -4, 34, 4);
    ctx.lineTo(34, 12); ctx.quadraticCurveTo(0, 4, -34, 12);
    ctx.closePath(); ctx.fillStyle = COL.woodD; ctx.fill();
    rr(-38, 4, 10, 20, 2); ctx.fillStyle = '#c9a17e'; ctx.fill();
    rr(28, 4, 10, 20, 2); ctx.fillStyle = '#c9a17e'; ctx.fill();
    ctx.strokeStyle = COL.woodD; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, -18); ctx.lineTo(44, -18); ctx.stroke();
    [-34, 0, 34].forEach(x => {
      ctx.beginPath(); ctx.moveTo(x, -18); ctx.lineTo(x, -8); ctx.stroke();
    });
  }
};

function drawPic(bild, x, y, s) {
  const f = RITA[bild];
  if (!f) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  try { f(); } catch (e) { window.__errs.push('bild ' + bild + ': ' + e.message); }
  ctx.restore();
}

/* ---------------- bakgrund ---------------- */
function drawBg() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky1);
  g.addColorStop(0.62, COL.sky2);
  g.addColorStop(1, COL.moss);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // (till höger om Kottens hörn, 80 × 80 uppe till vänster)
  const sunR = Math.min(W, H) * 0.055;
  el(Math.max(W * 0.10, 84 + sunR), H * 0.09, sunR, sunR, 'rgba(255,231,150,.75)');

  ctx.fillStyle = '#c2e0ae';
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.62);
  ctx.quadraticCurveTo(W * 0.22, H * 0.48, W * 0.5, H * 0.60);
  ctx.quadraticCurveTo(W * 0.78, H * 0.72, W + 20, H * 0.56);
  ctx.lineTo(W + 20, H); ctx.lineTo(-20, H); ctx.closePath(); ctx.fill();

  const py = H * 0.635;
  const tr = Math.min(W, H) * 0.055;
  [[W * 0.05, 0.9], [W * 0.14, 0.7], [W * 0.86, 0.85], [W * 0.95, 0.65]].forEach(([x, k], i) => {
    const r = tr * k;
    ctx.fillStyle = COL.trunk;
    ctx.fillRect(x - r * 0.10, py - r * 0.1, r * 0.2, r * 0.55);
    ctx.fillStyle = i % 2 ? COL.pine : COL.pineD;
    for (let j = 0; j < 3; j++) {
      tri([x - r * (1 - j * 0.22), py - r * (0.15 + j * 0.42)],
        [x + r * (1 - j * 0.22), py - r * (0.15 + j * 0.42)],
        [x, py - r * (1.25 - j * 0.05)], i % 2 ? COL.pine : COL.pineD);
    }
  });

  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(-10, H * 0.80);
  ctx.quadraticCurveTo(W * 0.5, H * 0.775, W + 10, H * 0.80);
  ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COL.grassD;
  ctx.fillRect(-10, H * 0.945, W + 20, H * 0.06);
  ctx.strokeStyle = 'rgba(70,120,55,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = W * (0.04 + i * 0.115), y = H * 0.88 + (i % 3) * 6;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 10);
    ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
}

/* ---------------- Kotten ---------------- */
function drawKotten(x, feet, size, wave) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.26, size * 0.055, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet, size, { wave: !!wave });
  ctx.restore();
}
function drawKottenSpel() {
  if (L.portrait) {
    // liten Kotten uppe till höger, bredvid rubriken
    drawKotten(W - L.kW * 0.62, H * 0.028 + L.kW * 0.82, L.kW * 0.82, true);
  } else {
    drawKotten(W * 0.11, H * 0.90, L.kW, true);
  }
}

function drawSpeaker(x, y, r) {
  el(x, y, r, r, 'rgba(255,255,255,.86)');
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  const s = r * 0.5;
  ctx.fillStyle = COL.mintD;
  rr(x - s * 0.75, y - s * 0.42, s * 0.55, s * 0.84, s * 0.14); ctx.fill();
  tri([x - s * 0.25, y], [x + s * 0.12, y - s * 0.62], [x + s * 0.12, y + s * 0.62], COL.mintD);
  ctx.strokeStyle = COL.mintD; ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x + s * 0.06, y, s * 0.78, -0.9, 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + s * 0.06, y, s * 1.12, -0.95, 0.95); ctx.stroke();
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.24, cy - r * 0.36], [cx - r * 0.24, cy + r * 0.36], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0.6, Math.PI * 2 - 0.35); ctx.stroke();
    const a = Math.PI * 2 - 0.5;
    tri([cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42 - r * 0.02],
      [cx + Math.cos(a) * r * 0.10, cy + Math.sin(a) * r * 0.20 - r * 0.30],
      [cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.52], '#fffaf3');
  }
  return { id: typ === 'play' ? 'start' : 'igen', x: cx, y: cy, r: r * p + 10 };
}

/* ---------------- ordkort och brickor ---------------- */
function drawCard() {
  const cw = L.cardW, ch = L.cardH, x = L.cardX, y = L.cardY;
  const hot = !!G.drag;
  const pulse = hot ? 0.5 + 0.5 * Math.sin(G.t * 8) : 0;
  ctx.save();
  ctx.shadowColor = 'rgba(60,50,40,.18)';
  ctx.shadowBlur = hot ? 26 : 14;
  ctx.shadowOffsetY = hot ? 12 : 6;
  rr(x - cw / 2, y, cw, ch, cw * 0.08);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.restore();
  rr(x - cw / 2, y, cw, ch, cw * 0.08);
  ctx.lineWidth = hot ? 4 + pulse * 3 : 3;
  ctx.strokeStyle = hot ? 'rgba(79,174,148,' + (0.55 + 0.35 * pulse) + ')' : 'rgba(150,113,70,.35)';
  ctx.stroke();

  const w = G.word;
  if (!w) return;
  const pop = G.pop > -8 ? Math.max(0, 1 - G.pop * 3) : 0;
  drawPic(w.bild, x, y + ch * 0.46, cw * 0.52 * (1 + pop * 0.08));

  // ordet: [första ljudet] + resten
  const rime = w.ord.slice(w.onset.length);
  const fs = fitFont(rime, L.rimeFs, cw * 0.50, 16);
  const rimeW = mw(rime, fs);
  const total = L.tileW + Math.max(8, cw * 0.02) + rimeW;
  const bx = x - total / 2;
  const by = L.wordY;

  // rutan med första ljudet
  ctx.save();
  ctx.shadowColor = 'rgba(60,50,40,.16)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  rr(bx, by - L.tileH / 2, L.tileW, L.tileH, L.tileH * 0.24);
  ctx.fillStyle = '#fff3de'; ctx.fill();
  ctx.restore();
  rr(bx, by - L.tileH / 2, L.tileW, L.tileH, L.tileH * 0.24);
  ctx.lineWidth = hot ? 4 : 3;
  ctx.strokeStyle = hot ? COL.mintD : COL.woodD;
  ctx.stroke();
  text(w.onset, bx + L.tileW / 2, by + 1, fitFont(w.onset, L.onsetFs, L.tileW - 16, 12), COL.ink, 'center');

  // resten av ordet
  text(rime, bx + L.tileW + Math.max(8, cw * 0.02), by + 1, fs, COL.ink, 'left');

  // högtalare nere till höger
  const sr = clamp(cw * 0.075, 15, 28);
  drawSpeaker(x + cw / 2 - sr * 1.5, y + ch - sr * 1.5, sr);

  // hela kortet är en träffyta: tryck för att höra ordet igen
  G.hits.push({ id: 'kort', x: x, y: y + ch / 2, w: cw, h: ch });
}

function drawBrick(b, x, y, lift) {
  const w = L.brickW, h = L.brickH;
  let dx = 0;
  if (b.shake && G.t - b.shake < 0.45) dx = Math.sin((G.t - b.shake) * 46) * 7 * (1 - (G.t - b.shake) / 0.45);
  const y2 = y + (lift ? -8 : 0);
  ctx.save();
  ctx.shadowColor = 'rgba(60,50,40,.22)';
  ctx.shadowBlur = lift ? 24 : 10;
  ctx.shadowOffsetY = lift ? 14 : 5;
  rr(x - w / 2 + dx, y2 - h / 2, w, h, h * 0.24);
  ctx.fillStyle = '#fff8ea'; ctx.fill();
  ctx.restore();

  const glow = G.misses >= 2 && b.real && !G.drag;
  rr(x - w / 2 + dx, y2 - h / 2, w, h, h * 0.24);
  ctx.lineWidth = glow ? 4 + 2 * Math.sin(G.t * 6) : 3;
  ctx.strokeStyle = glow ? COL.star : COL.woodD;
  ctx.stroke();

  rr(x - w / 2 + dx + 5, y2 - h / 2 + 5, w - 10, h * 0.18, h * 0.09);
  ctx.fillStyle = 'rgba(216,168,102,.28)'; ctx.fill();

  text(b.onset, x + dx, y2 + 2, fitFont(b.onset, L.brickFS, w - 20, 12), COL.ink, 'center');
}

function drawMedaljer() {
  const f = familj();
  const n = f.ord.length;
  const gap = L.medR * 2.55;
  const x0 = W / 2 - (n - 1) * gap / 2;
  f.ord.forEach((o, i) => {
    const x = x0 + i * gap, y = L.medY;
    const funnen = G.found.some(wd => wd.ord === o.ord);
    el(x, y, L.medR, L.medR, funnen ? '#fffaf3' : 'rgba(255,255,255,.45)');
    ctx.beginPath(); ctx.arc(x, y, L.medR, 0, Math.PI * 2);
    ctx.lineWidth = funnen ? 2.5 : 2;
    ctx.strokeStyle = funnen ? COL.woodD : 'rgba(120,110,95,.35)';
    if (!funnen) ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, L.medR - 1, 0, Math.PI * 2); ctx.clip();
    drawPic(o.bild, x, y, L.medR * 1.55);
    ctx.restore();
  });
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.082, H * 0.075), 24, 46);
  text('Vänd på ordet', W / 2, H * (L.portrait ? 0.095 : 0.10), titleFs, COL.ink, 'center');
  text('Byt första ljudet', W / 2, H * (L.portrait ? 0.095 : 0.10) + titleFs * 0.95,
    clamp(titleFs * 0.36, 12, 18), COL.dim, 'center');

  const cw = L.portrait ? Math.min(W * 0.50, H * 0.22) : Math.min(W * 0.24, H * 0.34);
  const ch = cw * 1.02;
  const cyy = L.portrait ? H * 0.36 : H * 0.42;
  rr(W / 2 - cw / 2, cyy - ch / 2, cw, ch, cw * 0.08);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();
  drawPic('katt', W / 2, cyy - ch * 0.06, cw * 0.50);

  const tw = cw * 0.26, th = cw * 0.21;
  const fs = Math.min(cw * 0.20, 52);
  const total = tw + cw * 0.02 + mw('att', fs);
  const bx = W / 2 - total / 2;
  rr(bx, cyy + ch * 0.34 - th / 2, tw, th, th * 0.24);
  ctx.fillStyle = '#fff3de'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = COL.woodD; ctx.stroke();
  text('k', bx + tw / 2, cyy + ch * 0.34 + 1, th * 0.62, COL.ink, 'center');
  text('att', bx + tw + cw * 0.02, cyy + ch * 0.34 + 1, fs, COL.ink, 'left');

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.075 : 0.085), 34, 62);
  const by = L.portrait ? H * 0.76 : H * 0.80;
  G.hits.push(drawVidare(W / 2, by, r, 'play', COL.mint));
  text('Tryck för att börja', W / 2, by + r + clamp(H * 0.028, 12, 22), clamp(Math.min(W, H) * 0.026, 11, 17), COL.dim, 'center');

  if (L.portrait) drawKotten(W * 0.16, H * 0.985, L.kW * 1.1, true);
  else drawKotten(W * 0.13, H * 0.90, L.kW * 1.15, true);
}

function drawSpel() {
  drawBg();
  text('Vänd på ordet', Math.max(84, W * 0.045), L.top, L.titleFs, COL.dim, 'left');
  drawKottenSpel();
  drawMedaljer();
  drawCard();

  // bricklådan
  rr(L.trayX, L.trayY, L.trayW, L.trayH, Math.min(L.trayH * 0.18, 26));
  ctx.fillStyle = 'rgba(216,168,102,.26)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(168,123,63,.40)'; ctx.stroke();

  G.tray.forEach((b, i) => {
    if (G.drag && G.drag.i === i) return;
    const x = L.brickX(i), y = L.brickY;
    drawBrick(b, x, y, false);
    G.hits.push({ id: 'brick:' + i, x: x, y: y, w: L.brickW * 1.08, h: L.brickH * 1.14 });
  });
  if (G.drag) drawBrick(G.drag.b, G.drag.b.x, G.drag.b.y, true);
}

function drawFest() {
  drawBg();
  const cols = L.portrait ? 3 : 4;
  const rows = Math.ceil(ALLA_ORD.length / cols);
  const availW = W * (L.portrait ? 0.88 : 0.80);
  const availH = H * 0.60;
  const cw = Math.min(availW / cols - 12, availH / rows - 12, 190);
  const chh = cw * 1.02;
  const gapX = 12, gapY = 12;
  const totalW = cols * cw + (cols - 1) * gapX;
  const totalH = rows * chh + (rows - 1) * gapY;
  const x0 = W / 2 - totalW / 2 + cw / 2;
  const y0 = Math.max(H * 0.10, H * 0.46 - totalH / 2 + chh / 2);

  ALLA_ORD.forEach((o, i) => {
    const c = i % cols, rr2 = Math.floor(i / cols);
    const x = x0 + c * (cw + gapX), y = y0 + rr2 * (chh + gapY);
    const bob = Math.sin(G.t * 2.2 + i) * 2;
    rr(x - cw / 2, y - chh / 2 + bob, cw, chh, cw * 0.10);
    ctx.fillStyle = COL.paper; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = G.free === i ? COL.mintD : 'rgba(150,113,70,.35)'; ctx.stroke();
    drawPic(o.bild, x, y - chh * 0.10 + bob, cw * 0.52);
    text(o.ord, x, y + chh * 0.33 + bob, fitFont(o.ord, cw * 0.19, cw - 16, 10), COL.ink, 'center');
    G.hits.push({ id: 'fest:' + i, x: x, y: y, w: cw, h: chh });
  });

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.068 : 0.080), 28, 54);
  const by = H - r - 26;
  G.hits.push(drawVidare(W * (L.portrait ? 0.5 : 0.86), by, r, 'igen', COL.coral));
  if (!L.portrait) drawKotten(W * 0.06, H * 0.985, L.kW * 0.9, true);
}

/* ---------------- spel ---------------- */
function start() {
  G.screen = 'spel';
  G.fam = 0;
  G.conf = []; G.dans = 0; G.free = -9;
  nyFamilj();
}

function nyFamilj() {
  const f = familj();
  G.word = f.ord[Math.floor(Math.random() * f.ord.length)];
  G.found = [G.word];
  G.misses = 0; G.drag = null; G.pop = -9; G.until = 0;
  const rest = f.ord.filter(o => o !== G.word).map(o => ({ onset: o.onset, real: true, ord: o.ord }));
  const fake = f.fake.map(s => ({ onset: s, real: false, ord: s + f.rime }));
  G.tray = shuffle(rest.concat(fake));
  layout();
  report('level', G.fam + 1);
  report('round_start');
  setTimeout(() => { if (G.screen === 'spel') speak(G.word.ord, true); }, 350);
  setTimeout(() => { if (G.screen === 'spel') speak(ROST.fraga, true); }, 1250);
}

function konfetti(x, y, n) {
  for (let i = 0; i < n; i++) {
    G.conf.push({
      x: x + (Math.random() - 0.5) * W * 0.4, y: y + (Math.random() - 0.5) * H * 0.2,
      vy: -70 - Math.random() * 130, vx: (Math.random() - 0.5) * 110,
      a: Math.random() * 6, va: (Math.random() - 0.5) * 8, s: 7 + Math.random() * 9,
      col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 1.8
    });
  }
}

function apply(b) {
  if (G.until || G.screen !== 'spel') return;
  if (!b.real) {
    b.shake = G.t;
    SND.fel();
    G.misses++;
    report('hint');
    speak(ROST.nej, true);
    return;
  }
  const f = familj();
  const ny = f.ord.find(o => o.onset === b.onset);
  if (!ny) return;
  G.word = ny;
  if (!G.found.some(w => w.ord === ny.ord)) G.found.push(ny);
  const i = G.tray.indexOf(b);
  if (i >= 0) G.tray.splice(i, 1);
  G.pop = 0;
  SND.plats();
  konfetti(L.cardX, L.cardY + L.cardH * 0.45, 10);
  speak('Rätt! ' + ny.ord, true);

  if (G.tray.filter(t => t.real).length === 0) {
    G.until = G.t + 2.9;
    const real = f.ord.length - 1;
    report('round_done', Math.round(100 * real / (real + G.misses)));
    SND.win();
    setTimeout(() => { if (G.screen === 'spel') speak(ROST.alla, true); }, 1300);
    for (let k = 0; k < 22; k++) konfetti(W / 2, H * 0.45, 1);
  }
  layout();
}

function nastaFamilj() {
  if (G.fam < FAM.length - 1) {
    G.fam++;
    G.screen = 'spel';
    nyFamilj();
  } else {
    G.screen = 'fest';
    G.dans = G.t;
    SND.win();
    speak(ROST.klar, true);
    for (let i = 0; i < 30; i++) {
      G.conf.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
        vy: 60 + Math.random() * 90, vx: (Math.random() - 0.5) * 40,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 6, s: 7 + Math.random() * 10,
        col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 7
      });
    }
  }
}

function update(dt) {
  G.t = (performance.now() - T0) / 1000;
  if (G.pop > -8) G.pop += dt;
  if (G.screen === 'spel' && G.until && G.t > G.until) { G.until = 0; nastaFamilj(); }
  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.a += c.va * dt; c.liv -= dt;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);
}

/* ---------------- pek ---------------- */
function hitAt(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (h.r != null) {
      if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.r * h.r) return h;
    } else if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2) return h;
  }
  return null;
}
function overCard(x, y) {
  return Math.abs(x - L.cardX) <= L.cardW / 2 + 24 &&
    y >= L.cardY - 24 && y <= L.cardY + L.cardH + 24;
}

function onDown(x, y) {
  audio();
  const h = hitAt(x, y);
  if (!h) return;
  const id = String(h.id);
  if (id === 'start' || id === 'igen') { SND.tryck(); start(); return; }
  if (id.indexOf('fest:') === 0) {
    const o = ALLA_ORD[+id.split(':')[1]];
    if (o) { SND.tryck(); G.free = +id.split(':')[1]; speak(o.ord, true); }
    return;
  }
  if (id.indexOf('brick:') === 0) {
    const i = +id.split(':')[1];
    const b = G.tray[i];
    if (!b || G.until) return;
    b.x = L.brickX(i); b.y = L.brickY;
    G.drag = { i: i, b: b, dx: x - b.x, dy: y - b.y, sx: x, sy: y, moved: false };
    SND.lyft();
    return;
  }
  if (id === 'kort') {
    SND.tryck();
    if (G.word) speak(G.word.ord, true);
  }
}

function onMove(x, y) {
  const d = G.drag;
  if (!d) return;
  d.b.x = x - d.dx;
  d.b.y = y - d.dy;
  if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 8) d.moved = true;
}

function onUp(x, y) {
  const d = G.drag;
  if (!d) return;
  G.drag = null;
  const b = d.b;
  if (d.moved && !overCard(x, y)) {
    layout(); // brickan tillbaka till sin plats, inget straff
    return;
  }
  apply(b);
  layout();
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onMove(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointercancel', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = c.col;
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__vo = {
  state() {
    return {
      screen: G.screen, fam: G.fam, word: G.word ? G.word.ord : null,
      onsets: G.word ? G.word.onset : null,
      found: G.found.map(w => w.ord),
      tray: G.tray.map(t => ({ onset: t.onset, real: t.real })),
      misses: G.misses, until: G.until, hits: G.hits.length,
      errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  apply(onset) {
    const b = G.tray.find(t => t.onset === onset);
    if (b) apply(b);
    return this.state();
  },
  brick(onset) {
    const i = G.tray.findIndex(t => t.onset === onset);
    return i < 0 ? null : { x: L.brickX(i), y: L.brickY };
  },
  card() { return { x: L.cardX, y: L.cardY + L.cardH / 2, w: L.cardW, h: L.cardH }; },
  tap(x, y) { onDown(x, y); onUp(x, y); return this.state(); },
  dragTo(onset) {
    const i = G.tray.findIndex(t => t.onset === onset);
    if (i < 0) return null;
    const p = { x: L.brickX(i), y: L.brickY }, c = this.card();
    onDown(p.x, p.y);
    onMove(c.x, c.y);
    onUp(c.x, c.y);
    return this.state();
  },
  skip() { G.until = G.t - 1; },
  layout() { return JSON.parse(JSON.stringify(L)); },
  allWords() { return ALLA_ORD.map(o => o.ord); }
};