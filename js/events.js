// Les événements de la partie :
// Tout arrive à la FIN de la manche : quand tout le monde a fini d'attaquer, une alerte s'affiche, puis ça se passe.
//  - tous les 2-3 rounds, une pluie de bombes sur toutes les cartes ("Attention les jeunes, grenaaaade !")
//  - tous les 5 rounds, un événement propre à chaque carte (tram, mouton, voiture…)
//  - sur la Place Lehon, des sandwichs tombent de temps en temps (+PV)
//  - tous les 3-4 rounds, un bonus tombe du ciel sur toutes les cartes (voir js/bonus.js)
// Tout ce qui bouge ici (bombes, ballon, bouteille…) est un "objet" : une boule qui roule et rebondit sur le décor.
(function (G) {
  const R = G.BOT_R, TAU = G.TAU, INK = '#161824';
  const rnd = G.rand;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  function ink(c, fill, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 3; c.strokeStyle = INK; c.stroke(); }

  // ------------------------------------------------------------------
  // Réglages : quand les choses arrivent
  // ------------------------------------------------------------------
  const TOUS_LES_N_ROUNDS_EVENEMENT = 5;
  const SANDWICHS = ['lehon']; // cartes où tombent des sandwichs (ajoute un id de carte pour en avoir ailleurs)
  const PV_SANDWICH = 25;
  const BONUS_TOUS_LES = [3, 4]; // un bonus tombe toutes les 3 à 4 manches

  // ------------------------------------------------------------------
  // Les objets
  // ------------------------------------------------------------------
  const BOUT = 2, SERV = 2.1; // Andalousia : la bouteille et le serveur sont très grands
  const TYPES = {
    grenade: { r: 13, rebond: 0.38, frot: 0.9, masse: 1 },     // explose 3 s après avoir touché le sol
    mine: { r: 17, rebond: 0.1, frot: 5, masse: 2.6 },          // lourde, roule peu, explose si un robot la touche
    ballon: { r: 21, rebond: 0.84, frot: 0.2, masse: 1.1 },     // ballon de basket (Place Lehon)
    sandwich: { r: 13, rebond: 0.15, frot: 9, masse: 0.6 },     // +PV
    bouteille: { r: 38, rebond: 0.1, frot: 4, masse: 6 },       // la très grande bouteille (Andalousia), dessinée x BOUT
    carton: { r: 24, rebond: 0.1, frot: 8, masse: 2 }           // carton livré (Chaussée de Gand)
  };

  function objet(w, kind, x, y, vx, vy, extra) {
    const o = Object.assign({ kind, x, y, vx: vx || 0, vy: vy || 0, rot: 0, vrot: 0, sol: false, dodo: false, calme: 0, age: 0 }, TYPES[kind], extra);
    w.objets.push(o);
    return o;
  }

  // les cercles qui servent aux collisions avec les robots et les missiles
  function cercles(o) {
    if (o.kind === 'bouteille') {
      const k = BOUT;
      if (!o.couchee) return [{ x: o.x, y: o.y, r: 19 * k }, { x: o.x, y: o.y - 42 * k, r: 16 * k }, { x: o.x, y: o.y - 82 * k, r: 11 * k }];
      const s = o.cote;
      return [{ x: o.x - s * 40 * k, y: o.y, r: 17 * k }, { x: o.x, y: o.y, r: 19 * k }, { x: o.x + s * 42 * k, y: o.y, r: 12 * k }];
    }
    return [{ x: o.x, y: o.y, r: o.r }];
  }

  const N_PTS = 14, PTS = Array.from({ length: N_PTS }, (_, i) => [Math.cos((i / N_PTS) * TAU), Math.sin((i / N_PTS) * TAU)]);
  function contact(w, o, rad) {
    let sx = 0, sy = 0, n = 0;
    const r = rad || o.r;
    for (const [cx, cy] of PTS) if (w.terrain.isSolid(o.x + cx * r, o.y + cy * r)) { sx += cx; sy += cy; n++; }
    if (!n) return null;
    const d = Math.hypot(sx, sy);
    if (d < 0.01) return { nx: 0, ny: -1 };
    return { nx: -sx / d, ny: -sy / d };
  }
  function reveille(o) { o.dodo = false; o.calme = 0; }

  function stepObjet(w, o, dt) {
    o.age += dt;
    if (o.dodo) return;
    o.vy += G.GRAV * dt;
    if (!o.sol) o.vx += w.vent * 0.6 * dt;
    const n = Math.max(1, Math.ceil((Math.hypot(o.vx, o.vy) * dt) / 3)), sdt = dt / n;
    let touche = false;
    o.sol = false;
    for (let k = 0; k < n; k++) {
      o.x += o.vx * sdt; o.y += o.vy * sdt;
      const c = contact(w, o);
      if (!c) continue;
      touche = true;
      for (let i = 0; i < o.r && contact(w, o, o.r - 1.5); i++) { o.x += c.nx; o.y += c.ny; } // on reste posé (sans rebondir d'un pixel)
      const vn = o.vx * c.nx + o.vy * c.ny;
      if (vn < 0) {
        o.vx -= (1 + o.rebond) * vn * c.nx; o.vy -= (1 + o.rebond) * vn * c.ny;
        if (-vn > 140) o.choc = Math.max(o.choc || 0, -vn);
      }
      const tx = -c.ny, ty = c.nx, vt = o.vx * tx + o.vy * ty;
      const nvt = vt * Math.max(0, 1 - o.frot * sdt);
      o.vx += (nvt - vt) * tx; o.vy += (nvt - vt) * ty;
      o.vrot = nvt / o.r;
      if (c.ny < -0.45) o.sol = true;
    }
    if (!touche) o.vrot *= Math.pow(0.7, dt);
    o.rot += o.vrot * dt;
    if (w.map.wrap) o.x = w.wrapX(o.x);
    // dort quand il ne bouge plus (on le réveille s'il est poussé)
    if (o.sol && Math.hypot(o.vx, o.vy) < 16) {
      o.calme += dt;
      if (o.calme > 0.35) { o.dodo = true; o.vx = o.vy = 0; o.vrot = 0; }
    } else o.calme = 0;
  }

  // ------------------------------------------------------------------
  // Petits outils
  // ------------------------------------------------------------------
  // le dessus du sol à la colonne x (null s'il n'y a que du vide)
  function sol(w, x, y0) {
    for (let y = y0 || 30; y < G.WATER; y++) if (w.terrain.isSolid(x, y)) return y;
    return null;
  }
  // un x au-dessus du décor, de préférence loin des positions déjà prises
  function xAuSol(w, pris, marge) {
    let best = null;
    for (let i = 0; i < 25; i++) {
      const x = 130 + rnd() * (G.W - 260);
      if (sol(w, x) === null) continue;
      const d = pris.length ? Math.min(...pris.map((p) => Math.abs(p - x))) : 999;
      if (!best || d > best.d) best = { x, d };
      if (d > (marge || 160)) break;
    }
    return best ? best.x : G.W / 2;
  }
  function popup(w, x, y, text, color) { w.popups.push({ x: G.clamp(x, 80, G.W - 80), y, text, color: color || '#bfe8ff', t: 0 }); }
  function cogne(w, b, dmg, vx, vy, spin) {
    if (!b.alive) return;
    let k = b.robot.lest.knock;
    if (w.protege(b)) { dmg = 0; k *= 0.35; popup(w, b.x, b.y - R - 40, 'Bloqué !'); }
    w.blesser(b, dmg, -1);
    b.vx = vx * k; b.vy = vy * Math.min(1, k * 1.5); b.spin += (spin || 0) * k; b.grounded = false; b.y -= 2;
    if (dmg > 0) popup(w, b.x, b.y - R - 40, '-' + dmg, '#fff');
    w.events.push('touche');
  }
  // après un nouveau bloc : les robots et objets coincés dedans remontent dessus
  function degager(w) {
    for (const b of w.bots) {
      if (!b.alive) continue;
      let k = 0;
      while (k < 260 && (w.terrain.isSolid(b.x, b.y - 2) || w.terrain.isSolid(b.x, b.y - R) || w.terrain.isSolid(b.x, b.y - 2 * R))) { b.y -= 2; k += 2; }
      if (k) { b.grounded = false; b.vy = 0; }
    }
    for (const o of w.objets) {
      let k = 0;
      while (k < 260 && contact(w, o)) { o.y -= 2; k += 2; }
      if (k) reveille(o);
    }
  }
  function boumObjet(w, o) {
    o.mort = true;
    if (o.kind === 'grenade') w.explode(o.x, o.y, 80, 26, -1);
    else if (o.kind === 'mine') w.explode(o.x, o.y, 92, 34, -1);
  }

  // ------------------------------------------------------------------
  // La pluie de bombes
  // ------------------------------------------------------------------
  function pluieDeBombes(w) {
    const n = 3 + (rnd() < 0.5 ? 1 : 0), pris = [];
    for (let i = 0; i < n; i++) {
      const x = xAuSol(w, pris, 220); pris.push(x);
      const kind = rnd() < 0.35 ? 'mine' : 'grenade';
      w.programme.push({ t: 0.35 + i * 0.75 + rnd() * 0.3, fn: () => objet(w, kind, x, -30, (rnd() - 0.5) * 140, 60) });
    }
  }

  function sandwichs(w) {
    const n = rnd() < 0.3 ? 2 : 1, pris = w.bots.filter((b) => b.alive).map((b) => b.x);
    for (let i = 0; i < n; i++) {
      const x = xAuSol(w, pris, 120); pris.push(x);
      w.programme.push({ t: 0.6 + i * 0.8 + rnd(), fn: () => objet(w, 'sandwich', x, -20, 0, 40) });
    }
  }

  // ------------------------------------------------------------------
  // Les événements de chaque carte
  // ------------------------------------------------------------------
  const EVENTS = {
    // Brabant : un tram traverse la rue. Ceux qui sont sur la route sont éjectés.
    brabant(w) {
      const L = 660, H = 135, rail = 640, dir = rnd() < 0.5 ? 1 : -1;
      const a = { kind: 'tram', x: dir > 0 ? -L - 60 : G.W + 60, dir, t: 0, busy: true, deja: new Set() };
      w.events.push('tram_cloche');
      popup(w, G.W / 2, 140, 'Ding ding !');
      a.update = (dt) => {
        a.t += dt;
        if (a.t < 1.1) return true; // la cloche sonne avant qu'il arrive
        if (!a.parti) { a.parti = true; w.events.push('tram'); }
        a.x += a.dir * 1250 * dt;
        for (const b of w.bots) {
          if (!b.alive || a.deja.has(b)) continue;
          if (b.x > a.x - R && b.x < a.x + L + R && b.y > rail - H + 4 && b.y - 2 * R < rail) {
            a.deja.add(b);
            cogne(w, b, 22, a.dir * 1000, -600, a.dir * 10);
            w.shake = Math.min(1, w.shake + 0.5);
            popup(w, b.x, b.y - 90, 'Éjecté par le tram !');
          }
        }
        for (const o of w.objets) {
          if (o.x > a.x && o.x < a.x + L && o.y > rail - H) { o.vx = a.dir * 900; o.vy = -420; o.sol = false; reveille(o); }
        }
        return dir > 0 ? a.x < G.W + 100 : a.x + L > -100;
      };
      a.draw = (c) => dessinTram(c, a.x, rail, L, H, a.dir, w.time);
      w.acteurs.push(a);
    },

    // Alep : un énorme missile tombe quelque part au hasard
    alep(w) {
      const x = xAuSol(w, []), y = sol(w, x);
      const a = { kind: 'gros-missile', x, cible: y, y: -200, vy: 0, t: 0, busy: true };
      w.events.push('sifflement');
      a.update = (dt) => {
        a.t += dt;
        if (a.t < 1.3) return true; // la cible clignote d'abord
        a.vy += 2200 * dt; a.y += a.vy * dt;
        let hit = a.y >= G.WATER || w.terrain.isSolid(a.x, a.y + 30);
        for (const b of w.bots) if (b.alive && Math.abs(w.dx(b.x, a.x)) < R + 20 && a.y + 30 > b.y - 2 * R && a.y < b.y) hit = true;
        if (hit) { w.explode(a.x, Math.min(a.y + 20, G.WATER - 10), 155, 58, -1); w.shake = 1; return false; }
        return true;
      };
      a.draw = (c) => {
        if (a.t < 1.6 && a.cible !== null) dessinCible(c, a.x, a.cible, w.time);
        if (a.t >= 1.3) dessinGrosMissile(c, a.x, a.y, w.time);
      };
      w.acteurs.push(a);
    },

    // Rue Fin : une voiture arrive, freine, et reste garée au milieu jusqu'à la fin de la partie
    ruefin(w) {
      const yb = 620, L = 190, stop = 430 + rnd() * 260; // bord gauche de la voiture une fois garée
      const depart = -L - 80, duree = 2.2;
      const a = { kind: 'voiture', x: depart, t: 0, busy: true, deja: new Set(), roue: 0 };
      w.events.push('klaxon');
      a.update = (dt) => {
        a.t += dt;
        const k = Math.min(1, a.t / duree), e = 1 - Math.pow(1 - k, 3);
        const nx = depart + (stop - depart) * e;
        a.roue += (nx - a.x) / 17; a.x = nx;
        if (!a.frein && k > 0.45) { a.frein = true; w.events.push('freinage'); }
        for (const b of w.bots) {
          if (!b.alive || a.deja.has(b)) continue;
          if (b.x > a.x - 10 && b.x < a.x + L + R && b.y > yb - 80 && b.y - 2 * R < yb) {
            a.deja.add(b);
            cogne(w, b, 14, 700, -420, 7);
          }
        }
        for (const o of w.objets) if (o.x > a.x && o.x < a.x + L + o.r && o.y > yb - 80 && o.y < yb + 10) { o.vx = 600; o.vy = -300; reveille(o); }
        if (k >= 1) {
          w.terrain.addBlock({ m: 'voiture', pts: silhouetteVoiture(a.x, yb, L) });
          degager(w);
          popup(w, a.x + L / 2, yb - 120, 'Garée !');
          return false;
        }
        return true;
      };
      a.draw = (c) => dessinVoiture(c, a.x, yb, L, a.roue);
      w.acteurs.push(a);
    },

    // Place Lehon : un ballon de basket rebondit partout et bouscule les robots
    lehon(w) {
      const o = objet(w, 'ballon', 1330, 120, -380 - rnd() * 260, -150, { vie: 8 });
      o.sol = false;
      w.events.push('ballon');
      popup(w, G.W / 2, 140, 'Panier !');
    },

    // Kumanove : un mouton surgit et fonce sur un joueur au hasard
    kumanove(w) {
      const cibles = w.alive();
      if (!cibles.length) return;
      const cible = cibles[Math.floor(rnd() * cibles.length)];
      // il arrive du côté du centre, pour pousser la cible vers le bord
      let dir = cible.x < G.W / 2 ? -1 : 1; // sens de la course
      let x = cible.x - dir * 240, y = w.terrain.surfaceY(x, cible.y);
      if (y === null || Math.abs(y - cible.y) > 50) { dir = -dir; x = cible.x - dir * 240; y = w.terrain.surfaceY(x, cible.y); }
      let vy = 0;
      if (y === null || Math.abs(y - cible.y) > 50) { x = cible.x - dir * 110; y = cible.y - 320; vy = 1; } // tombe du ciel
      const a = { kind: 'mouton', x, y, vy, dir, t: 0, busy: true, fuite: 0, pas: 0 };
      w.events.push('mouton'); w.events.push('apparait');
      w.visuals.push({ kind: 'saut', x, y });
      popup(w, x, y - 80, 'Bêêê !');
      a.update = (dt) => {
        a.t += dt;
        if (a.t < 0.5) return true; // il gratte le sol avant de foncer
        const v = a.fuite ? -260 : 430;
        a.x += a.dir * v * dt; a.pas += dt * 14;
        const sy = a.vy ? null : w.terrain.surfaceY(a.x, a.y);
        if (sy === null || Math.abs(sy - a.y) > 30) { a.vy += G.GRAV * dt; a.y += Math.max(1, a.vy) * dt; const s2 = w.terrain.surfaceY(a.x, a.y); if (s2 !== null && a.vy > 0 && Math.abs(s2 - a.y) < 12) { a.y = s2; a.vy = 0; } }
        else a.y = sy;
        if (!a.fuite && cible.alive && Math.abs(w.dx(cible.x, a.x)) < R + 30 && Math.abs(cible.y - a.y) < 45) {
          cogne(w, cible, 8, a.dir * 850, -460, a.dir * 9);
          w.events.push('mouton');
          popup(w, a.x, a.y - 80, 'BÊÊÊÊ !');
          a.fuite = a.t;
        }
        if ((a.fuite && a.t - a.fuite > 1) || a.t > 6 || a.y > G.WATER) {
          w.visuals.push({ kind: 'saut', x: a.x, y: a.y }); w.events.push('pouf');
          return false;
        }
        return true;
      };
      a.draw = (c) => dessinMouton(c, a.x, a.y, a.fuite ? -a.dir : a.dir, a.t < 0.5 ? 0 : a.pas);
      w.acteurs.push(a);
    },

    // Assilah : un gars saute du ciel pour plonger dans la mer… et tant pis pour ceux qui sont dessous
    assilah(w) {
      let x;
      const vivants = w.alive();
      if (vivants.length && rnd() < 0.55) x = vivants[Math.floor(rnd() * vivants.length)].x + (rnd() - 0.5) * 30;
      else {
        const libres = [];
        for (let k = 40; k < G.W - 40; k += 20) if (sol(w, k) === null) libres.push(k);
        x = libres.length ? libres[Math.floor(rnd() * libres.length)] : 120;
      }
      const a = { kind: 'plongeur', x, y: -120, vy: 120, t: 0, busy: true, deja: new Set(), bonk: 0 };
      w.events.push('chute_homme');
      popup(w, G.W / 2, 140, 'Youhouuu !');
      a.update = (dt) => {
        a.t += dt;
        a.vy += G.GRAV * dt; a.y += a.vy * dt;
        if (a.bonk) { a.x += a.vxb * dt; return a.t - a.bonk < 0.9; }
        for (const b of w.bots) {
          if (!b.alive || a.deja.has(b)) continue;
          if (Math.hypot(w.dx(b.x, a.x), b.y - R - a.y) < R + 26) {
            a.deja.add(b);
            cogne(w, b, 24, Math.sign(w.dx(b.x, a.x) || 1) * 320, -260, 5);
            popup(w, b.x, b.y - 110, 'Aïe !');
            a.vy *= 0.5;
          }
        }
        if (a.y + 26 >= G.WATER) {
          if (w.map.bas === 'eau') w.splash(a.x, G.WATER, 1.4);
          popup(w, a.x, G.WATER - 70, 'Plouf !');
          return false;
        }
        if (w.terrain.isSolid(a.x, a.y + 30)) { // raté, il tombe sur le sol
          a.bonk = a.t; a.vy = -380; a.vxb = (rnd() < 0.5 ? -1 : 1) * 120;
          popup(w, a.x, a.y - 60, 'Oups !');
          w.events.push('atterrit');
        }
        return a.y < G.H + 200;
      };
      a.draw = (c) => { if (!(a.bonk && a.t - a.bonk > 0.75)) dessinPlongeur(c, a.x, a.y, a.bonk ? a.t * 9 : Math.sin(a.t * 5) * 0.12, w.time); };
      w.acteurs.push(a);
    },

    // Andalousia : un serveur apparaît, pose une grande bouteille, et repart. La bouteille reste.
    andalousia(w) {
      let best = null;
      for (let i = 0; i < 40; i++) {
        const x = 260 + rnd() * (G.W - 520), y = sol(w, x);
        if (y === null) continue;
        let place = true;
        for (let k = 4; k < 270 && place; k += 6) if (w.terrain.isSolid(x, y - k) || w.terrain.isSolid(x + 96, y - k)) place = false;
        if (!place || w.terrain.isSolid(x + 96, y + 3) === false) continue;
        const d = Math.min(...w.alive().map((b) => Math.abs(b.x - x)), 999);
        if (!best || d > best.d) best = { x, y, d };
        if (d > 160) break;
      }
      if (!best) return;
      const a = { kind: 'serveur', x: best.x, y: best.y, t: 0, busy: true };
      w.events.push('apparait');
      w.visuals.push({ kind: 'saut', x: a.x, y: a.y });
      a.update = (dt) => {
        a.t += dt;
        if (!a.pose && a.t > 0.9) {
          a.pose = true;
          objet(w, 'bouteille', a.x + 48 * SERV, a.y - 60 * SERV, 0, 0);
          popup(w, a.x, a.y - 300, 'Santé !');
        }
        if (a.t > 2) { w.visuals.push({ kind: 'saut', x: a.x, y: a.y }); w.events.push('pouf'); return false; }
        return true;
      };
      a.draw = (c) => dessinServeur(c, a.x, a.y, a.t, a.pose);
      w.acteurs.push(a);
    },

    // Chaussée de Gand : livraison ! Des cartons tombent et restent comme nouveaux abris (cassables)
    gand(w) {
      const n = 4 + (rnd() < 0.5 ? 1 : 0), pris = [];
      popup(w, G.W / 2, 140, 'Livraison !');
      w.events.push('klaxon');
      for (let i = 0; i < n; i++) {
        const x = xAuSol(w, pris, 150); pris.push(x);
        w.programme.push({ t: w.resolveTime + 0.4 + i * 0.45, fn: () => objet(w, 'carton', x, -40, (rnd() - 0.5) * 60, 80) });
      }
    },

    // Heusden : un grand coup de vent pendant toute la manche (missiles déviés, robots poussés)
    heusden(w) {
      const dir = rnd() < 0.5 ? -1 : 1;
      w.vent = dir * (260 + rnd() * 120);
      w.ventManches = 1; // le vent continue pendant la manche suivante (missiles déviés)
      w.events.push('vent');
      popup(w, G.W / 2, 140, dir > 0 ? 'Coup de vent →' : '← Coup de vent');
      for (const b of w.bots) if (b.alive) { b.vx += dir * 320 * b.robot.lest.knock; b.vy -= 160; b.grounded = false; b.y -= 2; }
      for (const o of w.objets) { o.vx += dir * 300 / o.masse; reveille(o); }
      const a = { kind: 'vent', t: 0, busy: false, dir, traits: Array.from({ length: 26 }, () => ({ x: rnd() * G.W, y: 60 + rnd() * 700, v: 900 + rnd() * 700, l: 40 + rnd() * 90, f: rnd() < 0.3 })) };
      a.update = (dt) => { a.t += dt; for (const s of a.traits) { s.x += a.dir * s.v * dt; if (s.x > G.W + 150) s.x -= G.W + 300; if (s.x < -150) s.x += G.W + 300; } return w.vent !== 0; };
      a.draw = (c) => dessinVent(c, a, w.time);
      w.acteurs.push(a);
    },

    // Rue d'Asc : la grue lâche un conteneur (indestructible) qui écrase ce qu'il y a dessous
    asc(w) {
      const vivants = w.alive();
      let cx = vivants.length && rnd() < 0.5 ? vivants[Math.floor(rnd() * vivants.length)].x : xAuSol(w, []);
      cx = G.clamp(cx, 260, G.W - 260);
      const L = 170, H = 74;
      const a = { kind: 'conteneur', x: cx - L / 2, y: 20, vy: 0, t: 0, busy: true, deja: new Set() };
      w.events.push('clink');
      a.update = (dt) => {
        a.t += dt;
        if (a.t < 1.2) return true; // il se balance au bout du câble
        if (!a.lache) { a.lache = true; w.events.push('clink'); }
        a.vy += G.GRAV * 1.3 * dt; a.y += a.vy * dt;
        for (const b of w.bots) {
          if (!b.alive || a.deja.has(b)) continue;
          if (b.x > a.x - R && b.x < a.x + L + R && a.y + H > b.y - 2 * R && a.y < b.y) {
            a.deja.add(b);
            const s = b.x < a.x + L / 2 ? -1 : 1;
            cogne(w, b, 35, s * 520, -320, s * 6);
            popup(w, b.x, b.y - 110, 'Écrasé !');
          }
        }
        // touche le sol ?
        for (const px of [a.x + 12, a.x + L / 2, a.x + L - 12]) {
          if (w.terrain.isSolid(px, a.y + H)) {
            let yb = a.y + H;
            while (w.terrain.isSolid(px, yb - 1) && yb > a.y) yb--;
            w.terrain.addBlock({ m: 'conteneur', x: a.x, y: yb - H + 3, w: L, h: H });
            degager(w);
            w.events.push('conteneur'); w.events.push('atterrit');
            w.shake = Math.min(1, w.shake + 0.6);
            w.visuals.push({ kind: 'saut', x: a.x + L / 2, y: yb });
            return false;
          }
        }
        return a.y < G.H + 100;
      };
      a.draw = (c) => dessinConteneur(c, a.x, a.y, L, H, a.lache ? 0 : Math.sin(w.time * 3) * 0.05, !a.lache);
      w.acteurs.push(a);
    }
  };

  // ------------------------------------------------------------------
  // Ce que le monde appelle
  // ------------------------------------------------------------------
  G.Events = {
    liste: EVENTS, pluieDeBombes, sandwichs, // pratique pour tester dans la console
    // au début de chaque manche : on décide ce qui va se passer. Renvoie les alertes à afficher.
    prepare(w, round) {
      const entre = (a, b) => a + Math.floor(rnd() * (b - a + 1));
      const p = w.calendrier || (w.calendrier = {
        bombes: 2 + (rnd() < 0.5 ? 1 : 0), event: TOUS_LES_N_ROUNDS_EVENEMENT,
        sandwich: 2 + Math.floor(rnd() * 3), bonus: entre(BONUS_TOUS_LES[0], BONUS_TOUS_LES[1])
      });
      w.programme = [];
      if (w.ventManches > 0) w.ventManches--; else w.vent = 0;
      w.acteurs = w.acteurs.filter((a) => a.busy || (a.kind === 'vent' && w.vent !== 0));
      const alertes = [];
      let evenement = false;
      if (round >= p.event) {
        p.event += TOUS_LES_N_ROUNDS_EVENEMENT;
        const ev = EVENTS[w.map.id];
        if (ev) { evenement = true; w.programme.push({ t: 0.8, fn: () => ev(w) }); alertes.push('evenement'); }
      }
      if (round >= p.bombes) {
        if (evenement) p.bombes = round + 1; // pas les deux en même temps
        else { p.bombes = round + 2 + (rnd() < 0.5 ? 1 : 0); pluieDeBombes(w); alertes.push('grenade'); }
      }
      if (SANDWICHS.includes(w.map.id) && round >= p.sandwich) {
        p.sandwich = round + 2 + Math.floor(rnd() * 3);
        sandwichs(w);
        alertes.push('sandwich');
      }
      if (round >= p.bonus) {
        p.bonus = round + entre(BONUS_TOUS_LES[0], BONUS_TOUS_LES[1]);
        w.programme.push({ t: 0.5, fn: () => G.Bonus.lacher(w) });
        alertes.push('bonus');
      }
      return alertes;
    },

    // reste-t-il quelque chose de prévu pour la fin de cette manche ?
    prevu(w) {
      return w.programme.some((p) => !p.fait);
    },

    start(w) {
      for (const o of w.objets) if (o.kind === 'ballon') o.vie = Math.max(o.vie, 0);
    },

    update(w, dt) {
      // ce qui était prévu pour cette manche
      if (w.phase === 'evenement') for (const p of w.programme) if (!p.fait && w.resolveTime >= p.t) { p.fait = true; p.fn(); }
      // personnages
      w.acteurs = w.acteurs.filter((a) => a.update(dt) !== false);
      // objets
      for (const o of w.objets) {
        stepObjet(w, o, dt);
        if (o.choc) {
          if (o.kind === 'ballon') w.events.push('ballon');
          else if (o.kind === 'grenade' || o.kind === 'mine') w.events.push('clink');
          else if (o.kind === 'bouteille') w.events.push('bouteille');
          o.choc = 0;
        }
        if (o.kind === 'grenade' && o.meche === undefined && (o.sol || o.dodo)) o.meche = 3;
        if (o.meche !== undefined) {
          const avant = Math.ceil(o.meche);
          o.meche -= dt;
          if (Math.ceil(o.meche) !== avant && o.meche > 0) w.events.push('meche');
          if (o.meche <= 0 && !o.mort) boumObjet(w, o);
        }
        if (o.kind === 'ballon') { o.vie -= dt; if (o.vie <= 0) { o.mort = true; w.visuals.push({ kind: 'saut', x: o.x, y: o.y + o.r }); w.events.push('pouf'); } }
        if (o.kind === 'carton' && !o.mort && (o.sol || o.dodo) && Math.abs(o.vx) + Math.abs(o.vy) < 90) {
          o.mort = true;
          const bas = o.y + o.r + 2;
          w.terrain.addBlock({ m: 'carton', x: o.x - 28, y: bas - 48, w: 56, h: 48 });
          degager(w);
          w.events.push('atterrit');
        }
        if (o.y - o.r > G.WATER) {
          o.mort = true;
          if (w.map.bas === 'eau') w.splash(o.x, G.WATER, 0.6);
        }
        if (!w.map.wrap && (o.x < -200 || o.x > G.W + 200)) o.mort = true;
      }
      // contacts robots <-> objets
      for (const b of w.bots) {
        if (!b.alive) continue;
        const cx = b.x, cy = b.y - R, k = b.robot.lest.knock, imB = k / 2.2;
        for (const o of w.objets) {
          if (o.mort) continue;
          for (const q of cercles(o)) {
            const dx = w.dx(cx, q.x), dy = cy - q.y, d = Math.hypot(dx, dy), min = R + q.r;
            if (d >= min || d < 0.01) continue;
            if (o.kind === 'mine') { boumObjet(w, o); break; }
            if (o.kind === 'sandwich') {
              o.mort = true;
              const gain = Math.min(PV_SANDWICH, b.maxHp - b.hp);
              b.hp += gain;
              popup(w, b.x, b.y - 100, gain > 0 ? '+' + gain + ' PV' : 'Miam !', '#bfe8ff');
              w.events.push('miam');
              break;
            }
            const nx = dx / d, ny = dy / d, imO = 1 / o.masse, tot = imB + imO, over = min - d;
            const mb = (over * imB) / tot;
            if (!w.wallHit(b.x + nx * mb, b.y, Math.sign(nx) || 1)) b.x += nx * mb;
            b.y += Math.min(0, ny * mb);
            o.x -= nx * (over * imO) / tot; o.y -= ny * (over * imO) / tot;
            const vrel = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
            if (vrel < -20) {
              const e = o.kind === 'ballon' ? 0.9 : 0.4, j = (-(1 + e) * vrel) / tot;
              b.vx += j * imB * nx; b.vy += j * imB * ny;
              o.vx -= j * imO * nx; o.vy -= j * imO * ny;
              if (j * imB > 60) { b.grounded = false; b.y -= 1; }
              if (o.kind === 'bouteille' && !o.couchee && j * imO > 300) { o.couchee = true; o.cote = -Math.sign(nx) || 1; }
              reveille(o);
            }
          }
        }
      }
      // une bombe qui explose en pousse d'autres : on boucle tant qu'il y a des morts
      if (w.objets.some((o) => o.mort)) w.objets = w.objets.filter((o) => !o.mort);
    },

    busy(w) {
      return w.acteurs.some((a) => a.busy) || (w.phase === 'evenement' && w.programme.some((p) => !p.fait)) ||
        w.objets.some((o) => (!o.dodo && o.kind !== 'ballon') || o.meche !== undefined || o.kind === 'ballon');
    },

    // la manche dure trop longtemps : on termine tout proprement
    timeout(w) {
      if (w.phase === 'evenement') for (const p of w.programme) if (!p.fait) { p.fait = true; }
      for (const a of w.acteurs) if (a.kind === 'voiture') { a.t = 99; a.update(0); }
      w.acteurs = [];
      for (const o of [...w.objets]) {
        if (o.kind === 'grenade') boumObjet(w, o);
        if (o.kind === 'ballon') o.mort = true;
        o.dodo = true; o.vx = o.vy = 0;
      }
      w.objets = w.objets.filter((o) => !o.mort);
    },

    // une explosion pousse les objets (une bombe touchée par un tir peut s'envoler)
    souffle(w, x, y, rayon) {
      for (const o of w.objets) {
        if (o.mort) continue;
        const dx = w.dx(o.x, x), dy = o.y - y, d = Math.hypot(dx, dy), reach = rayon * 1.5 + o.r;
        if (d >= reach) continue;
        const f = 1 - d / reach, nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
        const imp = (560 * f) / o.masse;
        o.vx += nx * imp; o.vy += ny * imp - (220 * f) / o.masse;
        o.vrot += nx * 8 * f;
        o.sol = false; reveille(o);
        if (o.kind === 'bouteille' && !o.couchee && imp > 65) { o.couchee = true; o.cote = Math.sign(nx) || 1; }
      }
    },

    // un missile touche-t-il un objet ?
    touchePiece(w, x, y) {
      for (const o of w.objets) {
        if (o.kind === 'sandwich') continue;
        for (const q of cercles(o)) if (Math.hypot(w.dx(x, q.x), y - q.y) < q.r + 3) return true;
      }
      return false;
    },

    // ---------- dessin ----------
    drawObjets(c, w) {
      for (const o of w.objets) dessinObjet(c, o, w.time);
    },
    drawActeurs(c, w) {
      for (const a of w.acteurs) a.draw(c);
    }
  };

  // ------------------------------------------------------------------
  // Dessins
  // ------------------------------------------------------------------
  function dessinObjet(c, o, t) {
    c.save(); c.translate(o.x, o.y);
    c.lineJoin = 'round';
    if (o.kind === 'grenade') {
      c.save(); c.rotate(o.rot);
      c.beginPath(); c.arc(0, 0, o.r, 0, TAU); ink(c, '#2b2f3e', 3);
      c.beginPath(); c.arc(-4, -5, o.r * 0.38, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
      rr(c, -5, -o.r - 6, 10, 7, 2); ink(c, '#8d96ab', 2.5);
      c.beginPath(); c.moveTo(0, -o.r - 6); c.quadraticCurveTo(7, -o.r - 14, 3, -o.r - 19); c.lineWidth = 3; c.strokeStyle = '#c9a56a'; c.stroke();
      c.restore();
      // étincelle de la mèche (dans le repère tourné)
      const a = o.rot - Math.PI / 2, d = o.r + 19;
      const sx = Math.cos(a) * d + Math.cos(o.rot) * 3, sy = Math.sin(a) * d + Math.sin(o.rot) * 3;
      for (let i = 0; i < 5; i++) {
        const q = (t * 23 + i * 1.3) % TAU;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(q) * 8, sy + Math.sin(q) * 8); c.lineWidth = 2.5; c.strokeStyle = i % 2 ? '#ffe36e' : '#ff8a2a'; c.stroke();
      }
      if (o.meche !== undefined) {
        const n = Math.max(1, Math.ceil(o.meche)), pulse = 1 + 0.25 * Math.max(0, Math.sin(t * 14));
        c.save(); c.translate(0, -o.r - 34); c.scale(pulse, pulse);
        c.font = '900 22px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 6; c.strokeStyle = INK; c.strokeText(n, 0, 0); c.fillStyle = n === 1 ? '#ff5d5d' : '#ffe36e'; c.fillText(n, 0, 0);
        c.restore();
      }
    } else if (o.kind === 'mine') {
      c.save(); c.rotate(o.rot);
      for (let i = 0; i < 6; i++) { // picots
        const a = (i / 6) * TAU;
        c.save(); c.rotate(a); rr(c, -3.5, -o.r - 7, 7, 10, 2); ink(c, '#a7aec0', 2.5); c.restore();
      }
      c.beginPath(); c.arc(0, 0, o.r, 0, TAU); ink(c, '#4a4f60', 3);
      c.beginPath(); c.arc(-5, -6, o.r * 0.35, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fill();
      c.restore();
      const on = Math.sin(t * 8) > 0;
      c.beginPath(); c.arc(0, 0, 6, 0, TAU); ink(c, on ? '#ff3b3b' : '#7a1c1c', 2.5);
      if (on) { c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fillStyle = 'rgba(255,60,60,0.25)'; c.fill(); }
    } else if (o.kind === 'ballon') {
      c.globalAlpha = o.vie < 0.6 ? Math.max(0, o.vie / 0.6) : 1;
      c.rotate(o.rot);
      c.beginPath(); c.arc(0, 0, o.r, 0, TAU); ink(c, '#f08a2c', 3);
      c.lineWidth = 2.5; c.strokeStyle = INK;
      c.beginPath(); c.moveTo(-o.r, 0); c.lineTo(o.r, 0); c.moveTo(0, -o.r); c.lineTo(0, o.r); c.stroke();
      c.beginPath(); c.arc(-o.r * 1.15, 0, o.r * 0.75, -0.9, 0.9); c.stroke();
      c.beginPath(); c.arc(o.r * 1.15, 0, o.r * 0.75, Math.PI - 0.9, Math.PI + 0.9); c.stroke();
      c.beginPath(); c.arc(-6, -7, 5, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fill();
    } else if (o.kind === 'sandwich') {
      c.rotate(o.sol || o.dodo ? 0 : o.rot);
      c.translate(0, 3);
      c.beginPath(); c.ellipse(0, -6, 19, 9, 0, Math.PI, TAU); c.closePath(); ink(c, '#e0a34f', 2.5); // pain du dessus
      c.fillStyle = '#fff3c8'; for (const sx of [-8, 0, 8]) { c.beginPath(); c.ellipse(sx, -11, 2, 1, 0, 0, TAU); c.fill(); }
      rr(c, -20, -6, 40, 5, 2); ink(c, '#6fcf4a', 2);   // salade
      rr(c, -18, -2, 36, 5, 2); ink(c, '#e8453c', 2);   // tomate
      rr(c, -19, 2, 38, 6, 3); ink(c, '#d08b45', 2.5);  // pain du dessous
      const bob = Math.sin(t * 4) * 3;
      c.font = '900 13px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center';
      c.lineWidth = 4; c.strokeStyle = INK; c.strokeText('+PV', 0, -24 + bob); c.fillStyle = '#8cff6b'; c.fillText('+PV', 0, -24 + bob);
    } else if (o.kind === 'bouteille') {
      c.scale(BOUT, BOUT);
      if (o.couchee) { c.rotate(o.cote * Math.PI / 2); c.translate(0, 42); }
      dessinBouteille(c);
    } else if (o.kind === 'carton') {
      c.rotate(o.rot * 0.3);
      rr(c, -28, -24, 56, 48, 3); ink(c, '#c28f55', 3);
      c.fillStyle = '#d9a96b'; c.fillRect(-26, -22, 52, 7);
      c.fillStyle = 'rgba(230,220,180,0.8)'; c.fillRect(-6, -24, 12, 26);
    }
    c.restore();
  }

  // bouteille debout : la base est au point (0, 19)
  function dessinBouteille(c) {
    c.beginPath();
    c.moveTo(-19, 19); c.lineTo(-19, -50); c.quadraticCurveTo(-19, -66, -8, -76); c.lineTo(-8, -96);
    c.lineTo(8, -96); c.lineTo(8, -76); c.quadraticCurveTo(19, -66, 19, -50); c.lineTo(19, 19); c.closePath();
    const g = c.createLinearGradient(-19, 0, 19, 0); g.addColorStop(0, '#2f8f4a'); g.addColorStop(0.35, '#59c46f'); g.addColorStop(1, '#1f6a35');
    ink(c, g, 3.5);
    rr(c, -10, -104, 20, 10, 3); ink(c, '#e8453c', 3); // bouchon
    rr(c, -19, -30, 38, 30, 2); ink(c, '#fff3c8', 2.5); // étiquette
    c.font = '900 11px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#e8453c'; c.fillText('SODA', 0, -11);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-13, -62, 5, 26); c.fillRect(-13, 4, 5, 10);
  }

  function silhouetteVoiture(x, yb, L) {
    return [[x + 4, yb + 10], [x + 4, yb - 40], [x + 30, yb - 46], [x + 58, yb - 80], [x + 136, yb - 80], [x + 162, yb - 46], [x + L - 4, yb - 40], [x + L - 4, yb + 10]];
  }
  // voiture vue de côté ; yb = niveau du sol sous les roues
  function dessinVoiture(c, x, yb, L, roue) {
    c.save(); c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x + 6, yb - 10); c.lineTo(x + 6, yb - 38); c.quadraticCurveTo(x + 8, yb - 46, x + 32, yb - 48);
    c.lineTo(x + 60, yb - 80); c.lineTo(x + 134, yb - 80); c.lineTo(x + 160, yb - 48);
    c.quadraticCurveTo(x + L - 6, yb - 46, x + L - 6, yb - 34); c.lineTo(x + L - 6, yb - 10); c.closePath();
    const g = c.createLinearGradient(0, yb - 80, 0, yb - 10); g.addColorStop(0, '#5fd0d6'); g.addColorStop(1, '#258890');
    ink(c, g, 3.5);
    // vitres
    c.beginPath(); c.moveTo(x + 66, yb - 74); c.lineTo(x + 94, yb - 74); c.lineTo(x + 94, yb - 50); c.lineTo(x + 46, yb - 50); c.closePath(); ink(c, '#cdeeff', 2.5);
    c.beginPath(); c.moveTo(x + 102, yb - 74); c.lineTo(x + 130, yb - 74); c.lineTo(x + 150, yb - 50); c.lineTo(x + 102, yb - 50); c.closePath(); ink(c, '#cdeeff', 2.5);
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x + 70, yb - 70, 6, 16);
    // phares, pare-chocs
    rr(c, x + L - 16, yb - 38, 10, 9, 3); ink(c, '#fff3a6', 2);
    rr(c, x + 6, yb - 36, 8, 8, 2); ink(c, '#ff5d5d', 2);
    rr(c, x + 2, yb - 20, L - 4, 10, 4); ink(c, '#c8ced8', 2.5);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 98, yb - 46, 3, 30);
    // roues
    for (const wx of [x + 42, x + L - 42]) {
      c.beginPath(); c.arc(wx, yb - 6, 17, 0, TAU); ink(c, '#2a2d38', 3);
      c.beginPath(); c.arc(wx, yb - 6, 8, 0, TAU); ink(c, '#c8ced8', 2);
      c.save(); c.translate(wx, yb - 6); c.rotate(roue || 0);
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.moveTo(0, -8); c.lineTo(0, 8); c.stroke();
      c.restore();
    }
    c.restore();
  }
  G.dessinVoiture = dessinVoiture;

  function dessinTram(c, x, rail, L, H, dir, t) {
    c.save(); c.lineJoin = 'round';
    // caténaire et pantographe
    c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x + L * 0.45, rail - H); c.lineTo(x + L * 0.5, rail - H - 30); c.lineTo(x + L * 0.55, rail - H); c.stroke();
    // deux voitures
    const seg = L / 2;
    for (let s = 0; s < 2; s++) {
      const x0 = x + s * seg + (s ? 4 : 0), w = seg - 4;
      const nez = (dir > 0 && s === 1) || (dir < 0 && s === 0);
      c.beginPath();
      if (nez && dir > 0) { c.moveTo(x0, rail - 8); c.lineTo(x0, rail - H); c.lineTo(x0 + w - 30, rail - H); c.quadraticCurveTo(x0 + w, rail - H + 8, x0 + w, rail - 40); c.lineTo(x0 + w, rail - 8); }
      else if (nez && dir < 0) { c.moveTo(x0 + w, rail - 8); c.lineTo(x0 + w, rail - H); c.lineTo(x0 + 30, rail - H); c.quadraticCurveTo(x0, rail - H + 8, x0, rail - 40); c.lineTo(x0, rail - 8); }
      else { c.rect(x0, rail - H, w, H - 8); }
      c.closePath();
      ink(c, '#f2efe6', 4);
      c.fillStyle = '#d63a3a'; c.fillRect(x0 + 2, rail - 40, w - 4, 16);
      c.fillStyle = '#3a3f52'; c.fillRect(x0 + 2, rail - 22, w - 4, 10);
      for (let wx = x0 + 22; wx < x0 + w - 40; wx += 52) { rr(c, wx, rail - H + 16, 38, 34, 5); ink(c, '#a9dcf5', 2.5); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(wx + 6, rail - H + 20, 5, 24); }
      for (const rx of [x0 + 40, x0 + w - 40]) { c.beginPath(); c.arc(rx, rail - 6, 11, 0, TAU); ink(c, '#2a2d38', 3); }
    }
    // phare avant
    const fx = dir > 0 ? x + L - 12 : x + 12;
    c.beginPath(); c.arc(fx, rail - 50, 7, 0, TAU); ink(c, '#fff3a6', 2.5);
    c.restore();
  }

  function dessinCible(c, x, y, t) {
    const on = Math.sin(t * 16) > -0.2;
    c.save(); c.translate(x, y - 4);
    c.globalAlpha = on ? 1 : 0.4;
    c.lineWidth = 7; c.strokeStyle = INK;
    c.beginPath(); c.ellipse(0, 0, 60, 16, 0, 0, TAU); c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#ff3b3b';
    c.beginPath(); c.ellipse(0, 0, 60, 16, 0, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(0, 0, 28, 7, 0, 0, TAU); c.stroke();
    c.font = '900 40px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center';
    c.lineWidth = 7; c.strokeStyle = INK; c.strokeText('!', 0, -30); c.fillStyle = '#ff3b3b'; c.fillText('!', 0, -30);
    c.restore();
  }

  function dessinGrosMissile(c, x, y, t) {
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    const fl = 30 + Math.sin(t * 50) * 10;
    c.beginPath(); c.moveTo(-14, -70); c.lineTo(0, -70 - fl - 20); c.lineTo(14, -70); c.closePath(); c.fillStyle = '#ff8a2a'; c.fill();
    c.beginPath(); c.moveTo(-8, -70); c.lineTo(0, -70 - fl); c.lineTo(8, -70); c.closePath(); c.fillStyle = '#fff07a'; c.fill();
    c.beginPath(); c.moveTo(-14, -60); c.lineTo(-30, -82); c.lineTo(-14, -40); c.closePath(); ink(c, '#ff5d5d', 3);
    c.beginPath(); c.moveTo(14, -60); c.lineTo(30, -82); c.lineTo(14, -40); c.closePath(); ink(c, '#ff5d5d', 3);
    rr(c, -16, -72, 32, 80, 14); const g = c.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#5a6175'); g.addColorStop(0.4, '#d9dee8'); g.addColorStop(1, '#5a6175'); ink(c, g, 3.5);
    c.beginPath(); c.moveTo(-16, 4); c.quadraticCurveTo(0, 46, 16, 4); c.closePath(); ink(c, '#ff5d5d', 3.5);
    c.fillStyle = '#ffd23f'; c.fillRect(-15, -30, 30, 8);
    c.restore();
  }

  function dessinMouton(c, x, y, dir, pas) {
    c.save(); c.translate(x, y); c.scale(dir * 1.45, 1.45); c.lineJoin = 'round';
    // pattes
    for (const [lx, ph] of [[-16, 0], [-6, Math.PI], [10, Math.PI], [20, 0]]) {
      const a = Math.sin(pas + ph) * 0.5;
      c.save(); c.translate(lx, -18); c.rotate(a); rr(c, -3.5, 0, 7, 19, 3); ink(c, '#2a2d38', 2.5); c.restore();
    }
    // laine
    c.beginPath();
    for (const [bx, by, br] of [[-22, -32, 13], [-8, -40, 15], [8, -40, 15], [20, -32, 13], [-12, -24, 13], [6, -24, 14]]) { c.moveTo(bx + br, by); c.arc(bx, by, br, 0, TAU); }
    ink(c, '#f6f3ea', 3);
    // tête
    c.save(); c.translate(30, -38); c.rotate(0.25);
    c.beginPath(); c.ellipse(0, 0, 12, 15, 0, 0, TAU); ink(c, '#2a2d38', 3);
    c.beginPath(); c.ellipse(-9, -10, 8, 4, -0.6, 0, TAU); ink(c, '#2a2d38', 2.5); // oreille
    c.beginPath(); c.arc(4, -4, 4, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(5, -4, 2, 0, TAU); c.fillStyle = INK; c.fill();
    c.restore();
    c.beginPath(); c.arc(-4, -50, 9, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
    c.restore();
  }

  function dessinPlongeur(c, x, y, ang, t) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(1.35, 1.35); c.lineJoin = 'round'; c.lineCap = 'round';
    // tête en bas, bras tendus vers le bas
    c.lineWidth = 8; c.strokeStyle = INK;
    c.beginPath(); c.moveTo(-6, -8); c.lineTo(-4, 30); c.moveTo(6, -8); c.lineTo(4, 30); c.stroke();
    c.lineWidth = 5; c.strokeStyle = '#f2c29a';
    c.beginPath(); c.moveTo(-6, -8); c.lineTo(-4, 30); c.moveTo(6, -8); c.lineTo(4, 30); c.stroke();
    rr(c, -12, -40, 24, 36, 9); ink(c, '#f2c29a', 3);        // corps
    rr(c, -12, -46, 24, 14, 4); ink(c, '#e8453c', 3);        // maillot
    c.fillStyle = '#ffffff'; c.fillRect(-12, -41, 24, 3);
    // jambes (en haut, elles battent)
    const k = Math.sin(t * 18) * 4;
    c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.moveTo(-5, -46); c.lineTo(-7 + k, -74); c.moveTo(5, -46); c.lineTo(7 - k, -74); c.stroke();
    c.lineWidth = 6; c.strokeStyle = '#f2c29a'; c.beginPath(); c.moveTo(-5, -46); c.lineTo(-7 + k, -74); c.moveTo(5, -46); c.lineTo(7 - k, -74); c.stroke();
    // tête
    c.beginPath(); c.arc(0, 4, 12, 0, TAU); ink(c, '#f2c29a', 3);
    c.beginPath(); c.arc(0, 12, 9, 0.2, Math.PI - 0.2); c.fillStyle = '#4a2c1c'; c.fill(); // cheveux (vers le bas)
    c.beginPath(); c.arc(-4, 1, 1.8, 0, TAU); c.arc(4, 1, 1.8, 0, TAU); c.fillStyle = INK; c.fill();
    c.beginPath(); c.ellipse(0, -5, 4, 3, 0, 0, TAU); c.fillStyle = INK; c.fill(); // bouche grande ouverte
    c.restore();
  }

  function dessinServeur(c, x, y, t, pose) {
    c.save(); c.translate(x, y); c.scale(SERV, SERV); c.lineJoin = 'round'; c.lineCap = 'round';
    const alpha = t < 0.15 ? t / 0.15 : t > 1.85 ? Math.max(0, (2 - t) / 0.15) : 1;
    c.globalAlpha = alpha;
    // jambes
    rr(c, -12, -46, 10, 46, 3); ink(c, '#23263a', 2.5); rr(c, 2, -46, 10, 46, 3); ink(c, '#23263a', 2.5);
    // corps : chemise blanche + gilet noir
    rr(c, -17, -96, 34, 54, 8); ink(c, '#ffffff', 3);
    c.beginPath(); c.moveTo(-17, -88); c.lineTo(-4, -60); c.lineTo(-17, -46); c.closePath(); c.fillStyle = '#23263a'; c.fill();
    c.beginPath(); c.moveTo(17, -88); c.lineTo(4, -60); c.lineTo(17, -46); c.closePath(); c.fillStyle = '#23263a'; c.fill();
    c.beginPath(); c.moveTo(-6, -96); c.lineTo(0, -91); c.lineTo(6, -96); c.lineTo(6, -88); c.lineTo(0, -91); c.lineTo(-6, -88); c.closePath(); c.fillStyle = '#e8453c'; c.fill(); // nœud papillon
    // bras : il tend la bouteille puis fait coucou
    c.lineWidth = 7; c.strokeStyle = INK;
    const salut = pose ? Math.sin(t * 12) * 0.5 : 0;
    c.beginPath(); c.moveTo(-15, -88); c.lineTo(-24, -60); c.stroke();
    c.save(); c.translate(15, -88); c.rotate(pose ? -2.2 + salut : -1.2);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.stroke();
    c.beginPath(); c.arc(0, 33, 5, 0, TAU); ink(c, '#f2c29a', 2);
    c.restore();
    c.lineWidth = 4; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(-15, -88); c.lineTo(-24, -60); c.stroke();
    // tête
    c.beginPath(); c.arc(0, -112, 15, 0, TAU); ink(c, '#f2c29a', 3);
    c.beginPath(); c.arc(0, -118, 15, Math.PI, TAU); c.fillStyle = '#2a1c14'; c.fill();
    c.beginPath(); c.arc(-5, -112, 2, 0, TAU); c.arc(5, -112, 2, 0, TAU); c.fillStyle = INK; c.fill();
    c.beginPath(); c.moveTo(-9, -104); c.quadraticCurveTo(0, -108, 9, -104); c.lineWidth = 4; c.strokeStyle = '#2a1c14'; c.stroke(); // moustache
    c.restore();
    c.globalAlpha = 1;
    // la bouteille dans la main avant d'être posée
    if (!pose && t > 0.2) { c.save(); c.translate(x + 40 * SERV, y - 74 * SERV); c.scale(0.55 * SERV, 0.55 * SERV); dessinBouteille(c); c.restore(); }
  }

  function dessinConteneur(c, x, y, L, H, ang, pendu) {
    c.save();
    if (pendu) {
      c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x + L / 2, -300); c.lineTo(x + L / 2, y - 26); c.stroke();
      c.beginPath(); c.moveTo(x + L / 2, y - 26); c.lineTo(x + 14, y); c.moveTo(x + L / 2, y - 26); c.lineTo(x + L - 14, y); c.lineWidth = 3; c.stroke();
      c.beginPath(); c.arc(x + L / 2, y - 26, 6, 0, TAU); ink(c, '#ffd23f', 2.5);
    }
    c.translate(x + L / 2, y + H / 2); c.rotate(ang); c.translate(-L / 2, -H / 2);
    rr(c, 0, 0, L, H, 3); ink(c, '#c8473a', 4);
    c.fillStyle = 'rgba(0,0,0,0.22)'; for (let k = 8; k < L - 4; k += 14) c.fillRect(k, 6, 5, H - 12);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, 6, L, 3);
    c.restore();
  }

  function dessinVent(c, a, t) {
    c.save(); c.lineCap = 'round';
    for (const s of a.traits) {
      if (s.f) { // feuille
        c.save(); c.translate(s.x, s.y + Math.sin(t * 6 + s.y) * 10); c.rotate(t * 8 + s.y);
        c.beginPath(); c.ellipse(0, 0, 7, 3.5, 0, 0, TAU); c.fillStyle = '#6fbf4a'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
        c.restore();
      } else {
        c.globalAlpha = 0.55; c.strokeStyle = '#ffffff'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - a.dir * s.l, s.y); c.stroke();
        c.globalAlpha = 1;
      }
    }
    c.restore();
  }
})(window.G);
