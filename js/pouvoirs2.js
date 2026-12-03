// ===================== POUVOIRS DES 16 NOUVEAUX ROBOTS =====================
// Même principe que js/pouvoirs.js : nom, icone, visee, lancer, apercu, ia.
// Les robots qui les utilisent sont dans js/robots.js (de Mortier à Chewing).
// Les textes des fiches sont tout en bas, dans G.DESC_POUVOIRS.
// ==========================================================================
(function (G) {
  const R = G.BOT_R, TAU = G.TAU, INK = '#161824', rnd = G.rand;

  // ---------- petits outils ----------
  const dirDe = (a) => (Math.cos(a) >= 0 ? 1 : -1);
  const dist = (w, a, o) => Math.hypot(w.dx(o.x, a.x), o.y - a.y);
  function proche(w, b, max) {
    let best = null, bd = max || Infinity;
    for (const o of w.ennemis(b)) { const d = dist(w, b, o); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  const viser = (w, b, o, dy) => Math.atan2(o.y - R + (dy || 0) - (b.y - R), w.dx(o.x, b.x));
  const versLui = (w, b, o) => (w.dx(o.x, b.x) > 0 ? -0.25 : -Math.PI + 0.25); // vise à gauche ou à droite vers o
  const autour = (b, r) => ({ zone: { x: b.x, y: b.y - R, r } });
  const cibleOu = (w, b, i) => { const o = w.bots[i]; return o && o.alive && o.equipe !== b.equipe ? o : proche(w, b); };
  const poof = (w, x, y) => w.visuals.push({ kind: 'saut', x, y });
  const flash = (w, x, y, r) => w.visuals.push({ kind: 'boum', x, y, r }); // juste l'image d'une explosion
  function solSous(w, x, y0) {
    for (let y = Math.max(-100, y0); y < G.WATER; y += 4) if (w.terrain.isSolid(w.wrapX(x), y)) return y;
    return null;
  }
  // un acteur juste pour l'image
  function effet(w, duree, draw) {
    const a = { kind: 'effet', t: 0, busy: false };
    a.update = (dt) => { a.t += dt; return a.t < duree; };
    a.draw = (c) => draw(c, Math.min(1, a.t / duree));
    w.acteurs.push(a);
  }
  // point de départ et vitesse d'un tir visé
  function depart(w, b, p, vitesse) {
    const dx = Math.cos(p.angle), dy = Math.sin(p.angle), s = p.power * G.MAX_SHOT * w.portee(b) * (vitesse || 1);
    return { x: b.x + dx * (R + 8), y: b.y - R + dy * (R + 8), vx: dx * s, vy: dy * s };
  }
  // un coup qui passe à travers les boucliers (rayons, foreuse, éclairs)
  function percer(w, o, dmg, owner, vx, vy) {
    if (!o.alive) return;
    if (w.a(o, 'brume')) { w.popup(o.x, o.y - R - 40, 'Raté !'); return; }
    dmg = Math.round(dmg * w.force(owner));
    w.blesser(o, dmg, owner);
    w.popup(o.x, o.y - R - 40, '-' + dmg, '#fff');
    if (vx || vy) { const k = o.robot.lest.knock; o.vx = vx * k; o.vy = vy * Math.min(1, k * 1.5); o.grounded = false; o.y -= 2; }
    w.events.push('touche');
  }
  // pousser sans faire mal (le poids compte)
  function pousser(w, o, vx, vy) {
    if (!o.alive || w.a(o, 'brume')) return;
    const k = o.robot.lest.knock;
    o.vx = vx * k; o.vy = Math.min(o.vy, 0) + vy * Math.min(1, k * 1.3);
    o.spin += Math.sign(vx) * 2 * k; o.grounded = false; o.y -= 2;
  }

  // ---------- un projectile qui rebondit (grenades, œufs, piles…) ----------
  // o : vitesse, g, rebond (0 à 1), frot, arret (explose une fois arrêté), contact (explose en touchant un ennemi),
  //     minuteur (s), rayon, degats, opts (de w.explode), boum(w, q) (à la place de l'explosion),
  //     surRebond(w, q) (à chaque gros rebond au sol ; renvoie false pour finir), dessin(c, q, t)
  function rebond(w, b, x, y, vx, vy, o) {
    const q = {
      kind: 'rebond', owner: b.i, age: 0, x, y, vx, vy, trail: [], rot: 0, calme: 0, dessin: o.dessin,
      maj(w, q, dt) {
        q.vy += G.GRAV * (o.g ?? 1) * dt;
        q.vx += w.vent * 0.5 * dt;
        const n = Math.max(1, Math.ceil((Math.hypot(q.vx, q.vy) * dt) / 3)), sdt = dt / n;
        let choc = 0, sol = false;
        for (let k = 0; k < n; k++) {
          const nx = q.x + q.vx * sdt;
          if (w.terrain.isSolid(w.wrapX(nx), q.y)) q.vx = -q.vx * (o.rebond ?? 0.5); else q.x = w.wrapX(nx);
          const ny = q.y + q.vy * sdt;
          if (w.terrain.isSolid(q.x, ny)) {
            if (q.vy > 0) {
              sol = true; choc = Math.max(choc, q.vy);
              q.vy = -q.vy * (o.rebond ?? 0.5); q.vx *= o.frot ?? 0.7;
              if (Math.abs(q.vy) < 70) q.vy = 0;
            } else q.vy = -q.vy * 0.3;
          } else q.y = ny;
        }
        if (w.terrain.isSolid(q.x, q.y)) q.y -= 3; // coincé dans le sol : on le remonte
        if (q.y > G.WATER) { w.splash(q.x, G.WATER, 0.5); return false; }
        if (!w.map.wrap && (q.x < -200 || q.x > G.W + 200)) return false;
        q.rot += (q.vx * dt) / 10;
        if (!sol) sol = w.terrain.isSolid(q.x, q.y + 4);
        q.calme = sol && Math.hypot(q.vx, q.vy) < 50 ? q.calme + dt : 0;
        const boum = () => {
          if (o.boum) o.boum(w, q);
          else w.explode(q.x, q.y - 4, o.rayon, o.degats, b.i, o.opts);
          return false;
        };
        if (choc > 160) {
          if (o.surRebond && o.surRebond(w, q) === false) return boum();
          else if (choc > 260) w.events.push('clink');
        }
        if (o.contact) {
          for (const e of w.ennemis(b)) if (!w.a(e, 'brume') && Math.hypot(w.dx(e.x, q.x), e.y - R - q.y) < R + 9) return boum();
        }
        if (o.arret && q.calme > 0.25) return boum();
        if (o.minuteur && q.age > o.minuteur) return boum();
        if (q.age > 7) return boum();
        return true;
      }
    };
    w.projectiles.push(q);
    return q;
  }
  function rebondVise(w, b, p, o) {
    const s = depart(w, b, p, o.vitesse || 0.8);
    w.events.push('tir');
    w.visuals.push({ kind: 'tir', x: s.x, y: s.y, a: Math.atan2(s.vy, s.vx), owner: b.i });
    return rebond(w, b, s.x, s.y, s.vx, s.vy, o);
  }

  // ---------- quand le robot retombe après un saut ----------
  function quandPose(w, b, fn) {
    w.projectiles.push({
      kind: 'cache', owner: b.i, age: 0, x: b.x, y: b.y, vx: 0, vy: 0, trail: [], dessin() {},
      maj(w, q) {
        if (!b.alive) return false;
        if (q.age > 0.15 && (b.grounded || (b.vy >= 0 && w.feetSolid(b.x, b.y + 2)))) { fn(); return false; }
        if (q.age > 5) { fn(); return false; }
        return true;
      }
    });
  }

  // ---------- il fonce droit devant (Ruée, Rouleau compresseur) ----------
  function foncer(w, b, d, o) {
    const deja = new Set();
    w.projectiles.push({
      kind: 'cache', owner: b.i, age: 0, x: b.x, y: b.y, vx: 0, vy: 0, trail: [],
      dessin: (c, q, t) => { if (o.dessin && b.alive) o.dessin(c, b, d, q.age, t); },
      maj(w, q) {
        if (!b.alive) return false;
        // il s'arrête au bout du temps, au bord de la carte, ou au bord d'un trou (pour ne pas tomber tout seul)
        const devant = w.wrapX(b.x + d * (R + 8)), sol = solSous(w, devant, b.y - 30);
        const bord = !w.map.wrap && (b.x < 50 || b.x > G.W - 50) && d * (b.x - G.W / 2) > 0;
        if (q.age > o.duree || bord || (q.age > 0.05 && (sol === null || sol > b.y + 90))) { b.vx *= 0.2; return false; }
        b.vx = d * o.vitesse; b.grounded = false; b.spin = 0;
        for (const e of w.ennemis(b)) {
          if (deja.has(e.i) || dist(w, b, e) > 2 * R + 10) continue;
          deja.add(e.i);
          w.frapper(e, o.dmg, b.i, d * (o.pousse || 650), -420, d * 8);
          w.shake = Math.min(1, w.shake + 0.35);
        }
        return true;
      }
    });
  }

  // ---------- un rayon tout droit qui traverse tout ----------
  // o : long, dmg, couleur, coeur, largeur, delai
  function rayonDroit(w, b, angle, o) {
    const ux = Math.cos(angle), uy = Math.sin(angle);
    effet(w, o.delai, (c, k) => dessinCharge(c, b.x + ux * 30, b.y - R + uy * 30, k, o.couleur));
    w.events.push('meche');
    w.apres(o.delai, () => {
      if (!b.alive) return;
      const xs = b.x + ux * 20, ys = b.y - R + uy * 20;
      for (const e of w.ennemis(b)) {
        const rx = w.dx(e.x, xs), ry = e.y - R - ys, t = rx * ux + ry * uy;
        if (t < -10 || t > o.long) continue;
        if (Math.abs(rx * uy - ry * ux) > R + (o.largeur || 10)) continue;
        percer(w, e, o.dmg, b.i, ux * 260, -220);
      }
      effet(w, 0.55, (c, k) => dessinRayon(c, xs, ys, ux, uy, o.long, k, o));
      w.shake = Math.min(1, w.shake + 0.35);
      w.events.push('tir'); w.events.push('boum');
    });
  }
  const apercuLigne = (b, a, L) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) pts.push({ x: b.x + (Math.cos(a) * L * i) / 40, y: b.y - R + (Math.sin(a) * L * i) / 40 });
    return { pts, hit: null };
  };
  // l'ordi : un ennemi est-il à peu près sur la ligne ?
  function iaLigne(w, b, L, chance) {
    for (const o of w.ennemis(b)) {
      const d = dist(w, b, o);
      if (d < L && rnd() < chance) return { angle: viser(w, b, o), power: 0.7 };
    }
    return null;
  }

  // ---------- onde de choc autour de lui ----------
  function onde(w, b, r, dmg, force) {
    for (const e of w.ennemis(b)) {
      const d = dist(w, b, e);
      if (d > r + R) continue;
      const s = Math.sign(w.dx(e.x, b.x)) || 1, f = 1 - d / (r + R);
      w.frapper(e, dmg, b.i, s * (250 + 650 * f) * (force || 1), -420, s * 6);
    }
    const x = b.x, y = b.y - R;
    effet(w, 0.6, (c, k) => dessinOnde(c, x, y, r, k));
    w.shake = Math.min(1, w.shake + 0.4);
    w.events.push('boum');
  }

  // ---------- attirer tous les ennemis vers lui ----------
  function attirer(w, b, force) {
    for (const e of w.ennemis(b)) {
      const dx = w.dx(b.x, e.x), d = Math.abs(dx);
      if (d < 30) continue;
      pousser(w, e, Math.sign(dx) * Math.min(1100, d * 1.15) * (force || 1), -380);
      w.popup(e.x, e.y - 120, 'Attiré !');
    }
    const x = b.x, y = b.y - R;
    effet(w, 0.8, (c, k) => dessinAttraction(c, x, y, k));
    w.events.push('vent');
  }

  // ---------- petits projectiles guidés (moustiques, balles) ----------
  function guide(w, b, o, opts) {
    const s = w.dx(o.x, b.x) >= 0 ? 1 : -1;
    w.projectiles.push(Object.assign({
      kind: 'guide', owner: b.i, age: 0, x: b.x, y: b.y - R - 14, vx: s * (200 + rnd() * 150), vy: -420 - rnd() * 200, trail: [],
      cible: o.i, traverse: true, duree: 3, g: 0.25, rayon: 30, degats: 8
    }, opts));
  }

  // ---------- un projectile simple qui part dans une direction ----------
  function eclat(w, b, x, y, a, v, opts) {
    w.projectiles.push(Object.assign({ kind: 'eclat', owner: b.i, age: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, trail: [], g: 0.35 }, opts));
  }
  function etoile(w, b, x, y, a, dmg) {
    eclat(w, b, x, y, a, 680, {
      dessin: dessinEtoile,
      toucher(w, q, o) { if (o && o.equipe !== b.equipe) w.frapper(o, dmg || 10, b.i, Math.sign(q.vx) * 70, -50, 1); }
    });
  }
  // l'ordi cherche le bon tir pour un projectile plus rapide / plus tendu que le missile (Barillet)
  function chercherTir(w, b, o, opt) {
    let best = null;
    for (let deg = -176; deg <= -4; deg += 3) {
      const a = (deg * Math.PI) / 180;
      for (let pw = 0.2; pw <= 1.001; pw += 0.05) {
        const res = w.apercuMissile(b, a, pw, { vitesse: opt.vitesse, g: opt.g, maxT: 3 });
        if (!res.hit) continue;
        let s = Math.hypot(w.dx(res.hit.x, o.x), res.hit.y - (o.y - R));
        if (res.hit.bot === o) s -= 25;
        if (!best || s < best.score) best = { score: s, angle: a, power: pw };
      }
    }
    return best;
  }

  G.POUVOIRS = G.POUVOIRS || {};
  Object.assign(G.POUVOIRS, {
    // ================= MORTIER =================
    grappe: { // grenade qui s'arrête, explose, et lâche 3 petites roquettes
      nom: 'Grappe', icone: '🍇', visee: 'missile', vitesse: 0.8,
      lancer(w, b, p) {
        rebondVise(w, b, p, {
          vitesse: this.vitesse, rebond: 0.25, frot: 0.45, arret: true, dessin: dessinGrenade,
          boum(w, q) {
            w.explode(q.x, q.y - 4, 50, 25, b.i);
            for (let k = -1; k <= 1; k++) {
              rebond(w, b, q.x, q.y - 10, k * 95 + (rnd() - 0.5) * 40, -520 - rnd() * 100, {
                rebond: 0.2, frot: 0.5, arret: true, contact: true, rayon: 45, degats: 18, dessin: dessinMini,
                surRebond: () => false // explose dès qu'elle retombe
              });
            }
            w.events.push('pouf');
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 140 && rnd() < 0.5 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    rebondeuse: { // roquette qui rebondit partout, explose sur un ennemi ou au bout de 3,5 s
      nom: 'Rebondeuse', icone: '🏓', visee: 'missile',
      lancer(w, b, p) {
        rebondVise(w, b, p, { vitesse: 1, rebond: 0.78, frot: 0.92, contact: true, minuteur: 3.5, rayon: 60, degats: 30, dessin: dessinRebondeuse });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { maxT }); },
      ia(w, b, ctx) { return ctx.best && rnd() < 0.3 ? { angle: ctx.best.angle, power: ctx.best.power } : null; }
    },
    barrage: { // ultime : 7 obus tombent du ciel en ligne sur la cible
      nom: 'Barrage', icone: '🎖️', visee: 'cible',
      lancer(w, b, p) {
        const o = cibleOu(w, b, p.cible);
        if (!o) return;
        const cx = o.x;
        w.events.push('sifflement');
        for (let k = 0; k < 7; k++) {
          w.apres(0.35 + k * 0.13, () => {
            w.projectiles.push({
              kind: 'missile', owner: b.i, age: 1, x: w.wrapX(cx + (k - 3) * 62 + (rnd() - 0.5) * 20), y: -90, vx: 0, vy: 650, trail: [], taille: 0.85,
              toucher(w, q) { w.explode(q.x, q.y, 55, 26, b.i, { amis: true }); } // le Mortier et ses coéquipiers ne prennent rien
            });
          });
        }
      },
      apercu(w, b, a, power, plan) { return { cible: plan.cible }; },
      ia(w, b, ctx) { return ctx.target ? { cible: ctx.target.i } : null; }
    },

    // ================= RESSORT =================
    boing: { // il devient une balle rebondissante pendant 3 s : -20 à chaque ennemi touché
      nom: 'Boing', icone: '🪀', visee: 'saut',
      lancer(w, b, p) {
        b.balle = { t: 0, duree: 3, deja: new Map(), dmg: 20, saut: 330, amorti: 0.7, portee: 2 * R + 22, cd: 1, max: 2 };
        w.sauter(b, p.angle, Math.max(0.4, p.power), 1); w.events.push('ballon');
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, Math.max(0.4, power), { maxT: 1.2 }); },
      ia(w, b) { const o = proche(w, b, 700); return o && rnd() < 0.5 ? { angle: w.dx(o.x, b.x) > 0 ? -0.6 : -Math.PI + 0.6, power: 0.5 } : null; }
    },
    bouquet: { // grosse roquette qui se sépare en 5 au plus haut de sa course
      nom: 'Bouquet', icone: '🎆', visee: 'missile',
      lancer(w, b, p) {
        w.tirer(b, p, {
          kind: 'bouquet', taille: 1.3, rayon: 50, degats: 20,
          pendant(w, q) {
            if (q.age < 0.25 || q.vy < 0) return;
            q.dead = true;
            for (let k = -2; k <= 2; k++) {
              w.projectiles.push({ kind: 'missile', owner: b.i, age: 0.3, x: q.x, y: q.y, vx: q.vx * 0.55 + k * 105, vy: 30 + Math.abs(k) * 25, trail: [], rayon: 44, degats: 17, taille: 0.65 });
            }
            flash(w, q.x, q.y, 26);
            w.events.push('pouf');
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { maxT }); },
      ia(w, b, ctx) { return ctx.best && rnd() < 0.4 ? { angle: G.clamp(ctx.best.angle - 0.15 * dirDe(ctx.best.angle), -Math.PI, 0), power: ctx.best.power } : null; }
    },
    superRessort: { // ultime : balle rebondissante 5 s, et chaque rebond au sol fait une explosion
      nom: 'Super-ressort', icone: '🌀', visee: 'saut',
      lancer(w, b, p) {
        b.balle = { t: 0, duree: 4.5, deja: new Map(), dmg: 22, boum: { r: 60, dmg: 10 }, saut: 400, amorti: 0.75, portee: 2 * R + 22, cd: 0.8, max: 2 };
        w.sauter(b, p.angle, Math.max(0.4, p.power), 1); w.events.push('ballon');
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, Math.max(0.4, power), { maxT: 1.2 }); },
      ia(w, b) { const o = proche(w, b); return o ? { angle: w.dx(o.x, b.x) > 0 ? -0.7 : -Math.PI + 0.7, power: 0.55 } : null; }
    },

    // ================= RAQUETTE =================
    revers: { // cette manche, il renvoie les tirs et repousse ceux qui le touchent
      nom: 'Revers', icone: '🎾', visee: 'aucune',
      lancer(w, b) { b.statuts.renvoi = { n: 1, m: w.manche }; b.renvoiDeja = new Map(); w.events.push('clink'); },
      apercu(w, b) { return autour(b, R + 26); },
      ia(w, b) { return rnd() < 0.3 ? {} : null; }
    },
    ananas: { // grosse grenade lourde qui roule puis explose
      nom: 'Ananas', icone: '🍍', visee: 'missile', vitesse: 0.85,
      lancer(w, b, p) { rebondVise(w, b, p, { vitesse: this.vitesse, rebond: 0.3, frot: 0.55, arret: true, rayon: 75, degats: 45, dessin: dessinAnanas }); },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 110 && rnd() < 0.5 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    smash: { // ultime : une balle géante qui explose à chaque rebond (4 fois)
      nom: 'Smash', icone: '💥', visee: 'missile', vitesse: 0.9,
      lancer(w, b, p) {
        let n = 0;
        rebondVise(w, b, p, {
          vitesse: this.vitesse, rebond: 0.62, frot: 0.7, rayon: 90, degats: 32, opts: { amis: true }, dessin: dessinGrosseBalle, arret: true, minuteur: 4.5, contact: true,
          surRebond(w, q) {
            n++;
            if (n >= 4) return false; // 4e rebond : grosse explosion finale
            w.explode(q.x, q.y, 70, 24, b.i, { trou: false, amis: true });
            return true;
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },

    // ================= PONDEUSE =================
    ponte: { // elle saute et lâche 3 œufs qui explosent (sans blesser ses coéquipiers)
      nom: 'Ponte', icone: '🥚', visee: 'saut',
      lancer(w, b, p) {
        w.sauter(b, p.angle, p.power, 1);
        w.projectiles.push({
          kind: 'cache', owner: b.i, age: 0, x: b.x, y: b.y, vx: 0, vy: 0, trail: [], dessin() {},
          maj(w, q) {
            if (!b.alive) return false;
            if (q.age < 0.2 || (b.vy < -40 && q.age < 1.2)) return true; // en haut du saut
            for (let k = -1; k <= 1; k++) {
              rebond(w, b, b.x + k * 12, b.y - 6, b.vx * 0.3 + k * 110, 60, {
                rebond: 0.3, frot: 0.5, minuteur: 1.8, rayon: 50, degats: 25, opts: { amis: true }, dessin: dessinOeuf
              });
            }
            w.events.push('pouf');
            return false;
          }
        });
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, power, { maxT: 1.6 }); },
      ia(w, b) {
        // le haut du saut juste au-dessus de l'ennemi : les œufs tombent dessus
        const o = proche(w, b, 420);
        if (!o || rnd() > 0.45) return null;
        const d = Math.abs(w.dx(o.x, b.x));
        return { angle: w.dx(o.x, b.x) > 0 ? -1.15 : -Math.PI + 1.15, power: G.clamp(Math.sqrt(d * 2423) / w.sautMax(b), 0.3, 1) };
      }
    },
    foreuse: { // une foreuse qui part tout droit à travers murs, robots et boucliers
      nom: 'Foreuse', icone: '🔩', visee: 'ligne', long: 1150, vitesse: 900,
      lancer(w, b, p) {
        const ux = Math.cos(p.angle), uy = Math.sin(p.angle), deja = new Set(), T = this.long / this.vitesse, v = this.vitesse;
        w.projectiles.push({
          kind: 'foreuse', owner: b.i, age: 0, x: b.x + ux * 26, y: b.y - R + uy * 26, vx: ux * v, vy: uy * v, trail: [], dessin: dessinForet,
          maj(w, q, dt) {
            if (q.age > T) return false;
            q.x = w.wrapX(q.x + q.vx * dt); q.y += q.vy * dt;
            for (const e of w.ennemis(b)) {
              if (deja.has(e.i) || Math.hypot(w.dx(e.x, q.x), e.y - R - q.y) > R + 12) continue;
              deja.add(e.i);
              percer(w, e, 35, b.i, ux * 300, -200);
            }
            if (w.terrain.isSolid(q.x, q.y) && q.age - (q.pouf ?? -1) > 0.09) { q.pouf = q.age; poof(w, q.x, q.y); } // poussière dans les murs
            return q.y < G.WATER + 40 && q.y > -400;
          }
        });
        w.events.push('tir');
      },
      apercu(w, b, a) { return apercuLigne(b, a, this.long); },
      ia(w, b) { return iaLigne(w, b, this.long, 0.4); }
    },
    oeufGeant: { // ultime : un œuf géant tombe du ciel sur la cible
      nom: 'Œuf géant', icone: '🍳', visee: 'cible',
      lancer(w, b, p) {
        const o = cibleOu(w, b, p.cible);
        if (!o) return;
        w.events.push('sifflement');
        w.apres(0.4, () => {
          w.projectiles.push({
            kind: 'oeufGeant', owner: b.i, age: 1, x: o.x, y: -120, vx: 0, vy: 300, trail: [], dessin: dessinOeufGeant,
            toucher(w, q) { w.explode(q.x, q.y, 120, 60, b.i, { amis: true }); }
          });
        });
      },
      apercu(w, b, a, power, plan) { return { cible: plan.cible }; },
      ia(w, b, ctx) { return ctx.target ? { cible: ctx.target.i } : null; }
    },

    // ================= PÉTARD =================
    danse: { // il saute ; en retombant, une rangée de pétards explose autour de lui
      nom: 'Danse des pétards', icone: '🧨', visee: 'saut',
      lancer(w, b, p) {
        w.sauter(b, p.angle, p.power, 0.85);
        quandPose(w, b, () => {
          [-115, -48, 48, 115].forEach((off, k) => w.apres(k * 0.12, () => {
            if (!b.alive) return;
            const x = w.wrapX(b.x + off), y = solSous(w, x, b.y - 60);
            if (y !== null) w.explode(x, y - 4, 48, 16, b.i, { sauf: b.i, amis: true });
          }));
        });
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, power, { facteur: 0.85, maxT: 1.6 }); },
      ia(w, b) {
        const o = proche(w, b, 520);
        if (!o || rnd() > 0.5) return null;
        const d = w.dx(o.x, b.x);
        return { angle: d > 0 ? -1 : -Math.PI + 1, power: G.clamp(Math.abs(d) / 520, 0.3, 0.9) };
      }
    },
    pelle: { // un coup de pelle explosif juste devant lui
      nom: 'Coup de pelle', icone: '⛏️', visee: 'direction', portee: 60,
      lancer(w, b, p) {
        const d = dirDe(p.angle);
        effet(w, 0.4, (c, k) => dessinPelle(c, b.x, b.y - R - 8, d, k));
        w.apres(0.15, () => { if (b.alive) w.explode(w.wrapX(b.x + d * this.portee), b.y - R, 60, 30, b.i, { sauf: b.i, amis: true }); });
      },
      apercu(w, b, a) { return { zone: { x: b.x + dirDe(a) * this.portee, y: b.y - R, r: 60 } }; },
      ia(w, b) { const o = proche(w, b, 120); return o ? { angle: versLui(w, b, o), power: 0.5 } : null; }
    },
    feuDeJoie: { // ultime : 8 pétards explosent tout autour de lui pendant 3 s
      nom: 'Feu de joie', icone: '🎇', visee: 'aucune', rayon: 240,
      lancer(w, b) {
        for (let k = 0; k < 8; k++) {
          w.apres(0.2 + k * 0.34, () => {
            if (!b.alive) return;
            // assez souvent près d'un ennemi
            const e = proche(w, b, this.rayon + 40);
            const x = w.wrapX(e && rnd() < 0.45 ? e.x + (rnd() - 0.5) * 70 : b.x + (rnd() - 0.5) * this.rayon * 2);
            const y = solSous(w, x, b.y - 160);
            if (y !== null) w.explode(x, y - 6, 52, 15, b.i, { sauf: b.i, amis: true });
          });
        }
      },
      apercu(w, b) { return autour(b, this.rayon); },
      ia(w, b) { return proche(w, b, this.rayon) ? {} : null; }
    },

    // ================= VOLT =================
    piles: { // 3 piles qui roulent ; à l'arrêt, un éclair tombe dessus
      nom: 'Piles', icone: '🔋', visee: 'missile', vitesse: 0.75,
      lancer(w, b, p) {
        for (const da of [-0.12, 0, 0.12]) {
          rebondVise(w, b, { angle: p.angle + da, power: p.power }, {
            vitesse: this.vitesse, rebond: 0.35, frot: 0.6, arret: true, dessin: dessinPile,
            boum(w, q) {
              const x = q.x, y = q.y;
              effet(w, 0.45, (c, k) => dessinEclair(c, x, y, k, x));
              w.explode(x, y - 4, 50, 22, b.i);
            }
          });
        }
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 160 && rnd() < 0.5 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    arc: { // un arc électrique tout droit, à travers murs, robots et boucliers
      nom: 'Arc électrique', icone: '⚡', visee: 'ligne', long: 1000,
      lancer(w, b, p) { rayonDroit(w, b, p.angle, { long: this.long, dmg: 25, couleur: '#3ce8ff', coeur: '#f2feff', largeur: 10, delai: 0.3 }); },
      apercu(w, b, a) { return apercuLigne(b, a, this.long); },
      ia(w, b) { return iaLigne(w, b, this.long, 0.45); }
    },
    orage: { // ultime : deux éclairs tombent sur chaque ennemi, où qu'il soit
      nom: 'Orage', icone: '🌩️', visee: 'aucune',
      lancer(w, b) {
        w.ennemis(b).forEach((e, j) => {
          for (let k = 0; k < 2; k++) {
            w.apres(0.35 + k * 0.75 + j * 0.12, () => {
              if (!e.alive) return;
              const x = e.x, y = e.y - R;
              effet(w, 0.45, (c, t) => dessinEclair(c, x, y, t, x + k));
              flash(w, x, y, 34);
              percer(w, e, 22, b.i, 0, -260);
              w.shake = Math.min(1, w.shake + 0.3);
              w.events.push('boum');
            });
          }
        });
      },
      apercu() { return null; },
      ia(w, b) { return w.ennemis(b).length ? {} : null; }
    },

    // ================= SHÉRIF =================
    barillet: { // tire une balle par manche attendue depuis la dernière fois (6 max)
      nom: 'Barillet', icone: '🔫', visee: 'missile', vitesse: 1.25, g: 0.45,
      charges(w, b) { return G.clamp(w.manche - (b.barillet || 0), 1, 6); },
      lancer(w, b, p) {
        const n = this.charges(w, b), self = this;
        b.barillet = w.manche;
        w.popup(b.x, b.y - 160, n + (n > 1 ? ' balles' : ' balle'));
        for (let k = 0; k < n; k++) {
          w.apres(k * 0.13, () => {
            if (!b.alive) return;
            w.tirer(b, { angle: p.angle + (rnd() - 0.5) * 0.035, power: p.power }, {
              kind: 'balle', vitesse: self.vitesse, g: self.g, dessin: dessinBalle,
              toucher(w, q, o) {
                if (o && o.equipe !== b.equipe) w.frapper(o, 10, b.i, Math.sign(q.vx) * 50, -30, 0.5); // petit recul : les balles suivantes touchent aussi
                else poof(w, q.x, q.y);
              }
            });
          });
        }
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, g: this.g, maxT: maxT * 1.3 }); },
      ia(w, b, ctx) {
        if (this.charges(w, b) < 3 || !ctx.target) return null;
        const t = chercherTir(w, b, ctx.target, { vitesse: this.vitesse, g: this.g });
        return t && t.score < 40 ? { angle: t.angle, power: t.power } : null;
      }
    },
    lasso: { // attrape un ennemi proche : -15, il est tiré vers lui et ne peut plus sauter la manche suivante
      nom: 'Lasso', icone: '🪢', visee: 'direction', portee: 230,
      lancer(w, b, p) {
        const d = dirDe(p.angle);
        let cible = null, bd = Infinity;
        for (const e of w.ennemis(b)) {
          const dx = w.dx(e.x, b.x), dd = dist(w, b, e);
          if (dx * d < -10 || dd > this.portee + R || dd >= bd) continue;
          bd = dd; cible = e;
        }
        const x0 = b.x, y0 = b.y - R;
        const xe = cible ? cible.x : b.x + d * this.portee, ye = cible ? cible.y - R : b.y - R - 30;
        effet(w, 0.5, (c, k) => dessinLasso(c, x0, y0, xe, ye, k));
        w.events.push('vent');
        if (!cible) return;
        w.apres(0.2, () => {
          if (!cible.alive) return;
          w.frapper(cible, 15, b.i, -d * 330, -260, 0);
          if (!w.protege(cible)) { cible.statuts.colle = { n: 1, m: w.manche }; w.popup(cible.x, cible.y - 150, 'Attrapé !'); }
        });
      },
      apercu(w, b, a) { return { zone: { x: b.x + dirDe(a) * this.portee * 0.55, y: b.y - R, r: this.portee * 0.55 } }; },
      ia(w, b) { const o = proche(w, b, this.portee); return o && rnd() < 0.7 ? { angle: versLui(w, b, o), power: 0.5 } : null; }
    },
    duel: { // ultime : 6 balles guidées réparties sur les ennemis
      nom: 'Duel', icone: '🤠', visee: 'aucune',
      lancer(w, b) {
        const l = w.ennemis(b);
        if (!l.length) return;
        for (let k = 0; k < 6; k++) {
          const o = l[k % l.length];
          w.apres(k * 0.12, () => {
            if (!b.alive || !o.alive) return;
            guide(w, b, o, {
              kind: 'balle', g: 0.3, duree: 2.6, dessin: dessinBalle,
              toucher(w, q, e) { w.frapper(e, 12, b.i, Math.sign(q.vx) * 220, -160, 2); }
            });
            w.events.push('tir');
          });
        }
      },
      apercu() { return null; },
      ia(w, b) { return w.ennemis(b).length ? {} : null; }
    },

    // ================= FURTIF =================
    disparition: { // il se téléporte là où arrive la visée et lance 8 étoiles en réapparaissant
      nom: 'Disparition', icone: '🥷', visee: 'missile',
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { maxT: maxT * 1.4 }); },
      lancer(w, b, p) {
        const res = w.apercuMissile(b, p.angle, p.power, { maxT: 6 });
        if (!res.hit) { w.popup(b.x, b.y - 150, 'Raté !'); return; }
        w.apres(0.3, () => {
          if (!b.alive) return;
          poof(w, b.x, b.y);
          const pos = w.posePres(res.hit.x, res.hit.y + 6);
          b.x = pos.x; b.y = pos.y; b.vx = b.vy = 0; b.grounded = false;
          poof(w, b.x, b.y);
          w.events.push('apparait');
          for (let k = 0; k < 8; k++) etoile(w, b, b.x, b.y - R, -Math.PI / 2 + ((k - 3.5) / 8) * Math.PI * 1.7);
        });
      },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 200 && rnd() < 0.25 ? { angle: ctx.best.angle, power: ctx.best.power } : null; }
    },
    puante: { // une boule qui libère un nuage puant (-5 toutes les demi-secondes dedans)
      nom: 'Boule puante', icone: '🤢', visee: 'missile', vitesse: 0.85,
      lancer(w, b, p) {
        w.tirer(b, p, {
          kind: 'puante', vitesse: this.vitesse, dessin: dessinPuante,
          toucher(w, q, o) {
            if (o && o.equipe !== b.equipe) w.frapper(o, 8, b.i, Math.sign(q.vx) * 120, -120, 1);
            w.zone({ kind: 'puant', x: q.x, y: q.y - 12, r: 85, duree: 4, tick: 0.5, dmg: 5, owner: b.i, couleur: '#a6c94a' });
            w.events.push('pouf');
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 120 && rnd() < 0.45 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    pluieEtoiles: { // ultime : 3 vagues de 12 étoiles lancées tout autour de lui
      nom: 'Pluie d\'étoiles', icone: '✴️', visee: 'aucune',
      lancer(w, b) {
        for (let v = 0; v < 3; v++) {
          w.apres(v * 0.3, () => {
            if (!b.alive) return;
            for (let k = 0; k < 16; k++) etoile(w, b, b.x, b.y - R, ((k + v / 3) / 16) * TAU, 8);
            w.events.push('tir');
          });
        }
      },
      apercu(w, b) { return autour(b, 300); },
      ia(w, b) { return proche(w, b, 380) ? {} : null; }
    },

    // ================= TOUPIE =================
    tourbillon: { // il saute ; en retombant, il frappe chaque ennemi proche d'une petite explosion
      nom: 'Tourbillon', icone: '🌪️', visee: 'saut', rayon: 210,
      lancer(w, b, p) {
        w.sauter(b, p.angle, p.power, 1);
        quandPose(w, b, () => {
          const x = b.x, y = b.y - R;
          effet(w, 0.6, (c, k) => dessinOnde(c, x, y, this.rayon, k, '#7ff5e8'));
          for (const e of w.ennemis(b)) {
            if (dist(w, b, e) > this.rayon + R) continue;
            w.explode(e.x, e.y - R, 34, 20, b.i, { sauf: b.i, amis: true, trou: false });
          }
          w.events.push('vent');
        });
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, power, { maxT: 1.6 }); },
      ia(w, b) {
        const o = proche(w, b, 500);
        if (!o || rnd() > 0.5) return null;
        const d = w.dx(o.x, b.x);
        return { angle: d > 0 ? -1.05 : -Math.PI + 1.05, power: G.clamp(Math.abs(d) / 600, 0.3, 0.85) };
      }
    },
    triple: { // 3 petites roquettes en éventail
      nom: 'Triple fusée', icone: '🐟', visee: 'missile', vitesse: 0.8,
      lancer(w, b, p) {
        for (const da of [-0.09, 0, 0.09]) w.tirer(b, { angle: p.angle + da, power: p.power }, { kind: 'missile', vitesse: this.vitesse, rayon: 40, degats: 18, taille: 0.65 });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 120 && rnd() < 0.5 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    typhon: { // ultime : une tornade traverse la carte et envoie en l'air les ennemis qu'elle croise
      nom: 'Typhon', icone: '🌀', visee: 'direction',
      lancer(w, b, p) {
        const d = dirDe(p.angle), deja = new Set();
        const a = {
          kind: 'typhon', busy: true, t: 0, x: b.x + d * 40, y: b.y,
          update(dt) {
            a.t += dt;
            a.x = w.wrapX(a.x + d * 390 * dt);
            const ys = solSous(w, a.x, a.y - 160);
            if (ys !== null) a.y = G.lerp(a.y, ys, Math.min(1, dt * 6));
            for (const e of w.ennemis(b)) {
              if (deja.has(e.i) || Math.abs(w.dx(e.x, a.x)) > 55 || e.y < a.y - 230 || e.y > a.y + 50) continue;
              deja.add(e.i);
              w.frapper(e, 22, b.i, d * 320, -900, d * 12);
            }
            if (!w.map.wrap && (a.x < -120 || a.x > G.W + 120)) return false;
            return a.t < 3.2;
          },
          draw(c) { dessinTornade(c, a.x, a.y, a.t); }
        };
        w.acteurs.push(a);
        w.events.push('vent');
      },
      apercu(w, b, a) { const d = dirDe(a); return { pts: [{ x: b.x, y: b.y - 10 }, { x: b.x + d * 420, y: b.y - 10 }], hit: null }; },
      ia(w, b) { const o = proche(w, b); return o ? { angle: versLui(w, b, o), power: 0.5 } : null; }
    },

    // ================= BULLDOZER =================
    atterrissage: { // il saute ; en retombant, le sol tremble : -30 aux ennemis au sol autour
      nom: 'Atterrissage lourd', icone: '🏋️', visee: 'saut', rayon: 240,
      lancer(w, b, p) {
        w.sauter(b, p.angle, p.power, 0.95);
        quandPose(w, b, () => {
          const x = b.x, y = b.y;
          for (const e of w.ennemis(b)) {
            const dx = w.dx(e.x, b.x);
            if (Math.abs(dx) > this.rayon || Math.abs(e.y - b.y) > 80) continue;
            const s = Math.sign(dx) || 1;
            w.frapper(e, 30, b.i, s * 380, -640, s * 4);
          }
          for (const off of [-150, -75, 0, 75, 150]) poof(w, w.wrapX(x + off), y);
          effet(w, 0.5, (c, k) => dessinSecousse(c, x, y, this.rayon, k));
          w.shake = Math.min(1, w.shake + 0.7);
          w.events.push('atterrit'); w.events.push('boum');
        });
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, power, { facteur: 0.95, maxT: 1.6 }); },
      ia(w, b) {
        const o = proche(w, b, 450);
        if (!o || rnd() > 0.5) return null;
        const d = w.dx(o.x, b.x);
        return { angle: d > 0 ? -1.2 : -Math.PI + 1.2, power: G.clamp(Math.abs(d) / 600, 0.35, 0.8) };
      }
    },
    laser: { // un laser tout droit, à travers murs, robots et boucliers
      nom: 'Laser', icone: '🔴', visee: 'ligne', long: 1100,
      lancer(w, b, p) { rayonDroit(w, b, p.angle, { long: this.long, dmg: 40, couleur: '#ff5a3c', coeur: '#fff2c4', largeur: 12, delai: 0.4 }); },
      apercu(w, b, a) { return apercuLigne(b, a, this.long); },
      ia(w, b) { return iaLigne(w, b, this.long, 0.5); }
    },
    rouleau: { // ultime : il fonce 1,6 s droit devant : -40 et gros recul à tous ceux qu'il écrase
      nom: 'Rouleau compresseur', icone: '🚜', visee: 'direction',
      lancer(w, b, p) { foncer(w, b, dirDe(p.angle), { duree: 1.6, vitesse: 900, dmg: 40, pousse: 820, dessin: dessinPoussiere }); w.events.push('atterrit'); },
      apercu(w, b, a) { const d = dirDe(a); return { pts: [{ x: b.x, y: b.y - 10 }, { x: b.x + d * 600, y: b.y - 10 }], hit: null }; },
      ia(w, b) { const o = proche(w, b, 700); return o && Math.abs(o.y - b.y) < 80 ? { angle: versLui(w, b, o), power: 0.5 } : null; }
    },

    // ================= KLAXON =================
    pouet: { // un énorme coup de klaxon : -20 et repousse les ennemis proches
      nom: 'Pouêêt', icone: '📯', visee: 'aucune', rayon: 230,
      lancer(w, b) { onde(w, b, this.rayon, 20); w.events.push('sifflement'); },
      apercu(w, b) { return autour(b, this.rayon); },
      ia(w, b) { return proche(w, b, this.rayon) ? {} : null; }
    },
    poing: { // une grosse fusée en forme de poing : -50
      nom: 'Fusée-poing', icone: '🥊', visee: 'missile', vitesse: 0.9,
      lancer(w, b, p) { w.tirer(b, p, { kind: 'poing', vitesse: this.vitesse, rayon: 85, degats: 50, taille: 1.4, dessin: dessinPoing }); },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 100 && rnd() < 0.6 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    fanfare: { // ultime : 3 coups de klaxon de plus en plus grands (le dernier repousse très fort)
      nom: 'Fanfare', icone: '🎺', visee: 'aucune', rayon: 430,
      lancer(w, b) {
        [[230, 0.5], [330, 0.7], [430, 1.4]].forEach(([r, f], k) => w.apres(k * 0.45, () => { if (b.alive) onde(w, b, r, 15, f); }));
        w.events.push('sifflement');
      },
      apercu(w, b) { return autour(b, this.rayon); },
      ia(w, b) { return proche(w, b, 300) ? {} : null; }
    },

    // ================= MOUSTIK =================
    brume: { // il devient une brume : les tirs le traversent et il ne prend rien cette manche
      nom: 'Brume', icone: '🌫️', visee: 'aucune',
      lancer(w, b) { b.statuts.brume = { n: 1, m: w.manche }; poof(w, b.x, b.y); w.events.push('pouf'); },
      apercu(w, b) { return autour(b, R + 24); },
      ia(w, b) { return b.hp < b.maxHp * 0.55 && rnd() < 0.6 ? {} : null; }
    },
    nuee: { // 3 moustiques guidés : -8 chacun, et il récupère ce qu'ils piquent
      nom: 'Nuée', icone: '🦟', visee: 'cible',
      lancer(w, b, p) {
        const o = cibleOu(w, b, p.cible);
        if (!o) return;
        for (let k = 0; k < 3; k++) w.apres(k * 0.15, () => { if (b.alive && o.alive) guide(w, b, o, piqure(w, b)); });
        w.events.push('vent');
      },
      apercu(w, b, a, power, plan) { return { cible: plan.cible }; },
      ia(w, b, ctx) { return ctx.target && rnd() < 0.55 ? { cible: ctx.target.i } : null; }
    },
    grandeNuee: { // ultime : 4 moustiques sur chaque ennemi
      nom: 'Grande nuée', icone: '🦇', visee: 'aucune',
      lancer(w, b) {
        w.ennemis(b).forEach((o, j) => {
          for (let k = 0; k < 4; k++) w.apres(k * 0.12 + j * 0.05, () => { if (b.alive && o.alive) guide(w, b, o, piqure(w, b)); });
        });
        w.events.push('vent');
      },
      apercu() { return null; },
      ia(w, b) { return w.ennemis(b).length ? {} : null; }
    },

    // ================= SOUFFLEUR =================
    rafale: { // un grand coup de vent : pousse les ennemis, les mines et les grenades de ce côté
      nom: 'Rafale', icone: '🍃', visee: 'direction', portee: 620,
      lancer(w, b, p) {
        const d = dirDe(p.angle);
        for (const e of w.ennemis(b)) {
          const dx = w.dx(e.x, b.x), dd = dist(w, b, e);
          if (dx * d < -20 || dd > this.portee) continue;
          pousser(w, e, d * (950 - dd * 0.8), -320);
        }
        for (const o of w.objets) {
          const dx = w.dx(o.x, b.x);
          if (dx * d < -20 || Math.hypot(dx, o.y - b.y) > this.portee) continue;
          o.dodo = false; o.calme = 0; o.vx += (d * 700) / (o.masse || 1); o.vy -= 250 / (o.masse || 1);
        }
        const x = b.x, y = b.y - R;
        effet(w, 0.7, (c, k) => dessinVent(c, x, y, d, k));
        w.events.push('vent');
      },
      apercu(w, b, a) { return { zone: { x: b.x + dirDe(a) * this.portee * 0.5, y: b.y - R, r: this.portee * 0.5 } }; },
      ia(w, b) {
        const o = proche(w, b, 450);
        return o && rnd() < 0.5 ? { angle: versLui(w, b, o), power: 0.5 } : null;
      }
    },
    artifice: { // une fusée de feu d'artifice : grande explosion qui repousse très fort
      nom: 'Feu d\'artifice', icone: '🎉', visee: 'missile',
      lancer(w, b, p) {
        w.tirer(b, p, {
          kind: 'artifice', dessin: dessinFusee,
          toucher(w, q) {
            w.explode(q.x, q.y, 105, 25, b.i, { pousse: 1.9 });
            const x = q.x, y = q.y;
            effet(w, 0.9, (c, k) => dessinArtifice(c, x, y, k));
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 150 && rnd() < 0.5 ? { angle: ctx.best.angle, power: ctx.best.power } : null; }
    },
    tempete: { // ultime : une tempête souffle d'un côté jusqu'à la fin de la manche
      nom: 'Tempête', icone: '🌬️', visee: 'direction',
      lancer(w, b, p) {
        const d = dirDe(p.angle);
        w.vent = d * 650; w.ventManches = 0; // s'arrête à la manche suivante
        for (const e of w.ennemis(b)) pousser(w, e, d * 900, -350);
        for (const o of w.objets) { o.dodo = false; o.calme = 0; o.vx += (d * 500) / (o.masse || 1); }
        // des traits de vent tant que la tempête souffle
        const a = { kind: 'vent', t: 0, busy: false, traits: Array.from({ length: 30 }, () => ({ x: rnd() * G.W, y: 60 + rnd() * 720, v: 1100 + rnd() * 800, l: 50 + rnd() * 110 })) };
        a.update = (dt) => {
          a.t += dt;
          for (const s of a.traits) { s.x += d * s.v * dt; if (s.x > G.W + 150) s.x -= G.W + 300; if (s.x < -150) s.x += G.W + 300; }
          return w.vent !== 0;
        };
        a.draw = (c) => {
          c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3;
          c.globalAlpha = Math.min(1, a.t * 3);
          for (const s of a.traits) { c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - d * s.l, s.y); c.stroke(); }
          c.restore();
        };
        w.acteurs.push(a);
        effet(w, 1.2, (c, k) => dessinVent(c, G.W / 2, G.H / 2 - 100, d, k, true));
        w.popup(G.W / 2, 170, 'TEMPÊTE !');
        w.events.push('vent');
      },
      apercu() { return null; },
      ia(w, b) {
        // souffle vers le bord le plus proche de l'ennemi
        const o = proche(w, b);
        return o ? { angle: o.x < G.W / 2 ? -Math.PI + 0.2 : -0.2, power: 0.5 } : null;
      }
    },

    // ================= CAPITAINE SODA =================
    ruee: { // il fonce en avant : -30 et repousse tout ce qu'il croise
      nom: 'Ruée pétillante', icone: '🥤', visee: 'direction',
      lancer(w, b, p) { foncer(w, b, dirDe(p.angle), { duree: 0.75, vitesse: 820, dmg: 30, pousse: 700, dessin: dessinBulles }); w.events.push('pouf'); },
      apercu(w, b, a) { const d = dirDe(a); return { pts: [{ x: b.x, y: b.y - 10 }, { x: b.x + d * 380, y: b.y - 10 }], hit: null }; },
      ia(w, b) { const o = proche(w, b, 420); return o && Math.abs(o.y - b.y) < 70 && rnd() < 0.7 ? { angle: versLui(w, b, o), power: 0.5 } : null; }
    },
    gant: { // un gant de boxe à ressort qui explose au contact
      nom: 'Gant à ressort', icone: '🥊', visee: 'direction', portee: 170,
      lancer(w, b, p) {
        const d = dirDe(p.angle);
        let cible = null, bd = Infinity;
        for (const e of w.ennemis(b)) {
          const dx = w.dx(e.x, b.x);
          if (dx * d < 0 || Math.abs(dx) > this.portee + R || Math.abs(e.y - b.y) > 50 || Math.abs(dx) >= bd) continue;
          bd = Math.abs(dx); cible = e;
        }
        const L = cible ? bd : this.portee;
        effet(w, 0.45, (c, k) => dessinGant(c, b.x, b.y - R, d, L, k));
        w.apres(0.12, () => {
          if (!b.alive) return;
          const x = cible && cible.alive ? cible.x : w.wrapX(b.x + d * L), y = cible && cible.alive ? cible.y - R : b.y - R;
          w.explode(x, y, 45, 30, b.i, { sauf: b.i, amis: true, trou: !cible });
        });
        w.events.push('bouteille');
      },
      apercu(w, b, a) { return { zone: { x: b.x + dirDe(a) * this.portee * 0.6, y: b.y - R, r: this.portee * 0.5 } }; },
      ia(w, b) { const o = proche(w, b, this.portee); return o && Math.abs(o.y - b.y) < 50 ? { angle: versLui(w, b, o), power: 0.5 } : null; }
    },
    geyser: { // ultime : un geyser de soda jaillit sous chaque ennemi
      nom: 'Geyser', icone: '⛲', visee: 'aucune',
      lancer(w, b) {
        for (const e of w.ennemis(b)) {
          const x = e.x, y = solSous(w, e.x, e.y - 10) ?? e.y;
          effet(w, 1.1, (c, k) => dessinGeyser(c, x, y, k));
          w.apres(0.35, () => {
            if (!e.alive || Math.abs(w.dx(e.x, x)) > 70) return;
            w.frapper(e, 25, b.i, 0, -1050, (rnd() - 0.5) * 6);
          });
        }
        w.events.push('plouf');
      },
      apercu() { return null; },
      ia(w, b) { return w.ennemis(b).length ? {} : null; }
    },

    // ================= AIMANT =================
    attraction: { // attire tous les ennemis vers lui
      nom: 'Attraction', icone: '🧲', visee: 'aucune',
      lancer(w, b) { attirer(w, b, 1); },
      apercu(w, b) { return autour(b, 120); },
      ia(w, b) { const o = proche(w, b); return o && dist(w, b, o) > 250 && rnd() < 0.35 ? {} : null; }
    },
    ondes: { // une aura qui fait mal autour de lui pendant 2,5 s (plus fort tout près)
      nom: 'Mauvaises ondes', icone: '📡', visee: 'aucune', rayon: 150,
      lancer(w, b) {
        w.zone({ kind: 'ondes', x: b.x, y: b.y - R, r: this.rayon, duree: 2.5, tick: 0.5, dmg: 4, owner: b.i, couleur: '#c77dff', suit: b.i, degrade: true });
        w.events.push('meche');
      },
      apercu(w, b) { return autour(b, this.rayon); },
      ia(w, b) { return proche(w, b, this.rayon + 20) ? {} : null; }
    },
    superAimant: { // ultime : il attire tout le monde, puis explose (sans se faire mal)
      nom: 'Super-aimant', icone: '🧲', visee: 'aucune', rayon: 150,
      lancer(w, b) {
        attirer(w, b, 1.25);
        b.clignote = 1;
        w.apres(1, () => { b.clignote = 0; if (b.alive) w.explode(b.x, b.y - R, this.rayon, 45, b.i, { sauf: b.i, amis: true }); });
      },
      apercu(w, b) { return autour(b, this.rayon + R); },
      ia(w, b) { return w.ennemis(b).length ? {} : null; }
    },

    // ================= CHEWING =================
    gum: { // une boule de chewing-gum : -35, et ceux autour ne peuvent plus sauter la manche suivante
      nom: 'Chewing-gum', icone: '🍬', visee: 'missile', vitesse: 0.85,
      lancer(w, b, p) {
        w.tirer(b, p, {
          kind: 'gum', vitesse: this.vitesse, dessin: dessinGum,
          toucher(w, q) {
            w.explode(q.x, q.y, 55, 35, b.i);
            for (const e of w.ennemis(b)) {
              if (Math.hypot(w.dx(e.x, q.x), e.y - R - q.y) > 85 + R || w.protege(e)) continue;
              e.statuts.colle = { n: 1, m: w.manche };
              w.popup(e.x, e.y - 150, 'Collé !');
            }
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 100 && rnd() < 0.55 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    bagarre: { // un nuage de bagarre qui reste 4 s et frappe ceux qui sont dedans
      nom: 'Bagarre', icone: '💢', visee: 'missile', vitesse: 0.85,
      lancer(w, b, p) {
        w.tirer(b, p, {
          kind: 'bagarre', vitesse: this.vitesse, dessin: dessinBagarreBoule,
          toucher(w, q, o) {
            if (o && o.equipe !== b.equipe) w.frapper(o, 6, b.i, Math.sign(q.vx) * 120, -120, 1);
            w.zone({ kind: 'bagarre', x: q.x, y: q.y - 14, r: 80, duree: 4, tick: 0.6, dmg: 6, owner: b.i, couleur: '#e0cda5', extra: dessinBagarreZone });
            w.events.push('pouf');
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 120 && rnd() < 0.5 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    bulle: { // ultime : une bulle géante emporte la cible vers le haut, puis éclate
      nom: 'Bulle géante', icone: '🫧', visee: 'cible',
      lancer(w, b, p) {
        const o = cibleOu(w, b, p.cible);
        if (!o) return;
        w.projectiles.push({
          kind: 'bulle', owner: b.i, age: 0, x: o.x, y: o.y - R, vx: 0, vy: 0, trail: [], dessin: dessinBulle,
          maj(w, q) {
            if (!o.alive) return false;
            q.x = o.x; q.y = o.y - R;
            if (q.age < 1.8) { o.vx = 0; o.vy = -150; o.grounded = false; o.spin = 0; if (q.age < 0.05) o.y -= 3; return true; }
            poof(w, o.x, o.y - R);
            w.frapper(o, 20, b.i, 0, -60, 0);
            w.popup(o.x, o.y - 130, 'Pop !');
            w.events.push('pouf');
            return false;
          }
        });
        w.events.push('ballon');
      },
      apercu(w, b, a, power, plan) { return { cible: plan.cible }; },
      ia(w, b, ctx) { return ctx.target ? { cible: ctx.target.i } : null; }
    }
  });

  // un moustique : -8 et il soigne celui qui l'a envoyé
  function piqure(w, b) {
    return {
      kind: 'moustique', g: 0.2, duree: 3, dessin: dessinMoustique,
      toucher(w, q, o) { w.frapper(o, 8, b.i, Math.sign(q.vx) * 80, -80, 0); if (b.alive && !w.protege(o)) w.soigner(b, 8); }
    };
  }

  // ======================= DESSINS =======================
  function ink(c, fill, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 2.5; c.strokeStyle = INK; c.stroke(); }
  const tourne = (c, q, rot) => { c.save(); c.translate(q.x, q.y); c.rotate(rot); c.lineJoin = 'round'; c.lineCap = 'round'; };
  const sens = (q) => Math.atan2(q.vy, q.vx);

  function dessinGrenade(c, q) {
    tourne(c, q, q.rot);
    c.beginPath(); c.arc(0, 0, 9, 0, TAU); ink(c, '#5d7a3a');
    c.beginPath(); c.roundRect(-4, -13, 8, 5, 1.5); ink(c, '#a7aec0', 2);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(-3, -3, 3, 0, TAU); c.fill();
    c.restore();
  }
  function dessinMini(c, q) {
    tourne(c, q, sens(q));
    c.beginPath(); c.roundRect(-7, -3, 13, 6, 3); ink(c, '#d7dbe5', 2);
    c.beginPath(); c.moveTo(6, -3); c.quadraticCurveTo(11, 0, 6, 3); c.closePath(); ink(c, '#ff4d5e', 2);
    c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(-13, 0); c.lineTo(-7, 2); c.fill();
    c.restore();
  }
  function dessinRebondeuse(c, q, t) {
    tourne(c, q, sens(q));
    c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(-12, -3); c.lineTo(-20 - Math.sin(t * 50) * 3, 0); c.lineTo(-12, 3); c.fill();
    c.beginPath(); c.roundRect(-12, -6, 22, 12, 6); ink(c, '#ff8c42');
    c.beginPath(); c.moveTo(9, -6); c.quadraticCurveTo(19, 0, 9, 6); c.closePath(); ink(c, '#ffd23f');
    c.fillStyle = '#fff'; c.fillRect(-6, -4, 10, 2);
    c.restore();
  }
  function dessinAnanas(c, q) {
    tourne(c, q, q.rot);
    c.fillStyle = '#3fae3a'; c.strokeStyle = INK; c.lineWidth = 2;
    for (const a of [-0.5, 0, 0.5]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-3, -12); c.lineTo(0, -22); c.lineTo(3, -12); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    c.beginPath(); c.ellipse(0, 0, 11, 13, 0, 0, TAU); ink(c, '#e0a32e');
    c.strokeStyle = 'rgba(120,70,10,0.7)'; c.lineWidth = 1.5;
    c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(k * 5 - 6, -10); c.lineTo(k * 5 + 6, 10); c.moveTo(k * 5 + 6, -10); c.lineTo(k * 5 - 6, 10); } c.stroke();
    c.restore();
  }
  function dessinGrosseBalle(c, q) {
    tourne(c, q, q.rot);
    c.beginPath(); c.arc(0, 0, 18, 0, TAU); ink(c, '#d6ff3c', 3);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    c.beginPath(); c.arc(-22, 0, 16, -0.9, 0.9); c.stroke();
    c.beginPath(); c.arc(22, 0, 16, Math.PI - 0.9, Math.PI + 0.9); c.stroke();
    c.restore();
  }
  function dessinOeuf(c, q) {
    tourne(c, q, q.rot * 0.4);
    c.beginPath(); c.ellipse(0, 0, 9, 12, 0, 0, TAU); ink(c, '#fff3d6');
    c.fillStyle = '#d9a441'; for (const [x, y] of [[-3, -4], [4, 2], [-2, 6]]) { c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
    if (q.age > 1.2 && Math.sin(q.age * 30) > 0) { c.beginPath(); c.ellipse(0, 0, 9, 12, 0, 0, TAU); c.fillStyle = 'rgba(255,60,40,0.45)'; c.fill(); }
    c.restore();
  }
  function dessinOeufGeant(c, q) {
    tourne(c, q, Math.sin(q.age * 6) * 0.15);
    c.beginPath(); c.ellipse(0, 0, 30, 40, 0, 0, TAU); ink(c, '#fff3d6', 3.5);
    c.fillStyle = '#d9a441'; for (const [x, y, r] of [[-10, -14, 5], [12, 4, 6], [-6, 18, 4]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-12, -18, 5, 9, -0.4, 0, TAU); c.fill();
    c.restore();
  }
  function dessinForet(c, q, t) {
    tourne(c, q, sens(q));
    c.beginPath(); c.roundRect(-22, -8, 14, 16, 3); ink(c, '#ffd23f');
    c.beginPath(); c.moveTo(-8, -9); c.lineTo(20, 0); c.lineTo(-8, 9); c.closePath(); ink(c, '#c3c9d6');
    c.strokeStyle = '#6b7286'; c.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const x = -6 + ((k * 8 + t * 120) % 24); const h = 9 * (1 - (x + 8) / 28); c.beginPath(); c.moveTo(x, -h); c.lineTo(x + 4, h); c.stroke(); }
    c.restore();
  }
  function dessinPile(c, q) {
    tourne(c, q, q.rot);
    c.beginPath(); c.roundRect(-9, -5.5, 18, 11, 2); ink(c, '#2b2d42');
    c.fillStyle = '#ffd23f'; c.fillRect(-1, -4, 8.5, 8);
    c.beginPath(); c.roundRect(9, -3, 3, 6, 1); ink(c, '#c3c9d6', 1.5);
    c.restore();
  }
  function dessinBalle(c, q) {
    tourne(c, q, sens(q));
    c.fillStyle = 'rgba(255,230,150,0.55)'; c.fillRect(-22, -1.5, 18, 3);
    c.beginPath(); c.ellipse(0, 0, 6, 3.2, 0, 0, TAU); ink(c, '#ffc94a', 1.8);
    c.restore();
  }
  function dessinEtoile(c, q) {
    tourne(c, q, q.age * 25);
    c.beginPath();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, r = k % 2 ? 3.5 : 10; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); ink(c, '#c3c9d6', 2);
    c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fillStyle = INK; c.fill();
    c.restore();
  }
  function dessinPuante(c, q, t) {
    tourne(c, q, q.age * 4);
    c.beginPath(); c.arc(0, 0, 10, 0, TAU); ink(c, '#9bbf3a');
    c.fillStyle = '#6d8a22'; c.beginPath(); c.arc(3, -2, 3, 0, TAU); c.arc(-4, 4, 2, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(120,160,40,0.8)'; c.lineWidth = 2;
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(q.x + k * 6, q.y - 14); c.quadraticCurveTo(q.x + k * 6 + Math.sin(t * 10 + k) * 4, q.y - 20, q.x + k * 6, q.y - 26); c.stroke(); }
  }
  function dessinPoing(c, q, t) {
    tourne(c, q, sens(q));
    c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(-14, -6); c.lineTo(-30 - Math.sin(t * 50) * 4, 0); c.lineTo(-14, 6); c.fill();
    c.beginPath(); c.roundRect(-16, -9, 10, 18, 3); ink(c, '#f1f4fa');
    c.beginPath(); c.ellipse(4, 0, 15, 13, 0, 0, TAU); ink(c, '#e63946', 3);
    c.beginPath(); c.ellipse(2, -10, 7, 5, -0.3, 0, TAU); ink(c, '#e63946', 2.5);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(6, -4, 6, 3, -0.4, 0, TAU); c.fill();
    c.restore();
  }
  function dessinFusee(c, q, t) {
    tourne(c, q, sens(q));
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-12, -4); c.lineTo(-24 - Math.sin(t * 60) * 4, 0); c.lineTo(-12, 4); c.fill();
    c.strokeStyle = '#7a5520'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-12, 0); c.lineTo(-30, 0); c.stroke();
    c.beginPath(); c.roundRect(-12, -6, 20, 12, 2); ink(c, '#4fc3ff');
    c.fillStyle = '#ff5d8f'; c.fillRect(-6, -6, 4, 12); c.fillRect(2, -6, 4, 12);
    c.beginPath(); c.moveTo(8, -7); c.lineTo(18, 0); c.lineTo(8, 7); c.closePath(); ink(c, '#ffd23f');
    c.restore();
  }
  function dessinGum(c, q) {
    tourne(c, q, q.age * 3);
    c.beginPath(); c.arc(0, 0, 11, 0, TAU); ink(c, '#ff8fab');
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(-4, -4, 3.5, 0, TAU); c.fill();
    c.restore();
  }
  function dessinBagarreBoule(c, q) {
    tourne(c, q, q.age * 8);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; c.beginPath(); c.arc(Math.cos(a) * 6, Math.sin(a) * 6, 7, 0, TAU); c.fillStyle = '#e0cda5'; c.fill(); }
    c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fillStyle = '#f3e6c4'; c.fill();
    c.restore();
  }
  function dessinBagarreZone(c, z, t) {
    c.save(); c.globalAlpha = Math.min(1, (z.duree - z.t) / 0.6, z.t / 0.2);
    c.font = '20px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const sym = ['💥', '⭐', '💢', '👊'];
    for (let k = 0; k < 4; k++) {
      const a = t * 3 + k * 1.7, r = z.r * 0.45;
      c.fillText(sym[k], z.x + Math.cos(a) * r, z.y + Math.sin(a * 1.3) * r * 0.5);
    }
    c.restore();
  }
  function dessinMoustique(c, q, t) {
    tourne(c, q, sens(q) * 0.3);
    const f = Math.sin(t * 60) * 0.6;
    c.fillStyle = 'rgba(220,240,255,0.75)'; c.strokeStyle = INK; c.lineWidth = 1.2;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(-1, -5, 6, 3, s * (0.6 + f), 0, TAU); c.fill(); c.stroke(); }
    c.beginPath(); c.ellipse(0, 0, 7, 3.5, 0, 0, TAU); ink(c, '#7b2cbf', 1.5);
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(6, 0); c.lineTo(13, 1); c.stroke();
    c.restore();
  }
  function dessinBulle(c, q, t) {
    const r = 44 + Math.sin(t * 5) * 2;
    c.save();
    c.beginPath(); c.arc(q.x, q.y, r, 0, TAU);
    c.fillStyle = 'rgba(255,170,200,0.25)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,120,170,0.9)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(q.x - r * 0.4, q.y - r * 0.45, 9, 5, -0.6, 0, TAU); c.fill();
    c.restore();
  }
  // pendant une ruée : des bulles derrière lui / de la poussière
  function dessinBulles(c, b, d, age, t) {
    c.save();
    for (let k = 0; k < 6; k++) {
      const s = (age * 3 + k * 0.17) % 1;
      c.globalAlpha = 1 - s;
      c.beginPath(); c.arc(b.x - d * (20 + s * 70), b.y - 10 - s * 40 + Math.sin(k * 2.1) * 10, 4 + k % 3 * 2, 0, TAU);
      c.lineWidth = 2; c.strokeStyle = '#fff3c8'; c.stroke();
    }
    c.restore();
  }
  function dessinPoussiere(c, b, d, age) {
    c.save();
    for (let k = 0; k < 6; k++) {
      const s = (age * 2.5 + k * 0.17) % 1;
      c.globalAlpha = (1 - s) * 0.7;
      c.beginPath(); c.arc(b.x - d * (25 + s * 80), b.y - 6 - s * 20, 8 + s * 10, 0, TAU);
      c.fillStyle = '#d9cbb0'; c.fill();
    }
    c.restore();
  }

  // ---- effets (k va de 0 à 1) ----
  function dessinCharge(c, x, y, k, col) {
    c.save();
    c.globalAlpha = 0.4 + k * 0.6;
    c.beginPath(); c.arc(x, y, 4 + k * 10, 0, TAU); c.fillStyle = col; c.fill();
    c.beginPath(); c.arc(x, y, 2 + k * 5, 0, TAU); c.fillStyle = '#fff'; c.fill();
    c.restore();
  }
  function dessinRayon(c, x, y, ux, uy, L, k, o) {
    const w = (o.largeur || 10) * 2 * (1 - k);
    c.save(); c.lineCap = 'round';
    c.globalAlpha = 1 - k * 0.6;
    c.strokeStyle = o.couleur; c.lineWidth = w + 10; c.globalAlpha *= 0.45;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * L, y + uy * L); c.stroke();
    c.globalAlpha = 1 - k * 0.6;
    c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * L, y + uy * L); c.stroke();
    c.strokeStyle = o.coeur; c.lineWidth = w * 0.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * L, y + uy * L); c.stroke();
    c.restore();
  }
  function dessinEclair(c, x, y, k, graine) {
    const r = G.rng(Math.floor(graine * 7) + 3);
    c.save(); c.globalAlpha = 1 - k; c.lineJoin = 'round';
    const pts = [];
    for (let yy = y - 520, i = 0; yy <= y; yy += 40, i++) pts.push([x + (i && yy < y ? (r() - 0.5) * 50 : 0), Math.min(yy, y)]);
    pts.push([x, y]);
    for (const [col, lw] of [['rgba(80,220,255,0.45)', 14], ['#bff6ff', 6], ['#ffffff', 2.5]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.stroke();
    }
    c.restore();
  }
  function dessinOnde(c, x, y, r, k, col) {
    c.save();
    for (const m of [1, 0.7]) {
      c.globalAlpha = (1 - k) * 0.85;
      c.beginPath(); c.arc(x, y, r * (0.2 + 0.8 * (1 - Math.pow(1 - k, 3))) * m, 0, TAU);
      c.lineWidth = 8 * (1 - k) + 1; c.strokeStyle = col || '#fff6dc'; c.stroke();
    }
    c.restore();
  }
  function dessinSecousse(c, x, y, r, k) {
    c.save(); c.globalAlpha = 1 - k;
    c.strokeStyle = '#fff6dc'; c.lineWidth = 5;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * r * k * 0.5, y, 20 + r * k * 0.5, 8 + 10 * k, 0, 0, TAU); c.stroke(); }
    c.restore();
  }
  function dessinAttraction(c, x, y, k) {
    c.save();
    for (let i = 0; i < 3; i++) {
      const s = ((1 - k) + i / 3) % 1;
      c.globalAlpha = s * (1 - k);
      c.beginPath(); c.arc(x, y, 30 + s * 260, 0, TAU);
      c.lineWidth = 4; c.strokeStyle = i % 2 ? '#ff5d5d' : '#5dc8ff'; c.stroke();
    }
    c.restore();
  }
  function dessinPelle(c, x, y, d, k) {
    c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(-1.4 + k * 2.4); c.globalAlpha = Math.min(1, 2 - k * 2); c.lineJoin = 'round';
    c.beginPath(); c.roundRect(10, -3, 50, 6, 3); ink(c, '#a0703a');
    c.beginPath(); c.moveTo(58, -11); c.lineTo(80, -9); c.quadraticCurveTo(86, 0, 80, 9); c.lineTo(58, 11); c.closePath(); ink(c, '#c3c9d6');
    c.restore();
  }
  function dessinLasso(c, x0, y0, x1, y1, k) {
    const e = k < 0.4 ? k / 0.4 : 1, a = k > 0.7 ? (1 - k) / 0.3 : 1;
    const xe = x0 + (x1 - x0) * e, ye = y0 + (y1 - y0) * e;
    c.save(); c.globalAlpha = a; c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + xe) / 2, Math.min(y0, ye) - 40, xe, ye); c.stroke();
    c.strokeStyle = '#d9a441'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.ellipse(xe, ye, 20, 12, 0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#d9a441'; c.lineWidth = 3; c.stroke();
    c.restore();
  }
  function dessinGant(c, x, y, d, L, k) {
    const e = k < 0.3 ? k / 0.3 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    c.save(); c.translate(x, y); c.scale(d, 1); c.lineJoin = 'round';
    const len = 20 + (L - 20) * e;
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath();
    for (let i = 0; i <= 12; i++) { const xx = 18 + ((len - 30) * i) / 12; c.lineTo(xx, i % 2 ? -6 : 6); }
    c.stroke(); c.strokeStyle = '#c3c9d6'; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.ellipse(len, 0, 14, 12, 0, 0, TAU); ink(c, '#e63946', 3);
    c.restore();
  }
  function dessinVent(c, x, y, d, k, grand) {
    c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2); c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 4;
    const n = grand ? 14 : 7, span = grand ? G.W : 500;
    for (let i = 0; i < n; i++) {
      const yy = y + ((i * 37) % (grand ? 500 : 120)) - (grand ? 250 : 60);
      const xx = x + d * (k * span * 0.8 + ((i * 53) % 120)) - (grand ? d * span * 0.5 : 0);
      c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + d * 60, yy); c.stroke();
      c.beginPath(); c.arc(xx + d * 66, yy - 7, 7, Math.PI / 2, d > 0 ? -Math.PI / 2 : Math.PI * 1.5, d < 0); c.stroke();
    }
    c.restore();
  }
  function dessinArtifice(c, x, y, k) {
    const cols = ['#ff5d8f', '#ffd23f', '#5dc8ff', '#8cff6b', '#c77dff'];
    c.save(); c.globalAlpha = 1 - k;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU, r = 30 + 120 * (1 - Math.pow(1 - k, 2));
      c.fillStyle = cols[i % 5];
      c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r + k * 40, 5 * (1 - k) + 1.5, 0, TAU); c.fill();
    }
    c.restore();
  }
  function dessinGeyser(c, x, y, k) {
    const h = k < 0.3 ? 0 : (k < 0.55 ? (k - 0.3) / 0.25 : 1 - (k - 0.55) / 0.45) * 300;
    c.save();
    if (k < 0.3) { // ça bouillonne
      c.fillStyle = '#9c4221';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + (i - 1.5) * 12, y - 4 - Math.abs(Math.sin(k * 40 + i)) * 8, 5, 0, TAU); c.fill(); }
    } else {
      const g = c.createLinearGradient(0, y - h, 0, y);
      g.addColorStop(0, '#fff3c8'); g.addColorStop(0.3, '#c96a2a'); g.addColorStop(1, '#6e2a10');
      c.beginPath(); c.moveTo(x - 18, y); c.quadraticCurveTo(x - 10, y - h * 0.6, x - 26, y - h); c.quadraticCurveTo(x, y - h - 30, x + 26, y - h); c.quadraticCurveTo(x + 10, y - h * 0.6, x + 18, y); c.closePath();
      c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      c.fillStyle = '#fff3c8';
      for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.sin(i * 2.3) * 30, y - h - 10 + Math.cos(i * 1.7) * 14, 5, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  function dessinTornade(c, x, y, t) {
    c.save();
    const a = Math.min(1, t / 0.3, (3.2 - t) / 0.4);
    c.globalAlpha = Math.max(0, a);
    for (let i = 0; i < 9; i++) {
      const yy = y - 10 - i * 26, w = 16 + i * 9, off = Math.sin(t * 9 + i * 0.8) * (6 + i * 2);
      c.beginPath(); c.ellipse(x + off, yy, w, 9 + i * 0.6, 0, 0, TAU);
      c.fillStyle = i % 2 ? 'rgba(190,215,230,0.85)' : 'rgba(225,240,250,0.85)'; c.fill();
      c.lineWidth = 2; c.strokeStyle = 'rgba(22,24,36,0.6)'; c.stroke();
    }
    c.restore();
  }

  // ---- les projectiles qui ont leur propre dessin ----
  const ancienProjectile = G.dessinsPouvoirs.projectile;
  G.dessinsPouvoirs.projectile = function (c, p, t) {
    if (p.dessin) { p.dessin(c, p, t); return true; }
    return ancienProjectile.call(this, c, p, t);
  };
  // ---- les zones avec un dessin en plus (nuage de bagarre) ----
  const ancienZones = G.dessinsPouvoirs.zones;
  G.dessinsPouvoirs.zones = function (c, w) {
    ancienZones.call(this, c, w);
    for (const z of w.zones) if (z.extra) z.extra(c, z, w.time);
  };
  // ---- sur le robot : Revers, Brume ----
  const ancienSurRobot = G.dessinsPouvoirs.surRobot;
  G.dessinsPouvoirs.surRobot = function (c, b, t, cy) {
    ancienSurRobot.call(this, c, b, t, cy);
    if (b.statuts.renvoi) {
      const r = 50 + Math.sin(t * 6) * 2;
      c.save();
      c.beginPath(); c.arc(0, cy, r, 0, TAU); c.lineWidth = 5; c.strokeStyle = 'rgba(214,255,60,0.85)'; c.stroke();
      c.setLineDash([6, 8]); c.lineDashOffset = -t * 40; c.lineWidth = 2; c.strokeStyle = '#ffffff';
      c.beginPath(); c.arc(0, cy, r - 7, 0, TAU); c.stroke();
      c.restore();
    }
    if (b.statuts.brume) {
      c.save();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + t * 0.8;
        c.globalAlpha = 0.45;
        c.beginPath(); c.arc(Math.cos(a) * 30, cy + Math.sin(a) * 22, 18 + Math.sin(t * 3 + k) * 3, 0, TAU);
        c.fillStyle = '#e8e2f5'; c.fill();
      }
      c.restore();
    }
  };

  // ---- les nouveaux statuts affichés au-dessus des robots ----
  if (G.STATUTS) {
    G.STATUTS.renvoi = { icone: '🎾', nom: 'Revers : renvoie tout' };
    G.STATUTS.brume = { icone: '🌫️', nom: 'Brume : intouchable' };
  }
})(window.G);

// ===================== TEXTES DES FICHES POUVOIRS (nouveaux robots) =====================
Object.assign(G.DESC_POUVOIRS, {
  // Mortier
  grappe: 'Une grenade qui roule un peu puis explose (-25) en lâchant 3 petites roquettes qui retombent autour (-18 chacune).',
  rebondeuse: 'Une roquette qui rebondit sur tout ! Elle explose en touchant un ennemi, ou au bout de 3,5 secondes. -30.',
  barrage: 'Choisis une cible : 7 obus tombent du ciel en ligne sur elle. -26 chacun, et le Mortier ne prend rien.',
  // Ressort
  boing: 'Il devient une balle qui rebondit au ras du sol pendant 3 secondes : -20 à chaque ennemi touché (2 fois max). Il ne peut pas tomber.',
  bouquet: 'Une grosse roquette qui se sépare en 5 petites tout en haut de sa course. -17 chacune.',
  superRessort: 'Il rebondit partout pendant 4,5 secondes, et chaque rebond au sol fait une explosion (-10). -22 au contact (2 fois max).',
  // Raquette
  revers: 'Pendant la manche, il renvoie les tirs vers leur lanceur et repousse ceux qui le touchent.',
  ananas: 'Une grenade lourde qui roule peu, puis fait une grosse explosion. -45.',
  smash: 'Une balle géante qui explose à chaque rebond (-24), puis très fort (-32) en touchant un ennemi ou au 4e rebond. Raquette ne prend rien.',
  // Pondeuse
  ponte: 'Elle saute et pond 3 œufs en haut du saut. Ils explosent 1,8 seconde après (-25), sans blesser ses coéquipiers.',
  foreuse: 'Une foreuse qui part tout droit à travers les murs, les robots et les boucliers : -35 à chaque ennemi traversé.',
  oeufGeant: 'Choisis une cible : un œuf géant lui tombe dessus. Énorme explosion, -60 (la Pondeuse ne prend rien).',
  // Pétard
  danse: 'Il saute, et quand il retombe, 4 pétards explosent en rangée autour de lui (-16 chacun, lui ne prend rien).',
  pelle: 'Un coup de pelle explosif juste devant lui. -30.',
  feuDeJoie: 'Pendant 3 secondes, 8 pétards explosent autour de lui, souvent près des ennemis. -15 chacun.',
  // Volt
  piles: 'Lance 3 piles en éventail. Quand elles s\'arrêtent, un éclair tombe sur chacune. -22.',
  arc: 'Un arc électrique tout droit, à travers les murs, les robots et les boucliers. -25 à tous ceux qu\'il traverse.',
  orage: 'Deux éclairs tombent sur chaque ennemi, où qu\'il soit, même derrière un mur. -22 chacun.',
  // Shérif
  barillet: 'Il tire une balle par manche attendue depuis la dernière fois (6 maximum). -10 par balle.',
  lasso: 'Attrape l\'ennemi le plus proche devant lui : -15, il est tiré vers le Shérif et ne peut plus sauter la manche suivante.',
  duel: '6 balles qui suivent les ennemis, réparties entre eux. -12 chacune.',
  // Furtif
  disparition: 'Vise comme un missile : il disparaît, réapparaît là où arrive le tir, et lance 8 étoiles autour de lui (-10 chacune).',
  puante: 'Une boule qui éclate en nuage puant : -5 toutes les demi-secondes pour ceux qui restent dedans (4 secondes).',
  pluieEtoiles: '3 vagues de 16 étoiles lancées tout autour de lui. -8 chacune : très fort de près.',
  // Toupie
  tourbillon: 'Il saute, et en retombant, il frappe chaque ennemi proche d\'une petite explosion. -20.',
  triple: '3 petites roquettes en éventail, faciles à placer. -18 chacune.',
  typhon: 'Une tornade part du côté choisi, traverse la carte et envoie en l\'air tous les ennemis qu\'elle croise. -22.',
  // Bulldozer
  atterrissage: 'Il saute, et en retombant le sol tremble : -30 aux ennemis au sol autour de lui, qui sont projetés.',
  laser: 'Un laser tout droit, à travers les murs, les robots et les boucliers. -40 à tous ceux qu\'il traverse.',
  rouleau: 'Il fonce droit devant pendant 1,6 seconde : -40 et gros recul à tous ceux qu\'il écrase.',
  // Klaxon
  pouet: 'Un coup de klaxon énorme : -20 aux ennemis proches, qui sont repoussés.',
  poing: 'Une grosse fusée en forme de poing. Grosse explosion, -50.',
  fanfare: '3 coups de klaxon de plus en plus grands : -15 à chaque fois, et le dernier repousse très fort.',
  // Moustik
  brume: 'Il se change en brume pour la manche : les tirs passent à travers et il ne prend aucun dégât.',
  nuee: 'Choisis une cible : 3 moustiques la suivent partout. -8 chacun, et Moustik récupère 8 PV par piqûre.',
  grandeNuee: '4 moustiques foncent sur chaque ennemi. -8 par piqûre, et Moustik se soigne à chaque fois.',
  // Souffleur
  rafale: 'Un grand coup de vent du côté choisi : il pousse les ennemis, les mines et les grenades.',
  artifice: 'Une fusée de feu d\'artifice : grande explosion colorée qui repousse très fort. -25.',
  tempete: 'Une tempête souffle du côté choisi jusqu\'à la fin de la manche : les robots et les missiles sont emportés.',
  // Capitaine Soda
  ruee: 'Il fonce droit devant dans un nuage de bulles : -30 et il repousse tout ce qu\'il croise.',
  gant: 'Un gant de boxe à ressort part devant lui et explose au contact. -30.',
  geyser: 'Un geyser de soda jaillit sous chaque ennemi et l\'envoie en l\'air. -25.',
  // Aimant
  attraction: 'Il attire tous les ennemis vers lui, où qu\'ils soient.',
  ondes: 'Une aura qui fait mal autour de lui pendant 2,5 secondes, plus fort tout près. Elle le suit quand il bouge.',
  superAimant: 'Il attire tout le monde vers lui… puis explose 1 seconde après (-45), sans se faire mal.',
  // Chewing
  gum: 'Une boule de chewing-gum : -35, et les ennemis autour sont collés (pas de saut à la manche suivante).',
  bagarre: 'Un nuage de bagarre qui reste 4 secondes : -6 toutes les 0,6 seconde pour ceux qui sont dedans.',
  bulle: 'Choisis une cible : une bulle géante l\'emporte vers le haut, puis éclate. -20, et il retombe de haut !'
});
Object.keys(G.DESC_POUVOIRS).forEach((k) => { if (G.POUVOIRS[k]) G.POUVOIRS[k].desc = G.DESC_POUVOIRS[k]; });
