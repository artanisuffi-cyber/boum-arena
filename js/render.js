// Tout le dessin du jeu : robots en métal brillant, effets de lumière, caméra qui vit.
(function (G) {
  const R = G.BOT_R, TAU = G.TAU, INK = '#10173a';
  const UI_FONT = '"Chakra Petch", "Segoe UI", system-ui, sans-serif';
  const NUM_FONT = '"Bungee", "Arial Black", Impact, sans-serif';

  // ---------- Sensations (gel d'impact, effets forts / doux) ----------
  let prefEffets = null;
  try { prefEffets = localStorage.getItem('boum-effets'); } catch (e) { /* rien */ }
  G.feel = {
    scale: 1, // vitesse du temps du jeu (1 = normal) ; main.js s'en sert
    reduit: prefEffets ? prefEffets === 'doux' : window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    _id: 0, _fin: 0,
    // "gel" d'impact : le jeu ralentit presque à l'arrêt pendant d secondes (temps réel), un seul à la fois
    hitStop(d, lent) {
      const now = performance.now();
      if (now < this._fin) return;
      const id = ++this._id;
      this.scale = lent === undefined ? 0.06 : lent;
      this._fin = now + d * 1000;
      setTimeout(() => { if (id === this._id) this.scale = 1; }, d * 1000);
    }
  };
  const BOT_SCALE = 1.3; // taille d'affichage des robots en jeu

  // ---------- Petits outils de couleur ----------
  const tones = new Map();
  function tone(hex, k) { // k > 0 éclaircit, k < 0 assombrit
    const key = hex + k;
    let v = tones.get(key);
    if (!v) {
      const n = parseInt(hex.slice(1), 16);
      let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      const t = k > 0 ? 255 : 0, a = Math.abs(k);
      r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
      v = `rgb(${r},${g},${b})`;
      tones.set(key, v);
    }
    return v;
  }
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  function inkFill(ctx, fill, lw) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw || 3; ctx.strokeStyle = INK; ctx.stroke(); }
  function metal(ctx, y0, y1) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#f1f4fa'); g.addColorStop(0.45, '#b4bac8'); g.addColorStop(1, '#5f6576');
    return g;
  }

  // ---------- Un tank complet (les pieds en 0,0) : tout le dessin est dans js/tanks.js ----------
  const drawRobot = (ctx, robot, aim, o) => G.drawTank(ctx, robot, aim, o);
  G.drawRobot = drawRobot;

  // Portrait pour les menus
  G.drawPortrait = function (canvas, robot, mode) {
    if (mode === 'tete') { // gros plan sur la tête (carte "À toi !")
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 54, h = canvas.clientHeight || 54;
      canvas.width = w * dpr; canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      const k = (Math.min(w, h) / 62) * dpr;
      ctx.setTransform(k, 0, 0, k, (w * dpr) / 2 - 8 * k, (h * dpr) / 2 + 40 * k);
      drawRobot(ctx, robot, -0.2, { t: 0.5 });
      return;
    }
    // mode = { t, aim } pour un robot qui bouge (écran de choix)
    const o = mode && typeof mode === 'object' ? mode : {};
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 90, h = canvas.clientHeight || 84;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    // le robot (antenne et canon compris) tient dans environ 100 x 100 unités
    const k = (Math.min(w / 100, h / 100)) * dpr;
    ctx.setTransform(k, 0, 0, k, (w * dpr) / 2 - 3 * k, h * dpr - 6 * k);
    drawRobot(ctx, robot, o.aim !== undefined ? o.aim : -0.45, { t: o.t !== undefined ? o.t : 0.5 });
  };

  // Icônes des boutons d'action
  G.drawIcon = function (canvas, name) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), s = 40;
    canvas.width = s * dpr; canvas.height = s * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (name === 'saut') {
      ctx.beginPath(); ctx.moveTo(8, 32); ctx.quadraticCurveTo(10, 12, 26, 11);
      ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, 3); ctx.lineTo(35, 11); ctx.lineTo(22, 19); ctx.closePath(); inkFill(ctx, '#ffd23f', 3);
    } else if (name === 'missile') {
      ctx.translate(20, 20); ctx.rotate(-0.75);
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-20, 0); ctx.lineTo(-12, 3); ctx.fill();
      if (G.sprite(ctx, 'missile', 2, 0, 28)) return;
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-15, -9); ctx.lineTo(-15, 9); ctx.lineTo(-10, 4); ctx.closePath(); inkFill(ctx, '#ff5d5d', 2.5);
      rr(ctx, -12, -5.5, 20, 11, 5); inkFill(ctx, '#7ed957', 2.5);
      ctx.beginPath(); ctx.moveTo(7, -5.5); ctx.quadraticCurveTo(17, 0, 7, 5.5); ctx.closePath(); inkFill(ctx, '#ff5d5d', 2.5);
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(-21, 0); ctx.lineTo(-14, 3); ctx.fill();
    } else if (name === 'special') {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * TAU) / 10, r = k % 2 ? 7 : 16;
        ctx.lineTo(20 + Math.cos(a) * r, 21 + Math.sin(a) * r);
      }
      ctx.closePath(); inkFill(ctx, '#ffd23f', 3);
    } else if (name === 'ultime') { // étoile violette qui éclate
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = -Math.PI / 2 + (k * TAU) / 16, r = k % 2 ? 9 : 18;
        ctx.lineTo(20 + Math.cos(a) * r, 21 + Math.sin(a) * r);
      }
      ctx.closePath(); inkFill(ctx, '#c77dff', 3);
      ctx.beginPath(); ctx.arc(20, 21, 6, 0, TAU); inkFill(ctx, '#ffd23f', 2.5);
    } else if (name === 'gele') { // flocon
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      const flocon = () => { ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; ctx.moveTo(20 - Math.cos(a) * 15, 20 - Math.sin(a) * 15); ctx.lineTo(20 + Math.cos(a) * 15, 20 + Math.sin(a) * 15); } ctx.stroke(); };
      flocon(); ctx.strokeStyle = '#8fe3ff'; ctx.lineWidth = 3.5; flocon();
    } else if (name === 'bouclier') {
      ctx.beginPath(); ctx.moveTo(20, 4); ctx.lineTo(34, 9); ctx.quadraticCurveTo(34, 28, 20, 36); ctx.quadraticCurveTo(6, 28, 6, 9); ctx.closePath();
      inkFill(ctx, '#4fc3ff', 3);
      ctx.beginPath(); ctx.moveTo(20, 9); ctx.lineTo(29, 12); ctx.quadraticCurveTo(29, 25, 20, 31); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
    } else if (/[^\x00-\x7F]/.test(name)) { // un emoji (icône d'un pouvoir, voir js/pouvoirs.js)
      ctx.font = '27px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(name, 20, 22);
    } else {
      rr(ctx, 9, 17, 22, 17, 4); inkFill(ctx, '#9aa1b5', 3);
      ctx.beginPath(); ctx.arc(20, 17, 7, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = '#c3c9d6'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = INK; ctx.fillRect(18.5, 23, 3, 6);
    }
  };

  // ---------- Décors de fond (dessinés par chaque carte, voir js/maps.js) ----------
  const MX = 400, MY = 260; // marge autour du monde
  function drawFond(ctx, map, seed) {
    const bx = { X0: -MX, X1: G.W + MX, Y0: -MY, Y1: G.H + MY };
    const sky = ctx.createLinearGradient(0, 0, 0, G.H * 0.85);
    sky.addColorStop(0, map.ciel[0]); sky.addColorStop(1, map.ciel[1]);
    ctx.fillStyle = sky; ctx.fillRect(bx.X0, bx.Y0, bx.X1 - bx.X0, bx.Y1 - bx.Y0);
    ctx.save(); ctx.lineJoin = 'round';
    if (G.peindreCarte(ctx, map)) { // carte en image
      // derrière les plateformes (cassables) : le même décor, assombri, qu'on voit dans les trous
      ctx.save(); ctx.beginPath();
      for (const b of map.blocs) {
        if (b.pts) { ctx.moveTo(b.pts[0][0], b.pts[0][1]); for (const p of b.pts) ctx.lineTo(p[0], p[1]); ctx.closePath(); }
        else ctx.rect(b.x, b.y, b.w, b.h);
      }
      ctx.clip(); ctx.filter = 'brightness(0.35) blur(3px)'; G.peindreCarte(ctx, map);
      ctx.restore(); ctx.restore();
      return;
    }
    // le décor recule : un peu flou et moins saturé, puis un voile couleur ciel
    ctx.filter = 'blur(1.2px) saturate(0.7)';
    map.fond(ctx, G.rng(seed), bx);
    ctx.filter = 'none';
    ctx.globalAlpha = 0.32; ctx.fillStyle = map.ciel[1]; ctx.fillRect(bx.X0, bx.Y0, bx.X1 - bx.X0, bx.Y1 - bx.Y0); ctx.globalAlpha = 1;
    // ombre portée des blocs sur le décor : le terrain jouable se détache
    ctx.filter = 'blur(9px)'; ctx.fillStyle = 'rgba(5,8,20,0.55)'; ctx.beginPath();
    for (const b of map.blocs) {
      if (b.pts) { ctx.moveTo(b.pts[0][0] + 9, b.pts[0][1] + 12); for (const p of b.pts) ctx.lineTo(p[0] + 9, p[1] + 12); ctx.closePath(); }
      else ctx.rect(b.x + 9, b.y + 12, b.w, b.h);
    }
    ctx.fill(); ctx.filter = 'none';
    ctx.restore();
  }
  function bakeBackground(world) {
    const c = document.createElement('canvas');
    c.width = G.W + MX * 2; c.height = G.H + MY * 2;
    const ctx = c.getContext('2d');
    ctx.translate(MX, MY);
    drawFond(ctx, world.map, 7);
    return c;
  }

  // Vignette d'une carte pour le menu (décor + blocs, en petit)
  const thumbs = new Map();
  G.drawMapThumb = function (canvas, map) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 200, h = canvas.clientHeight || 112;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    let img = thumbs.get(map.id);
    if (!img) {
      img = document.createElement('canvas'); img.width = 400; img.height = 225;
      const t = img.getContext('2d'), k = 400 / G.W;
      t.setTransform(k, 0, 0, k, 0, 0);
      drawFond(t, map, 7);
      G.paintBlocks(t, map, 'mou'); G.paintBlocks(t, map, 'dur');
      if (map.bas === 'eau') { t.fillStyle = map.eau[0]; t.globalAlpha = 0.9; t.fillRect(0, G.WATER, G.W, G.H); t.globalAlpha = 1; }
      thumbs.set(map.id, img);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  // ---------- Effets (explosions, éclaboussures, poussière, flamme du canon) ----------
  function makeEffect(v, world) {
    const e = { kind: v.kind, x: v.x, y: v.y, r: v.r || 50, t: 0, life: 1.6 };
    const map = world.map, rnd = Math.random;
    if (v.kind === 'boum') {
      e.lobes = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + rnd() * 0.5; e.lobes.push({ a, d: 0.35 + rnd() * 0.25, s: 0.45 + rnd() * 0.25 }); }
      e.puffs = [];
      for (let i = 0; i < 8; i++) e.puffs.push({ dx: (rnd() - 0.5) * e.r * 1.1, dy: (rnd() - 0.5) * e.r * 0.6, s: 0.28 + rnd() * 0.26, v: 22 + rnd() * 34, d: 0.08 + rnd() * 0.14, g: (70 + rnd() * 50) | 0, rot: rnd() * TAU, vr: (rnd() - 0.5) * 1.2 });
      e.rot = rnd() * TAU; // l'étoile d'explosion
      e.bits = [];
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (rnd() - 0.5) * 2.6, s = 250 + rnd() * 380;
        e.bits.push({ x: v.x, y: v.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, rot: rnd() * 6, vr: (rnd() - 0.5) * 12, size: 4 + rnd() * 6, col: map.debris[rnd() < 0.6 ? 0 : 1] });
      }
      e.sparks = [];
      const ns = Math.round(12 + e.r / 6);
      for (let i = 0; i < ns; i++) {
        const a = rnd() * TAU, s = (340 + rnd() * 520) * (0.6 + e.r / 160);
        e.sparks.push({ x: v.x, y: v.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.3 + rnd() * 0.4 });
      }
      e.life = 2.3;
    } else if (v.kind === 'plouf') {
      e.y = G.WATER;
      e.drops = [];
      const n = v.big ? 16 : 9;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (rnd() - 0.5) * 1.8, s = (v.big ? 380 : 250) * (0.6 + rnd() * 0.6);
        e.drops.push({ x: v.x, y: G.WATER, vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: 3 + rnd() * 5 });
      }
      e.big = v.big; e.col = map.eau ? map.eau[1] : '#ffffff'; e.life = 1.4;
    } else if (v.kind === 'saut') {
      e.puffs = [-1, -0.5, 0.5, 1].map((s) => ({ s, size: 7 + rnd() * 5 }));
      e.life = 0.7;
    } else if (v.kind === 'tir') { // flamme au bout du canon + petite fumée
      e.a = v.a; e.life = 0.75;
      e.puffs = [0, 1, 2].map((i) => ({ d: 6 + i * 9, s: 5 + rnd() * 4, v: 14 + rnd() * 18, o: (rnd() - 0.5) * 0.9 }));
    }
    return e;
  }

  function drawEffect(ctx, e) {
    const t = e.t;
    if (e.kind === 'boum') {
      // fumée qui monte et s'étale (sans contour)
      for (const p of e.puffs) {
        if (t < p.d) continue;
        const k = (t - p.d) / (e.life - p.d), a = Math.max(0, 1 - k);
        const rad = e.r * p.s * (0.7 + k * 1.1);
        const px = e.x + p.dx * (1 + k * 0.4), py = e.y + p.dy - p.v * t * 2.2;
        // nuages du pack Kenney (gris foncé dessous, clair dessus) ; sinon des ronds
        ctx.globalAlpha = a * a * 0.85;
        if (G.spritePret && G.spritePret('nuageGris')) {
          ctx.save(); ctx.translate(px, py); ctx.rotate(p.rot + p.vr * t);
          G.sprite(ctx, p.g < 95 ? 'nuageGris' : 'nuage', 0, 0, rad * 2.3);
          ctx.restore();
          continue;
        }
        ctx.globalAlpha = a * a * 0.8;
        ctx.fillStyle = `rgb(${p.g},${p.g + 4},${p.g + 18})`;
        ctx.beginPath(); ctx.arc(px, py, rad, 0, TAU); ctx.fill();
        ctx.globalAlpha = a * a * 0.45;
        ctx.fillStyle = '#c8cddd';
        ctx.beginPath(); ctx.arc(px - rad * 0.28, py - rad * 0.3, rad * 0.55, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // une image toute blanche au tout début
      if (t < 0.06) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.85 + t * 4), 0, TAU); ctx.fill(); }
      // onde de choc
      if (t < 0.32) {
        const k = t / 0.32;
        ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 7 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.55 + (1 - Math.pow(1 - k, 3)) * 1.5), 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // étoile d'explosion (pack Kenney) : jaillit derrière la boule de feu, ses pointes dépassent
      if (t < 0.26) {
        const k = t / 0.26, pop = 1 - Math.pow(1 - Math.min(1, k * 2.2), 3);
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot + k * 0.35);
        ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
        G.sprite(ctx, e.r > 70 ? 'eclat' : 'eclatPetit', 0, 0, e.r * (1.3 + 1.25 * pop));
        ctx.restore(); ctx.globalAlpha = 1;
      }
      // boule de feu en couches (rouge sombre au bord, blanc au cœur)
      if (t > 0.03 && t < 0.64) {
        const k = t / 0.64;
        const grow = 1 - Math.pow(1 - Math.min(1, k * 2.4), 3);
        const s = e.r * (0.45 + 0.75 * grow) * (k > 0.5 ? 1 - (k - 0.5) * 1.7 : 1);
        const halo = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, s * 2);
        halo.addColorStop(0, `rgba(255,170,60,${0.5 * (1 - k)})`); halo.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(e.x, e.y, s * 2, 0, TAU); ctx.fill();
        const layer = (mul, col, dx, dy) => {
          ctx.beginPath();
          for (const l of e.lobes) {
            const cx = e.x + Math.cos(l.a) * l.d * s + dx, cy = e.y + Math.sin(l.a) * l.d * s + dy;
            ctx.moveTo(cx + l.s * s * mul, cy); ctx.arc(cx, cy, l.s * s * mul, 0, TAU);
          }
          ctx.fillStyle = col; ctx.fill();
        };
        layer(1.05, k > 0.55 ? '#6e2420' : '#d42d1c', 0, 0);
        layer(0.9, '#ff6a1f', -s * 0.03, -s * 0.04);
        layer(0.68, '#ffae2e', -s * 0.06, -s * 0.08);
        layer(0.4, '#ffeb94', -s * 0.08, -s * 0.11);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(e.x - s * 0.12, e.y - s * 0.16, s * 0.15 * (1 - k), 0, TAU); ctx.fill();
      }
      // étincelles
      ctx.lineCap = 'round';
      for (const sp of e.sparks) {
        if (t > sp.life) continue;
        const k = t / sp.life;
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = k < 0.4 ? '#fff6b0' : '#ffb040'; ctx.lineWidth = 3 * (1 - k) + 1;
        ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(sp.x - sp.vx * 0.03, sp.y - sp.vy * 0.03); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // débris du décor
      for (const b of e.bits) {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.globalAlpha = Math.max(0, 1 - t / e.life);
        rr(ctx, -b.size / 2, -b.size / 2, b.size, b.size * 0.8, 2); inkFill(ctx, b.col, 1.5);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (e.kind === 'plouf') {
      const k = t / e.life;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      for (const m of [1, 0.6]) { ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, (20 + k * 90) * m * (e.big ? 1.4 : 1), (5 + k * 12) * m, 0, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = e.col;
      for (const d of e.drops) { ctx.beginPath(); ctx.arc(d.x, d.y, d.size, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else if (e.kind === 'saut') {
      const k = t / e.life;
      ctx.fillStyle = '#e9e4d8';
      for (const p of e.puffs) {
        ctx.globalAlpha = (1 - k) * 0.85;
        ctx.beginPath(); ctx.arc(e.x + p.s * (14 + k * 40), e.y - 4 - k * 10, p.size * (1 + k), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (e.kind === 'tir') {
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a);
      for (const p of e.puffs) {
        const k = t / e.life;
        ctx.globalAlpha = (1 - k) * 0.55;
        ctx.fillStyle = '#d9dde8';
        ctx.beginPath(); ctx.arc(p.d + p.v * t, p.o * 16 * k, p.s * (1 + k * 1.6), 0, TAU); ctx.fill();
      }
      if (t < 0.09) {
        const k = t / 0.09, L = 38 * (1 - k * 0.4), W = 13 * (1 - k * 0.6);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffa12e';
        ctx.beginPath(); ctx.moveTo(-4, -W); ctx.lineTo(L, 0); ctx.lineTo(-4, W); ctx.quadraticCurveTo(-10, 0, -4, -W); ctx.fill();
        ctx.fillStyle = '#fff7c8';
        ctx.beginPath(); ctx.moveTo(-2, -W * 0.5); ctx.lineTo(L * 0.6, 0); ctx.lineTo(-2, W * 0.5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(4, -5); ctx.lineTo(13, -15 * (1 - k)); ctx.moveTo(4, 5); ctx.lineTo(13, 15 * (1 - k)); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }
  function updateEffect(e, dt) {
    e.t += dt;
    if (e.bits) for (const b of e.bits) { b.vy += G.GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; }
    if (e.drops) for (const d of e.drops) { d.vy += G.GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    if (e.sparks) for (const s of e.sparks) { const f = Math.max(0, 1 - 2.4 * dt); s.vx *= f; s.vy = s.vy * f + G.GRAV * 0.7 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    return e.t < e.life;
  }

  // ---------- Le rendu de la partie ----------
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.effects = [];
      this.flash = 0;
      this.flashTimes = [];
      this.last = performance.now();
      this.clouds = [];
      for (let i = 0; i < 6; i++) this.clouds.push({ x: Math.random() * G.W, y: 50 + Math.random() * 200, s: 0.6 + Math.random() * 0.8, v: 8 + Math.random() * 12 });
      this.trauma = 0; this.lastShake = 0; this.tt = 0;   // secousse
      this.cam = { x: G.W / 2, y: G.H / 2, z: 1, hold: 0, tx: G.W / 2, ty: G.H / 2, tz: 1 }; // caméra
      this.bfx = [];                                      // petits effets par robot (écrasement, recul, barre de vie)
      this.resize();
    }
    resize() {
      // qualite baisse toute seule si le PC rame (voir draw) : moins de pixels à dessiner
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * (this.qualite || 1);
      const cw = window.innerWidth, ch = window.innerHeight;
      this.canvas.width = Math.round(cw * dpr); this.canvas.height = Math.round(ch * dpr);
      this.dpr = dpr; this.cw = cw; this.ch = ch;
      this.scale = Math.min(cw / G.W, ch / G.H);
      this.ox = (cw - G.W * this.scale) / 2; this.oy = (ch - G.H * this.scale) / 2;
      this.vig = null;
    }
    // écran -> monde (tient compte de la caméra)
    toWorld(px, py) {
      const s = this.scale * this.cam.z;
      return { x: this.cam.x + (px - this.ox - (G.W / 2) * this.scale) / s, y: this.cam.y + (py - this.oy - (G.H / 2) * this.scale) / s };
    }
    botFx(i) { return this.bfx[i] || (this.bfx[i] = { sq: 0, v: 0, rec: 0, ghost: null, gDelay: 0, lastHp: null, wasG: true, vy: 0 }); }

    // un robot est touché : il s'écrase, l'écran tremble, le jeu se fige un instant si c'est un gros coup
    onCoup(v) {
      const f = this.botFx(v.i);
      f.sq = Math.max(-0.3, f.sq - 0.12 * G.clamp(v.dmg / 25, 0.5, 1.6)); f.v = 0;
      this.trauma = Math.min(1, this.trauma + Math.min(0.25, v.dmg / 120));
      if (v.dmg >= 20) G.feel.hitStop(Math.min(0.1, 0.03 + v.dmg / 900));
    }
    // ressort d'écrasement / étirement, recul du canon, barre de vie "fantôme"
    stepBotFx(b, f, dt) {
      if (f.ghost === null) { f.ghost = b.hp; f.lastHp = b.hp; }
      if (b.grounded && !f.wasG && f.vy > 220) { f.sq = Math.min(f.sq, -0.22 * G.clamp(f.vy / 750, 0.35, 1)); f.v = 0; }
      else if (!b.grounded && f.wasG && b.vy < -160) { f.sq = 0.17; f.v = 0; }
      f.wasG = b.grounded; f.vy = b.vy;
      f.v += (-260 * f.sq - 11 * f.v) * dt;
      f.sq = G.clamp(f.sq + f.v * dt, -0.35, 0.3);
      if (Math.abs(f.sq) < 0.002 && Math.abs(f.v) < 0.02) f.sq = f.v = 0;
      f.rec = Math.max(0, f.rec - dt * 6);
      if (b.hp < f.lastHp) f.gDelay = 0.45;
      if (b.hp >= f.ghost) f.ghost = b.hp;
      else { f.gDelay -= dt; if (f.gDelay <= 0) f.ghost = Math.max(b.hp, f.ghost - Math.max(30, (f.ghost - b.hp) * 4) * dt); }
      f.lastHp = b.hp;
    }
    // la caméra se rapproche un peu des missiles en vol, puis revient (vue complète pendant la visée)
    updateCam(world, view, dt) {
      const c = this.cam, vise = !!(view && view.plan);
      let tz = 1, tx = G.W / 2, ty = G.H / 2;
      const ps = world.projectiles;
      if (!G.feel.reduit && !vise && ps.length) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        tz = G.clamp(Math.min(G.W / (x1 - x0 + 700), G.H / (y1 - y0 + 420)), 1, 1.16);
        tx = (x0 + x1) / 2; ty = (y0 + y1) / 2;
        c.hold = 0.7; c.tx = tx; c.ty = ty; c.tz = tz;
      } else if (c.hold > 0 && !vise) { c.hold -= dt; tx = c.tx; ty = c.ty; tz = c.tz; }
      else c.hold = 0;
      const k = 1 - Math.exp(-dt * (vise ? 7 : 2.6));
      c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.z += (tz - c.z) * k;
      const hw = G.W / 2 / c.z, hh = G.H / 2 / c.z;
      c.x = G.clamp(c.x, hw, G.W - hw); c.y = G.clamp(c.y, hh, G.H - hh);
    }
    vignette() {
      if (!this.vig) {
        const g = this.ctx.createRadialGradient(this.cw / 2, this.ch * 0.45, Math.min(this.cw, this.ch) * 0.38, this.cw / 2, this.ch / 2, Math.hypot(this.cw, this.ch) * 0.62);
        g.addColorStop(0, 'rgba(6,10,30,0)'); g.addColorStop(1, 'rgba(6,10,30,0.4)');
        this.vig = g;
      }
      return this.vig;
    }

    draw(world, view) {
      const ctx = this.ctx, now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      // PC lent : plus de 22 ms par image en moyenne pendant 1,5 s -> on dessine en plus basse résolution
      this.lent = (this.lent || 0) * 0.97 + dt * 0.03;
      this.tLent = this.lent > 0.022 ? (this.tLent || 0) + dt : 0;
      if (this.tLent > 1.5 && (this.qualite || 1) > 0.5) { this.qualite = (this.qualite || 1) - 0.25; this.tLent = 0; this.lent = 0.016; this.resize(); }
      const paused = view && view.paused, reduit = G.feel.reduit;
      if (world !== this.world) {
        this.world = world; this.effects = []; this.bg = bakeBackground(world); this.bfx = [];
        this.lastShake = world.shake; this.trauma = 0;
      }
      for (const v of world.visuals) {
        if (v.kind === 'coup') { this.onCoup(v); continue; }
        if (v.kind === 'tir') this.botFx(v.owner).rec = 1;
        this.effects.push(makeEffect(v, world));
        if (v.kind === 'boum') {
          // flash blanc : jamais plus de 3 par seconde (et aucun en mode "effets doux")
          this.flashTimes = this.flashTimes.filter((x) => now - x < 1000);
          if (!reduit && this.flashTimes.length < 3) { this.flash = Math.max(this.flash, Math.min(0.38, v.r / 190)); this.flashTimes.push(now); }
          if (v.r >= 90) G.feel.hitStop(Math.min(0.12, 0.04 + v.r / 2200));
        }
      }
      world.visuals.length = 0;
      const gdt = paused ? 0 : dt * G.feel.scale; // le temps du jeu (presque arrêté pendant un gel d'impact)
      if (!paused) {
        this.effects = this.effects.filter((e) => updateEffect(e, gdt));
        this.flash = Math.max(0, this.flash - dt * 3);
      }

      // secousse : chaque choc ajoute du "trauma", qui redescend en temps réel ; décalage = trauma²
      const inc = world.shake - this.lastShake;
      if (inc > 0.001) this.trauma = Math.min(1, this.trauma + inc * 0.85);
      this.lastShake = world.shake;
      this.trauma = Math.max(0, this.trauma - dt * 1.25);
      this.tt += dt;
      const amp = this.trauma * this.trauma * (reduit ? 0.2 : 1);
      const shx = (16 * amp * (Math.sin(this.tt * 37.3) + 0.6 * Math.sin(this.tt * 23.9))) / 1.6;
      const shy = (12 * amp * (Math.sin(this.tt * 41.1) + 0.6 * Math.sin(this.tt * 29.7))) / 1.6;
      const roll = 0.018 * amp * Math.sin(this.tt * 19.7);
      this.updateCam(world, view, dt);
      const t = world.time, map = world.map, cam = this.cam;

      // fond qui remplit tout l'écran
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const sg = ctx.createLinearGradient(0, 0, 0, this.ch);
      sg.addColorStop(0, map.ciel[0]); sg.addColorStop(1, map.bas === 'eau' ? map.eau[0] : map.vide);
      ctx.fillStyle = sg; ctx.fillRect(0, 0, this.cw, this.ch);

      const s = this.scale * cam.z, k = s * this.dpr;
      const ox = this.ox + (G.W / 2) * this.scale - cam.x * s + shx, oy = this.oy + (G.H / 2) * this.scale - cam.y * s + shy;
      ctx.setTransform(k, 0, 0, k, ox * this.dpr, oy * this.dpr);
      if (roll) { ctx.translate(cam.x, cam.y); ctx.rotate(roll); ctx.translate(-cam.x, -cam.y); }
      ctx.drawImage(this.bg, -MX, -MY);

      // nuages
      if (map.nuages) {
        for (const c of this.clouds) {
          const x = ((c.x + t * c.v) % (G.W + 500)) - 250;
          ctx.save(); ctx.translate(x, c.y); ctx.scale(c.s, c.s);
          ctx.beginPath();
          for (const [dx, dy, rad] of [[0, 0, 30], [32, -16, 38], [70, 0, 30], [36, 10, 30]]) { ctx.moveTo(dx + rad, dy); ctx.arc(dx, dy, rad, 0, TAU); }
          // style tank : contour encre (tracé d'abord, le remplissage cache les traits intérieurs) + dégradé
          ctx.lineWidth = 5 / c.s; ctx.strokeStyle = 'rgba(11,14,23,0.4)'; ctx.stroke();
          const g = ctx.createLinearGradient(0, -54, 0, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(1, G.ART.tone(map.nuages, -0.2));
          ctx.fillStyle = g; ctx.fill();
          ctx.restore();
        }
      }

      world.terrain.draw(ctx);
      if (map.wrap) this.drawBords(t);
      G.Events.drawObjets(ctx, world);

      G.dessinsPouvoirs.zones(ctx, world); // nuages des pouvoirs (pet, fumée)
      if (view && view.plan) this.drawAim(world, view.plan);

      // robots (sur les cartes "sans bord", un robot près du bord apparaît aussi de l'autre côté)
      const pivot = 30 * BOT_SCALE;
      for (const b of world.bots) {
        if (!b.alive) continue;
        const f = this.botFx(b.i);
        if (gdt > 0) this.stepBotFx(b, f, gdt);
        const aim = view && view.plan && view.plan.bot === b ? view.plan.angle : b.aimAngle;
        const kick = f.rec * f.rec * 9, kx = -Math.cos(aim) * kick, ky = -Math.sin(aim) * kick * 0.4;
        const sx = 1 - f.sq * 0.7, sy = 1 + f.sq;
        const copies = [0];
        if (map.wrap && b.x < 70) copies.push(G.W);
        if (map.wrap && b.x > G.W - 70) copies.push(-G.W);
        for (const dxw of copies) {
          ctx.save(); ctx.translate(b.x + dxw + kx, b.y + ky);
          if (b.grounded) { ctx.fillStyle = 'rgba(5,8,30,0.3)'; ctx.beginPath(); ctx.ellipse(0, 1, 38 * sx, 6, b.rot, 0, TAU); ctx.fill(); }
          // le robot tourne autour du centre de son corps
          ctx.translate(0, -pivot); ctx.rotate(b.rot); ctx.translate(0, pivot);
          ctx.scale(BOT_SCALE * sx, BOT_SCALE * sy); // dessinés un peu plus gros que leur zone de collision, pour bien voir les visages
          drawRobot(ctx, b.robot, aim - b.rot, { t: t + b.i * 1.7, hurt: b.hurt > 0.15 });
          ctx.restore();
          // effets des pouvoirs sur le robot (bouclier, miroir, bélier, colle…)
          ctx.save(); ctx.translate(b.x + dxw, b.y);
          G.dessinsPouvoirs.surRobot(ctx, b, t, -pivot);
          ctx.restore();
        }
      }

      G.Bonus.draw(ctx, world);

      // missiles
      for (const m of world.projectiles) this.drawMissile(m, t);
      G.Events.drawActeurs(ctx, world);

      for (const e of this.effects) drawEffect(ctx, e);

      if (map.bas === 'eau') this.drawWater(map, t);

      for (const b of world.bots) if (b.alive) this.drawTag(b, view, world, this.botFx(b.i));
      this.drawPopups(world);

      // assombrit doucement les bords, puis le flash des grosses explosions
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = this.vignette(); ctx.fillRect(0, 0, this.cw, this.ch);
      if (this.flash > 0) {
        ctx.fillStyle = `rgba(255,244,215,${this.flash})`;
        ctx.fillRect(0, 0, this.cw, this.ch);
      }
    }

    // cartes sans bord : de petites flèches sur les côtés
    drawBords(t) {
      const ctx = this.ctx;
      for (const side of [0, 1]) {
        const x = side ? G.W - 6 : 6, d = side ? 1 : -1;
        const g = ctx.createLinearGradient(side ? G.W - 40 : 40, 0, x, 0);
        g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(1, 'rgba(120,220,255,0.35)');
        ctx.fillStyle = g; ctx.fillRect(side ? G.W - 40 : -10, 0, 50, G.H);
        for (let k = 0; k < 3; k++) {
          const y = 300 + k * 140 + Math.sin(t * 3 + k) * 6;
          ctx.beginPath(); ctx.moveTo(x - d * 18, y - 14); ctx.lineTo(x, y); ctx.lineTo(x - d * 18, y + 14);
          ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
          ctx.lineWidth = 3.5; ctx.strokeStyle = '#8fe3ff'; ctx.stroke();
        }
      }
    }

    drawWater(map, t) {
      const ctx = this.ctx;
      ctx.fillStyle = map.eau[0]; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(-MX, G.H + MY);
      for (let x = -MX; x <= G.W + MX; x += 16) ctx.lineTo(x, G.WATER + Math.sin(x * 0.02 + t * 2) * 5);
      ctx.lineTo(G.W + MX, G.H + MY); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let x = -MX; x <= G.W + MX; x += 16) { const y = G.WATER + Math.sin(x * 0.02 + t * 2) * 5; x === -MX ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.strokeStyle = '#0b0e17'; ctx.lineWidth = 9; ctx.stroke(); // contour encre comme les tanks
      ctx.strokeStyle = map.eau[1]; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 14; i++) {
        const x = ((i * 137 + t * 25) % (G.W + 200)) - 100;
        rr(ctx, x, G.WATER + 18 + (i % 3) * 14, 30 + (i % 4) * 10, 4, 2); ctx.fill();
      }
    }

    drawMissile(m, t) {
      const ctx = this.ctx;
      if (G.dessinsPouvoirs.projectile(ctx, m, t)) return; // calendrier, seringue, cigarette
      const k = m.taille || 1, mega = m.kind === 'mega' || m.kind === 'teleguide' || m.renvoye;
      // traînée de fumée qui s'élargit en vieillissant, chaude près du missile
      const n = m.trail.length;
      for (let i = 0; i < n; i += 2) {
        const q = m.trail[i], a = i / n;
        ctx.globalAlpha = a * 0.42;
        ctx.beginPath(); ctx.arc(q.x, q.y, (2.5 + (1 - a) * 9) * k, 0, TAU);
        ctx.fillStyle = mega ? (i % 4 ? '#c9a2ff' : '#ffe08a') : '#e4e8f2'; ctx.fill();
      }
      for (let i = Math.max(0, n - 6); i < n; i++) {
        const q = m.trail[i], a = (i - (n - 6)) / 6;
        ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#ffb040';
        ctx.beginPath(); ctx.arc(q.x, q.y, (2 + a * 3) * k, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(Math.atan2(m.vy, m.vx)); ctx.scale(k, k);
      const fl = 10 + Math.sin(t * 60) * 4;
      ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-12 - fl - 8, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fillStyle = '#ff8a2a'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fillStyle = '#fff07a'; ctx.fill();
      // le missile du pack Kenney (violet pour les gros) ; sinon l'ancien dessin
      if (G.sprite(ctx, mega ? 'missileMega' : 'missile', 3, 0, 38)) { ctx.restore(); return; }
      ctx.lineJoin = 'round';
      const bout = mega ? '#c77dff' : '#ff4d5e';
      ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-15, -11); ctx.lineTo(-15, 11); ctx.lineTo(-8, 5); ctx.closePath(); inkFill(ctx, bout, 2);
      rr(ctx, -12, -6, 22, 12, 6); inkFill(ctx, metal(ctx, -6, 6), 2);
      ctx.beginPath(); ctx.moveTo(8, -6); ctx.quadraticCurveTo(20, 0, 8, 6); ctx.closePath(); inkFill(ctx, bout, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-8, -4, 14, 2);
      ctx.restore();
    }

    // au-dessus de chaque robot : son nom, un badge hexagonal avec ses PV, sa barre de vie et sa jauge d'ultime
    drawTag(b, view, world, f) {
      const ctx = this.ctx, x = b.x, y = b.y - 98 * BOT_SCALE;
      const st = Object.keys(b.statuts).filter((k) => G.STATUTS[k]);
      if (st.length) {
        ctx.font = '18px system-ui, "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        st.forEach((k, i) => ctx.fillText(G.STATUTS[k].icone, x + (i - (st.length - 1) / 2) * 22, y - 30));
      }
      if (view && view.plan && view.plan.bot === b) { // flèche au-dessus du robot qui vise
        const bob = G.feel.reduit ? 0 : Math.sin(performance.now() / 160) * 5;
        const yy = y - (st.length ? 58 : 40) + bob;
        ctx.beginPath(); ctx.moveTo(x - 13, yy); ctx.lineTo(x + 13, yy); ctx.lineTo(x, yy + 15); ctx.closePath();
        ctx.fillStyle = b.color; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
      }
      const w = 66, h = 11, bx = x - 22, by = y;
      // nom
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = `700 15px ${UI_FONT}`;
      ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,12,34,0.9)';
      const nom = world && world.equipes ? `${b.robot.nom} · É${b.equipe + 1}` : b.robot.nom;
      ctx.strokeText(nom, x + 6, by - 5); ctx.fillStyle = b.color; ctx.fillText(nom, x + 6, by - 5);
      // barre de vie (arrondie, contour épais)
      const para = (x0, wd, y0, hh) => rr(ctx, x0, y0, wd, hh, hh / 2);
      para(bx - 3, w + 6, by - 3, h + 6); ctx.fillStyle = INK; ctx.fill();
      const fr = G.clamp(b.hp / b.maxHp, 0, 1), gh = G.clamp((f.ghost === null ? b.hp : f.ghost) / b.maxHp, 0, 1);
      ctx.save(); para(bx, w, by, h); ctx.clip();
      if (gh > fr) { ctx.fillStyle = '#ffe9c4'; ctx.fillRect(bx, by, w * gh, h); }
      if (fr > 0) {
        const g = ctx.createLinearGradient(0, by, 0, by + h);
        g.addColorStop(0, tone(b.color, 0.35)); g.addColorStop(1, tone(b.color, -0.15));
        ctx.fillStyle = g; ctx.fillRect(bx, by, w * fr, h);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by + 1, w * fr, 2);
      }
      ctx.restore();
      // jauge d'ultime (fine, dorée ; elle brille quand elle est pleine)
      const u = G.clamp(b.ulti / 100, 0, 1);
      para(bx - 2, w + 2, by + h + 3, 5); ctx.fillStyle = 'rgba(8,12,34,0.85)'; ctx.fill();
      if (u > 0) {
        ctx.save(); para(bx - 1, w, by + h + 4, 3); ctx.clip();
        ctx.fillStyle = u >= 1 ? (Math.sin(performance.now() / 140) > 0 ? '#ffe07a' : '#fff6c8') : '#ffb22e';
        ctx.fillRect(bx - 1, by + h + 4, w * u, 3);
        ctx.restore();
      }
      // badge hexagonal avec les PV
      const hx = bx - 14, hy = by + h / 2 + 1, hr = 17;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; ctx.lineTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr * 0.9); }
      ctx.closePath();
      const hg = ctx.createLinearGradient(0, hy - hr, 0, hy + hr);
      hg.addColorStop(0, '#4a505c'); hg.addColorStop(1, '#1c1f27');
      ctx.fillStyle = hg; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.save(); ctx.translate(hx, hy); ctx.scale(0.8, 0.8); ctx.translate(-hx, -hy);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; ctx.lineTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr * 0.9); } ctx.closePath();
      ctx.restore(); ctx.lineWidth = 1.6; ctx.strokeStyle = b.color; ctx.stroke();
      const pv = Math.max(0, Math.ceil(b.hp));
      ctx.font = `400 ${pv >= 100 ? 11 : 13}px ${NUM_FONT}`; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(pv, hx, hy + 1);
      ctx.fillStyle = '#ffffff'; ctx.fillText(pv, hx, hy + 1);
      ctx.textBaseline = 'alphabetic';
    }

    // les nombres qui sautent : plus le coup est gros, plus le nombre est gros
    drawPopups(world) {
      const ctx = this.ctx;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      for (const p of world.popups) {
        const dmg = /^-\d+$/.test(p.text) ? parseInt(p.text.slice(1), 10) : 0;
        const k = Math.min(1, p.t / 0.22), c1 = 1.70158;
        const back = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); // petit dépassement puis retour
        const sc = 0.45 + 0.55 * back;
        ctx.save(); ctx.translate(p.x, p.y);
        ctx.rotate(dmg ? (((p.x * 7) % 10) - 5) * 0.012 : 0);
        ctx.scale(sc, sc);
        ctx.globalAlpha = G.clamp((1.2 - p.t) / 0.35, 0, 1);
        if (dmg) {
          const size = Math.round(28 + Math.min(dmg, 60) * 0.4);
          ctx.font = `400 ${size}px ${NUM_FONT}`;
          const g = ctx.createLinearGradient(0, -size * 0.85, 0, 0);
          g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffd23f'); g.addColorStop(1, dmg >= 30 ? '#ff3d2e' : '#ff8a1f');
          ctx.lineWidth = 7; ctx.strokeStyle = '#1a0a14'; ctx.strokeText(p.text, 0, 0);
          ctx.fillStyle = g; ctx.fillText(p.text, 0, 0);
        } else {
          ctx.font = `italic 700 24px ${UI_FONT}`;
          ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(p.text, 0, 0);
          ctx.fillStyle = p.color === '#fff' ? '#fff3c4' : '#e6f8ff'; ctx.fillText(p.text, 0, 0);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    drawAim(world, plan) {
      const ctx = this.ctx, res = world.previewFor(plan.bot, plan.action, plan.angle, plan.power, plan);
      if (!res) return;
      const now = performance.now() / 1000, reduit = G.feel.reduit;
      if (res.zone) { // zone d'effet autour du robot (pet, kaboum, colle…)
        const z = res.zone;
        ctx.save();
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU);
        ctx.fillStyle = 'rgba(255,200,61,0.1)'; ctx.fill();
        ctx.setLineDash([12, 9]); ctx.lineDashOffset = reduit ? 0 : -now * 30;
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16,23,58,0.8)'; ctx.stroke();
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffc83d'; ctx.stroke();
        ctx.restore();
      }
      const c = res.cible !== undefined ? world.bots[res.cible] : null;
      if (c && c.alive) { // cible choisie : un viseur qui tourne autour
        const x = c.x, y = c.y - G.BOT_R - 8;
        ctx.save(); ctx.translate(x, y); ctx.rotate(reduit ? 0 : now * 1.5);
        for (const [lw, col] of [[6, 'rgba(16,23,58,0.85)'], [3, '#ff3d52']]) {
          ctx.lineWidth = lw; ctx.strokeStyle = col;
          ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU);
          for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4; ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); ctx.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); }
          ctx.stroke();
        }
        ctx.restore();
      }
      // pointillés blancs qui avancent le long de la trajectoire
      const pts = res.pts || [];
      const phase = reduit ? 0 : Math.floor(now * 14) % 4;
      for (let i = 3 + phase; i < pts.length; i += 4) {
        const a = 1 - i / pts.length;
        ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 3 + a * 3, 0, TAU);
        ctx.globalAlpha = 0.4 + a * 0.6; inkFill(ctx, '#ffffff', 1.6);
      }
      ctx.globalAlpha = 1;
      if (res.hit) {
        const { x, y } = res.hit;
        for (const [lw, col] of [[5, 'rgba(16,23,58,0.85)'], [2.5, '#ff3d52']]) {
          ctx.lineWidth = lw; ctx.strokeStyle = col;
          ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.moveTo(x - 21, y); ctx.lineTo(x - 7, y); ctx.moveTo(x + 7, y); ctx.lineTo(x + 21, y);
          ctx.moveTo(x, y - 21); ctx.lineTo(x, y - 7); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 21); ctx.stroke();
        }
      }
    }
  }
  G.Renderer = Renderer;
})(window.G);
