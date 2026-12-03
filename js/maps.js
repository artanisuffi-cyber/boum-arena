// ===================== LES CARTES =====================
// Chaque carte = des blocs (le terrain) + un décor de fond dessiné en code,
// dans le même style que les tanks : contour encre, dégradés, reflets, rivets.
//  bloc rectangle : B('matière', x, y, largeur, hauteur)
//  bloc libre     : Poly('matière', [[x,y], [x,y], ...])
//  Matières indestructibles : beton, metal, carrelage, marbre, asphalte, enseigne, rempart, roche, pierre, tour
//  Matières cassables       : pave, bois, cuir, parement, haie, carton, auvent, chaux, bleu, muret, gravats, herbe, tuile, graffiti, sacs, brique
//  Le monde fait 1600 x 900. En dessous de y = 845, on tombe (dans l'eau ou dans le vide).
// =======================================================
(function (G) {
  const TAU = Math.PI * 2;
  const B = (m, x, y, w, h, extra) => Object.assign({ m, x, y, w, h }, extra);
  const Poly = (m, pts, extra) => Object.assign({ m, pts }, extra);
  // grande plateforme principale : un dessus + un dessous qui se rétrécit
  const scene = (m, x0, x1, y, t, mBase, depth, rentre) => [
    B(m, x0, y, x1 - x0, t),
    Poly(mBase, [[x0, y + t], [x1, y + t], [x1 - (rentre || 70), y + t + depth], [x0 + (rentre || 70), y + t + depth]])
  ];
  const arc = (m, cx, cy, ro, ep, n, a0, a1) => { // poutres en arc (bout par bout)
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = a0 + ((a1 - a0) * i) / n, v = a0 + ((a1 - a0) * (i + 1)) / n, ri = ro - ep;
      out.push(Poly(m, [[cx + Math.cos(u) * ro, cy + Math.sin(u) * ro], [cx + Math.cos(v) * ro, cy + Math.sin(v) * ro], [cx + Math.cos(v) * ri, cy + Math.sin(v) * ri], [cx + Math.cos(u) * ri, cy + Math.sin(u) * ri]]));
    }
    return out;
  };

  // ---------- Outils de dessin (mêmes recettes que les tanks, voir G.ART dans js/terrain.js) ----------
  const { O, tone, vg, hg, rg, piece } = G.ART;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const CI = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const P = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function sh(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 2.5; c.strokeStyle = O; c.stroke(); } }
  function lueur(c, col, b) { c.shadowColor = col; c.shadowBlur = b; }
  // plaque : rectangle arrondi avec dégradé, contour encre et reflet en haut
  function plaque(c, x, y, w, h, col, rad, lw, a, b) {
    rr(c, x, y, w, h, rad === undefined ? 3 : rad);
    sh(c, vg(c, y, y + h, col, a === undefined ? 0.3 : a, b === undefined ? -0.4 : b), lw);
    if (w > 14 && h > 9) { c.fillStyle = 'rgba(255,255,255,0.28)'; rr(c, x + 5, y + 3, w - 10, Math.min(4, h * 0.14), 2); c.fill(); }
  }
  // trait double (encre dessous, couleur dessus), comme les pattes et les tubes des tanks
  function tige(c, col, lw) { c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = lw + 3.5; c.strokeStyle = O; c.stroke(); c.lineWidth = lw; c.strokeStyle = col; c.stroke(); }
  function texte(c, txt, x, y, size, col, maxW) {
    const f = (s) => `${s}px Bungee, "Arial Black", sans-serif`;
    c.font = f(size);
    if (maxW) { const m = c.measureText(txt).width; if (m > maxW) { size *= maxW / m; c.font = f(size); } }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = Math.max(2.5, size * 0.26); c.strokeStyle = O; c.strokeText(txt, x, y);
    c.fillStyle = col; c.fillText(txt, x, y);
  }
  // fenêtre : cadre, vitre bleutée (ou allumée), reflet en biais, croisillon, appui
  function vitre(c, x, y, w, h, o) {
    o = o || {};
    const ar = o.arc ? Math.min(w / 2, h / 2) : 0;
    rr(c, x - 3, y - 3, w + 6, h + 6, o.arc ? [ar + 3, ar + 3, 3, 3] : 3); sh(c, o.cadre || '#f2eee6', 2);
    rr(c, x, y, w, h, o.arc ? [ar, ar, 1, 1] : 1);
    const g = c.createLinearGradient(x, y, x + w * 0.5, y + h);
    if (o.lit) { g.addColorStop(0, '#fff0b8'); g.addColorStop(1, '#f0a33a'); }
    else { g.addColorStop(0, '#d6efff'); g.addColorStop(0.55, o.vitre || '#6f9cc8'); g.addColorStop(1, '#2a466c'); }
    c.fillStyle = g; c.fill(); c.lineWidth = 1.5; c.strokeStyle = O; c.stroke();
    c.save(); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.4)';
    c.beginPath(); c.moveTo(x, y + h * 0.7); c.lineTo(x + w * 0.6, y); c.lineTo(x + w * 0.85, y); c.lineTo(x, y + h * 1.05); c.closePath(); c.fill();
    c.restore();
    if (w >= 16 && !o.plein) { c.fillStyle = o.cadre || '#f2eee6'; c.fillRect(x + w / 2 - 1.2, y, 2.4, h); c.fillRect(x, y + h * 0.42, w, 2.4); }
    if (o.appui !== false) { rr(c, x - 6, y + h + 3, w + 12, 5, 2); sh(c, '#dcd6c9', 1.5); }
  }
  function balcon(c, x, y, w) { // garde-corps en fer
    c.beginPath(); for (let k = x; k <= x + w; k += 6) { c.moveTo(k, y + 3); c.lineTo(k, y + 18); }
    c.lineWidth = 1.8; c.strokeStyle = '#272b37'; c.stroke();
    rr(c, x - 4, y, w + 8, 4, 1.5); sh(c, '#3a4050', 1.5);
    rr(c, x - 4, y + 17, w + 8, 4, 1.5); sh(c, '#3a4050', 1.5);
  }
  function store(c, x, y, w, col1, col2) { // store rayé avec festons
    P(c, [[x + 2, y], [x + w - 2, y], [x + w + 8, y + 26], [x - 8, y + 26]]);
    c.save(); c.clip();
    for (let sx = x - 8, k = 0; sx < x + w + 8; sx += 14, k++) { c.fillStyle = k % 2 ? col2 : col1; c.fillRect(sx, y, 14, 27); }
    const g = c.createLinearGradient(0, y, 0, y + 26); g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    c.fillStyle = g; c.fillRect(x - 8, y, w + 16, 27); c.restore();
    P(c, [[x + 2, y], [x + w - 2, y], [x + w + 8, y + 26], [x - 8, y + 26]]); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
    for (let sx = x - 8, k = 0; sx + 14 <= x + w + 9; sx += 14, k++) { c.beginPath(); c.arc(sx + 7, y + 26, 7, 0, Math.PI); sh(c, k % 2 ? col2 : col1, 2); }
  }

  // un immeuble vu de face
  function immeuble(c, r, o) {
    const x = o.x, w = o.w, top = o.base - o.h, shop = o.boutique ? 80 : 0;
    if (o.cheminee) plaque(c, x + w * 0.66, top - (o.toit === 'plat' ? 40 : 76), 20, 60, '#a65a3e', 2, 2.5);
    // toit
    if (o.toit === 'mansarde') {
      P(c, [[x - 6, top + 2], [x + 14, top - 44], [x + w - 14, top - 44], [x + w + 6, top + 2]]);
      sh(c, vg(c, top - 44, top, '#5a6680', 0.25, -0.35));
      c.fillStyle = 'rgba(11,14,23,0.2)'; for (let y = top - 35; y < top; y += 9) c.fillRect(x + 6, y, w - 12, 1.5);
      for (let dx = x + 18; dx + 26 < x + w - 8; dx += 46) {
        P(c, [[dx - 3, top - 4], [dx - 3, top - 28], [dx + 11, top - 42], [dx + 25, top - 28], [dx + 25, top - 4]]);
        sh(c, vg(c, top - 42, top, '#ece6da', 0.3, -0.3), 2);
        vitre(c, dx + 3, top - 26, 16, 18, { appui: false, plein: true });
      }
    } else if (o.toit === 'tuile') {
      const hT = Math.min(66, w * 0.32), pts = [[x - 12, top + 2], [x + w * 0.16, top - hT], [x + w * 0.84, top - hT], [x + w + 12, top + 2]];
      P(c, pts); sh(c, vg(c, top - hT, top, '#d0603a', 0.3, -0.35));
      c.save(); c.clip(); c.beginPath();
      for (let y = top - hT + 9, row = 0; y < top; y += 9, row++) { c.moveTo(x - 20, y); c.lineTo(x + w + 20, y); for (let xx = x - 20 + (row % 2) * 7; xx < x + w + 20; xx += 14) { c.moveTo(xx, y); c.lineTo(xx, y - 9); } }
      c.lineWidth = 1.4; c.strokeStyle = 'rgba(11,14,23,0.3)'; c.stroke(); c.restore();
      P(c, pts); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
    }
    // mur (avec le pignon s'il y en a un)
    const hG = o.toit === 'gradins' ? Math.min(w * 0.6, 90) : w * 0.42;
    const mur = () => {
      c.beginPath();
      if (o.toit === 'gradins') { // pignon flamand à gradins
        const s = 4, xl = (i) => x + (w / 2 - 14) * i / s, xr = (i) => x + w - (w / 2 - 14) * i / s;
        c.moveTo(x, o.base); c.lineTo(x, top);
        for (let i = 0; i < s; i++) { const y = top - hG * (i + 1) / s; c.lineTo(xl(i), y); c.lineTo(xl(i + 1), y); }
        for (let i = s - 1; i >= 0; i--) { const y = top - hG * (i + 1) / s; c.lineTo(xr(i + 1), y); c.lineTo(xr(i), y); }
        c.lineTo(x + w, top); c.lineTo(x + w, o.base); c.closePath();
      } else if (o.toit === 'pignon') {
        c.moveTo(x, o.base); c.lineTo(x, top); c.lineTo(x + w / 2, top - hG); c.lineTo(x + w, top); c.lineTo(x + w, o.base); c.closePath();
      } else c.rect(x, top, w, o.h);
    };
    mur(); c.fillStyle = vg(c, top - hG, o.base, o.mur, 0.2, -0.25); c.fill();
    c.save(); mur(); c.clip();
    if (o.brique) { c.fillStyle = 'rgba(11,14,23,0.1)'; for (let y = top - hG; y < o.base; y += 8) c.fillRect(x, y, w, 1.2); }
    if (o.rayures) { c.fillStyle = 'rgba(255,246,232,0.62)'; for (let y = top - hG + 10; y < o.base - shop; y += 30) c.fillRect(x, y, w, 8); }
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x, top - hG, 5, o.h + hG);
    c.fillStyle = 'rgba(11,14,23,0.16)'; c.fillRect(x + w - 10, top - hG, 10, o.h + hG);
    c.restore();
    mur(); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
    if (o.toit === 'gradins' || o.toit === 'pignon') { // œil-de-bœuf
      CI(c, x + w / 2, top - hG * 0.42, 12); sh(c, '#f2eee6', 2);
      CI(c, x + w / 2, top - hG * 0.42, 8); sh(c, vg(c, top - hG * 0.42 - 8, top - hG * 0.42 + 8, '#6f9cc8', 0.5, -0.4), 1.5);
    }
    if (o.toit === 'plat') plaque(c, x - 6, top - 12, w + 12, 14, '#ddd6c8', 2, 2.5);
    // fenêtres
    const et = o.etages || 3, fh = (o.h - shop - 16) / et, cols = o.cols || Math.max(2, Math.round(w / 60));
    const fw = Math.min(30, (w / cols) * 0.5);
    for (let e = 0; e < et; e++) {
      const y = top + 16 + e * fh;
      if (e > 0) { c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(x + 2, y - 9, w - 4, 2); c.fillStyle = 'rgba(11,14,23,0.16)'; c.fillRect(x + 2, y - 7, w - 4, 2); }
      for (let k = 0; k < cols; k++) {
        const wx = x + (w / cols) * (k + 0.5) - fw / 2;
        vitre(c, wx, y, fw, fh * 0.6, { cadre: o.cadre, arc: o.arc, vitre: o.vitre, lit: o.allume && r() < 0.25, appui: !o.balcons });
        if (o.balcons && (e === 0 || r() < 0.5)) balcon(c, wx - 4, y + fh * 0.6 - 3, fw + 8);
      }
    }
    // boutique
    if (o.boutique) {
      const s = o.boutique, y0 = o.base - shop;
      c.beginPath(); c.rect(x, y0, w, shop); sh(c, vg(c, y0, o.base, '#4a4f5c', 0.15, -0.4), 2.5);
      plaque(c, x + 3, y0 + 2, w - 6, 24, s.col, 3, 2.5);
      if (s.txt) texte(c, s.txt, x + w / 2, y0 + 15, 15, s.ink || '#ffffff', w - 20);
      const fy = y0 + 30, fhh = shop - 30;
      if (s.rideau) { // rideau métallique baissé
        plaque(c, x + 8, fy, w - 16, fhh, '#a3abba', 2, 2);
        c.fillStyle = 'rgba(11,14,23,0.25)'; for (let y = fy + 7; y < fy + fhh - 2; y += 6) c.fillRect(x + 9, y, w - 18, 1.5);
      } else {
        const dw = 26, vw = w - 26 - dw;
        rr(c, x + 8, fy, vw, fhh, 2);
        const g = c.createLinearGradient(x, fy, x + vw * 0.4, fy + fhh); g.addColorStop(0, '#cfe8f7'); g.addColorStop(1, '#3b5b7e');
        sh(c, g, 2);
        for (let gx = x + 14; gx < x + 2 + vw - 8; gx += 13) { rr(c, gx, fy + fhh - 18 - r() * 10, 10, 30, 2); sh(c, pick(r, ['#ffd23f', '#e0393e', '#3fb7e8', '#f5f1e8', '#7ed957']), 1.2); }
        c.fillStyle = 'rgba(255,255,255,0.3)'; P(c, [[x + 10, fy + fhh * 0.7], [x + 10 + vw * 0.35, fy + 2], [x + 10 + vw * 0.5, fy + 2], [x + 10, fy + fhh]]); c.fill();
        plaque(c, x + w - 12 - dw, fy, dw, fhh, '#3c4250', 2, 2);
        CI(c, x + w - 18, fy + fhh * 0.55, 2.2); c.fillStyle = '#e8c45a'; c.fill();
      }
      if (s.store) store(c, x, y0 + 26, w, s.store, s.store === '#f2efe6' ? s.col : '#f6f2ea');
    }
  }
  function arbre(c, r, x, y, s, col, fleurs) {
    P(c, [[x - 7 * s, y], [x - 4 * s, y - 84 * s], [x + 4 * s, y - 84 * s], [x + 7 * s, y]]); sh(c, hg(c, x - 7 * s, x + 7 * s, '#7a5232'), 2.5);
    const lobes = [[0, -112, 44], [-38, -88, 32], [38, -90, 32], [-20, -136, 30], [22, -132, 30]];
    c.beginPath(); for (const [dx, dy, rad] of lobes) { c.moveTo(x + dx * s + rad * s, y + dy * s); c.arc(x + dx * s, y + dy * s, rad * s, 0, TAU); }
    c.lineWidth = 5; c.strokeStyle = O; c.stroke(); // contour d'abord, le remplissage cache les traits intérieurs
    c.fillStyle = rg(c, x - 10 * s, y - 120 * s, 86 * s, col); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)';
    for (const [dx, dy, rad] of [[-22, -138, 12], [-44, -96, 9], [8, -122, 10]]) { CI(c, x + dx * s, y + dy * s, rad * s); c.fill(); }
    if (fleurs) for (let i = 0; i < 26; i++) {
      const [dx, dy, rad] = pick(r, lobes), a = r() * TAU, d = r() * rad * 0.85;
      CI(c, x + (dx + Math.cos(a) * d) * s, y + (dy + Math.sin(a) * d) * s, 3.6 * s + 1); sh(c, pick(r, ['#ffb3c8', '#ffd1de', '#ff8fb0']), 1.2);
    }
  }
  function peuplier(c, x, y, h, col) {
    plaque(c, x - 4, y - h * 0.12, 8, h * 0.12, '#6b4a2f', 2, 2);
    c.beginPath(); c.moveTo(x, y - h);
    c.bezierCurveTo(x + h * 0.16, y - h * 0.8, x + h * 0.15, y - h * 0.2, x + h * 0.05, y - h * 0.08);
    c.lineTo(x - h * 0.05, y - h * 0.08); c.bezierCurveTo(x - h * 0.15, y - h * 0.2, x - h * 0.16, y - h * 0.8, x, y - h); c.closePath();
    sh(c, hg(c, x - h * 0.14, x + h * 0.14, col), 2.5);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (let k = 0.2; k < 0.85; k += 0.1) { const yy = y - h * k; c.moveTo(x - h * 0.06, yy); c.quadraticCurveTo(x - h * 0.02, yy - 8, x + h * 0.02, yy - 3); }
    c.stroke();
  }
  function palmier(c, x, y, h) {
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - h * 0.5, x + 6, y - h); tige(c, '#a57a4c', 9);
    c.strokeStyle = 'rgba(11,14,23,0.45)'; c.lineWidth = 2; c.beginPath();
    for (let t = 0.1; t < 0.95; t += 0.11) { const px = (1 - t) * (1 - t) * x + 2 * t * (1 - t) * (x + 18) + t * t * (x + 6), py = y - h * t; c.moveTo(px - 4, py); c.lineTo(px + 4, py - 2); }
    c.stroke();
    const tx = x + 6, ty = y - h;
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.55, L = 46, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.75 + 14;
      const nx = -Math.sin(a) * 9, ny = Math.cos(a) * 9;
      c.beginPath(); c.moveTo(tx, ty);
      c.quadraticCurveTo((tx + ex) / 2 + nx, (ty + ey) / 2 + ny - 10, ex, ey);
      c.quadraticCurveTo((tx + ex) / 2 - nx, (ty + ey) / 2 - ny - 4, tx, ty);
      sh(c, vg(c, ty - 40, ty + 30, '#3f9a4a', 0.35, -0.4), 2);
    }
    for (const [dx, dy] of [[-4, 4], [5, 5], [0, 9]]) { CI(c, tx + dx, ty + dy, 4.5); sh(c, rg(c, tx + dx, ty + dy, 4.5, '#7a5232'), 1.5); }
  }
  function montagnes(c, bx, yBase, col, amp, r, pas) {
    c.beginPath(); c.moveTo(bx.X0, bx.Y1); c.lineTo(bx.X0, yBase);
    for (let x = bx.X0; x <= bx.X1 + pas; x += pas) c.lineTo(x, yBase - amp * (0.4 + r() * 0.6) * (Math.sin(x * 0.004) * 0.3 + 0.8));
    c.lineTo(bx.X1, bx.Y1); c.closePath();
    c.fillStyle = vg(c, yBase - amp, yBase + 140, col, 0.22, -0.3); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(11,14,23,0.55)'; c.stroke();
  }
  function tourVerre(c, x, base, w, h, col) { // tour en verre
    c.beginPath(); c.rect(x, base - h, w, h);
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, tone(col, 0.35)); g.addColorStop(0.45, col); g.addColorStop(1, tone(col, -0.4));
    sh(c, g, 2.5);
    c.save(); c.beginPath(); c.rect(x, base - h, w, h); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.26)'; for (let y = base - h + 12; y < base; y += 15) c.fillRect(x, y, w, 2);
    c.fillStyle = 'rgba(11,14,23,0.18)'; for (let xx = x + 18; xx < x + w; xx += 18) c.fillRect(xx, base - h, 2, h);
    c.fillStyle = 'rgba(255,255,255,0.2)'; P(c, [[x, base - h * 0.35], [x + w, base - h * 0.75], [x + w, base - h * 0.6], [x, base - h * 0.2]]); c.fill();
    c.restore();
    plaque(c, x - 4, base - h - 10, w + 8, 12, '#d7dde6', 2, 2.5);
  }
  function guirlande(c, x0, x1, y, creux, r) {
    c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + creux * 2, x1, y);
    c.lineWidth = 2; c.strokeStyle = O; c.stroke();
    for (let t = 0.05; t < 1; t += 0.07) {
      const x = x0 + (x1 - x0) * t, yy = y + creux * 4 * t * (1 - t) + 6, col = pick(r, ['#ffe36e', '#ff7a7a', '#7ae0ff', '#a6ff7a']);
      c.save(); lueur(c, col, 12); CI(c, x, yy, 5); sh(c, col, 1.5); c.restore();
      CI(c, x - 1.5, yy - 1.8, 1.6); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
    }
  }
  function lampadaire(c, x, base, h, col) {
    c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - h); c.quadraticCurveTo(x, base - h - 16, x + 16, base - h - 16); tige(c, col || '#2f3a3e', 5);
    plaque(c, x - 6, base - 18, 12, 18, col || '#2f3a3e', 2, 2);
    c.save(); lueur(c, '#ffe9a8', 18); P(c, [[x + 8, base - h - 18], [x + 26, base - h - 18], [x + 22, base - h - 6], [x + 12, base - h - 6]]); sh(c, '#fff1c2', 2); c.restore();
  }
  function tele(c, x, y, w, h) {
    plaque(c, x - 9, y - 9, w + 18, h + 18, '#2a2d36', 6, 3);
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2f9e44'); g.addColorStop(1, '#5fd16d');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < w; k += 40) c.fillRect(x + k, y, 20, h);
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2;
    c.strokeRect(x + 6, y + 6, w - 12, h - 12);
    c.beginPath(); c.moveTo(x + w / 2, y + 6); c.lineTo(x + w / 2, y + h - 6); c.stroke();
    c.beginPath(); c.arc(x + w / 2, y + h / 2, h * 0.18, 0, TAU); c.stroke();
    c.strokeRect(x + 6, y + h * 0.3, w * 0.12, h * 0.4); c.strokeRect(x + w - 6 - w * 0.12, y + h * 0.3, w * 0.12, h * 0.4);
    for (let k = 0; k < 10; k++) { CI(c, x + 20 + ((k * 37) % (w - 40)), y + 18 + ((k * 53) % (h - 36)), 3.5); sh(c, k % 2 ? '#e8453c' : '#3f7fe8', 1.2); }
    c.fillStyle = 'rgba(255,255,255,0.15)'; P(c, [[x, y], [x + w * 0.4, y], [x, y + h * 0.6]]); c.fill();
    c.beginPath(); c.rect(x, y, w, h); c.lineWidth = 2; c.strokeStyle = O; c.stroke();
  }
  function bouteille(c, x, yb, h, col) {
    c.beginPath(); c.moveTo(x, yb); c.lineTo(x, yb - h * 0.6); c.quadraticCurveTo(x, yb - h * 0.72, x + 3.5, yb - h * 0.78);
    c.lineTo(x + 3.5, yb - h); c.lineTo(x + 8.5, yb - h); c.lineTo(x + 8.5, yb - h * 0.78); c.quadraticCurveTo(x + 12, yb - h * 0.72, x + 12, yb - h * 0.6); c.lineTo(x + 12, yb); c.closePath();
    sh(c, hg(c, x, x + 12, col), 1.6);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + 1.5, yb - h * 0.45, 9, h * 0.2);
  }
  function sacPoubelle(c, x, base, s, col) {
    c.beginPath(); c.ellipse(x, base - 16 * s, 18 * s, 16 * s, 0, 0, TAU); sh(c, rg(c, x, base - 16 * s, 20 * s, col), 2);
    P(c, [[x - 5 * s, base - 30 * s], [x, base - 40 * s], [x + 5 * s, base - 30 * s]]); sh(c, col, 2);
  }
  function mouette(c, x, y, s) {
    c.beginPath(); c.moveTo(x - 11 * s, y); c.quadraticCurveTo(x - 5 * s, y - 7 * s, x, y); c.quadraticCurveTo(x + 5 * s, y - 7 * s, x + 11 * s, y);
    tige(c, '#ffffff', 2);
  }
  function brume(c, bx, y0, col, a) {
    const g = c.createLinearGradient(0, y0, 0, y0 + 400);
    g.addColorStop(0, col.replace('A', '0')); g.addColorStop(1, col.replace('A', String(a)));
    c.fillStyle = g; c.fillRect(bx.X0, y0, bx.X1 - bx.X0, bx.Y1 - y0);
  }
  // une rangée d'immeubles collés, de x0 à x1, en tournant dans la liste
  function rangee(c, r, x0, x1, base, liste) {
    let x = x0, k = 0;
    while (x < x1) { const o = liste[k % liste.length]; immeuble(c, r, Object.assign({ x, base }, o)); x += o.w; k++; }
  }
  // silhouettes lointaines (plus pâles, contour fin)
  function lointain(c, r, x0, x1, base, col, hMin, hMax) {
    for (let x = x0; x < x1;) {
      const w = 50 + r() * 70, h = hMin + r() * (hMax - hMin);
      c.beginPath(); c.rect(x, base - h, w, h + 200); c.fillStyle = vg(c, base - h, base, col, 0.12, -0.12); c.fill();
      c.lineWidth = 2; c.strokeStyle = 'rgba(11,14,23,0.3)'; c.stroke();
      c.fillStyle = 'rgba(11,14,23,0.12)'; for (let y = base - h + 12; y < base - 8; y += 18) for (let wx = x + 8; wx < x + w - 10; wx += 16) c.fillRect(wx, y, 7, 9);
      x += w + 2;
    }
  }

  // Plus de cartes en image : tout est dessiné en code (render.js et terrain.js demandent encore).
  G.peindreCarte = () => false;

  G.MAPS = [
    // ------------------------------------------------------------------
    {
      id: 'andalousia', nom: 'Andalousia', sous: 'Le café',
      ciel: ['#6e6258', '#2a2420'], nuages: false, bas: 'vide', vide: '#1a1512', debris: ['#2a2a32', '#d8c8ac'],
      blocs: [
        ...scene('carrelage', 170, 1430, 640, 40, 'beton', 110, 90),
        B('parement', 250, 500, 260, 140), B('marbre', 236, 484, 288, 18),
        B('cuir', 640, 548, 120, 92), B('cuir', 640, 520, 24, 30),
        B('marbre', 820, 562, 190, 16), B('metal', 905, 578, 20, 62),
        B('cuir', 1070, 548, 120, 92), B('cuir', 1166, 520, 24, 30),
        B('bois', 300, 330, 230, 20), B('bois', 1090, 345, 240, 20),
        B('metal', 720, 235, 160, 16)
      ],
      fond(c, r, bx) {
        // plafond blanc et ses spots
        c.fillStyle = vg(c, bx.Y0, 112, '#efe9df', 0.2, -0.12); c.fillRect(bx.X0, bx.Y0, bx.X1 - bx.X0, 112 - bx.Y0);
        for (let x = -340; x < 1960; x += 300) { c.save(); lueur(c, '#fff1b8', 28); plaque(c, x, 46, 120, 16, '#fffbe8', 3, 2); c.restore(); }
        // mur taupe à panneaux
        c.fillStyle = vg(c, 130, 900, '#8d7f72', 0.12, -0.4); c.fillRect(bx.X0, 130, bx.X1 - bx.X0, bx.Y1 - 130);
        c.fillStyle = 'rgba(11,14,23,0.14)'; for (let x = -380; x < 2000; x += 220) c.fillRect(x, 130, 3, 800);
        c.fillStyle = 'rgba(255,255,255,0.1)'; for (let x = -377; x < 2000; x += 220) c.fillRect(x, 130, 2, 800);
        plaque(c, bx.X0 - 10, 110, bx.X1 - bx.X0 + 20, 22, '#ddd5c8', 0, 2.5);
        // écrans de foot
        for (const [tx, ty, tw, th] of [[110, 164, 300, 156], [1096, 184, 272, 140]]) {
          c.beginPath(); c.moveTo(tx + tw / 2, 132); c.lineTo(tx + tw / 2, ty - 8); tige(c, '#3a3e4a', 5);
          tele(c, tx, ty, tw, th);
        }
        // horloge octogonale
        const hx = 600, hy = 244, hr = 56, oct = [];
        for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * TAU) / 8; oct.push([hx + Math.cos(a) * hr, hy + Math.sin(a) * hr]); }
        P(c, oct); sh(c, vg(c, hy - hr, hy + hr, '#f6f3ee', 0.3, -0.25), 3);
        CI(c, hx, hy, 40); sh(c, '#ffffff', 2);
        c.fillStyle = O; for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12; c.fillRect(hx + Math.cos(a) * 33 - 1.5, hy + Math.sin(a) * 33 - 1.5, 3, 3); }
        c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 16, hy - 14); c.moveTo(hx, hy); c.lineTo(hx - 4, hy - 28); tige(c, '#e0393e', 2.5);
        CI(c, hx, hy, 4); sh(c, '#e0393e', 1.5);
        // panneau sortie
        c.save(); lueur(c, '#7dffb0', 16); plaque(c, 860, 140, 84, 28, '#1f9e55', 4, 2.5); c.restore();
        texte(c, 'SORTIE', 902, 155, 13, '#ffffff');
        // lustre
        c.beginPath(); c.moveTo(1500, 132); c.lineTo(1500, 178); tige(c, '#c9a14a', 3);
        c.beginPath(); c.ellipse(1500, 190, 48, 14, 0, 0, TAU); sh(c, vg(c, 176, 204, '#d9b25a', 0.4, -0.45), 2.5);
        for (let k = -3; k <= 3; k++) {
          c.beginPath(); c.moveTo(1500 + k * 14, 198); c.lineTo(1500 + k * 16, 222); c.lineWidth = 2; c.strokeStyle = '#c9a14a'; c.stroke();
          c.save(); lueur(c, '#dff4ff', 12); CI(c, 1500 + k * 16, 227, 5); sh(c, '#eaf7ff', 1.5); c.restore();
        }
        // étagères à bouteilles derrière le comptoir
        for (const sy of [394, 444]) {
          for (let x = 212; x < 548; x += 17) bouteille(c, x, sy, 26 + r() * 12, pick(r, ['#2f9e44', '#e0393e', '#3f7fe8', '#ffd23f', '#f5f1e8', '#7d3fd0']));
          plaque(c, 200, sy, 360, 11, '#6a4a32', 2, 2.5);
        }
        // distributeurs de céréales
        for (const dx of [770, 802, 834]) {
          rr(c, dx - 13, 312, 26, 70, 6); sh(c, 'rgba(210,235,255,0.45)', 2.5);
          rr(c, dx - 10, 340, 20, 40, 4); sh(c, pick(r, ['#e8a33c', '#d66b2f', '#f2d06b']), 0);
          c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(dx - 8, 316, 4, 60);
          plaque(c, dx - 14, 380, 28, 38, '#3a3e4a', 3, 2.5);
          CI(c, dx, 398, 5); sh(c, '#e0393e', 1.5);
        }
        // vitrine d'oranges + presse-agrumes
        plaque(c, 1280, 372, 72, 56, '#d8dde6', 6, 2.5);
        CI(c, 1316, 362, 16); sh(c, rg(c, 1316, 362, 16, '#ff9a1f'), 2);
        rr(c, 1260, 428, 110, 120, 8); sh(c, 'rgba(200,230,255,0.4)', 2.5);
        for (let k = 0; k < 14; k++) { const ox = 1275 + (k % 5) * 20, oy = 535 - Math.floor(k / 5) * 18; CI(c, ox, oy, 9); sh(c, rg(c, ox, oy, 9, '#ff9a1f'), 1.5); }
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(1266, 436, 8, 104);
        // frigo à boissons (néon bleu), bananes dessus
        plaque(c, 1396, 276, 152, 364, '#2a3340', 8, 3);
        rr(c, 1408, 304, 128, 324, 4);
        const gf = c.createLinearGradient(1408, 304, 1536, 628); gf.addColorStop(0, '#2c5566'); gf.addColorStop(1, '#14232d'); sh(c, gf, 2);
        c.save(); lueur(c, '#7ae0ff', 22); rr(c, 1412, 290, 120, 6, 3); sh(c, '#aaf0ff', 0); c.restore();
        for (let sy = 360; sy < 628; sy += 66) {
          for (let cx = 1416; cx < 1528; cx += 14) { rr(c, cx, sy - 40, 11, 40, 3); sh(c, hg(c, cx, cx + 11, pick(r, ['#e0393e', '#3f7fe8', '#ffd23f', '#3fd07a', '#f5f1e8'])), 1.4); }
          plaque(c, 1410, sy, 124, 5, '#c9d3df', 1, 1.5);
        }
        c.fillStyle = 'rgba(255,255,255,0.14)'; P(c, [[1410, 600], [1500, 306], [1530, 306], [1430, 626]]); c.fill();
        for (const [bxp, a] of [[1420, -0.2], [1446, 0.1], [1470, -0.05]]) {
          c.save(); c.translate(bxp, 270); c.rotate(a);
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(18, 10, 36, -2); c.quadraticCurveTo(18, 2, 0, -8); c.closePath();
          sh(c, vg(c, -8, 8, '#ffd23f', 0.4, -0.35), 2); c.restore();
        }
        // cartons de chips
        for (const [kx, ky, kw, kh, col] of [[536, 598, 44, 40, '#e8453c'], [580, 604, 40, 34, '#ffd23f'], [548, 562, 40, 36, '#3f7fe8']]) {
          plaque(c, kx, ky, kw, kh, col, 3, 2.5); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(kx + 8, ky + kh * 0.4, kw - 16, 6);
        }
        // fenêtre lumineuse
        c.save(); lueur(c, '#ffffff', 40); plaque(c, 1640, 140, 320, 510, '#e9eef2', 6, 4); c.restore();
        rr(c, 1656, 156, 288, 478, 3);
        const gw = c.createLinearGradient(1656, 156, 1800, 634); gw.addColorStop(0, '#ffffff'); gw.addColorStop(1, '#cfe6f5'); sh(c, gw, 2);
        c.fillStyle = '#e9eef2'; c.fillRect(1797, 156, 6, 478); c.fillRect(1656, 392, 288, 6);
        brume(c, bx, 640, 'rgba(20,16,14,A)', 0.85);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'lehon', wrap: true, nom: 'Place Lehon', sous: 'La place',
      ciel: ['#9eaabb', '#e3e7ec'], nuages: '#f2f4f7', bas: 'vide', vide: '#2a2f3a', debris: ['#9a9ca3', '#4f9a3c'],
      blocs: [
        B('pave', 190, 600, 1220, 44), Poly('beton', [[190, 644], [1410, 644], [1310, 790], [290, 790]]),
        B('haie', 410, 548, 130, 52), B('haie', 1060, 548, 130, 52),
        B('metal', 640, 385, 320, 18),
        B('metal', 215, 425, 170, 16), B('metal', 1215, 425, 170, 16),
        B('pave', 720, 250, 160, 26)
      ],
      fond(c, r, bx) {
        lointain(c, r, bx.X0, bx.X1, 420, '#b4bccb', 60, 160);
        rangee(c, r, -340, 1990, 610, [
          { mur: '#efe6d3', toit: 'mansarde', w: 170, h: 250, etages: 4, balcons: true },
          { mur: '#d86f4f', toit: 'gradins', w: 150, h: 240, etages: 3, rayures: true, arc: true },
          { mur: '#b9573c', toit: 'tuile', w: 140, h: 250, etages: 4, brique: true, cheminee: true },
          { mur: '#a9acb3', toit: 'plat', w: 130, h: 320, etages: 5, allume: true },
          { mur: '#e3cfa6', toit: 'mansarde', w: 150, h: 260, etages: 4, balcons: true },
          { mur: '#f3ede2', toit: 'pignon', w: 130, h: 230, etages: 3 },
          { mur: '#c76b52', toit: 'gradins', w: 140, h: 260, etages: 4, brique: true }
        ]);
        // pergola
        for (const px of [212, 322, 432]) plaque(c, px - 5, 516, 10, 94, '#7a5232', 2, 2);
        for (let px = 214; px < 440; px += 22) plaque(c, px, 500, 8, 14, '#9a6a40', 1, 1.5);
        plaque(c, 202, 512, 248, 10, '#8a5c36', 2, 2.5);
        for (let i = 0; i < 18; i++) { const vx = 210 + r() * 230, vy = 512 + r() * 20; CI(c, vx, vy, 6 + r() * 4); sh(c, pick(r, ['#5fae45', '#4c963a', '#6fbf52']), 1.5); }
        for (const tx of [80, 600, 1010, 1520]) arbre(c, r, tx, 610, 0.9, '#7cbf5a', true);
        // panier de basket
        c.beginPath(); c.moveTo(1346, 610); c.lineTo(1346, 372); c.lineTo(1330, 372); tige(c, '#3a4150', 7);
        plaque(c, 1290, 330, 100, 64, '#f6f6f6', 4, 3);
        rr(c, 1322, 352, 36, 26, 1); c.lineWidth = 3; c.strokeStyle = '#e8453c'; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5;
        for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(1340 + k * 8, 400); c.lineTo(1340 + k * 5, 425); c.stroke(); }
        c.beginPath(); c.ellipse(1340, 398, 18, 5, 0, 0, TAU); tige(c, '#ff7a1f', 3.5);
        brume(c, bx, 660, 'rgba(42,47,58,A)', 0.9);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'gand', wrap: true, nom: 'Chaussée de Gand', sous: 'La rue commerçante',
      ciel: ['#3f8fd8', '#bfe0fa'], nuages: '#ffffff', bas: 'vide', vide: '#23262e', debris: ['#c28f55', '#e0393e'],
      blocs: [
        B('asphalte', 140, 640, 1320, 50), Poly('beton', [[140, 690], [1460, 690], [1370, 800], [230, 800]]),
        B('pave', 140, 608, 290, 32), B('pave', 1170, 608, 290, 32),
        B('carton', 500, 566, 80, 74), B('carton', 580, 596, 60, 44), B('carton', 520, 520, 56, 46),
        B('carton', 1000, 574, 74, 66),
        B('auvent', 205, 420, 250, 22), B('auvent', 1145, 400, 250, 22),
        B('enseigne', 690, 300, 220, 30, { txt: 'SOLDES' })
      ],
      fond(c, r, bx) {
        lointain(c, r, bx.X0, bx.X1, 300, '#9fc2e4', 40, 120);
        const shops = [['BAZAR', '#e0393e'], ['TISSUS', '#2f6fd6'], ['DÉPÔT', '#3a3e4a'], ['VALISES', '#1f8f55'], ['PAIN', '#c97a1f'], ['TÉLÉPHONE', '#7d3fd0']];
        const murs = ['#efe6d6', '#e2d3bc', '#c96a4a', '#d8cdb8', '#f4efe4', '#b85b3f'];
        let x = -330, k = 0;
        while (x < 1950) {
          const w = 136 + r() * 48, s = shops[k % shops.length], mur = murs[k % murs.length];
          immeuble(c, r, { x, base: 640, w, h: 300 + r() * 80, mur, toit: r() < 0.5 ? 'mansarde' : 'plat', etages: 4, brique: mur === '#c96a4a' || mur === '#b85b3f', balcons: r() < 0.5,
            boutique: { col: s[1], txt: s[0], store: r() < 0.4 ? '#f2efe6' : null, rideau: r() < 0.35 } });
          x += w; k++;
        }
        // porche en brique
        c.beginPath(); c.moveTo(922, 640); c.lineTo(922, 560); c.arc(960, 560, 38, Math.PI, 0); c.lineTo(998, 640); c.closePath();
        sh(c, vg(c, 520, 640, '#b5553a', 0.25, -0.35), 2.5);
        c.beginPath(); c.moveTo(934, 640); c.lineTo(934, 564); c.arc(960, 564, 26, Math.PI, 0); c.lineTo(986, 640); c.closePath();
        sh(c, vg(c, 538, 640, '#2a2420', 0.15, -0.3), 2.5);
        // enseigne verticale
        plaque(c, 210, 216, 60, 200, '#e0303a', 5, 3);
        'PROMO'.split('').forEach((ch, i) => texte(c, ch, 240, 240 + i * 38, 28, '#ffffff'));
        for (let x0 = -400; x0 < 2000; x0 += 320) guirlande(c, x0, x0 + 320, 196, 26, r);
        for (const lx of [424, 984, 1504]) lampadaire(c, lx, 640, 160);
        for (const [sx, s] of [[452, 1], [478, 0.8], [1530, 0.9], [1010, 0.85]]) sacPoubelle(c, sx, 642, s, pick(r, ['#2d313b', '#3b404d', '#4a5060']));
        brume(c, bx, 690, 'rgba(35,38,46,A)', 0.9);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'assilah', nom: 'Assilah', sous: 'Les remparts',
      ciel: ['#3fa2ec', '#cdeeff'], nuages: '#ffffff', bas: 'eau', eau: ['#1e9bb5', '#bff4ff'], debris: ['#f4f4ef', '#2f5fd0'],
      blocs: [
        B('muret', 0, 33, 44, 400), B('muret', 1555, 33, 45, 400),
        B('chaux', 5, 430, 370, 110, { porte: true }), B('muret', 5, 540, 370, 160), B('rempart', 5, 700, 370, 200),
        B('chaux', 1220, 430, 380, 110, { porte: true }), B('muret', 1220, 540, 380, 160), B('rempart', 1220, 700, 380, 200),
        B('bleu', 359, 593, 312, 22), B('muret', 359, 615, 312, 125), B('roche', 359, 740, 312, 160),
        B('bleu', 926, 593, 308, 22), B('muret', 926, 615, 308, 125), B('roche', 926, 740, 308, 160),
        Poly('chaux', [[639, 284], [957, 284], [957, 314], [933, 316], [905, 358], [690, 358], [662, 316], [639, 314]])
      ],
      fond(c, r, bx) {
        // soleil
        const sg = c.createRadialGradient(1240, 80, 10, 1240, 80, 300); sg.addColorStop(0, 'rgba(255,250,210,0.95)'); sg.addColorStop(1, 'rgba(255,250,210,0)');
        c.fillStyle = sg; c.fillRect(bx.X0, bx.Y0, bx.X1 - bx.X0, 700);
        CI(c, 1240, 80, 46); c.fillStyle = rg(c, 1240, 80, 46, '#ffe066'); c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(11,14,23,0.45)'; c.stroke();
        // la mer
        const mg = c.createLinearGradient(0, 424, 0, 900); mg.addColorStop(0, '#5fd0e6'); mg.addColorStop(1, '#14799f');
        c.fillStyle = mg; c.fillRect(bx.X0, 424, bx.X1 - bx.X0, bx.Y1 - 424);
        for (let i = 0; i < 46; i++) { rr(c, bx.X0 + r() * (bx.X1 - bx.X0), 440 + r() * 380, 18 + r() * 34, 4, 2); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill(); }
        // la médina blanche
        let x = bx.X0;
        while (x < bx.X1) {
          const w = 60 + r() * 70, h = 50 + r() * 80, base = 410, top = base - h;
          c.beginPath(); c.rect(x, top, w, h); sh(c, vg(c, top, base, '#f4f3ee', 0.4, -0.2), 2.5);
          c.fillStyle = 'rgba(11,14,23,0.12)'; c.fillRect(x + w - 8, top, 8, h);
          if (r() < 0.55) plaque(c, x - 3, top - 7, w + 6, 9, '#ffffff', 2, 2);
          rr(c, x + w * 0.22, base - 36, 18, 36, [9, 9, 0, 0]); sh(c, vg(c, base - 36, base, '#2f6fd6', 0.35, -0.4), 2);
          if (r() < 0.7) { rr(c, x + w * 0.62, top + 14, 13, 15, 2); sh(c, vg(c, top + 14, top + 29, '#2f6fd6', 0.35, -0.4), 2); }
          if (r() < 0.12) { CI(c, x + w / 2, top - 2, w * 0.3); c.save(); c.clip(); c.fillStyle = rg(c, x + w / 2, top - 6, w * 0.3, '#f7f6f1'); c.fillRect(x, top - w * 0.3, w, w * 0.3); c.restore(); c.beginPath(); c.arc(x + w / 2, top - 2, w * 0.3, Math.PI, 0); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke(); }
          x += w + 3;
        }
        // minaret
        plaque(c, 1480, 250, 34, 160, '#f4f3ee', 2, 2.5);
        plaque(c, 1474, 238, 46, 14, '#2f6fd6', 2, 2.5);
        plaque(c, 1486, 210, 22, 28, '#f4f3ee', 2, 2.5);
        for (const px of [500, 660, 1090]) palmier(c, px, 410, 120);
        // rempart au bord de l'eau, écume
        plaque(c, bx.X0 - 10, 408, bx.X1 - bx.X0 + 20, 17, '#b08d5a', 2, 2.5);
        c.beginPath(); for (let x2 = bx.X0; x2 < bx.X1; x2 += 18) { c.moveTo(x2, 430); c.quadraticCurveTo(x2 + 9, 424, x2 + 18, 430); }
        c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
        // rochers au milieu, à fleur d'eau
        for (const [rx, ry, s] of [[690, 836, 34], [742, 828, 46], [800, 840, 30], [846, 832, 40], [770, 846, 28]]) {
          P(c, [[rx - s, ry + 14], [rx - s * 0.6, ry - s * 0.5], [rx + s * 0.1, ry - s * 0.8], [rx + s * 0.8, ry - s * 0.3], [rx + s, ry + 14]]);
          sh(c, vg(c, ry - s * 0.8, ry + 14, '#9c866d', 0.35, -0.45), 2.5);
        }
        for (const [gx, gy, s] of [[300, 150, 1], [360, 120, 0.8], [980, 200, 0.9], [1700, 160, 1.1], [-150, 220, 0.9]]) mouette(c, gx, gy, s);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'kumanove', nom: 'Kumanove', sous: 'Le pont',
      ciel: ['#3b4f9a', '#f4a05a'], nuages: '#ffd6b0', bas: 'eau', eau: ['#3a7a8c', '#b9e8ef'], debris: ['#d0623a', '#dccaa6'],
      blocs: [
        Poly('pierre', (() => {
          const p = [[470, 560], [1130, 560], [1130, 900], [1060, 900]];
          for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI; p.push([800 + Math.cos(a) * 260, 900 - Math.sin(a) * 250]); }
          p.push([540, 900], [470, 900]);
          return p;
        })()),
        B('muret', 470, 536, 40, 24), B('muret', 1090, 536, 40, 24),
        B('herbe', 90, 600, 330, 70), Poly('pierre', [[90, 670], [420, 670], [380, 820], [130, 820]]),
        B('herbe', 1180, 600, 330, 70), Poly('pierre', [[1180, 670], [1510, 670], [1470, 820], [1220, 820]]),
        Poly('tuile', [[150, 390], [390, 390], [350, 350], [190, 350]]), B('brique', 170, 390, 200, 26),
        Poly('tuile', [[1210, 380], [1450, 380], [1410, 340], [1250, 340]]), B('brique', 1230, 380, 200, 26),
        B('bois', 720, 330, 160, 20)
      ],
      fond(c, r, bx) {
        const sg = c.createRadialGradient(800, 476, 20, 800, 476, 520); sg.addColorStop(0, 'rgba(255,220,150,0.85)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = sg; c.fillRect(bx.X0, bx.Y0, bx.X1 - bx.X0, bx.Y1 - bx.Y0);
        CI(c, 800, 420, 64); c.fillStyle = rg(c, 800, 420, 64, '#ffc861'); c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(11,14,23,0.35)'; c.stroke();
        montagnes(c, bx, 430, '#5e5a8c', 160, r, 90);
        montagnes(c, bx, 504, '#6f6f96', 110, r, 70);
        // colline verte et ses maisons aux toits rouges
        const col = (x) => 548 - 24 * Math.sin(x * 0.006) - 12 * Math.sin(x * 0.017 + 1);
        c.beginPath(); c.moveTo(bx.X0, bx.Y1); for (let x = bx.X0; x <= bx.X1; x += 20) c.lineTo(x, col(x)); c.lineTo(bx.X1, bx.Y1); c.closePath();
        sh(c, vg(c, 510, 640, '#5f9a4a', 0.25, -0.3), 2.5);
        const maisons = [];
        for (let i = 0; i < 48; i++) { const x = bx.X0 + 60 + r() * (bx.X1 - bx.X0 - 120); maisons.push({ x, y: col(x) + 14 + r() * 48, w: 30 + r() * 22, h: 22 + r() * 14 }); }
        maisons.sort((a, b) => a.y - b.y);
        for (const m of maisons) {
          c.beginPath(); c.rect(m.x, m.y - m.h, m.w, m.h); sh(c, vg(c, m.y - m.h, m.y, pick(r, ['#f0e6d6', '#e8dcc6', '#f6efe2']), 0.3, -0.2), 2);
          P(c, [[m.x - 5, m.y - m.h], [m.x + m.w / 2, m.y - m.h - 14], [m.x + m.w + 5, m.y - m.h]]); sh(c, vg(c, m.y - m.h - 14, m.y - m.h, '#d0603a', 0.3, -0.35), 2);
          rr(c, m.x + 6, m.y - m.h + 7, 6, 7, 1); sh(c, '#4f6d8c', 1); rr(c, m.x + m.w - 12, m.y - m.h + 7, 6, 7, 1); sh(c, '#4f6d8c', 1);
        }
        // église aux dômes rouges
        const ex = 1200, eb = 592;
        plaque(c, ex - 75, eb - 104, 150, 104, '#e3cfb2', 3, 2.5);
        c.fillStyle = 'rgba(176,90,60,0.45)'; for (let y = eb - 92; y < eb; y += 14) c.fillRect(ex - 74, y, 148, 4);
        for (const [dx, s] of [[0, 34], [-52, 18], [52, 18]]) {
          plaque(c, ex + dx - s * 0.7, eb - 104 - s * 0.9, s * 1.4, s * 0.9, '#e3cfb2', 2, 2.5);
          c.beginPath(); c.arc(ex + dx, eb - 104 - s * 0.9, s * 0.75, Math.PI, 0); c.closePath(); sh(c, rg(c, ex + dx, eb - 104 - s * 1.2, s * 0.8, '#d24a2f'), 2.5);
          c.beginPath(); c.moveTo(ex + dx, eb - 104 - s * 1.65); c.lineTo(ex + dx, eb - 104 - s * 1.65 - 14); c.moveTo(ex + dx - 5, eb - 104 - s * 1.65 - 9); c.lineTo(ex + dx + 5, eb - 104 - s * 1.65 - 9); tige(c, '#ffd23f', 2);
        }
        rr(c, ex - 10, eb - 38, 20, 38, [10, 10, 0, 0]); sh(c, '#5a3a2a', 2);
        for (const tx of [40, 330, 470, 1040, 1380, 1540]) peuplier(c, tx, 604, 150 + r() * 60, '#3f7a3c');
        // la rivière, reflets orange
        const rg2 = c.createLinearGradient(0, 600, 0, 900); rg2.addColorStop(0, '#4f93a6'); rg2.addColorStop(1, '#1d5466');
        c.fillStyle = rg2; c.fillRect(bx.X0, 600, bx.X1 - bx.X0, bx.Y1 - 600);
        c.fillStyle = O; c.fillRect(bx.X0, 598, bx.X1 - bx.X0, 3);
        for (let i = 0; i < 22; i++) { const w = 30 + r() * 90; rr(c, 800 - w / 2 + (r() - 0.5) * 260, 612 + i * 10, w, 4, 2); c.fillStyle = 'rgba(255,190,110,0.55)'; c.fill(); }
        for (let i = 0; i < 30; i++) { rr(c, bx.X0 + r() * (bx.X1 - bx.X0), 620 + r() * 200, 16 + r() * 30, 3, 2); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill(); }
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'alep', wrap: true, nom: 'Alep', sous: 'La citadelle',
      ciel: ['#3f8ee0', '#bfe0f5'], nuages: '#ffffff', bas: 'vide', vide: '#4a3c2c', debris: ['#e0cfac', '#a89573'],
      blocs: [
        B('gravats', 86, 687, 1432, 36), B('muret', 86, 723, 1432, 80), B('pierre', 86, 803, 1432, 97),
        Poly('muret', [[236, 440], [608, 440], [608, 470], [580, 482], [560, 507], [290, 507], [268, 482], [236, 470]]),
        Poly('muret', [[992, 440], [1363, 440], [1363, 470], [1335, 482], [1315, 507], [1045, 507], [1023, 482], [992, 470]]),
        Poly('muret', [[611, 241], [989, 241], [989, 272], [955, 284], [930, 305], [670, 305], [645, 284], [611, 272]])
      ],
      fond(c, r, bx) {
        const ville = (n, b0, b1, garde) => {
          const bat = [];
          for (let i = 0; i < n; i++) { const x = bx.X0 + r() * (bx.X1 - bx.X0); if (garde && !garde(x)) continue; bat.push({ x, w: 34 + r() * 56, h: 30 + r() * 70, base: b0 + r() * (b1 - b0) }); }
          bat.sort((a, b) => a.base - b.base);
          for (const m of bat) {
            c.beginPath(); c.rect(m.x, m.base - m.h, m.w, m.h + 60); sh(c, vg(c, m.base - m.h, m.base, pick(r, ['#e8dcc4', '#dccfb4', '#efe5d0', '#d2c3a4']), 0.3, -0.25), 2);
            c.fillStyle = 'rgba(70,55,40,0.55)'; for (let k = 0; k < 3; k++) c.fillRect(m.x + 6 + k * (m.w / 3), m.base - m.h + 10, 5, 7);
            if (r() < 0.15) { c.beginPath(); c.arc(m.x + m.w / 2, m.base - m.h, m.w * 0.3, Math.PI, 0); c.closePath(); sh(c, rg(c, m.x + m.w / 2, m.base - m.h - 6, m.w * 0.3, '#efe7d6'), 2); }
            else if (r() < 0.3) plaque(c, m.x + m.w * 0.6, m.base - m.h - 12, 14, 12, '#9aa3b4', 2, 1.5);
          }
        };
        ville(110, 560, 640);
        // minaret et dômes
        c.beginPath(); c.rect(1412, 330, 26, 300); c.fillStyle = hg(c, 1412, 1438, '#e3d5b8'); c.fill(); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
        plaque(c, 1402, 372, 46, 10, '#d6c5a2', 2, 2.5);
        plaque(c, 1416, 300, 18, 30, '#e3d5b8', 2, 2.5);
        P(c, [[1413, 300], [1425, 262], [1437, 300]]); sh(c, vg(c, 262, 300, '#4f8f6a', 0.35, -0.35), 2.5);
        for (const [dx, s] of [[1250, 36], [1330, 26], [140, 30]]) { c.beginPath(); c.arc(dx, 600, s, Math.PI, 0); c.closePath(); sh(c, rg(c, dx, 592, s, '#efe7d6'), 2.5); }
        // la colline de la citadelle
        const mont = [[300, 672], [490, 350], [1110, 350], [1300, 672]];
        P(c, mont); c.fillStyle = vg(c, 350, 672, '#c9ad7c', 0.25, -0.25); c.fill();
        c.save(); P(c, mont); c.clip();
        c.fillStyle = 'rgba(255,240,210,0.35)'; for (let y = 366; y < 672; y += 18) c.fillRect(300, y, 1000, 2);
        c.fillStyle = 'rgba(80,60,40,0.22)'; for (let y = 368; y < 672; y += 18) c.fillRect(300, y, 1000, 1.5);
        c.fillStyle = 'rgba(60,40,20,0.2)'; P(c, [[1050, 350], [1110, 350], [1300, 672], [1200, 672]]); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.15)'; P(c, [[490, 350], [540, 350], [400, 672], [300, 672]]); c.fill();
        c.restore();
        P(c, mont); c.lineWidth = 3; c.strokeStyle = O; c.stroke();
        // remparts crénelés et tours
        for (let x = 482; x < 1118; x += 28) plaque(c, x, 286, 16, 18, '#dcc9a4', 2, 2);
        plaque(c, 480, 300, 640, 52, '#dcc9a4', 2, 2.5);
        c.fillStyle = 'rgba(80,60,40,0.25)'; for (let y = 314; y < 350; y += 12) c.fillRect(482, y, 636, 1.5);
        for (const tx of [500, 766, 1032]) {
          for (let x = tx - 34; x < tx + 30; x += 17) plaque(c, x, 220, 11, 18, '#d2bd96', 2, 2);
          plaque(c, tx - 35, 234, 70, 118, '#d2bd96', 3, 2.5);
          rr(c, tx - 9, 262, 18, 30, [9, 9, 0, 0]); sh(c, '#3d3226', 2);
          c.fillStyle = 'rgba(60,40,20,0.18)'; c.fillRect(tx + 18, 236, 15, 114);
        }
        // tour de l'entrée et pont en pente
        P(c, [[236, 562], [470, 420], [490, 438], [256, 584]]); sh(c, vg(c, 420, 584, '#cdb48c', 0.3, -0.3), 2.5);
        for (let k = 0; k < 3; k++) { const ax = 290 + k * 62, ay = 548 - k * 38; rr(c, ax, ay, 26, 120, [13, 13, 0, 0]); sh(c, vg(c, ay, ay + 120, '#cdb48c', 0.2, -0.35), 2.5); rr(c, ax + 6, ay + 22, 14, 60, [7, 7, 0, 0]); sh(c, '#4a3a2a', 1.5); }
        plaque(c, 150, 468, 96, 214, '#d2bd96', 3, 2.5);
        for (let x = 150; x < 246; x += 19) plaque(c, x, 452, 12, 18, '#d2bd96', 2, 2);
        rr(c, 180, 590, 36, 92, [18, 18, 0, 0]); sh(c, '#3d3226', 2.5);
        ville(40, 640, 690, (x) => x < 250 || x > 1290);
        brume(c, bx, 520, 'rgba(240,226,200,A)', 0.4);
        brume(c, bx, 700, 'rgba(74,60,44,A)', 0.9);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'ruefin', nom: 'Rue Fin', sous: 'La ruelle pavée',
      ciel: ['#b9c6d2', '#eef1f4'], nuages: '#ffffff', bas: 'vide', vide: '#2b2f33', debris: ['#9a9ca3', '#b07a45'],
      blocs: [
        B('pave', 180, 620, 840, 40), Poly('beton', [[180, 660], [1020, 660], [960, 790], [240, 790]]),
        Poly('beton', [[1060, 520], [1440, 520], [1440, 800], [1110, 800]]),
        B('haie', 1090, 476, 170, 44),
        B('bois', 290, 410, 250, 20), B('bois', 690, 300, 210, 20),
        B('metal', 1250, 330, 160, 16)
      ],
      fond(c, r, bx) {
        // maisons grises à gauche
        let x = -340, k = 0;
        while (x < 560) {
          const w = 110 + r() * 30;
          immeuble(c, r, { x, base: 620, w, h: 330 + r() * 60, mur: ['#cfcfcf', '#bdbdbd', '#e4e1dc'][k % 3], toit: 'plat', etages: 4, cols: 2, vitre: '#7d8a96', boutique: k % 2 ? { col: '#a84b32', rideau: true } : null });
          x += w; k++;
        }
        // bâtiment moderne : bardage bois en haut, panneaux de couleur, rez-de-chaussée en béton
        for (let y = 172; y < 320; y += 12) piece(c, 560, y, 1450, 11, pick(r, ['#b08458', '#a57a4e', '#bb8f62']), 2, 1.4);
        c.beginPath(); c.rect(560, 170, 1450, 150); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
        const cols = ['#4f86c6', '#f0b63c', '#ef7b3c', '#e04a3c'];
        for (let i = 0; i < 10; i++) {
          const px = 560 + i * 150;
          plaque(c, px, 320, 150, 200, cols[i % cols.length], 0, 2.5, 0.25, -0.3);
          for (const [fx, fy] of [[20, 346], [84, 346], [20, 436], [84, 436]]) vitre(c, px + fx, fy, 46, 58, { cadre: '#5d636f', appui: false });
        }
        plaque(c, 560, 520, 1450, 100, '#c9c5bb', 0, 2.5, 0.2, -0.3);
        for (let px = 590; px < 2000; px += 150) { rr(c, px, 540, 90, 80, 2); sh(c, vg(c, 540, 620, '#3a3f4a', 0.2, -0.4), 2.5); }
        // jambes de force blanches
        for (let i = 0; i < 10; i++) { const px = 600 + i * 150; c.beginPath(); c.moveTo(px, 520); c.lineTo(px + 60, 176); tige(c, '#eef1f5', 4); }
        // lierre
        for (const ix of [610, 990, 1370]) for (let j = 0; j < 40; j++) {
          const lx = ix + Math.sin(j) * 14 + r() * 10, ly = 190 + j * 8, s = 6 + r() * 5, colL = r() < 0.5 ? '#4f8f3a' : '#6aab4a';
          CI(c, lx + 1.5, ly + 2, s); c.fillStyle = tone(colL, -0.45); c.fill(); CI(c, lx, ly, s); c.fillStyle = colL; c.fill();
        }
        for (let px = 200; px < 1000; px += 70) { rr(c, px, 580, 12, 40, [6, 6, 2, 2]); sh(c, vg(c, 580, 620, '#2e8a46', 0.35, -0.35), 2); }
        brume(c, bx, 680, 'rgba(43,47,51,A)', 0.9);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'heusden', wrap: true, nom: 'Heusden', sous: 'Le quartier',
      ciel: ['#8fa3b8', '#dfe5ea'], nuages: '#f4f6f8', bas: 'vide', vide: '#2f3a2c', debris: ['#e0d2b0', '#6cc24a'],
      blocs: [
        Poly('herbe', [[5, 713], [1594, 713], [1600, 760], [0, 760]]), B('pave', 0, 760, 1600, 50), B('beton', 0, 810, 1600, 90),
        Poly('tuile', [[110, 378], [634, 378], [634, 408], [600, 430], [560, 469], [180, 469], [140, 430], [110, 408]]),
        Poly('tuile', [[1050, 378], [1509, 378], [1509, 408], [1475, 430], [1440, 469], [1100, 469], [1070, 430], [1050, 408]]),
        Poly('haie', [[552, 184], [1086, 184], [1086, 215], [1050, 240], [1000, 272], [620, 272], [580, 240], [552, 215]])
      ],
      fond(c, r, bx) {
        // bois au loin
        c.beginPath(); c.moveTo(bx.X0, 700);
        for (let x = bx.X0; x <= bx.X1; x += 36) c.quadraticCurveTo(x + 18, 560 - r() * 50, x + 36, 610);
        c.lineTo(bx.X1, 700); c.closePath(); sh(c, vg(c, 520, 700, '#5b7d55', 0.2, -0.2), 2);
        // chevalement de la mine (la tour verte)
        const L = [[1372, 684], [1424, 196]], Rt = [[1518, 684], [1468, 196]];
        c.beginPath(); for (let k = 0; k < 8; k++) {
          const t0 = k / 8, t1 = (k + 1) / 8, lx = (t) => L[0][0] + (L[1][0] - L[0][0]) * t, rx = (t) => Rt[0][0] + (Rt[1][0] - Rt[0][0]) * t, y = (t) => 684 - 488 * t;
          c.moveTo(lx(t0), y(t0)); c.lineTo(rx(t1), y(t1)); c.moveTo(rx(t0), y(t0)); c.lineTo(lx(t1), y(t1)); c.moveTo(lx(t1), y(t1)); c.lineTo(rx(t1), y(t1));
        }
        tige(c, '#4c9a52', 3);
        c.beginPath(); c.moveTo(1300, 684); c.lineTo(1440, 250); tige(c, '#4c9a52', 6);
        c.beginPath(); c.moveTo(...L[0]); c.lineTo(...L[1]); c.moveTo(...Rt[0]); c.lineTo(...Rt[1]); tige(c, '#5cab62', 9);
        plaque(c, 1398, 150, 96, 52, '#6aa56d', 3, 2.5);
        for (const wx of [1408, 1436, 1464]) vitre(c, wx, 162, 18, 18, { appui: false, plein: true, cadre: '#3f6f42' });
        for (const [wx, wy] of [[1420, 132], [1474, 132]]) {
          CI(c, wx, wy, 26); c.lineWidth = 9; c.strokeStyle = O; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#5cab62'; c.stroke();
          c.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; c.moveTo(wx - Math.cos(a) * 24, wy - Math.sin(a) * 24); c.lineTo(wx + Math.cos(a) * 24, wy + Math.sin(a) * 24); } tige(c, '#5cab62', 2);
          CI(c, wx, wy, 6); sh(c, rg(c, wx, wy, 6, '#c9ced9'), 2);
        }
        // maisons blanches aux tuiles orange
        let x = -330;
        while (x < 1950) {
          const w = 240 + r() * 80;
          if (x + w < 1330 || x > 1560) immeuble(c, r, { x, base: 680, w, h: 150, mur: '#f3f1ea', toit: 'tuile', etages: 2, cols: 4, cheminee: true });
          x += w + 50;
        }
        for (const cx of [-160, 40, 470, 564, 870, 940, 1290, 1710]) peuplier(c, cx, 690, 330 + r() * 120, r() < 0.5 ? '#3f7a3c' : '#4c8a45');
        // haie et clôture noire
        c.beginPath(); for (let fx = bx.X0; fx < bx.X1; fx += 40) { c.moveTo(fx, 712); c.lineTo(fx, 660); } c.moveTo(bx.X0, 670); c.lineTo(bx.X1, 670); c.moveTo(bx.X0, 690); c.lineTo(bx.X1, 690);
        tige(c, '#2a2d36', 2.5);
        for (let hx = bx.X0; hx < bx.X1; hx += 14) { const s = 9 + r() * 4, col = pick(r, ['#4c963a', '#5fae45', '#3f8a33']); CI(c, hx + 1.5, 702, s); c.fillStyle = tone(col, -0.45); c.fill(); CI(c, hx, 699, s); c.fillStyle = col; c.fill(); }
        brume(c, bx, 740, 'rgba(47,58,44,A)', 0.9);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'asc', wrap: true, nom: "Rue d'Asc", sous: 'Les graffitis',
      ciel: ['#6ea8dc', '#e3eef7'], nuages: '#ffffff', bas: 'vide', vide: '#25282e', debris: ['#3fb7e8', '#9a9ba1'],
      blocs: [
        B('pave', 190, 630, 1220, 40), Poly('beton', [[190, 670], [1410, 670], [1320, 800], [280, 800]]),
        B('graffiti', 210, 470, 340, 160),
        Poly('sacs', [[600, 630], [620, 595], [660, 580], [705, 590], [735, 630]]),
        B('metal', 1195, 296, 30, 334), B('metal', 1140, 280, 150, 16),
        B('metal', 700, 360, 250, 16),
        B('carton', 930, 580, 70, 50)
      ],
      fond(c, r, bx) {
        tourVerre(c, 850, 600, 100, 430, '#6f9cc9');
        tourVerre(c, 962, 600, 84, 360, '#86aed6');
        tourVerre(c, 1058, 600, 74, 300, '#5d8cbd');
        // grue
        c.beginPath(); c.moveTo(1560, 640); c.lineTo(1560, 110); tige(c, '#f2b632', 10);
        c.beginPath(); for (let y = 130; y < 640; y += 26) { c.moveTo(1553, y); c.lineTo(1567, y + 13); } c.lineWidth = 2; c.strokeStyle = O; c.stroke();
        c.beginPath(); c.moveTo(1000, 112); c.lineTo(1680, 112); tige(c, '#f2b632', 8);
        c.beginPath(); for (let x2 = 1010; x2 < 1670; x2 += 24) { c.moveTo(x2, 106); c.lineTo(x2 + 12, 118); } c.lineWidth = 2; c.strokeStyle = O; c.stroke();
        plaque(c, 1640, 116, 46, 30, '#7a8294', 2, 2.5);
        plaque(c, 1536, 120, 48, 34, '#f2b632', 3, 2.5);
        vitre(c, 1544, 126, 30, 18, { appui: false, plein: true, cadre: '#3a3e4a' });
        // talus vert du chemin de fer
        P(c, [[676, 650], [760, 520], [bx.X1, 520], [bx.X1, 650]]); sh(c, vg(c, 520, 650, '#5c9a48', 0.3, -0.3), 2.5);
        plaque(c, 740, 502, bx.X1 - 740, 18, '#8d8a84', 2, 2.5);
        for (let sx = 750; sx < bx.X1; sx += 16) { c.fillStyle = '#5a4030'; c.fillRect(sx, 500, 9, 6); }
        c.beginPath(); c.moveTo(740, 496); c.lineTo(bx.X1, 496); tige(c, '#c9ced9', 2.5);
        // caténaires
        for (const px of [940, 1360, 1780]) {
          c.beginPath(); c.moveTo(px, 502); c.lineTo(px, 330); c.lineTo(px - 60, 352); tige(c, '#7b8494', 5);
          plaque(c, px - 8, 330, 16, 10, '#7b8494', 2, 2);
        }
        c.beginPath(); c.moveTo(700, 352); for (let x2 = 700; x2 <= bx.X1; x2 += 420) c.quadraticCurveTo(x2 + 210, 362, x2 + 420, 352);
        c.moveTo(700, 366); c.lineTo(bx.X1, 366); c.lineWidth = 2; c.strokeStyle = O; c.stroke();
        // façades blanches à gauche
        rangee(c, r, -340, 680, 630, [
          { mur: '#eeeae2', toit: 'plat', w: 140, h: 340, etages: 4, cols: 2, balcons: true },
          { mur: '#d6d8dc', toit: 'plat', w: 120, h: 380, etages: 5, cols: 2 },
          { mur: '#f4f1ea', toit: 'plat', w: 150, h: 320, etages: 4, cols: 3, balcons: true },
          { mur: '#e2ddd2', toit: 'plat', w: 130, h: 360, etages: 5, cols: 2, allume: true }
        ]);
        // palissade en bois taguée
        for (let px = 600; px < 840; px += 20) piece(c, px, 500, 19, 132, pick(r, ['#b98c5a', '#a97c4c', '#c49864']), 2, 1.5);
        c.beginPath(); c.rect(600, 500, 240, 132); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
        c.lineCap = 'round'; c.lineWidth = 5;
        for (let i = 0; i < 6; i++) { c.strokeStyle = pick(r, ['#e0393e', '#ff5a5a', '#3fb7e8']); const tx = 612 + r() * 200, ty = 590 + r() * 30; c.beginPath(); c.moveTo(tx, ty); c.bezierCurveTo(tx + 20, ty - 30, tx + 30, ty + 20, tx + 50, ty - 10); c.stroke(); }
        texte(c, 'ASC', 720, 545, 40, '#e0393e');
        brume(c, bx, 690, 'rgba(37,40,46,A)', 0.9);
      }
    },
    // ------------------------------------------------------------------
    {
      id: 'brabant', wrap: true, nom: 'Brabant', sous: "L'arche", // sans bord : ce qui sort d'un côté revient de l'autre
      ciel: ['#4a9ce6', '#d3e9fb'], nuages: '#ffffff', bas: 'vide', vide: '#24272e', debris: ['#9aa3b8', '#b5553a'],
      blocs: [
        B('asphalte', 150, 640, 1300, 50), Poly('beton', [[150, 690], [1450, 690], [1360, 800], [240, 800]]),
        B('pave', 150, 610, 300, 30), B('pave', 1150, 610, 300, 30),
        ...arc('metal', 800, 640, 250, 18, 14, Math.PI, TAU),
        B('metal', 190, 420, 170, 14), B('metal', 1240, 400, 170, 14),
        B('carton', 330, 556, 70, 54), B('brique', 1180, 520, 120, 90),
        B('metal', 740, 230, 120, 14)
      ],
      fond(c, r, bx) {
        lointain(c, r, 300, 1300, 470, '#a9c9e8', 40, 130);
        tourVerre(c, 700, 560, 70, 280, '#7ea7d4');
        tourVerre(c, 792, 560, 60, 240, '#93b8de');
        rangee(c, r, -340, 680, 640, [
          { mur: '#e3a184', toit: 'mansarde', w: 190, h: 360, etages: 4, balcons: true, boutique: { col: '#1d2a4d', txt: 'DÖNER', store: '#e0393e' } },
          { mur: '#f0e6d6', toit: 'mansarde', w: 150, h: 330, etages: 4, balcons: true, boutique: { col: '#e0393e', txt: 'SNACK' } },
          { mur: '#e8b094', toit: 'plat', w: 160, h: 350, etages: 4, balcons: true, boutique: { col: '#2f6fd6', txt: 'PHONE', rideau: true } }
        ]);
        rangee(c, r, 1110, 1990, 640, [
          { mur: '#c0553c', toit: 'mansarde', w: 180, h: 380, etages: 5, rayures: true, balcons: true, boutique: { col: '#2a2d38', txt: 'COIFFURE' } },
          { mur: '#b85b3f', toit: 'mansarde', w: 170, h: 360, etages: 5, rayures: true, balcons: true, boutique: { col: '#1f8f55', txt: 'ÉPICERIE', store: '#f2efe6' } }
        ]);
        // treillis de l'arche (derrière)
        c.beginPath();
        for (let k = 0; k < 14; k++) {
          const a = Math.PI + (k / 14) * Math.PI, b = Math.PI + ((k + 1) / 14) * Math.PI;
          c.moveTo(800 + Math.cos(a) * 234, 640 + Math.sin(a) * 234); c.lineTo(800 + Math.cos(b) * 172, 640 + Math.sin(b) * 172);
          c.moveTo(800 + Math.cos(b) * 234, 640 + Math.sin(b) * 234); c.lineTo(800 + Math.cos(a) * 172, 640 + Math.sin(a) * 172);
        }
        tige(c, '#cfd8e6', 2.5);
        c.beginPath(); c.arc(800, 640, 172, Math.PI, TAU); tige(c, '#cfd8e6', 4);
        for (const tx of [600, 1000]) arbre(c, r, tx, 640, 0.6, '#5aa845');
        brume(c, bx, 690, 'rgba(36,39,46,A)', 0.9);
      }
    }
  ];

  G.mapById = (id) => G.MAPS.find((m) => m.id === id);
})(window.G);
