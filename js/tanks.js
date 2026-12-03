// ===================== LES TANKS =====================
// Chaque tank est dessiné ici en code (pas d'image) : base (chenilles, roues, pattes…), caisse,
// canon qui suit la visée, tourelle et accessoires. Aucun visage, aucun œil.
// Les pieds sont en (0,0), le tank regarde vers la droite. Un tank = une fiche dans TANKS.
window.G = window.G || {};
(function (G) {
  const TAU = Math.PI * 2, O = '#0b0e17';
  const OR = '#d9a441', ACIER = '#7a8294', CANON = '#5f6778';

  // ---------- petits outils ----------
  const tones = new Map();
  function tone(hex, k) { // k > 0 éclaircit, k < 0 assombrit
    const key = hex + k;
    let v = tones.get(key);
    if (!v) {
      const n = parseInt(hex.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.abs(k);
      let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
      v = `rgb(${r},${g},${b})`;
      tones.set(key, v);
    }
    return v;
  }
  const P = (c, p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
  const RR = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const CI = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const EL = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, rx, ry, a || 0, 0, TAU); };
  function sh(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 2; c.strokeStyle = O; c.stroke(); } }
  function vg(c, y0, y1, col, a, b) { // dégradé vertical : lumière en haut, ombre en bas
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, tone(col, a === undefined ? 0.4 : a)); g.addColorStop(0.45, col); g.addColorStop(1, tone(col, b === undefined ? -0.55 : b));
    return g;
  }
  function hg(c, x0, x1, col) { // cylindre debout
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, tone(col, -0.45)); g.addColorStop(0.3, tone(col, 0.35)); g.addColorStop(0.55, col); g.addColorStop(1, tone(col, -0.6));
    return g;
  }
  function rg(c, x, y, r, col) { // sphère / disque en métal
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, tone(col, 0.6)); g.addColorStop(0.5, col); g.addColorStop(1, tone(col, -0.55));
    return g;
  }
  const cyl = (c, x, y, w, h, col, r) => { RR(c, x, y, w, h, r === undefined ? Math.min(3, h / 2) : r); sh(c, vg(c, y, y + h, col, 0.5, -0.5), 1.8); };
  function rivets(c, pts, col) {
    for (let i = 0; i < pts.length; i += 2) {
      CI(c, pts[i], pts[i + 1], 1.5); c.fillStyle = col || '#c9ced9'; c.fill();
      CI(c, pts[i] + 0.4, pts[i + 1] + 0.5, 0.7); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();
    }
  }
  function lueur(c, col, b) { c.shadowColor = col; c.shadowBlur = b || 10; }
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  function fumee(c, x, y, t, n, h, col, a) { // petites bouffées qui montent
    for (let i = 0; i < n; i++) {
      const p = (t * 0.45 + i / n) % 1;
      CI(c, x + Math.sin(p * 6 + i) * 3 + p * 5, y - p * h, 2 + p * 6);
      c.fillStyle = col || '#c9ced8'; c.globalAlpha = (1 - p) * (a || 0.4); c.fill();
    }
    c.globalAlpha = 1;
  }
  function etincelle(c, x, y, t) { // mèche allumée
    const k = 0.7 + 0.3 * Math.sin(t * 40);
    c.save(); lueur(c, '#ffb020', 8);
    P(c, [x, y - 4 * k, x + 1.2, y - 1.2, x + 4 * k, y, x + 1.2, y + 1.2, x, y + 4 * k, x - 1.2, y + 1.2, x - 4 * k, y, x - 1.2, y - 1.2]);
    c.fillStyle = '#fff3b0'; c.fill(); c.restore();
  }

  // ---------- caisses (le corps) ----------
  const CAISSES = {
    biseau: (c) => P(c, [-35, -17, 33, -17, 39, -25, 30, -38, -24, -40, -37, -30]),
    boite: (c) => RR(c, -34, -41, 68, 24, 5),
    dome: (c) => { c.beginPath(); c.moveTo(-34, -17); c.lineTo(34, -17); c.lineTo(34, -26); c.bezierCurveTo(30, -46, -30, -46, -34, -26); c.closePath(); },
    basse: (c) => P(c, [-39, -17, 39, -17, 41, -23, 33, -32, -33, -32, -41, -23]),
    gros: (c) => { c.beginPath(); c.moveTo(-30, -14); c.bezierCurveTo(-47, -15, -47, -41, -26, -45); c.bezierCurveTo(-8, -50, 14, -50, 28, -45); c.bezierCurveTo(47, -39, 47, -15, 30, -14); c.closePath(); },
    valise: (c) => RR(c, -26, -52, 50, 42, 7),
    oeuf: (c) => EL(c, 0, -33, 30, 19),
    furtif: (c) => P(c, [-36, -17, 34, -17, 41, -24, 25, -38, -20, -41, -39, -28]),
    insecte: (c) => EL(c, 6, -31, 21, 13),
    coque: (c) => P(c, [-34, -17, 27, -17, 41, -38, -36, -37])
  };
  const HAUT = { biseau: -40, boite: -41, dome: -41, basse: -32, gros: -48, valise: -52, oeuf: -52, furtif: -41, insecte: -44, coque: -37 };

  function plaque(c, T, top, peinture) {
    const path = () => CAISSES[T.caisse](c), doux = T.tissu;
    path(); sh(c, vg(c, top, -14, T.col, doux ? 0.16 : 0.42, doux ? -0.38 : -0.58), 2.2);
    c.save(); path(); c.clip();
    if (!doux) { EL(c, -12, top + 6, 22, 6, -0.08); c.fillStyle = 'rgba(255,255,255,0.13)'; c.fill(); }
    if (peinture) peinture();
    if (!doux && T.joint !== false) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-60, -24, 120, 1.6); }
    c.lineWidth = 3;
    c.save(); c.translate(0, 2.2); path(); c.strokeStyle = doux ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.38)'; c.stroke(); c.restore();
    c.save(); c.translate(0, -2.4); path(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.stroke(); c.restore();
    c.restore();
    path(); c.lineWidth = 2.2; c.strokeStyle = O; c.stroke();
    if (T.rivets !== false && !doux) rivets(c, [-26, -20.5, -13, -20.5, 0, -20.5, 13, -20.5, 26, -20.5], T.acc2);
  }

  // ---------- roues ----------
  function roue(c, x, y, r, T, style) {
    if (style === 'bois') { // roue de chariot
      CI(c, x, y, r); sh(c, '#4a2e17', 2);
      CI(c, x, y, r - 2.4); sh(c, '#8a5a2b', 0);
      c.strokeStyle = '#4a2e17'; c.lineWidth = 1.8;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); c.stroke(); }
      CI(c, x, y, r * 0.28); sh(c, rg(c, x, y, r * 0.28, OR), 1.4);
      return;
    }
    CI(c, x, y, r); sh(c, '#191b22', 2);
    c.strokeStyle = '#30343e'; c.lineWidth = 2;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.lineTo(x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97); c.stroke(); }
    CI(c, x, y, r * 0.6); sh(c, rg(c, x, y, r * 0.6, T.jante || '#9aa1b2'), 1.5);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; CI(c, x + Math.cos(a) * r * 0.38, y + Math.sin(a) * r * 0.38, 0.9); c.fillStyle = '#2a2e38'; c.fill(); }
    CI(c, x, y, r * 0.2); sh(c, T.acc || '#d9dee8', 1.2);
  }
  function galet(c, x, y, r) { CI(c, x, y, r); sh(c, rg(c, x, y, r, '#8b92a3'), 1.6); CI(c, x, y, r * 0.35); sh(c, '#3a3f4b', 1); }

  // ---------- bases ----------
  const LIFT = { pattes: 10, pattes2: 18 };
  function chenille(c, x0, x1, h, n, col2) {
    RR(c, x0, -h, x1 - x0, h, h / 2); sh(c, '#1a1d25', 2.2);
    c.save(); RR(c, x0, -h, x1 - x0, h, h / 2); c.clip();
    c.fillStyle = '#323743';
    for (let x = x0; x < x1; x += 5.5) { c.fillRect(x, -h, 2.6, 2.6); c.fillRect(x + 1.5, -2.6, 2.6, 2.6); }
    c.restore();
    const r = h / 2 - 3, step = (x1 - x0 - h) / (n - 1);
    for (let i = 0; i < n; i++) galet(c, x0 + h / 2 + i * step, -h / 2, i === 0 || i === n - 1 ? r + 0.8 : r);
    if (col2) { RR(c, x0 - 2, -h - 4, x1 - x0 + 4, 6, 3); sh(c, vg(c, -h - 4, -h + 2, col2), 2); }
  }
  function jambe(c, hx, hy, kx, ky, fx, col, fin) {
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, -2);
    c.strokeStyle = O; c.lineWidth = fin ? 4 : 7.5; c.stroke();
    c.strokeStyle = col; c.lineWidth = fin ? 2 : 5; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = fin ? 0.8 : 1.4;
    c.beginPath(); c.moveTo(hx, hy - 1.2); c.lineTo(kx, ky - 1.2); c.stroke();
    CI(c, kx, ky, fin ? 2.2 : 3.6); sh(c, rg(c, kx, ky, 3.6, '#a7afbf'), 1.4);
    P(c, [fx - 4, 0, fx + 5, 0, fx + 2, -4, fx - 2, -4]); sh(c, '#3a3f4b', 1.4);
  }
  const BASES = {
    chenilles(c, T, t, front) { if (!front) chenille(c, T.large ? -41 : -36, T.large ? 41 : 36, T.large ? 21 : 19, T.large ? 5 : 4, T.col2); },
    roues(c, T, t, front) {
      if (!front) { RR(c, -30, -15, 60, 6, 3); sh(c, '#2a2e38', 1.8); return; }
      for (const x of [-23, 0, 23]) roue(c, x, -10.5, 10.5, T, T.roue);
    },
    pattes(c, T, t, front) {
      const hy = -17 - LIFT.pattes, col = T.patte || '#5d6476';
      const L = front ? [[-18, -1], [16, 1]] : [[-26, -1], [24, 1]];
      L.forEach(([hx, s], i) => {
        const b = Math.sin(t * 3 + i * 1.7) * 1.2;
        c.save(); if (!front) c.globalAlpha = 0.85;
        jambe(c, hx, hy + 2, hx + s * 13, hy - 3 + b, hx + s * 19, front ? col : tone(col, -0.35), T.fines);
        c.restore();
      });
    },
    pattes2(c, T, t, front) { // deux pattes d'oiseau, genou à l'envers
      const hx = front ? 6 : -6, hy = -17 - LIFT.pattes2 + 3, col = front ? '#e3a33a' : '#a7731f', b = Math.sin(t * 3 + (front ? 0 : 2)) * 1;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 8, hy + 9 + b); c.lineTo(hx + 2, -4);
      c.strokeStyle = O; c.lineWidth = 7; c.stroke(); c.strokeStyle = col; c.lineWidth = 4.5; c.stroke();
      CI(c, hx - 8, hy + 9 + b, 3.4); sh(c, rg(c, hx - 8, hy + 9, 3.4, '#a7afbf'), 1.4);
      for (const [dx, dy] of [[10, 0], [4, 1], [-6, 0]]) { c.beginPath(); c.moveTo(hx + 2, -4); c.lineTo(hx + 2 + dx, -1 + dy); c.strokeStyle = O; c.lineWidth = 4; c.stroke(); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); }
    },
    ressorts(c, T, t, front, lift) {
      if (front) return;
      chenille(c, -32, 32, 13, 4, null);
      for (const x of [-17, 17]) {
        c.beginPath(); c.moveTo(x, -13);
        const h = lift + 4, n = 6;
        for (let i = 1; i <= n; i++) c.lineTo(x + (i % 2 ? 6 : -6), -13 - (h * i) / n);
        c.strokeStyle = O; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = '#d7dce6'; c.lineWidth = 2.6; c.stroke();
      }
    },
    valise(c, T, t, front) {
      if (!front) return;
      for (const x of [-18, 16]) {
        RR(c, x - 4, -11, 8, 5, 1.5); sh(c, '#2a2e38', 1.4);
        for (const d of [-3, 3]) { CI(c, x + d, -4, 4); sh(c, '#1c1f27', 1.6); CI(c, x + d, -4, 1.5); sh(c, '#9aa1b2', 0); }
      }
    },
    bordel(c, T, t, front) { // Choix : rien n'est assorti
      if (!front) { c.save(); c.translate(-22, 0); c.rotate(0.05); chenille(c, -16, 16, 16, 3, null); c.restore(); return; }
      roue(c, 21, -12.5, 12.5, T);
      roue(c, 3, -6.5, 6.5, Object.assign({}, T, { jante: '#c26b2f' }));
    }
  };

  // ---------- canons (dessinés tournés : le pivot en 0,0, vers +x) ----------
  function bout(c, x, r) { RR(c, x, -r, 7, r * 2, 2); sh(c, vg(c, -r, r, '#3a404d', 0.5, -0.4), 1.8); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(x + 2, -r + 2, 3, r * 2 - 4); }
  const CANONS = {
    std(c, T) {
      cyl(c, 0, -3.6, 31, 7.2, T.canonCol || CANON, 2.5);
      if (T.bagues) for (const x of [6, 11]) { c.fillStyle = T.bagues; c.fillRect(x, -3.6, 3, 7.2); }
      bout(c, 29, 5);
    },
    long(c, T) {
      cyl(c, 0, -3, 38, 6, T.canonCol || CANON, 2);
      for (const x of [8, 22]) { RR(c, x, -4.2, 3, 8.4, 1); sh(c, T.acc || OR, 1.2); }
      bout(c, 36, 4.4);
    },
    court(c, T) {
      cyl(c, 0, -7, 20, 14, T.canonCol || '#4b515e', 3);
      RR(c, 17, -9, 7, 18, 2.5); sh(c, vg(c, -9, 9, '#3a404d', 0.5, -0.4), 1.8);
      EL(c, 24, 0, 1.8, 6.5); c.fillStyle = '#0c0e14'; c.fill();
    },
    tube(c, T) {
      cyl(c, 0, -5.5, 30, 11, T.canonCol || '#4b515e', 3);
      for (const x of [5, 22]) { c.fillStyle = T.acc || OR; c.fillRect(x, -5.5, 3, 11); }
      P(c, [30, -4, 37, 0, 30, 4]); sh(c, '#e8453c', 1.5);
    },
    micro(c) { // le canon d'Adam est un micro
      cyl(c, 0, -3, 23, 6, '#2a2d35', 2);
      for (const x of [5, 9, 13]) { c.fillStyle = '#454a56'; c.fillRect(x, -3, 2, 6); }
      RR(c, 21, -4.5, 5, 9, 1.5); sh(c, vg(c, -4.5, 4.5, '#b9c0cf'), 1.5);
      CI(c, 33, 0, 8.5); sh(c, rg(c, 33, 0, 8.5, '#aeb5c4'), 2);
      c.save(); CI(c, 33, 0, 8.5); c.clip(); c.strokeStyle = 'rgba(30,34,44,0.55)'; c.lineWidth = 0.8;
      for (let k = -8; k <= 8; k += 2.6) { c.beginPath(); c.moveTo(25, k); c.lineTo(42, k + 4); c.moveTo(25, k + 4); c.lineTo(42, k); c.stroke(); }
      c.fillStyle = 'rgba(40,44,54,0.8)'; c.fillRect(31, -9, 2.6, 18);
      c.restore();
      EL(c, 30, -4, 2.6, 1.6, -0.5); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill();
    },
    plie(c) { // Choix : le canon se replie vers lui-même
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(14, 0); c.bezierCurveTo(29, 0, 29, -17, 15, -17); c.lineTo(-6, -17);
      c.strokeStyle = O; c.lineWidth = 9.5; c.stroke(); c.strokeStyle = '#7d8596'; c.lineWidth = 6.5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -1.5); c.lineTo(14, -1.5); c.stroke();
      RR(c, 18, -5, 6, 4, 1); sh(c, '#9aa1b2', 1); // rustine
      RR(c, -13, -21.5, 8, 9, 2); sh(c, '#3a404d', 1.8);
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(-12, -19.5, 2.5, 5);
    },
    pavillon(c, T) { // klaxon : un gros pavillon en cuivre
      c.beginPath(); c.moveTo(0, -3.5); c.lineTo(18, -3.5); c.quadraticCurveTo(28, -4, 34, -12); c.lineTo(34, 12); c.quadraticCurveTo(28, 4, 18, 3.5); c.lineTo(0, 3.5); c.closePath();
      sh(c, vg(c, -12, 12, '#e3b04b', 0.5, -0.45), 2);
      EL(c, 34, 0, 3, 12); sh(c, '#7a5310', 1.6);
      EL(c, 34, 0, 1.6, 9); c.fillStyle = '#2a1c05'; c.fill();
      const p = (T._t * 1.4) % 1;
      c.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const k = (p + i * 0.5) % 1;
        c.beginPath(); c.arc(36 + k * 16, 0, 8 + k * 10, -0.7, 0.7);
        c.strokeStyle = `rgba(255,214,120,${(1 - k) * 0.7})`; c.stroke();
      }
    },
    aiguille(c) {
      P(c, [0, -3.5, 34, -1, 44, 0, 34, 1, 0, 3.5]); sh(c, vg(c, -3.5, 3.5, '#c9ced9', 0.5, -0.5), 1.6);
      RR(c, -2, -5, 8, 10, 2); sh(c, '#5a1426', 1.6);
    },
    tuyere(c, T) {
      P(c, [0, -4.5, 18, -5, 31, -11, 31, 11, 18, 5, 0, 4.5]); sh(c, vg(c, -11, 11, T.canonCol || '#8b93a3', 0.5, -0.5), 2);
      EL(c, 31, 0, 2.6, 9.5); c.fillStyle = '#10131b'; c.fill();
      c.strokeStyle = 'rgba(220,255,235,0.55)'; c.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) { const k = (T._t * 1.8 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(36 + k * 18, -6 + i * 6); c.lineTo(44 + k * 18, -6 + i * 6); c.stroke(); }
      c.globalAlpha = 1;
    },
    double(c, T) {
      for (const y of [-6.5, 1.5]) cyl(c, 0, y, 30, 5, T.canonCol || CANON, 2);
      RR(c, 3, -8, 6, 16, 2); sh(c, vg(c, -8, 8, T.acc || OR), 1.5);
      bout(c, 28, 7.5);
    },
    triple(c, T) {
      cyl(c, 0, -8, 26, 5, T.canonCol || CANON, 2); cyl(c, 0, 3, 26, 5, T.canonCol || CANON, 2); cyl(c, 0, -2.5, 29, 5, T.canonCol || CANON, 2);
      RR(c, 4, -9.5, 6, 19, 2); sh(c, vg(c, -9.5, 9.5, T.acc || '#e6fffb'), 1.5);
    },
    barillet(c) {
      cyl(c, 9, -3, 28, 6, '#4b515e', 2);
      RR(c, 32, -5.5, 3, 2.5, 0.5); sh(c, OR, 0.8);
      RR(c, 0, -7.5, 13, 15, 3); sh(c, vg(c, -7.5, 7.5, '#8b6a3a', 0.45, -0.5), 1.8);
      for (const y of [-4, 0.5, 5]) { EL(c, 6.5, y, 4.5, 1.2); c.fillStyle = 'rgba(20,12,4,0.65)'; c.fill(); }
    },
    tesla(c, T) {
      cyl(c, 0, -3.5, 29, 7, '#2b3340', 2);
      for (const x of [6, 10.5, 15, 19.5]) { RR(c, x, -5.5, 2.6, 11, 1); sh(c, vg(c, -5.5, 5.5, '#c8783a'), 0.9); }
      c.save(); lueur(c, T.glow, 12); CI(c, 32, 0, 4.5); sh(c, rg(c, 32, 0, 4.5, T.glow), 1.4); c.restore();
    },
    laser(c, T) {
      cyl(c, 0, -4.5, 30, 9, '#3a3f4b', 2);
      for (const x of [7, 13, 19]) { c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x, -4.5, 2, 9); }
      RR(c, 28, -5.5, 5, 11, 2); sh(c, '#22252d', 1.5);
      c.save(); lueur(c, '#ff3b30', 10); CI(c, 33.5, 0, 3); c.fillStyle = '#ff6b5a'; c.fill(); c.restore();
    },
    lanceur(c, T) {
      RR(c, 0, -5.5, 30, 11, 2); sh(c, vg(c, -5.5, 5.5, T.col2), 1.8);
      c.fillStyle = T.col; c.fillRect(2, -1, 26, 2.4);
      RR(c, 28, -6.5, 5, 13, 1.5); sh(c, '#1a1d25', 1.5);
    }
  };

  // ---------- tourelles (posées sur le pied du canon) ----------
  const TOURELLES = {
    rond(c, T, piv, top) {
      const x = piv[0] - 2;
      c.beginPath(); c.arc(x, top + 1, 13, Math.PI, 0); c.closePath(); sh(c, vg(c, top - 12, top + 1, T.col, 0.5, -0.45), 2);
      EL(c, x - 4, top - 7, 5, 2.4, -0.4); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fill();
      RR(c, x - 15, top - 2, 30, 4.5, 2); sh(c, vg(c, top - 2, top + 2.5, T.col2), 1.6);
    },
    carre(c, T, piv, top) {
      const x = piv[0] - 2;
      P(c, [x - 13, top + 1, x + 15, top + 1, x + 11, top - 12, x - 10, top - 13]); sh(c, vg(c, top - 13, top + 1, T.col, 0.5, -0.45), 2);
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - 9, top - 11.5, 18, 1.6);
      rivets(c, [x - 8, top - 4, x + 9, top - 4], T.acc2);
    },
    socle(c, T, piv) { // un support trapèze boulonné (pas de rond : ça ferait un œil)
      const [x, y] = piv;
      P(c, [x - 9, y + 8, x + 8, y + 8, x + 5, y - 5, x - 6, y - 6]); sh(c, vg(c, y - 6, y + 8, T.socle || '#8b93a3', 0.5, -0.5), 1.8);
      rivets(c, [x - 5, y + 4, x + 4, y + 4]);
    }
  };

  // ---------- accessoires réutilisés ----------
  function croissant(c, x, y, r, col) {
    c.beginPath(); c.arc(x, y, r, 0.6, TAU - 0.6 + 0.0001, false); c.arc(x + r * 0.45, y - r * 0.1, r * 0.78, TAU - 0.75, 0.75, true); c.closePath();
    sh(c, col, 1);
  }
  function goutte(c, x, y, s, a) {
    c.globalAlpha = a;
    c.beginPath(); c.moveTo(x, y - s * 1.7); c.quadraticCurveTo(x + s * 1.1, y - s * 0.1, x, y + s); c.quadraticCurveTo(x - s * 1.1, y - s * 0.1, x, y - s * 1.7);
    c.fillStyle = '#9fdcff'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#1f5f8a'; c.stroke();
    CI(c, x - s * 0.3, y - s * 0.2, s * 0.28); c.fillStyle = '#ffffff'; c.fill();
    c.globalAlpha = 1;
  }
  function rayures(c, x0, y0, w, h, a, b) { // bande "danger"
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    c.fillStyle = a; c.fillRect(x0, y0, w, h); c.fillStyle = b;
    for (let x = x0 - h; x < x0 + w; x += 10) { c.beginPath(); c.moveTo(x, y0 + h); c.lineTo(x + 5, y0 + h); c.lineTo(x + 5 + h, y0); c.lineTo(x + h, y0); c.closePath(); c.fill(); }
    c.restore();
  }

  // ======================================================================
  //  LES 22 TANKS
  // ======================================================================
  const TANKS = {
    // Kire : un bureau-calendrier blindé, lanterne dorée (octobre… et le ramadan)
    kire: {
      base: 'chenilles', caisse: 'biseau', tourelle: null, canon: 'long', pivot: [11, -56],
      col: '#e6dfcc', col2: '#22406a', acc: OR, acc2: OR, canonCol: '#2d4a73',
      arriere(c, T, t, top) {
        c.beginPath(); c.moveTo(-25, top + 2); c.lineTo(-29, top - 22); c.lineTo(-38, top - 24);
        c.strokeStyle = O; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = OR; c.lineWidth = 1.8; c.stroke();
        c.save(); c.translate(-38, top - 24); c.rotate(Math.sin(t * 1.6) * 0.14);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 4); c.strokeStyle = OR; c.lineWidth = 1.4; c.stroke();
        P(c, [-5, 4, 5, 4, 3, 1, -3, 1]); sh(c, OR, 1.2);
        c.save(); lueur(c, 'rgba(255,190,90,0.95)', 14); RR(c, -5, 5, 10, 13, 3); c.fillStyle = '#ffcf6b'; c.fill(); c.restore();
        RR(c, -5, 5, 10, 13, 3); c.lineWidth = 1.4; c.strokeStyle = O; c.stroke();
        c.strokeStyle = tone(OR, -0.3); c.lineWidth = 1; for (const x of [-1.7, 1.7]) { c.beginPath(); c.moveTo(x, 5.5); c.lineTo(x, 17.5); c.stroke(); }
        P(c, [-5, 18, 5, 18, 2.5, 21, -2.5, 21]); sh(c, OR, 1.2);
        croissant(c, 0, -3, 2.6, OR);
        c.restore();
      },
      peinture(c) {
        c.fillStyle = '#22406a'; c.fillRect(-60, -26, 120, 9);
        c.fillStyle = OR; c.fillRect(-60, -27.5, 120, 1.6);
        c.strokeStyle = 'rgba(34,64,106,0.35)'; c.lineWidth = 1;
        for (let x = -30; x < 30; x += 7) { c.beginPath(); c.moveTo(x, -38); c.lineTo(x + 4, -30); c.stroke(); }
      },
      avant(c, T, t, top) {
        const x = -17, y = top - 34, w = 32, h = 33;
        RR(c, x - 3, top - 4, w + 6, 6, 2); sh(c, vg(c, top - 4, top + 2, '#22406a'), 1.8);
        RR(c, x, y, w, h, 3); sh(c, vg(c, y, y + h, '#22406a'), 2);
        RR(c, x + 3, y + 8, w - 6, h - 11, 2); sh(c, '#fbf7ec', 1.4);
        RR(c, x + 2, y + 3, w - 4, 9, 2); sh(c, vg(c, y + 3, y + 12, '#c63b2f'), 1.4);
        c.fillStyle = '#ffffff'; c.font = '700 6px "Chakra Petch", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('OCTOBRE', x + w / 2, y + 7.8);
        for (const ax of [x + 8, x + w - 8]) { EL(c, ax, y + 2, 2, 4); c.lineWidth = 2.2; c.strokeStyle = O; c.stroke(); c.lineWidth = 1.3; c.strokeStyle = OR; c.stroke(); }
        croissant(c, x + w / 2 - 6, y + 18.5, 4.6, OR);
        c.fillStyle = 'rgba(34,64,106,0.6)';
        for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) c.fillRect(x + 6 + j * 4.3, y + 25 + i * 3.2, 2.4, 2);
        CI(c, x + 6 + 4 * 4.3 + 1.2, y + 26 + 3.2, 2.6); c.lineWidth = 1; c.strokeStyle = '#c63b2f'; c.stroke();
        const k = Math.max(0, Math.sin(t * 1.3) - 0.55) * 2.2; // une page qui se soulève
        if (k > 0) { P(c, [x + w - 3, y + h - 3 - 9 * k, x + w - 3 - 9 * k, y + h - 3, x + w - 3, y + h - 3]); sh(c, '#ded5bd', 1); }
      }
    },

    // Je Sapel Adam : un ampli de scène sur chenilles, canon-micro, il transpire
    adam: {
      base: 'chenilles', large: true, caisse: 'boite', tourelle: 'carre', canon: 'micro', tremble: true,
      col: '#2b2e36', col2: '#ff8c42', acc: '#ff8c42', acc2: '#ffb06e',
      arriere(c, T, t, top) {
        c.beginPath(); c.moveTo(-8, top - 8); c.bezierCurveTo(-28, top - 22, -40, top - 4, -34, -26);
        c.strokeStyle = O; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#1a1c22'; c.lineWidth = 2; c.stroke();
      },
      peinture(c) {
        c.fillStyle = '#ff8c42'; c.fillRect(-60, -33, 120, 3);
        RR(c, 6, -37, 25, 16, 3); c.fillStyle = '#15171d'; c.fill();
        c.fillStyle = '#3d424e'; for (let x = 8.5; x < 30; x += 3.2) for (let y = -35; y < -22; y += 3.2) c.fillRect(x, y, 1.6, 1.6);
        CI(c, -16, -28, 8); c.fillStyle = '#16181e'; c.fill(); CI(c, -16, -28, 5); c.fillStyle = rg(c, -16, -28, 5, '#4a4f5c'); c.fill();
        CI(c, -16, -28, 1.8); c.fillStyle = '#ff8c42'; c.fill();
      },
      avant(c, T, t, top) {
        const on = Math.sin(t * 3) > -0.2;
        RR(c, -12, top - 22, 21, 8, 2); sh(c, '#15171d', 1.6);
        c.save(); if (on) lueur(c, '#ff3b30', 8);
        c.fillStyle = on ? '#ff4b3e' : '#6b2a26'; c.font = '700 5.5px "Chakra Petch", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('ON AIR', -1.5, top - 17.7); c.restore();
        for (const [x, y, s] of [[-24, -36, 1.4], [16, -40, 1.2], [-4, top - 13, 1.1], [28, -30, 1.3]]) goutte(c, x, y, s, 0.95);
        for (let i = 0; i < 4; i++) { // les gouttes qui sautent
          const p = (t * 1.1 + i / 4) % 1, d = i % 2 ? 1 : -1;
          goutte(c, (i % 2 ? 6 : -10) + d * p * 16, top - 14 - Math.sin(p * Math.PI) * 9 + p * p * 26, 1.7, 1 - p);
        }
      }
    },

    // Likaboum : tank peint façon kente, tambour djembé, dynamite et bombes
    likaboum: {
      base: 'roues', roue: 'bois', caisse: 'dome', tourelle: null, canon: 'std', pivot: [7, -52],
      col: '#b5452b', col2: '#3a2416', acc: '#f2b705', acc2: '#f2c14e', canonCol: '#4a3324', bagues: '#f2b705',
      arriere(c, T, t, top) {
        for (let i = 0; i < 3; i++) {
          const x = -42 + i * 5.5;
          RR(c, x, -46 + (i === 1 ? -3 : 0), 5, 22, 1.5); sh(c, vg(c, -48, -24, '#d1342b', 0.45, -0.45), 1.4);
        }
        c.fillStyle = '#141414'; c.fillRect(-42.5, -36, 17, 3);
        c.beginPath(); c.moveTo(-34, -49); c.quadraticCurveTo(-36, -56, -30, -58); c.strokeStyle = '#3a2416'; c.lineWidth = 1.4; c.stroke();
        etincelle(c, -30, -58, t);
      },
      peinture(c) {
        const K = ['#f2b705', '#1f8a4c', '#c62f2f', '#141414', '#f2b705', '#1f8a4c'];
        for (let i = 0; i < 12; i++) { c.fillStyle = K[i % K.length]; c.fillRect(-36 + i * 6, -33, 6, 7); }
        c.fillStyle = '#f2b705'; c.fillRect(-60, -34, 120, 1.2); c.fillRect(-60, -26, 120, 1.2);
        for (let x = -36; x < 36; x += 6) { P(c, [x, -18, x + 3, -24, x + 6, -18]); c.fillStyle = (x / 6) % 2 ? '#141414' : '#f3e6c4'; c.fill(); }
      },
      avant(c, T, t, top) {
        for (const x of [-26, -16, 16, 26]) { const y = -26 - 13.5 * (1 - (x / 34) * (x / 34)) + 4; EL(c, x, y, 2.6, 1.7); sh(c, '#f3ead2', 0.9); c.fillStyle = '#8a7a5a'; c.fillRect(x - 1.6, y - 0.3, 3.2, 0.6); }
        // le djembé
        const y0 = top - 18;
        c.beginPath(); c.moveTo(-12, y0); c.lineTo(12, y0); c.quadraticCurveTo(4, y0 + 9, 6, top + 2); c.lineTo(-6, top + 2); c.quadraticCurveTo(-4, y0 + 9, -12, y0); c.closePath();
        sh(c, hg(c, -12, 12, '#7a4a22'), 2);
        c.fillStyle = '#c62f2f'; c.fillRect(-10, y0 + 2.5, 20, 2); c.fillStyle = '#f2b705'; c.fillRect(-9, y0 + 4.5, 18, 1.2);
        c.strokeStyle = '#f3e6c4'; c.lineWidth = 1;
        c.beginPath(); for (let i = 0; i <= 8; i++) { const x = -10 + i * 2.5; c.lineTo(x * (i % 2 ? 0.55 : 1), i % 2 ? y0 + 10 : y0 + 2); } c.stroke();
        EL(c, 0, y0, 12, 3); sh(c, '#e9d3a8', 1.6);
        // deux bombes à mèche
        for (const [x, y, r, d] of [[20, -42, 6, 0], [29, -36, 5, 1.3]]) {
          CI(c, x, y, r); sh(c, rg(c, x, y, r, '#30333b'), 1.6);
          RR(c, x - 1.6, y - r - 2.6, 3.2, 3, 1); sh(c, '#8b93a3', 1);
          c.beginPath(); c.moveTo(x, y - r - 2.5); c.quadraticCurveTo(x + 3, y - r - 6, x + 1, y - r - 8); c.strokeStyle = '#3a2416'; c.lineWidth = 1.2; c.stroke();
          etincelle(c, x + 1, y - r - 8, t + d);
        }
      }
    },

    // Choix : le bazar. Pièces de travers, scotch, fils qui pendent, canon replié vers lui
    choix: {
      base: 'bordel', caisse: 'boite', tourelle: 'carre', canon: 'plie', tilt: -0.07, pivot: [6, -50],
      col: '#8e5bd9', col2: '#4a2a85', acc: '#ff9f1c', acc2: '#d9dee8',
      peinture(c) {
        P(c, [-31, -38, -14, -37, -15, -25, -32, -27]); sh(c, vg(c, -38, -25, '#e0802a'), 1.4);
        rivets(c, [-29, -35, -17, -35.5, -18, -27.5, -30, -28.5]);
        P(c, [10, -38, 30, -36, 18, -22]); sh(c, vg(c, -38, -22, '#4caf50'), 1.4);
        c.save(); c.translate(-2, -29);
        for (const a of [0.6, -0.6]) { c.save(); c.rotate(a); c.fillStyle = 'rgba(200,204,212,0.92)'; c.fillRect(-12, -2.5, 24, 5); c.restore(); }
        c.restore();
      },
      avant(c, T, t, top) {
        const fils = [['#e8453c', -14, 9], ['#ffd23f', -6, 13], ['#3fa7ff', 4, 7]];
        for (const [col, x, l] of fils) { c.beginPath(); c.moveTo(x, -18); c.bezierCurveTo(x + 4, -18 + l, x - 6, -14 + l, x + 2 + Math.sin(t * 2 + x) * 2, -16 + l * 1.4); c.strokeStyle = O; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = col; c.lineWidth = 1.4; c.stroke(); }
        c.beginPath(); c.moveTo(-22, top); c.lineTo(-25, top - 14); c.lineTo(-15, top - 22);
        c.strokeStyle = O; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#b9c0cf'; c.lineWidth = 1.5; c.stroke();
        CI(c, -15, top - 22, 2.4); sh(c, '#e8453c', 1);
        c.beginPath(); c.moveTo(24, top); for (let i = 1; i <= 5; i++) c.lineTo(24 + (i % 2 ? 4 : -2), top - i * 3);
        c.strokeStyle = O; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#d7dce6'; c.lineWidth = 1.6; c.stroke();
        fumee(c, -6, top - 4, t, 3, 26, '#9aa1b2', 0.45);
      }
    },

    // Ahlee : une valise-avion (ailes, dérive, réacteur, poignée télescopique)
    ahlee: {
      base: 'valise', caisse: 'valise', tourelle: 'socle', canon: 'lanceur', pivot: [15, -40], rivets: false,
      col: '#2ed3a0', col2: '#14324f', acc: '#f4f6fb',
      arriere(c, T, t, top) {
        for (const x of [-14, 4]) { RR(c, x - 1.6, top - 16, 3.2, 18, 1); sh(c, vg(c, top - 16, top, '#c9ced9'), 1.2); }
        RR(c, -18, top - 20, 26, 5.5, 2.7); sh(c, '#1d222c', 1.6);
        P(c, [-6, -38, -34, -50, -44, -48, -18, -32]); sh(c, vg(c, -50, -32, '#aeb6c6'), 1.6);
        P(c, [-24, -46, -40, -70, -33, -70, -16, -48]); sh(c, vg(c, -70, -46, T.col), 1.8);
        P(c, [-36, -64, -33.5, -70, -31, -70, -33, -64]); c.fillStyle = T.col2; c.fill();
      },
      peinture(c, T) {
        for (const x of [-17, -8, 1, 10]) { c.fillStyle = tone(T.col, 0.25); c.fillRect(x, -50, 2.6, 38); c.fillStyle = tone(T.col, -0.25); c.fillRect(x + 2.6, -50, 1, 38); }
        for (const [x, y] of [[-26, -52], [16, -52], [-26, -18], [16, -18]]) { RR(c, x, y, 8, 8, 3); c.fillStyle = '#14324f'; c.fill(); }
        CI(c, -12, -26, 5.5); c.fillStyle = '#ffd23f'; c.fill();
        P(c, [-15.5, -26, -9, -27.4, -8, -29.6, -7.2, -27.6, -8, -25.8, -9.4, -24.6]); c.fillStyle = '#14324f'; c.fill();
        c.save(); c.translate(6, -46); c.rotate(-0.2); c.fillStyle = '#e8453c'; c.fillRect(-6, -3, 12, 6); c.fillStyle = '#ffffff'; c.fillRect(-6, -0.6, 12, 1.2); c.restore();
      },
      avant(c, T, t, top) {
        P(c, [6, -30, -32, -15, -44, -16, -14, -33]); sh(c, vg(c, -33, -15, '#e9edf5', 0.3, -0.35), 1.8);
        c.beginPath(); c.moveTo(0, -30); c.lineTo(-36, -16.5); c.strokeStyle = T.col; c.lineWidth = 2; c.stroke();
        cyl(c, -40, -27, 17, 8, '#c9ced9', 4);
        EL(c, -23.5, -23, 1.6, 3.4); c.fillStyle = '#1a1d25'; c.fill();
        c.save(); c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 30); lueur(c, '#ffb347', 8);
        P(c, [-40, -25.5, -46 - Math.sin(t * 25) * 1.5, -23, -40, -20.5]); c.fillStyle = '#ffd27a'; c.fill(); c.restore();
        c.save(); c.translate(20, top - 2); c.rotate(Math.sin(t * 2) * 0.18);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(2, 8); c.strokeStyle = '#d7dce6'; c.lineWidth = 1; c.stroke();
        RR(c, -1, 8, 7, 10, 1.5); sh(c, '#ffffff', 1.2); c.fillStyle = '#e8453c'; c.fillRect(-0.4, 9, 5.8, 2.2);
        c.restore();
      }
    },

    // Smicard : tout simple, une casquette et une cigarette
    smicard: {
      base: 'roues', caisse: 'biseau', tourelle: 'rond', canon: 'std', pivot: [12, -46],
      col: '#d9a12c', col2: '#3b3326', acc: '#e8453c',
      avant(c, T, t, top) {
        c.save(); c.translate(10, top); c.rotate(-0.08);
        c.beginPath(); c.arc(0, -1, 14.5, Math.PI, 0); c.closePath(); sh(c, vg(c, -16, 0, '#c9372c', 0.35, -0.45), 2);
        c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1;
        for (const a of [-0.9, -0.35, 0.35]) { c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(Math.sin(a) * 12, -8, Math.sin(a) * 14, -1); c.stroke(); }
        CI(c, 0, -15.5, 2); sh(c, '#c9372c', 1);
        c.beginPath(); c.moveTo(10, -3); c.quadraticCurveTo(25, -5, 29, 0); c.lineTo(12, 1); c.closePath(); sh(c, vg(c, -5, 1, '#9e2a22'), 1.8);
        c.restore();
        c.save(); c.translate(32, -26); c.rotate(-0.35);
        RR(c, -4, -2.5, 8, 5, 1.5); sh(c, '#e09a3a', 1.2);
        RR(c, 4, -2.5, 18, 5, 1.5); sh(c, '#f7f4ee', 1.2);
        RR(c, 21, -2.5, 3, 5, 1); sh(c, '#7a7a7a', 0.8);
        c.save(); lueur(c, '#ff5a1f', 10); CI(c, 24.2, 0, 2.3 + Math.sin(t * 5) * 0.3); c.fillStyle = '#ff6a2a'; c.fill(); c.restore();
        c.restore();
        fumee(c, 55, -36, t, 4, 40, '#cfd3db', 0.38);
      }
    },

    // ikm.asd : un tank en sweat à capuche, un peu enrobé, aucun visage
    mortier: {
      base: 'chenilles', large: true, caisse: 'gros', tourelle: null, canon: 'court', pivot: [13, -60], tissu: true,
      col: '#4a4f5c', col2: '#1d2028', acc: '#9aa3b5',
      peinture(c) {
        c.setLineDash([2.5, 2.5]); c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-40, -20); c.quadraticCurveTo(0, -16, 40, -20); c.stroke();
        c.beginPath(); c.moveTo(-14, -18); c.lineTo(22, -18); c.quadraticCurveTo(27, -29, 18, -34); c.lineTo(-10, -34); c.quadraticCurveTo(-19, -29, -14, -18); c.closePath();
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fill(); c.stroke();
        c.setLineDash([]);
        c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, -34); c.quadraticCurveTo(4, -30, 18, -34); c.stroke();
      },
      sous(c, T, t) { // la capuche (derrière le canon)
        c.beginPath(); c.moveTo(-22, -45); c.bezierCurveTo(-28, -72, 4, -88, 22, -68); c.bezierCurveTo(28, -58, 26, -48, 20, -44); c.closePath();
        sh(c, vg(c, -85, -44, '#525867', 0.16, -0.4), 2.2);
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -80); c.quadraticCurveTo(-12, -62, -16, -46); c.stroke();
        EL(c, 13, -59, 8.5, 12, -0.25);
        const g = c.createRadialGradient(15, -58, 1, 13, -59, 12); g.addColorStop(0, '#030407'); g.addColorStop(1, '#262a33'); c.fillStyle = g; c.fill();
      },
      avant(c, T, t) {
        EL(c, 13, -59, 8.5, 12, -0.25); c.lineWidth = 4.5; c.strokeStyle = O; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#5d6373'; c.stroke();
        const s = Math.sin(t * 2.2) * 1.5;
        for (const [x0, x1, y1] of [[9, 8, -34], [16, 18, -36]]) {
          c.beginPath(); c.moveTo(x0, -48); c.quadraticCurveTo(x0 + s, -42, x1 + s, y1); c.strokeStyle = '#e9ecf2'; c.lineWidth = 1.4; c.stroke();
          RR(c, x1 + s - 1, y1, 2, 4, 1); sh(c, '#c9ced9', 0.8);
        }
      }
    },

    // Ressort : il tient sur deux gros ressorts
    ressort: {
      base: 'ressorts', caisse: 'dome', tourelle: 'rond', canon: 'tube',
      col: '#f08a12', col2: '#5a2c00', acc: '#ffd23f',
      peinture(c) { rayures(c, -40, -26, 80, 5, '#1a1a1a', '#ffd23f'); }
    },

    // Raquette : couleurs de tennis, raquette en bouclier
    raquette: {
      base: 'chenilles', caisse: 'biseau', tourelle: 'rond', canon: 'std', bagues: '#ffffff',
      col: '#8fca2e', col2: '#2f4a12', acc: '#ffffff', canonCol: '#e8453c',
      arriere(c, T, t, top) {
        c.save(); c.translate(-22, top - 8); c.rotate(-0.55);
        RR(c, -2, 4, 4, 17, 1.5); sh(c, '#f5f5f5', 1.4);
        c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.8; for (let y = 6; y < 20; y += 3) { c.beginPath(); c.moveTo(-2, y); c.lineTo(2, y + 2); c.stroke(); }
        EL(c, 0, -9, 9.5, 13); c.lineWidth = 4; c.strokeStyle = O; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#2b2f3a'; c.stroke();
        c.save(); EL(c, 0, -9, 8.4, 11.8); c.clip(); c.strokeStyle = 'rgba(240,250,210,0.85)'; c.lineWidth = 0.7;
        for (let k = -8; k <= 8; k += 2.6) { c.beginPath(); c.moveTo(k, -22); c.lineTo(k, 4); c.moveTo(-10, -9 + k * 1.3); c.lineTo(10, -9 + k * 1.3); c.stroke(); }
        c.restore(); c.restore();
      },
      peinture(c) { c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(-60, -31, 120, 1.6); c.fillRect(-1, -31, 1.6, 12); },
      avant(c, T, t, top) {
        CI(c, 26, top + 1, 5); sh(c, rg(c, 26, top + 1, 5, '#d7f23a'), 1.4);
        c.beginPath(); c.arc(22, top + 1, 4.2, -0.9, 0.9); c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke();
      }
    },

    // Pondeuse : coque en œuf, crête blindée, foreuse, deux pattes
    pondeuse: {
      base: 'pattes2', caisse: 'oeuf', tourelle: 'rond', canon: 'court', pivot: [6, -56], rivets: false,
      col: '#efe5cc', col2: '#8a5a2b', acc: '#d63a2c',
      arriere(c, T, t, top) {
        for (let i = 0; i < 4; i++) {
          c.save(); c.translate(-25, -38); c.rotate(-2.5 + i * 0.32);
          RR(c, 0, -3, 22 - i * 1.5, 6, 3); sh(c, vg(c, -3, 3, i % 2 ? '#8a5a2b' : '#a8743a'), 1.5);
          c.restore();
        }
        for (const [x, y] of [[-20, -49], [-12, -52]]) { EL(c, x, y, 4, 5.2); sh(c, '#f6efe0', 1.3); c.fillStyle = '#b08a5a'; c.fillRect(x - 1, y - 1, 1.2, 1.2); }
      },
      peinture(c) { c.fillStyle = 'rgba(138,90,43,0.25)'; for (const [x, y] of [[-14, -26], [-4, -40], [12, -24], [-20, -38], [4, -30]]) { EL(c, x, y, 2.2, 1.4); c.fill(); } },
      avant(c, T, t, top) {
        for (const [x, r] of [[-24, 3.6], [-18, 4.4], [-12, 3.8]]) { c.beginPath(); c.arc(x, top + 8 + Math.abs(x + 18) * 0.5, r, Math.PI, 0); c.closePath(); sh(c, vg(c, top, top + 8, '#d63a2c'), 1.5); }
        P(c, [27, -38, 47, -31, 27, -24]); sh(c, vg(c, -38, -24, '#aeb6c6'), 1.6);
        c.save(); P(c, [27, -38, 47, -31, 27, -24]); c.clip(); c.strokeStyle = 'rgba(30,34,44,0.5)'; c.lineWidth = 1.2;
        for (let x = 20 + ((t * 30) % 5); x < 50; x += 5) { c.beginPath(); c.moveTo(x, -40); c.lineTo(x + 5, -22); c.stroke(); }
        c.restore();
      }
    },

    // Pétard : fusées d'artifice, chapelet de pétards, pelle
    petard: {
      base: 'roues', caisse: 'boite', tourelle: 'carre', canon: 'tube',
      col: '#b9231f', col2: '#3a0d0d', acc: '#ffd23f', acc2: '#ffd23f',
      arriere(c, T, t, top) {
        ['#e8453c', '#ffd23f', '#3fae3a'].forEach((col, i) => {
          c.save(); c.translate(-30 + i * 6, top + 2); c.rotate(-1.25 - i * 0.08);
          RR(c, 0, -3, 20, 6, 2); sh(c, vg(c, -3, 3, col), 1.4);
          P(c, [20, -3, 26, 0, 20, 3]); sh(c, '#f4f6fb', 1.2);
          c.restore();
        });
      },
      peinture(c) {
        c.fillStyle = '#ffd23f'; c.fillRect(-60, -38, 120, 1.4); c.fillRect(-60, -23, 120, 1.4);
        c.save(); c.translate(14, -28); c.rotate(-0.25);
        RR(c, -20, -1.6, 26, 3.2, 1.5); c.fillStyle = '#8a5a2b'; c.fill();
        P(c, [6, -5, 16, -6, 18, 0, 16, 6, 6, 5]); c.fillStyle = '#9aa1b2'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = O; c.stroke();
        c.restore();
      },
      avant(c, T, t, top) {
        for (let i = 0; i < 7; i++) {
          const x = -28 + i * 7, y = top + 1 + Math.sin((i / 6) * Math.PI) * 5;
          RR(c, x - 2, y, 4, 7, 1); sh(c, vg(c, y, y + 7, '#e0302a'), 1);
          c.fillStyle = '#ffd23f'; c.fillRect(x - 2, y, 4, 1.4);
        }
        etincelle(c, 22, top + 3, t);
      }
    },

    // Volt : bobine Tesla, piles, arcs électriques
    volt: {
      base: 'roues', caisse: 'basse', tourelle: 'socle', canon: 'tesla', pivot: [12, -38],
      col: '#1d8fb0', col2: '#0b2a36', acc: '#7ff3ff', glow: '#5ef0ff', jante: '#6fd6ef',
      arriere(c, T, t, top) {
        RR(c, -27, top - 6, 14, 7, 2); sh(c, vg(c, top - 6, top + 1, '#2b3340'), 1.5);
        for (let i = 0; i < 6; i++) { EL(c, -20, top - 8 - i * 3.2, 5.5 - i * 0.3, 1.6); sh(c, vg(c, top - 10 - i * 3.2, top - 6 - i * 3.2, '#c8783a'), 1); }
        CI(c, -20, top - 30, 5.5); sh(c, rg(c, -20, top - 30, 5.5, '#c9ced9'), 1.6);
        const s = Math.floor(t * 14);
        c.save(); lueur(c, T.glow, 10); c.strokeStyle = '#d8fdff'; c.lineWidth = 1.3;
        for (let a = 0; a < 3; a++) {
          if (hash(s + a * 7) < 0.3) continue;
          let x = -20, y = top - 30; const ang = -Math.PI / 2 + (hash(s * 3 + a) - 0.5) * 2.4;
          c.beginPath(); c.moveTo(x, y);
          for (let k = 1; k <= 4; k++) { x += Math.cos(ang) * 4 + (hash(s + k + a * 13) - 0.5) * 6; y += Math.sin(ang) * 4 + (hash(s * 2 + k + a) - 0.5) * 6; c.lineTo(x, y); }
          c.stroke();
        }
        c.restore();
      },
      peinture(c, T, t) {
        for (const x of [-32, -14]) { RR(c, x, -29, 15, 8, 3); c.fillStyle = '#12161e'; c.fill(); c.fillStyle = '#c8783a'; c.fillRect(x + 13, -27, 2, 4);
          const n = 3 + ((Math.floor(t * 2) + (x < -20 ? 1 : 0)) % 2); c.fillStyle = T.glow; for (let i = 0; i < n; i++) c.fillRect(x + 2 + i * 2.6, -27, 1.8, 4); }
        P(c, [10, -30, 6, -24, 9, -24, 5, -18, 14, -26, 10, -26, 13, -30]); c.fillStyle = '#ffd23f'; c.fill();
      }
    },

    // Shérif : cuir et laiton, barillet, chapeau, étoile, lasso
    sherif: {
      base: 'roues', roue: 'bois', caisse: 'biseau', tourelle: 'rond', canon: 'barillet', pivot: [10, -46],
      col: '#7a4a24', col2: '#3a2412', acc: '#e3b04b', acc2: '#e3b04b',
      arriere(c) {
        for (let i = 0; i < 3; i++) { EL(c, -32 + i * 1.5, -34 + i, 7, 5); c.lineWidth = 3.4; c.strokeStyle = O; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#c9a36a'; c.stroke(); }
      },
      peinture(c) {
        c.save(); c.translate(-6, -29); lueur(c, 'rgba(255,210,120,0.4)', 4);
        c.beginPath(); for (let i = 0; i < 12; i++) { const r = i % 2 ? 2.8 : 6.5, a = (i / 12) * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
        sh(c, rg(c, 0, 0, 6.5, '#e3b04b'), 1);
        c.restore();
      },
      avant(c, T, t, top) {
        const x = 8, y = top - 9;
        c.beginPath(); c.moveTo(x - 20, y - 2); c.quadraticCurveTo(x, y + 7, x + 22, y - 3); c.quadraticCurveTo(x, y + 2, x - 20, y - 2); c.closePath(); sh(c, vg(c, y - 3, y + 6, '#5a3518'), 1.8);
        c.beginPath(); c.moveTo(x - 11, y + 1); c.quadraticCurveTo(x - 10, y - 13, x, y - 12); c.quadraticCurveTo(x + 12, y - 13, x + 13, y + 1); c.closePath(); sh(c, vg(c, y - 13, y + 1, '#6b4423'), 1.8);
        c.fillStyle = '#2a1a0c'; c.fillRect(x - 11, y - 3, 24, 2.6);
      }
    },

    // Furtif : panneaux à facettes, écharpe rouge qui flotte
    furtif: {
      base: 'pattes', caisse: 'furtif', tourelle: 'socle', canon: 'long', pivot: [10, -42], rivets: false,
      col: '#2b2f3d', col2: '#101218', acc: '#e23b3b', glow: '#ff3b4e', socle: '#3a3f4b',
      arriere(c, T, t) {
        c.beginPath();
        const pts = [];
        for (let i = 0; i <= 8; i++) pts.push([-24 - i * 5, -37 + i * 1.2 + Math.sin(t * 5 - i * 0.8) * i * 0.5]);
        c.moveTo(pts[0][0], pts[0][1] - 3);
        for (const [x, y] of pts) c.lineTo(x, y - 3 + (x < -50 ? 1 : 0));
        for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1] + 3 - i * 0.2);
        c.closePath(); sh(c, vg(c, -42, -26, '#d62839'), 1.6);
      },
      peinture(c, T) {
        P(c, [-20, -41, 25, -38, 12, -30, -18, -31]); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill();
        P(c, [-36, -17, 34, -17, 26, -24, -30, -24]); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fill();
        c.save(); lueur(c, T.glow, 6); c.strokeStyle = '#ff4b5c'; c.lineWidth = 1.1;
        c.beginPath(); c.moveTo(-30, -24); c.lineTo(26, -24); c.moveTo(25, -36); c.lineTo(38, -25); c.stroke(); c.restore();
      },
      avant(c, T, t, top) {
        RR(c, -27, -39, 50, 6, 3); sh(c, vg(c, -39, -33, '#d62839'), 1.5);
        CI(c, -26, -36, 4); sh(c, '#b51f30', 1.4);
        c.save(); c.translate(14, -27); c.rotate(t * 0.5);
        P(c, [0, -6, 1.4, -1.4, 6, 0, 1.4, 1.4, 0, 6, -1.4, 1.4, -6, 0, -1.4, -1.4]); sh(c, rg(c, 0, 0, 6, '#b9c0cf'), 1.2);
        c.restore();
      }
    },

    // Toupie : un disque qui tourne sur le dos, 3 tubes à roquettes
    toupie: {
      base: 'chenilles', caisse: 'dome', tourelle: 'socle', canon: 'triple', pivot: [14, -44],
      col: '#14a597', col2: '#0a3d38', acc: '#e6fffb',
      peinture(c) { c.strokeStyle = 'rgba(230,255,251,0.45)'; c.lineWidth = 1.6; c.beginPath(); for (let a = 0; a < 9; a += 0.3) c.lineTo(-12 + Math.cos(a) * a * 0.9, -29 + Math.sin(a) * a * 0.6); c.stroke(); },
      avant(c, T, t, top) {
        RR(c, -3, top - 16, 4, 13, 1.5); sh(c, '#8b93a3', 1.2);
        EL(c, -1, top - 5, 22, 5); sh(c, vg(c, top - 10, top, '#b9c0cf'), 1.8);
        for (let k = 0; k < 6; k++) { const a = t * 9 + k * 1.05, s = Math.sin(a); if (s < 0) continue; c.fillStyle = k % 2 ? '#14a597' : '#e8453c'; c.fillRect(-1 + Math.cos(a) * 18 - 2, top - 5 + s * 2.5 - 1.5, 4, 3); }
        CI(c, -1, top - 17, 3.2); sh(c, rg(c, -1, top - 17, 3.2, '#e8453c'), 1.2);
      }
    },

    // Bulldozer : lame, bandes danger, gyrophare, laser
    bulldozer: {
      base: 'chenilles', large: true, caisse: 'boite', tourelle: 'carre', canon: 'laser',
      col: '#eab308', col2: '#2b2b2b', acc: '#ff5a1f',
      arriere(c, T, t, top) {
        cyl(c, -30, top - 14, 5, 16, '#4b515e', 1.5);
        RR(c, -31, top - 16, 7, 3, 1); sh(c, '#2a2e38', 1);
        fumee(c, -28, top - 18, t, 3, 24, '#6b707c', 0.5);
      },
      peinture(c) { rayures(c, -40, -26, 80, 6, '#1a1a1a', '#f6c90e'); },
      avant(c, T, t, top) {
        c.beginPath(); c.moveTo(30, -30); c.lineTo(40, -26); c.moveTo(30, -21); c.lineTo(40, -14); c.strokeStyle = O; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = '#4b515e'; c.lineWidth = 2.8; c.stroke();
        c.beginPath(); c.moveTo(39, -44); c.quadraticCurveTo(50, -25, 41, -3); c.lineTo(47, -3); c.quadraticCurveTo(56, -25, 45, -46); c.closePath(); sh(c, vg(c, -46, -3, '#8b93a3', 0.5, -0.5), 2);
        const on = Math.sin(t * 9) > 0;
        RR(c, -6, top - 18, 10, 4, 1.5); sh(c, '#2a2e38', 1.2);
        c.save(); if (on) lueur(c, '#ff8a1f', 14);
        c.beginPath(); c.arc(-1, top - 18, 5, Math.PI, 0); c.closePath(); sh(c, on ? '#ffae3a' : '#b4560f', 1.4); c.restore();
      }
    },

    // Klaxon : pavillon en cuivre, enceinte, fusée-poing
    klaxon: {
      base: 'chenilles', caisse: 'biseau', tourelle: 'rond', canon: 'pavillon',
      col: '#6d32d6', col2: '#2a1250', acc: '#ffd23f', acc2: '#ffd23f',
      arriere(c, T, t, top) {
        RR(c, -40, top - 22, 17, 24, 3); sh(c, vg(c, top - 22, top + 2, '#26272f'), 1.8);
        CI(c, -31.5, top - 10, 6); sh(c, '#14151a', 1.2); CI(c, -31.5, top - 10, 3.6 + Math.max(0, Math.sin(t * 12)) * 0.8); c.fillStyle = rg(c, -31.5, top - 10, 4, '#4a4f5c'); c.fill();
      },
      avant(c) {
        cyl(c, -20, -31, 22, 7, '#b9c0cf', 3.5);
        P(c, [-20, -31, -25, -34, -25, -21, -20, -24]); sh(c, '#e8453c', 1.2);
        EL(c, 5, -27.5, 6, 5.5); sh(c, vg(c, -33, -22, '#e0302a'), 1.6);
        EL(c, 3, -31.5, 2.6, 2); sh(c, '#c4241f', 1.1);
        c.fillStyle = '#f4f6fb'; c.fillRect(-2, -30, 2, 5);
      }
    },

    // Moustik : réservoir rouge, ailes qui vibrent, aiguille
    moustik: {
      base: 'pattes', fines: true, caisse: 'insecte', tourelle: null, canon: 'aiguille', pivot: [22, -33], rivets: false,
      col: '#8c1d3b', col2: '#2b0a14', acc: '#ff6b8a', patte: '#3a1220',
      arriere(c, T, t) {
        const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 38));
        c.save(); c.globalAlpha = 0.45;
        for (const [a, l] of [[-0.55, 26], [-0.2, 22]]) {
          c.save(); c.translate(-2, -42); c.rotate(a); c.scale(1, f);
          EL(c, -l / 2, 0, l / 2, 5); c.fillStyle = '#dff2ff'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#7a9bb5'; c.stroke();
          c.restore();
        }
        c.restore();
        EL(c, -20, -36, 16, 11, -0.15); sh(c, 'rgba(210,230,245,0.35)', 2);
        c.save(); EL(c, -20, -36, 14.5, 9.5, -0.15); c.clip();
        const lv = -36 + Math.sin(t * 2) * 1.2;
        c.beginPath(); c.moveTo(-38, lv); for (let x = -38; x <= -2; x += 3) c.lineTo(x, lv + Math.sin(x * 0.5 + t * 4) * 0.9); c.lineTo(-2, -20); c.lineTo(-38, -20); c.closePath();
        c.fillStyle = '#c0182f'; c.fill(); c.restore();
        EL(c, -24, -41, 5, 2, -0.15); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill();
        for (const x of [-28, -18, -9]) { c.beginPath(); c.moveTo(x, -46); c.lineTo(x + 1, -26); c.strokeStyle = 'rgba(43,10,20,0.6)'; c.lineWidth = 1.4; c.stroke(); }
      },
      peinture(c) { c.fillStyle = 'rgba(255,107,138,0.35)'; for (const x of [-4, 6, 16]) c.fillRect(x, -44, 2, 26); }
    },

    // Souffleur : turbine qui tourne, tuyère
    souffleur: {
      base: 'roues', caisse: 'dome', tourelle: 'socle', canon: 'tuyere', pivot: [14, -44],
      col: '#4fb87a', col2: '#1d4a33', acc: '#e9fff1', canonCol: '#aeb6c6',
      arriere(c, T, t) {
        CI(c, -30, -38, 14); sh(c, '#1c2027', 2);
        c.save(); c.translate(-30, -38); c.rotate(t * 14);
        for (let k = 0; k < 6; k++) { c.rotate(TAU / 6); EL(c, 6.5, 0, 6.5, 2.3); c.fillStyle = '#cfd5e2'; c.fill(); }
        c.restore();
        CI(c, -30, -38, 14); c.lineWidth = 3; c.strokeStyle = '#8b93a3'; c.stroke();
        CI(c, -30, -38, 3); sh(c, '#e8453c', 1);
      },
      peinture(c) { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.6; for (let x = -6; x < 22; x += 5) { c.beginPath(); c.moveTo(x, -34); c.lineTo(x + 4, -24); c.stroke(); } }
    },

    // Capitaine Soda : coque de bateau, canette-tourelle, mât et fanion, gant à ressort
    soda: {
      base: 'roues', caisse: 'coque', tourelle: null, canon: 'std', pivot: [16, -48],
      col: '#2c4fb8', col2: '#0e1d4a', acc: '#e8453c',
      arriere(c, T, t, top) {
        RR(c, -28, top - 32, 3, 34, 1); sh(c, vg(c, top - 32, top, '#8b6a3a'), 1.2);
        c.beginPath(); c.moveTo(-25, top - 31);
        for (let i = 1; i <= 4; i++) c.lineTo(-25 + i * 4.5, top - 29 + i * 0.8 + Math.sin(t * 6 - i) * 1.4);
        c.lineTo(-25, top - 22); c.closePath(); sh(c, '#e8453c', 1.3);
      },
      peinture(c) {
        c.fillStyle = '#e8453c'; c.fillRect(-60, -23, 120, 3);
        for (const x of [-22, -10, 2]) { CI(c, x, -29, 3.6); c.fillStyle = '#c9ced9'; c.fill(); CI(c, x, -29, 2.4); c.fillStyle = '#7fd6ff'; c.fill(); }
      },
      avant(c, T, t, top) {
        const x = -4, w = 20, y = top - 25;
        RR(c, x, y, w, 26, 4); sh(c, hg(c, x, x + w, '#d63a2c'), 2);
        c.beginPath(); c.moveTo(x, y + 13); c.quadraticCurveTo(x + w / 2, y + 7, x + w, y + 14); c.lineTo(x + w, y + 18); c.quadraticCurveTo(x + w / 2, y + 11, x, y + 17); c.closePath(); c.fillStyle = '#ffffff'; c.fill();
        EL(c, x + w / 2, y + 1, w / 2, 2.6); sh(c, '#c9ced9', 1.4);
        RR(c, x + w / 2 - 1, y - 2.5, 6, 2.6, 1.2); sh(c, '#aeb6c6', 0.8);
        for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; CI(c, x + 5 + i * 5 + Math.sin(p * 8 + i) * 2, y - 3 - p * 18, 1 + p * 1.6); c.lineWidth = 1; c.strokeStyle = `rgba(200,240,255,${1 - p})`; c.stroke(); }
        c.beginPath(); c.moveTo(36, -30); for (let i = 1; i <= 5; i++) c.lineTo(36 + i * 2.2, -30 + (i % 2 ? -3 : 3));
        c.strokeStyle = O; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#d7dce6'; c.lineWidth = 1.6; c.stroke();
        EL(c, 51, -30, 5.5, 5); sh(c, vg(c, -35, -25, '#e0302a'), 1.5);
      }
    },

    // Aimant : un énorme aimant en fer à cheval, ferraille collée
    aimant: {
      base: 'chenilles', caisse: 'basse', tourelle: 'socle', canon: 'std', pivot: [16, -38],
      col: '#7d8596', col2: '#2b303b', acc: '#e8453c',
      arriere(c, T, t, top) {
        c.beginPath(); c.moveTo(-26, top - 24); c.lineTo(-26, top - 12); c.arc(-14, top - 12, 12, Math.PI, 0, true); c.lineTo(-2, top - 24);
        c.lineCap = 'butt'; c.strokeStyle = O; c.lineWidth = 11; c.stroke(); c.strokeStyle = '#d8342b'; c.lineWidth = 8; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 2; c.beginPath(); c.arc(-14, top - 12, 13.5, Math.PI * 0.95, Math.PI * 0.55, true); c.stroke();
        for (const x of [-26, -2]) { RR(c, x - 5, top - 30, 10, 7, 1.5); sh(c, vg(c, top - 30, top - 23, '#d7dce6'), 1.6); }
        c.lineCap = 'round';
        const p = (t * 0.8) % 1;
        c.setLineDash([3, 3]); c.lineWidth = 1.3;
        for (let i = 0; i < 2; i++) { const k = (p + i * 0.5) % 1; c.beginPath(); c.arc(-14, top - 30, 12 * (0.6 + k), Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = `rgba(127,214,255,${0.8 * (1 - k)})`; c.stroke(); }
        c.setLineDash([]);
      },
      avant(c) {
        P(c, [8, -27, 11, -29.5, 14, -27, 14, -24, 11, -21.5, 8, -24]); sh(c, rg(c, 11, -26, 4, '#b9c0cf'), 1.2); CI(c, 11, -25.7, 1.3); c.fillStyle = O; c.fill();
        c.save(); c.translate(-30, -25); for (let k = 0; k < 8; k++) { c.rotate(TAU / 8); c.fillStyle = '#9aa1b2'; c.fillRect(4, -1.5, 3, 3); }
        CI(c, 0, 0, 5); sh(c, rg(c, 0, 0, 5, '#9aa1b2'), 1.2); CI(c, 0, 0, 1.8); c.fillStyle = O; c.fill(); c.restore();
        c.save(); c.translate(26, -22); c.rotate(0.5); RR(c, -1.5, -6, 3, 10, 0.8); sh(c, '#b9c0cf', 1); RR(c, -3, -7, 6, 2.5, 0.8); sh(c, '#d7dce6', 1); c.restore();
      }
    },

    // Chewing : distributeur de chewing-gums, bulle qui gonfle au bout du canon
    chewing: {
      base: 'roues', caisse: 'dome', tourelle: 'socle', canon: 'std', pivot: [16, -42], canonCol: '#c94d8c',
      col: '#f06aa8', col2: '#7a1f4e', acc: '#ffd1e8',
      peinture(c) { c.fillStyle = '#ff9ccf'; for (const [x, y, r] of [[-30, -22, 3], [-26, -19, 2], [22, -30, 2.6]]) { CI(c, x, y, r); c.fill(); } },
      avant(c, T, t, top) {
        RR(c, -14, top - 9, 22, 10, 3); sh(c, vg(c, top - 9, top + 1, '#d63a2c'), 1.6);
        RR(c, -5.5, top - 6, 4, 4, 1); c.fillStyle = '#2a2e38'; c.fill();
        CI(c, -3, top - 21, 11.5); c.fillStyle = 'rgba(220,240,255,0.3)'; c.fill();
        c.save(); CI(c, -3, top - 21, 11); c.clip();
        const cols = ['#ff5d8f', '#ffd23f', '#3fa7ff', '#7ed957', '#ffffff', '#c77dff', '#ff8a1f', '#3fae3a', '#ff5d8f'];
        cols.forEach((col, i) => { CI(c, -11 + (i % 4) * 5.4 + (i > 3 ? 2.5 : 0), top - 13 - Math.floor(i / 4) * 4.8, 2.7); c.fillStyle = col; c.fill(); c.lineWidth = 0.6; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.stroke(); });
        c.restore();
        CI(c, -3, top - 21, 11.5); c.lineWidth = 2; c.strokeStyle = O; c.stroke();
        c.beginPath(); c.arc(-3, top - 21, 8.5, 3.6, 4.6); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.6; c.stroke();
        CI(c, -3, top - 33.5, 3); sh(c, '#d63a2c', 1.2);
      }
    }
  };

  // un tank sans fiche (robot ajouté plus tard) : on le construit avec ses couleurs
  function defaut(r) {
    return { base: r.base === 'pattes' ? 'pattes' : r.base === 'roues' ? 'roues' : 'chenilles', caisse: 'biseau', tourelle: 'rond', canon: 'std', col: r.couleur, col2: r.couleur2, acc: '#d9dee8' };
  }

  // ======================================================================
  G.drawTank = function (c, robot, aim, o) {
    o = o || {};
    const T = TANKS[robot.id] || (robot._tank || (robot._tank = defaut(robot))), t = o.t || 0;
    const flip = Math.cos(aim) >= 0 ? 1 : -1, la = flip > 0 ? aim : Math.PI - aim;
    T._t = t;
    c.save(); c.scale(flip, 1); c.lineJoin = 'round'; c.lineCap = 'round';
    if (o.hurt) c.filter = 'brightness(2.4)';
    if (T.tremble) c.translate(Math.sin(t * 47) * 0.6, Math.sin(t * 61) * 0.4);
    const lift = T.base === 'ressorts' ? 10 + Math.sin(t * 4) * 1.5 : LIFT[T.base] || 0;
    BASES[T.base](c, T, t, false, lift);
    c.save(); c.translate(0, -lift);
    if (T.tilt) { c.translate(0, -28); c.rotate(T.tilt); c.translate(0, 28); }
    const top = HAUT[T.caisse], piv = T.pivot || [4, top - 7];
    if (T.arriere) T.arriere(c, T, t, top);
    plaque(c, T, top, T.peinture && (() => T.peinture(c, T, t, top)));
    if (T.sous) T.sous(c, T, t, top);
    c.save(); c.translate(piv[0], piv[1]); c.rotate(la); CANONS[T.canon](c, T, t); c.restore();
    if (T.tourelle) TOURELLES[T.tourelle](c, T, piv, top);
    if (T.avant) T.avant(c, T, t, top, la);
    c.restore();
    BASES[T.base](c, T, t, true, lift);
    c.restore();
  };
})(window.G);
