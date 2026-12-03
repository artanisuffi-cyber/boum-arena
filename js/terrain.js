// Terrain en plateformes (style "jeu de combat") : chaque carte est faite de blocs.
// Un bloc "dur" ne casse jamais (bord sombre + boulons), un bloc "mou" se creuse avec les explosions.
// Le dessin suit le style des tanks : contour encre, dégradés lumière en haut / ombre en bas, biseau, rivets.
(function (G) {
  const O = '#0b0e17', INK = O, TAU = Math.PI * 2;
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  // ---------- outils de style (partagés avec js/maps.js) ----------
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
  function rg(c, x, y, r, col) { // sphère
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, tone(col, 0.6)); g.addColorStop(0.5, col); g.addColorStop(1, tone(col, -0.55));
    return g;
  }
  // une pièce (pavé, brique, planche, pierre…) : dégradé, liseré d'encre, reflet sur le dessus
  function piece(c, x, y, w, h, col, rad, lw) {
    if (w <= 1 || h <= 1) return;
    rad = Math.max(0, Math.min(rad, w / 2, h / 2));
    rr(c, x, y, w, h, rad);
    c.fillStyle = vg(c, y, y + h, col, 0.3, -0.38); c.fill();
    c.lineWidth = lw || 1.6; c.strokeStyle = 'rgba(11,14,23,0.6)'; c.stroke();
    const m = rad + 1.5, hh = Math.max(1.2, Math.min(3, h * 0.16));
    if (w - 2 * m > 2) { c.fillStyle = 'rgba(255,255,255,0.33)'; rr(c, x + m, y + 1.6, w - 2 * m, hh, hh / 2); c.fill(); }
  }
  function rivet(c, x, y, s) {
    c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = rg(c, x, y, s, '#c9ced9'); c.fill();
    c.lineWidth = 2; c.strokeStyle = O; c.stroke();
    c.beginPath(); c.arc(x + s * 0.25, y + s * 0.3, s * 0.32, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
  }
  G.ART = { O, tone, vg, hg, rg, piece, rivet, rr };

  // ---------- Les matières ----------
  // dur : indestructible · debris : couleur des morceaux qui volent · paint : la texture
  const MAT = {
    pave: { dur: false, debris: '#9a9ca3', paint(c, b, r) { // pavés
      c.fillStyle = '#353844'; c.fillRect(b.x, b.y, b.w, b.h);
      let row = 0;
      for (let y = b.y + 2; y < b.y + b.h; y += 15, row++)
        for (let x = b.x - 24 + (row % 2) * 12; x < b.x + b.w; x += 24)
          piece(c, x + 1.5, y, 21, 12.5, pick(r, ['#a9adb9', '#9a9fad', '#b6bac5', '#8f94a3']), 4);
    } },
    beton: { dur: true, debris: '#b9b6ae', paint(c, b, r) { // grands panneaux de béton
      c.fillStyle = '#56534b'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let x = b.x - r() * 60; x < b.x + b.w; x += 120) {
        piece(c, x + 2, b.y + 2, 116, b.h - 4, pick(r, ['#c3bfb5', '#bab6ab', '#c9c5bb']), 6, 2);
        if (b.h > 40) for (const k of [0.32, 0.72]) for (const dx of [22, 94]) { // trous de banche
          c.beginPath(); c.arc(x + dx, b.y + b.h * k, 3.2, 0, TAU); c.fillStyle = 'rgba(40,38,34,0.55)'; c.fill();
        }
      }
      c.fillStyle = 'rgba(0,0,0,0.12)';
      for (let i = 0; i < b.w * b.h / 700; i++) c.fillRect(b.x + r() * b.w, b.y + r() * b.h, 2, 2);
    } },
    metal: { dur: true, debris: '#9aa3b8', paint(c, b) { // plaques d'acier
      c.fillStyle = '#353a48'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let x = b.x; x < b.x + b.w; x += 90) piece(c, x + 2, b.y + 2, 86, b.h - 4, '#8f98ac', 4, 2);
    } },
    carrelage: { dur: true, debris: '#cfc6b8', paint(c, b, r) {
      c.fillStyle = '#9b9183'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let y = b.y; y < b.y + b.h; y += 46) for (let x = b.x; x < b.x + b.w; x += 46) {
        piece(c, x + 2, y + 2, 42, 42, pick(r, ['#ece4d8', '#ddd3c5', '#e6ddd0']), 4);
        if (r() < 0.4) { c.strokeStyle = 'rgba(110,100,90,0.45)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + 8, y + 10 + r() * 20); c.quadraticCurveTo(x + 22, y + r() * 40, x + 40, y + 20 + r() * 20); c.stroke(); }
      }
    } },
    bois: { dur: false, debris: '#b07a45', paint(c, b, r) { // planches
      c.fillStyle = '#5a3418'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let y = b.y; y < b.y + b.h; y += 13) {
        let x = b.x - r() * 80;
        while (x < b.x + b.w) {
          const w = 60 + r() * 90;
          piece(c, x + 1, y + 1, w - 2, 11.5, pick(r, ['#c4884d', '#b57a42', '#cf955a']), 3);
          c.fillStyle = 'rgba(90,45,15,0.35)'; c.fillRect(x + 10, y + 6.5, w - 24, 1.3); // veine
          c.fillStyle = O; c.fillRect(x + 4, y + 5.5, 2, 2); c.fillRect(x + w - 7, y + 5.5, 2, 2); // clous
          x += w;
        }
      }
    } },
    cuir: { dur: false, debris: '#2a2a32', paint(c, b) { // banquette capitonnée
      c.fillStyle = vg(c, b.y, b.y + b.h, '#34343f', 0.2, -0.45); c.fillRect(b.x, b.y, b.w, b.h);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5;
      for (let y = b.y + 18; y < b.y + b.h - 6; y += 26) for (let x = b.x + 14; x < b.x + b.w - 6; x += 26) {
        c.beginPath(); c.moveTo(x - 13, y - 13); c.lineTo(x + 13, y + 13); c.moveTo(x + 13, y - 13); c.lineTo(x - 13, y + 13); c.stroke();
        c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fillStyle = '#15151b'; c.fill();
        c.beginPath(); c.arc(x - 1, y - 1.2, 1.3, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
      }
      piece(c, b.x - 4, b.y, b.w + 8, 12, '#45454f', 6);
    } },
    marbre: { dur: true, debris: '#f2f2f2', paint(c, b, r) {
      c.fillStyle = vg(c, b.y, b.y + b.h, '#eeede8', 0.4, -0.22); c.fillRect(b.x, b.y, b.w, b.h);
      c.strokeStyle = 'rgba(120,120,135,0.45)'; c.lineWidth = 1.5;
      for (let i = 0; i < b.w / 40; i++) { const x = b.x + r() * b.w; c.beginPath(); c.moveTo(x, b.y); c.bezierCurveTo(x + 20, b.y + b.h * 0.3, x - 10, b.y + b.h * 0.6, x + 15, b.y + b.h); c.stroke(); }
      for (let x = b.x + 100; x < b.x + b.w; x += 100) { c.fillStyle = 'rgba(11,14,23,0.35)'; c.fillRect(x, b.y, 2, b.h); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(x + 2, b.y, 2, b.h); }
    } },
    parement: { dur: false, debris: '#d8c8ac', paint(c, b, r) { // parement en pierre (comptoir)
      c.fillStyle = '#6e5e48'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let y = b.y; y < b.y + b.h; y += 11) {
        let x = b.x - r() * 30;
        while (x < b.x + b.w) { const w = 18 + r() * 34; piece(c, x + 1, y + 1, w - 2, 9.5, pick(r, ['#e2d5bd', '#d4c4a6', '#ecdfc8', '#c9b796']), 2.5, 1.2); x += w; }
      }
    } },
    haie: { dur: false, debris: '#4f9a3c', paint(c, b, r) { // feuillage en touffes
      c.fillStyle = '#244f22'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < b.w * b.h / 110; i++) {
        const x = b.x + r() * b.w, y = b.y + r() * b.h, s = 6 + r() * 7, col = pick(r, ['#5fae45', '#4c963a', '#6fbf52', '#3f8a33']);
        c.beginPath(); c.arc(x + 1.5, y + 2.5, s, 0, TAU); c.fillStyle = tone(col, -0.45); c.fill();
        c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = col; c.fill();
        c.beginPath(); c.arc(x - s * 0.3, y - s * 0.35, s * 0.4, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fill();
      }
    } },
    asphalte: { dur: true, debris: '#55585f', paint(c, b, r) {
      c.fillStyle = vg(c, b.y, b.y + b.h, '#4a4e59', 0.12, -0.4); c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 0; i < b.w * b.h / 300; i++) c.fillRect(b.x + r() * b.w, b.y + r() * b.h, 2, 2);
      piece(c, b.x - 4, b.y + 3, b.w + 8, 9, '#d6ad2c', 3, 2); // bord de trottoir jaune
      for (let x = b.x + 30; x < b.x + b.w - 40; x += 110) piece(c, x, b.y + b.h * 0.5, 55, 7, '#f2f2f2', 3, 1.4);
    } },
    carton: { dur: false, debris: '#c7965a', paint(c, b) {
      c.fillStyle = vg(c, b.y, b.y + b.h, '#c8945a', 0.25, -0.35); c.fillRect(b.x, b.y, b.w, b.h);
      piece(c, b.x, b.y, b.w, 9, '#dcab6e', 2);
      c.fillStyle = 'rgba(240,230,190,0.8)'; c.fillRect(b.x + b.w / 2 - 6, b.y, 12, b.h * 0.5);
      c.strokeStyle = 'rgba(90,55,20,0.55)'; c.lineWidth = 2; c.strokeRect(b.x + 6, b.y + 14, b.w - 12, b.h - 20);
    } },
    auvent: { dur: false, debris: '#e8453c', paint(c, b) { // store rayé
      for (let x = b.x, k = 0; x < b.x + b.w; x += 22, k++) { c.fillStyle = vg(c, b.y, b.y + b.h, k % 2 ? '#f5f1e8' : '#e0393e', 0.3, -0.35); c.fillRect(x, b.y, 22, b.h); }
      c.fillStyle = 'rgba(11,14,23,0.3)'; for (let x = b.x + 22; x < b.x + b.w; x += 22) c.fillRect(x - 1, b.y, 1.5, b.h);
    } },
    enseigne: { dur: true, debris: '#e0393e', paint(c, b) {
      c.fillStyle = vg(c, b.y, b.y + b.h, '#e0303a', 0.35, -0.4); c.fillRect(b.x, b.y, b.w, b.h);
      c.font = `${Math.round(b.h * 0.62)}px Bungee, "Arial Black", sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 5; c.strokeStyle = O; c.strokeText(b.txt || 'SOLDES', b.x + b.w / 2, b.y + b.h / 2 + 2);
      c.fillStyle = '#ffd23f'; c.fillText(b.txt || 'SOLDES', b.x + b.w / 2, b.y + b.h / 2 + 2);
    } },
    rempart: { dur: true, debris: '#b39a6c', paint(c, b, r) {
      c.fillStyle = '#4e3d27'; c.fillRect(b.x, b.y, b.w, b.h);
      let row = 0;
      for (let y = b.y; y < b.y + b.h; y += 34, row++)
        for (let x = b.x - (row % 2) * 30; x < b.x + b.w; x += 60)
          piece(c, x + 2, y + 2, 56, 30, pick(r, ['#b0955f', '#a2875a', '#bba06e', '#977c4e']), 6, 1.8);
      const g = c.createLinearGradient(0, b.y + b.h - 80, 0, b.y + b.h); // algues en bas
      g.addColorStop(0, 'rgba(40,90,50,0)'); g.addColorStop(1, 'rgba(40,90,50,0.55)');
      c.fillStyle = g; c.fillRect(b.x, b.y + b.h - 80, b.w, 80);
    } },
    roche: { dur: true, debris: '#8a7560', paint(c, b, r) {
      c.fillStyle = '#463729'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < b.w * b.h / 1100; i++) {
        const x = b.x + r() * b.w, y = b.y + r() * b.h, s = 14 + r() * 26, col = pick(r, ['#8a7560', '#9c866d', '#7a6550', '#a8927a']);
        c.beginPath(); c.moveTo(x - s, y); c.lineTo(x - s * 0.3, y - s * 0.8); c.lineTo(x + s * 0.7, y - s * 0.5); c.lineTo(x + s, y + s * 0.3); c.lineTo(x, y + s * 0.7); c.closePath();
        c.fillStyle = vg(c, y - s * 0.8, y + s * 0.7, col, 0.3, -0.4); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(11,14,23,0.65)'; c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.moveTo(x - s * 0.8, y - 2); c.lineTo(x - s * 0.3, y - s * 0.7); c.lineTo(x + s * 0.3, y - s * 0.5); c.closePath(); c.fill();
      }
    } },
    chaux: { dur: false, debris: '#f4f4ef', paint(c, b, r) { // mur blanc à la chaux, soubassement bleu
      c.fillStyle = vg(c, b.y, b.y + b.h, '#f1f0ea', 0.5, -0.14); c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = 'rgba(150,165,190,0.2)';
      for (let i = 0; i < b.w * b.h / 600; i++) { c.beginPath(); c.ellipse(b.x + r() * b.w, b.y + r() * b.h, 4 + r() * 9, 2 + r() * 3, 0, 0, TAU); c.fill(); }
      if (b.h > 60) { const h = Math.min(60, b.h * 0.3); piece(c, b.x - 4, b.y + b.h - h, b.w + 8, h + 6, '#2f6fd6', 0, 2.5); }
      if (b.porte) { // porte bleue en arc
        const dh = Math.min(110, b.h * 0.78), dw = 46, dx = b.x + b.w / 2 - dw / 2, dy = b.y + b.h - dh;
        rr(c, dx - 6, dy - 6, dw + 12, dh + 10, [29, 29, 0, 0]); c.fillStyle = vg(c, dy - 6, dy + dh, '#dcd6c6', 0.3, -0.3); c.fill(); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
        rr(c, dx, dy, dw, dh + 4, [23, 23, 0, 0]); c.fillStyle = vg(c, dy, dy + dh, '#1f56b8', 0.35, -0.45); c.fill(); c.stroke();
        c.fillStyle = 'rgba(11,14,23,0.35)'; for (let x = dx + 11; x < dx + dw - 4; x += 12) c.fillRect(x, dy + 8, 1.6, dh);
        for (let y = dy + 22; y < dy + dh - 6; y += 20) for (const x of [dx + 8, dx + dw - 8]) { c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fillStyle = '#e8c45a'; c.fill(); }
        c.beginPath(); c.arc(dx + dw - 13, dy + dh * 0.55, 4, 0, TAU); c.lineWidth = 2; c.strokeStyle = '#e8c45a'; c.stroke();
      }
    } },
    bleu: { dur: false, debris: '#2f6fd6', paint(c, b) { // garde-corps bleu
      c.fillStyle = '#163677'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let x = b.x + 3; x < b.x + b.w; x += 16) piece(c, x, b.y + 3, 10, b.h - 6, '#3a7fe6', 3, 1.4);
    } },
    pierre: { dur: true, debris: '#d9c7a3', paint(c, b, r) { // grosses pierres claires (citadelle, pont)
      c.fillStyle = '#6f5f45'; c.fillRect(b.x, b.y, b.w, b.h);
      let row = 0;
      for (let y = b.y; y < b.y + b.h; y += 30, row++)
        for (let x = b.x - (row % 2) * 34; x < b.x + b.w; x += 68)
          piece(c, x + 2, y + 2, 64, 26, pick(r, ['#dccaa6', '#d1bd96', '#e5d5b4', '#c9b48c']), 5, 1.8);
    } },
    muret: { dur: false, debris: '#e0cfac', paint(c, b, r) { // pierres abîmées, cassables
      c.fillStyle = '#6e5b40'; c.fillRect(b.x, b.y, b.w, b.h);
      let row = 0;
      for (let y = b.y; y < b.y + b.h; y += 20, row++)
        for (let x = b.x - (row % 2) * 20; x < b.x + b.w; x += 40) {
          if (r() < 0.1) continue;
          piece(c, x + 2, y + 2, 36, 16.5, pick(r, ['#e8d9b8', '#dccaa6', '#efe2c4', '#d3bf98']), 4);
        }
      c.strokeStyle = 'rgba(11,14,23,0.6)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < b.w / 70; i++) { const x = b.x + r() * b.w, y = b.y + r() * Math.max(1, b.h - 30); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 14); c.lineTo(x - 4, y + 26); c.stroke(); }
    } },
    gravats: { dur: false, debris: '#cdbb98', paint(c, b, r) {
      c.fillStyle = '#6a5a42'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < b.w * b.h / 150; i++) {
        const x = b.x + r() * b.w, y = b.y + r() * b.h, s = 4 + r() * 11;
        c.save(); c.translate(x, y); c.rotate(r() * 3);
        piece(c, -s, -s * 0.6, s * 2, s * 1.2, pick(r, ['#e3d4b4', '#cdbb98', '#bba680', '#f0e5cc', '#9c8866']), 2, 1.3);
        c.restore();
      }
    } },
    herbe: { dur: false, debris: '#7a5232', paint(c, b, r) {
      c.fillStyle = vg(c, b.y, b.y + b.h, '#7d5030', 0.1, -0.45); c.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < b.w * b.h / 450; i++) { // cailloux
        const x = b.x + r() * b.w, y = b.y + 26 + r() * Math.max(1, b.h - 26), s = 2 + r() * 4;
        c.beginPath(); c.ellipse(x, y, s * 1.3, s, 0, 0, TAU); c.fillStyle = '#a07a58'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(11,14,23,0.5)'; c.stroke();
      }
      c.beginPath(); c.moveTo(b.x, b.y);
      c.lineTo(b.x + b.w, b.y); c.lineTo(b.x + b.w, b.y + 18);
      for (let x = b.x + b.w; x > b.x; x -= 12) { c.lineTo(x - 4, b.y + 26 + r() * 6); c.lineTo(x - 12, b.y + 18); }
      c.closePath();
      c.fillStyle = vg(c, b.y, b.y + 30, '#62b83f', 0.4, -0.35); c.fill(); c.lineWidth = 2.5; c.strokeStyle = O; c.stroke();
    } },
    tuile: { dur: false, debris: '#d0623a', paint(c, b, r) { // tuiles rouges
      c.fillStyle = '#5e2412'; c.fillRect(b.x, b.y, b.w, b.h);
      let row = 0;
      for (let y = b.y; y < b.y + b.h; y += 12, row++)
        for (let x = b.x - (row % 2) * 9; x < b.x + b.w; x += 18) {
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y); c.lineTo(x + 18, y + 8); c.quadraticCurveTo(x + 9, y + 14, x, y + 8); c.closePath();
          c.fillStyle = vg(c, y, y + 13, pick(r, ['#d0623a', '#c4552f', '#db7046']), 0.3, -0.35); c.fill();
          c.lineWidth = 1.3; c.strokeStyle = 'rgba(11,14,23,0.55)'; c.stroke();
        }
    } },
    graffiti: { dur: false, debris: '#8e8f95', paint(c, b, r) {
      c.fillStyle = '#5c5d63'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let x = b.x; x < b.x + b.w; x += 100) piece(c, x + 2, b.y + 2, 96, b.h - 4, '#9a9ba1', 4, 1.8);
      const cols = ['#3fb7e8', '#2a4fd0', '#e8453c', '#ffd23f', '#7d3fd0', '#3fd07a', '#ff7ac8'];
      for (let i = 0; i < b.w / 30; i++) {
        c.fillStyle = pick(r, cols); c.strokeStyle = O; c.lineWidth = 3;
        const x = b.x + r() * b.w, y = b.y + 20 + r() * (b.h - 40), s = 14 + r() * 26;
        c.beginPath(); c.ellipse(x, y, s * 1.3, s, r() * 2, 0, TAU); c.fill(); c.stroke();
      }
      c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < b.w / 60; i++) {
        c.strokeStyle = pick(r, cols); const x = b.x + r() * b.w, y = b.y + 20 + r() * (b.h - 40);
        c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 30, y - 30, x + 40, y + 30, x + 70, y - 5); c.stroke();
      }
    } },
    sacs: { dur: false, debris: '#e6e8ee', paint(c, b, r) { // sacs poubelle
      c.fillStyle = '#4a4f5c'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < b.w * b.h / 450; i++) {
        const x = b.x + r() * b.w, y = b.y + r() * b.h, rx = 14 + r() * 14, ry = 10 + r() * 10;
        c.beginPath(); c.ellipse(x, y, rx, ry, r() * 3, 0, TAU);
        c.fillStyle = rg(c, x, y, Math.max(rx, ry), pick(r, ['#2d313b', '#3b404d', '#c7ccd6', '#5a6070'])); c.fill(); c.lineWidth = 2; c.strokeStyle = O; c.stroke();
      }
    } },
    tour: { dur: true, debris: '#5f9e5a', paint(c, b) { // tour verte (Heusden)
      c.fillStyle = '#2c5a29'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let x = b.x + 2; x < b.x + b.w; x += 16) { c.fillStyle = hg(c, x, x + 13, '#5c9a57'); c.fillRect(x, b.y, 13, b.h); }
    } },
    brique: { dur: false, debris: '#b5553a', paint(c, b, r) {
      c.fillStyle = '#d9ccb6'; c.fillRect(b.x, b.y, b.w, b.h);
      let row = 0;
      for (let y = b.y; y < b.y + b.h; y += 12, row++) {
        const band = row % 7 === 6;
        for (let x = b.x - (row % 2) * 13; x < b.x + b.w; x += 26)
          piece(c, x + 1, y + 1, 24, 10.5, band ? '#f1ead9' : pick(r, ['#b5553a', '#a84b32', '#c06244']), 2, 1.2);
      }
    } },
    // ajoutés pendant la partie par les événements (js/events.js)
    voiture: { dur: true, boulons: false, debris: '#2f9fa6', paint(c, b) { // la voiture garée de la Rue Fin
      c.fillStyle = '#9aa0ab'; c.fillRect(b.x, b.y, b.w, b.h);
      if (G.dessinVoiture) G.dessinVoiture(c, b.x, b.y + b.h - 12, b.w, 0);
    } },
    image: { dur: false, image: true, debris: '#d9b77a', paint() {} }, // ancien découpage d'image (plus utilisé par les cartes)
    conteneur: { dur: true, debris: '#c8473a', paint(c, b) { // conteneur lâché par la grue (Rue d'Asc)
      c.fillStyle = '#7a2219'; c.fillRect(b.x, b.y, b.w, b.h);
      for (let x = b.x + 4; x < b.x + b.w - 4; x += 14) { c.fillStyle = hg(c, x, x + 11, '#c8473a'); c.fillRect(x, b.y + 6, 11, b.h - 12); }
      piece(c, b.x, b.y, b.w, 8, '#d65a4c', 2); piece(c, b.x, b.y + b.h - 8, b.w, 8, '#a53a2f', 2);
    } }
  };
  G.MAT = MAT;

  function shapePath(c, b) {
    c.beginPath();
    if (b.pts) { b.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
    else c.rect(b.x, b.y, b.w, b.h);
  }
  function box(b) {
    if (!b.pts) return b;
    const xs = b.pts.map((p) => p[0]), ys = b.pts.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return Object.assign({}, b, { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y });
  }

  const MOUSSE = new Set(['pierre', 'roche', 'rempart', 'muret', 'gravats', 'pave', 'brique', 'beton']);
  // Dessine les blocs d'une carte (sert aussi aux vignettes du menu)
  function paintBlocks(c, map, which) {
    const r = G.rng(map.id.length * 977 + 13);
    c.lineJoin = 'round';
    for (const raw of map.blocs) {
      const m = MAT[raw.m];
      if (which === 'dur' && !m.dur) continue;
      if (which === 'mou' && m.dur) continue;
      const b = box(raw);
      if (m.image) { // morceau de l'image de la carte : pas de contour, il se casse comme le reste
        c.save(); shapePath(c, raw); c.clip(); G.peindreCarte(c, map); c.restore();
        continue;
      }
      c.save(); shapePath(c, raw); c.clip();
      m.paint(c, b, r);
      c.lineJoin = 'round'; c.lineCap = 'butt';
      // volume comme sur les tanks : lumière en haut, ombre en bas
      const g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(6,8,18,0.32)');
      c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h);
      if (m.dur) { // bord sombre : on voit que c'est solide
        shapePath(c, raw); c.lineWidth = 16; c.strokeStyle = 'rgba(10,12,25,0.34)'; c.stroke();
      }
      // biseau : arête claire en haut à gauche, sombre en bas à droite
      c.lineWidth = 6;
      c.translate(2, 3); shapePath(c, raw); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.stroke();
      c.translate(-4, -6); shapePath(c, raw); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.stroke();
      c.restore();
      shapePath(c, raw); c.lineWidth = 5; c.strokeStyle = O; c.stroke();
      if (MOUSSE.has(raw.m) && !raw.pts && b.w >= 30) { // mousse qui déborde du dessus (décor seulement)
        const x0 = b.x - 4, x1 = b.x + b.w + 4, y0 = b.y, bas = Math.min(10, b.h * 0.45);
        c.beginPath(); c.moveTo(x0, y0 + 2);
        for (let x = x0; x < x1; x += 8) c.quadraticCurveTo(x + 4, y0 - 4 - r() * 3, x + 8, y0 - 1);
        for (let x = x1; x > x0; x -= 11) { const d = r() < 0.25 ? bas + 3 + r() * 6 : bas * (0.5 + r() * 0.5); c.quadraticCurveTo(x - 5, y0 + d + 3, x - 11, y0 + bas * 0.4); }
        c.closePath();
        const gm = c.createLinearGradient(0, y0 - 6, 0, y0 + bas + 8); gm.addColorStop(0, '#9be35a'); gm.addColorStop(0.45, '#4fae3a'); gm.addColorStop(1, '#2f7a2c');
        c.fillStyle = gm; c.fill(); c.lineWidth = 3; c.strokeStyle = O; c.stroke();
      }
      if (m.dur && m.boulons !== false && b.w >= 40 && b.h >= 14) { // rangée de boulons sur le dessus
        const s = b.h < 26 ? 3.6 : 5, ins = Math.min(12, b.h / 2), n = Math.max(2, Math.round((b.w - 2 * ins) / 90) + 1);
        let forme = null;
        if (raw.pts) { forme = new Path2D(); raw.pts.forEach(([x, y], i) => (i ? forme.lineTo(x, y) : forme.moveTo(x, y))); forme.closePath(); }
        for (let i = 0; i < n; i++) {
          const x = b.x + ins + (b.w - 2 * ins) * i / (n - 1), y = b.y + ins;
          if (forme && !c.isPointInPath(forme, x, y)) continue;
          rivet(c, x, y, s);
        }
      }
    }
  }
  G.paintBlocks = paintBlocks;

  class Terrain {
    constructor(map) {
      this.map = map;
      this.solid = new Uint8Array(G.W * G.H); // 0 vide · 1 cassable · 2 indestructible
      const mk = () => { const c = document.createElement('canvas'); c.width = G.W; c.height = G.H; return c; };
      this.mou = mk(); this.dur = mk();
      this.buildMask();
      paintBlocks(this.mou.getContext('2d'), map, 'mou');
      paintBlocks(this.dur.getContext('2d'), map, 'dur');
    }

    buildMask() {
      const c = document.createElement('canvas'); c.width = G.W; c.height = G.H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      for (const [val, dur] of [[1, false], [2, true]]) {
        ctx.clearRect(0, 0, G.W, G.H);
        ctx.fillStyle = '#fff';
        for (const b of this.map.blocs) if (MAT[b.m].dur === dur) { shapePath(ctx, b); ctx.fill(); }
        const d = ctx.getImageData(0, 0, G.W, G.H).data;
        for (let i = 0, n = G.W * G.H; i < n; i++) if (d[i * 4 + 3] > 127) this.solid[i] = val;
      }
    }

    draw(ctx) { ctx.drawImage(this.mou, 0, 0); ctx.drawImage(this.dur, 0, 0); }

    // Ajoute un bloc en pleine partie (voiture garée, conteneur, cartons…)
    addBlock(raw) {
      const m = MAT[raw.m], val = m.dur ? 2 : 1, b = box(raw);
      const x0 = Math.max(0, Math.floor(b.x)), y0 = Math.max(0, Math.floor(b.y));
      const x1 = Math.min(G.W, Math.ceil(b.x + b.w)), y1 = Math.min(G.H, Math.ceil(b.y + b.h));
      if (x1 <= x0 || y1 <= y0) return;
      const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.translate(-x0, -y0); ctx.fillStyle = '#fff'; shapePath(ctx, raw); ctx.fill();
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        if (d[((y - y0) * c.width + (x - x0)) * 4 + 3] > 127) {
          const k = y * G.W + x;
          if (val === 2 || this.solid[k] === 0) this.solid[k] = val;
        }
      }
      paintBlocks((m.dur ? this.dur : this.mou).getContext('2d'), { id: 'ajout' + raw.m, blocs: [raw] }, m.dur ? 'dur' : 'mou');
    }

    isSolid(x, y) {
      if (x < 0 || y < 0 || x >= G.W || y >= G.H) return false;
      return this.solid[(y | 0) * G.W + (x | 0)] !== 0;
    }

    // Creuse un cratère : seuls les blocs "mous" disparaissent
    carve(cx, cy, r) {
      const W = G.W, H = G.H, r2 = r * r;
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
      let any = false;
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx, k = y * W + x;
          if (dx * dx + dy * dy <= r2 && this.solid[k] === 1) { this.solid[k] = 0; any = true; }
        }
      }
      if (!any) return false;
      const c = this.mou.getContext('2d');
      c.save();
      c.globalCompositeOperation = 'source-atop';
      c.strokeStyle = INK; c.lineWidth = 6;
      c.beginPath(); c.arc(cx, cy, r + 2, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 14;
      c.beginPath(); c.arc(cx, cy, r + 10, 0, TAU); c.stroke();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
      c.restore();
      return true;
    }

    // hauteur du sol juste sous (x, y) : le premier pixel plein en descendant
    surfaceY(x, y) {
      for (let k = -24; k < 40; k++) if (this.isSolid(x, y + k) && !this.isSolid(x, y + k - 1)) return y + k;
      return null;
    }

    // Points de départ : sur des endroits plats, avec de la place au-dessus, bien répartis
    spawns(n, seed) {
      const r = G.rng(seed ^ 0x9e3779b9), cands = [];
      for (let x = 70; x <= G.W - 70; x += 6) {
        for (let y = 60; y < G.WATER - 40; y++) {
          if (!this.isSolid(x, y) || this.isSolid(x, y - 1)) continue;
          const flat = [-16, 16].every((dx) => this.isSolid(x + dx, y) && !this.isSolid(x + dx, y - 1) && this.isSolid(x + dx * 1.6, y + 3));
          let room = flat;
          for (let k = 2; k < 95 && room; k += 4) if (this.isSolid(x - 22, y - k) || this.isSolid(x, y - k) || this.isSolid(x + 22, y - k)) room = false;
          if (room) cands.push({ x, y });
        }
      }
      if (!cands.length) return Array.from({ length: n }, (_, i) => ({ x: 200 + i * 300, y: 300 }));
      const pts = [cands[Math.floor(r() * cands.length)]];
      while (pts.length < n) {
        const scored = cands.map((c) => ({ c, d: Math.min(...pts.map((p) => Math.hypot(p.x - c.x, (p.y - c.y) * 0.6))) }))
          .sort((a, b) => b.d - a.d);
        pts.push(scored[Math.floor(r() * Math.min(4, scored.length))].c);
      }
      return pts.map((p) => ({ x: p.x, y: p.y - 1 }));
    }
  }
  G.Terrain = Terrain;
})(window.G);
