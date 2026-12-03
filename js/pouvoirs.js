// ===================== LES POUVOIRS =====================
// Chaque robot a :
//   - Mouvement (saut)        : toujours disponible (sauf s'il est gelé ou collé)
//   - P1 = missile de base    : toujours disponible
//   - P2 et P3                : pouvoirs spéciaux, uniques à chaque robot, avec une recharge (en manches)
//   - Ultime                  : se charge petit à petit (plus vite en faisant des dégâts et des éliminations)
//
// Dans js/robots.js, chaque robot dit QUEL pouvoir il a (par son id) et sa recharge.
// Ici, on dit ce que fait chaque pouvoir :
//   nom, icone (emoji du bouton),
//   visee : 'missile' (on vise une trajectoire), 'saut', 'ligne', 'direction' (gauche/droite),
//           'aucune' (autour de soi), 'cible' (on choisit un joueur), 'vol' (on choisit un pouvoir à voler)
//   lancer(w, b, plan) : ce qui se passe (w = le monde, b = le robot, plan = { angle, power, cible, slot })
//   apercu(...)        : ce que montre la visée
//   ia(w, b, ctx)      : quand l'ordi l'utilise (renvoie un plan, ou null pour ne pas l'utiliser)
// ========================================================
window.G = window.G || {};
(function (G) {
  const R = G.BOT_R, TAU = G.TAU, INK = '#161824', rnd = G.rand;

  // Jauge d'ultime (de 0 à 100)
  G.ULTI = {
    parManche: 6,        // chaque manche passée en vie
    parDegat: 0.6,       // par point de dégât fait à un ennemi
    parElimination: 30   // quand on élimine quelqu'un
  };

  // ---------- petits outils ----------
  const dirDe = (a) => (Math.cos(a) >= 0 ? 1 : -1); // vers la droite (1) ou la gauche (-1)
  function proche(w, b, max) {
    let best = null, bd = max || Infinity;
    for (const o of w.ennemis(b)) { const d = Math.hypot(w.dx(o.x, b.x), o.y - b.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  const viser = (w, b, o, dy) => Math.atan2(o.y - R + (dy || 0) - (b.y - R), w.dx(o.x, b.x));
  const autour = (b, r) => ({ zone: { x: b.x, y: b.y - R, r } });
  const cibleOu = (w, b, i) => { const o = w.bots[i]; return o && o.alive && o.equipe !== b.equipe ? o : proche(w, b); };
  function poof(w, x, y) { w.visuals.push({ kind: 'saut', x, y }); }

  // un missile qui suit sa cible (passe à travers les murs), explose au contact ou au bout de 2 s
  function missileGuide(w, b, o, degats, rayon, decale) {
    const s = w.dx(o.x, b.x) >= 0 ? 1 : -1;
    w.projectiles.push({
      kind: 'teleguide', owner: b.i, age: 0, x: b.x, y: b.y - R - 14, vx: s * 240 + (decale || 0), vy: -640, trail: [],
      rayon, degats, taille: 0.85, cible: o.i, traverse: true, duree: 2, finBoum: true
    });
  }

  // un petit acteur juste pour l'image (éclaboussure de colle, coup de bouteille…)
  function effet(w, duree, draw) {
    const a = { kind: 'effet', t: 0, busy: false };
    a.update = (dt) => { a.t += dt; return a.t < duree; };
    a.draw = (c) => draw(c, a.t / duree);
    w.acteurs.push(a);
  }

  G.POUVOIRS = {
    // ================= KIRE =================
    bouclier: {
      nom: 'Bouclier', icone: '🛡️', visee: 'aucune',
      lancer(w, b) { b.statuts.bouclierActif = { n: 1, m: w.manche }; w.events.push('apparait'); },
      apercu(w, b) { return autour(b, R + 22); },
      ia(w, b) { return b.hp < b.maxHp * 0.6 && rnd() < 0.6 ? {} : null; }
    },
    calendrier: { // boomerang qui traverse les murs, -10 à l'aller et au retour
      nom: 'Calendrier', icone: '📅', visee: 'ligne',
      portee: (power) => 180 + power * 620,
      lancer(w, b, p) {
        const D = this.portee(p.power), T = 1.5, ux = Math.cos(p.angle), uy = Math.sin(p.angle);
        const ox = b.x, oy = b.y - R, deja = { aller: new Set(), retour: new Set() };
        w.projectiles.push({
          kind: 'calendrier', owner: b.i, age: 0, x: ox, y: oy, vx: ux, vy: uy, trail: [], rot: 0,
          maj(w, q, dt) {
            const k = q.age / T;
            if (k >= 1) return false;
            const s = Math.sin(Math.PI * k), retour = k >= 0.5;
            const bx = retour && b.alive ? b.x : ox, by = retour && b.alive ? b.y - R : oy; // il revient vers Kire
            q.x = w.wrapX(bx + ux * D * s); q.y = by + uy * D * s;
            q.rot += dt * 16;
            const set = retour ? deja.retour : deja.aller;
            for (const o of w.ennemis(b)) {
              if (set.has(o.i) || Math.hypot(w.dx(o.x, q.x), o.y - R - q.y) > R + 20) continue;
              set.add(o.i);
              const sd = Math.sign(w.dx(o.x, b.x)) || 1;
              w.frapper(o, 10, b.i, sd * 220 * (retour ? -1 : 1), -180, sd * 2);
            }
            return true;
          }
        });
        w.events.push('tir');
      },
      apercu(w, b, a, power) {
        const D = this.portee(power), pts = [];
        for (let i = 0; i <= 48; i++) pts.push({ x: b.x + (Math.cos(a) * D * i) / 48, y: b.y - R + (Math.sin(a) * D * i) / 48 });
        return { pts, hit: null };
      },
      ia(w, b) {
        const o = proche(w, b, 780);
        if (!o || rnd() > 0.55) return null;
        const d = Math.hypot(w.dx(o.x, b.x), o.y - b.y);
        return { angle: viser(w, b, o), power: G.clamp((d + 20 - 180) / 620, 0.05, 1) };
      }
    },
    octobre: { // ultime : tout le monde change de place
      nom: 'Octobre', icone: '🌀', visee: 'aucune',
      lancer(w) {
        w.events.push('vent');
        w.apres(0.5, () => {
          const v = w.alive();
          if (v.length < 2) return;
          const pos = v.map((o) => ({ x: o.x, y: o.y }));
          v.forEach((o, i) => {
            const q = pos[(i + 1) % v.length];
            poof(w, o.x, o.y);
            o.x = q.x; o.y = q.y - 4; o.vx = o.vy = 0; o.grounded = false;
            poof(w, o.x, o.y);
          });
          w.events.push('pouf'); w.events.push('apparait');
          w.shake = Math.min(1, w.shake + 0.4);
          w.popup(G.W / 2, 170, 'OCTOBRE ! Tout le monde change de place !');
        });
      },
      apercu() { return null; },
      ia() { return rnd() < 0.8 ? {} : null; }
    },

    // ================= JE SAPEL ADAM =================
    pet: { // nuage derrière lui : -3 toutes les 0,5 s pendant 3 s
      nom: 'Pet toxique', icone: '💨', visee: 'direction',
      centre(w, b, a) { return { x: w.wrapX(b.x - dirDe(a) * 80), y: b.y - 30, r: 85 }; },
      lancer(w, b, p) {
        const z = this.centre(w, b, p.angle), d = dirDe(p.angle);
        w.zone({ kind: 'pet', x: z.x, y: z.y, r: z.r, duree: 3, tick: 0.5, dmg: 3, owner: b.i, couleur: '#9be15d' });
        b.vx = d * 300; b.vy = -260; b.grounded = false; b.y -= 2; // propulsé vers l'avant
        w.events.push('pouf'); w.events.push('vent');
      },
      apercu(w, b, a) { return { zone: this.centre(w, b, a) }; },
      ia(w, b) {
        const o = proche(w, b, 170);
        if (!o) return null;
        return { angle: w.dx(o.x, b.x) > 0 ? -Math.PI + 0.3 : -0.3, power: 0.5 }; // il tourne le dos à l'ennemi
      }
    },
    teleport: {
      nom: 'Téléportation', icone: '✨', visee: 'missile',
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
        });
      },
      ia(w, b, ctx) { return ctx.best && rnd() < 0.25 ? { angle: ctx.best.angle, power: ctx.best.power } : null; }
    },
    belier: { // ultime : piquant pendant 2 manches, -50 à qui le touche
      nom: 'Bélier', icone: '🐏', visee: 'saut',
      lancer(w, b, p) {
        b.statuts.piquant = { n: 1, m: w.manche };
        b.piquantDeja = new Set();
        w.sauter(b, p.angle, p.power, 1.1);
      },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, power, { facteur: 1.1, maxT: 2 }); },
      ia(w, b) {
        const o = proche(w, b, 700);
        if (!o) return null;
        const d = w.dx(o.x, b.x);
        return { angle: d > 0 ? -Math.PI / 4 : (-3 * Math.PI) / 4, power: G.clamp(Math.abs(d) / 560, 0.35, 1) };
      }
    },

    // ================= LIKABOUM =================
    kaboum: { // il explose (sans se faire mal) 1 s après
      nom: 'Kaboum', icone: '💥', visee: 'aucune', rayon: 125,
      lancer(w, b) {
        b.clignote = 1;
        w.events.push('meche');
        w.apres(1, () => {
          b.clignote = 0;
          if (b.alive) w.explode(b.x, b.y - R, this.rayon, 55, b.i, { sauf: b.i });
        });
      },
      apercu(w, b) { return autour(b, this.rayon + R); },
      ia(w, b) { return proche(w, b, this.rayon + R - 10) ? {} : null; }
    },
    antigrav: { // un vol presque sans gravité
      nom: 'Antigravité', icone: '🎈', visee: 'saut', g: 0.12,
      lancer(w, b, p) { b.antigrav = true; w.sauter(b, p.angle, p.power, 0.8); },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, power, { facteur: 0.8, g: this.g, maxT: 2.5 }); },
      ia(w, b) {
        if (rnd() > 0.15) return null;
        const o = proche(w, b);
        if (!o) return null;
        return { angle: w.dx(o.x, b.x) > 0 ? -0.5 : -Math.PI + 0.5, power: 0.55 };
      }
    },
    voleur: { // ultime : il vole un pouvoir (P2 ou P3) d'un ennemi pendant 3 manches
      nom: 'Voleur', icone: '🦹', visee: 'vol',
      choix(w, b) {
        const l = [];
        for (const o of w.ennemis(b)) for (const s of ['p2', 'p3']) {
          const d = o.robot.pouvoirs[s];
          if (d && d.id && G.POUVOIRS[d.id] && !o.statuts['bloque' + s.toUpperCase()]) l.push({ i: o.i, slot: s, nom: d.nom, robot: o.robot.nom });
        }
        return l;
      },
      lancer(w, b, p) {
        let c = this.choix(w, b).find((x) => x.i === p.cible && x.slot === p.slot) || this.choix(w, b)[0];
        if (!c) return;
        const o = w.bots[c.i], d = o.robot.pouvoirs[c.slot];
        o.statuts['bloque' + c.slot.toUpperCase()] = { n: 3, m: w.manche };
        b.statuts.vol = { n: 3, m: w.manche, id: d.id, nom: d.nom };
        poof(w, o.x, o.y);
        w.popup(o.x, o.y - 150, d.nom + ' volé !');
        w.events.push('pouf');
      },
      apercu(w, b, a, power, plan) { return plan.cible !== undefined ? { cible: plan.cible } : null; },
      ia(w, b) { const l = this.choix(w, b); if (!l.length) return null; const c = l[Math.floor(rnd() * l.length)]; return { cible: c.i, slot: c.slot }; }
    },

    // ================= CHOIX =================
    teleguide: {
      nom: 'Missile téléguidé', icone: '🎯', visee: 'cible',
      lancer(w, b, p) { const o = cibleOu(w, b, p.cible); if (o) missileGuide(w, b, o, 30, 58); w.events.push('tir'); },
      apercu(w, b, a, power, plan) { return { cible: plan.cible }; },
      ia(w, b, ctx) { return ctx.target && rnd() < 0.6 ? { cible: ctx.target.i } : null; }
    },
    inversion: { // la cible a les commandes inversées à la manche suivante
      nom: 'Inversion', icone: '🔄', visee: 'cible',
      lancer(w, b, p) {
        const o = cibleOu(w, b, p.cible);
        if (!o) return;
        o.statuts.inverse = { n: 1, m: w.manche };
        poof(w, o.x, o.y);
        w.popup(o.x, o.y - 150, 'Inversé !');
        w.events.push('apparait');
      },
      apercu(w, b, a, power, plan) { return { cible: plan.cible }; },
      ia(w, b, ctx) { return ctx.target && rnd() < 0.35 && !ctx.target.statuts.inverse ? { cible: ctx.target.i } : null; }
    },
    pluieGuidee: { // ultime : un missile guidé sur chaque ennemi, plus de dégâts
      nom: 'Pluie téléguidée', icone: '🚀', visee: 'aucune',
      lancer(w, b) {
        w.ennemis(b).forEach((o, k) => missileGuide(w, b, o, 42, 64, (k - 1) * 140));
        w.events.push('tir'); w.events.push('sifflement');
      },
      apercu() { return null; },
      ia(w, b) { return w.ennemis(b).length ? {} : null; }
    },

    // ================= AHLEE =================
    valise: { // une valise : -12 à qui elle touche, puis les habits volent partout et ralentissent les ennemis autour (2 manches)
      nom: 'Valise', icone: '🧳', visee: 'missile', vitesse: 0.9, rayon: 150,
      lancer(w, b, p) {
        const rayon = this.rayon;
        w.tirer(b, p, {
          kind: 'valise', vitesse: this.vitesse,
          toucher(w, q, o) {
            if (o && o.equipe !== b.equipe) { w.frapper(o, 12, b.i, Math.sign(q.vx) * 160, -200, 3); w.popup(o.x, o.y - 150, 'Bagage !'); }
            const x = q.x, y = q.y, graine = rnd() * 1000;
            effet(w, 1.6, (c, k) => dessinHabits(c, x, y, k, graine));
            for (const e of w.ennemis(b)) {
              if (Math.hypot(w.dx(e.x, x), e.y - y) > rayon + R) continue;
              e.statuts.habits = { n: 2, m: w.manche };
              w.popup(e.x, e.y - 175, 'Ralenti !');
            }
            w.events.push('pouf');
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 140 && rnd() < 0.6 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    seringue: { // de près : -7 à l'ennemi, +10 PV pour Ahlee
      nom: 'Seringue', icone: '💉', visee: 'missile', vitesse: 0.85, g: 0.3, duree: 0.42,
      lancer(w, b, p) {
        w.tirer(b, p, {
          kind: 'seringue', vitesse: this.vitesse, g: this.g, duree: this.duree,
          toucher(w, q, o) {
            if (!o || o.equipe === b.equipe) return;
            w.frapper(o, 7, b.i, Math.sign(q.vx) * 120, -120, 1);
            if (b.alive) w.soigner(b, 10);
            w.events.push('miam');
          }
        });
      },
      apercu(w, b, a, power) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, g: this.g, maxT: this.duree }); },
      ia(w, b) {
        const o = proche(w, b, 330);
        if (!o) return null;
        const d = Math.hypot(w.dx(o.x, b.x), o.y - b.y);
        return { angle: viser(w, b, o, -12), power: G.clamp(d / 360 + 0.12, 0.3, 1) };
      }
    },
    colle: { // ultime : les ennemis autour sont collés (pas de saut) pendant 3 manches
      nom: 'Colle', icone: '🥛', visee: 'aucune', rayon: 175,
      lancer(w, b) {
        const x = b.x, y = b.y - R;
        effet(w, 0.8, (c, k) => dessinColle(c, x, y, this.rayon, k));
        for (const o of w.ennemis(b)) {
          if (Math.hypot(w.dx(o.x, b.x), o.y - b.y) > this.rayon + R) continue;
          o.statuts.colle = { n: 3, m: w.manche };
          w.popup(o.x, o.y - 150, 'Collé !');
        }
        w.events.push('plouf'); w.events.push('pouf');
      },
      apercu(w, b) { return autour(b, this.rayon + R); },
      ia(w, b) { return proche(w, b, this.rayon + R - 10) ? {} : null; }
    },

    // ================= SMICARD =================
    cigarette: { // laisse une traînée de fumée (-5 par seconde dedans), -15 si elle touche
      nom: 'Cigarette', icone: '🚬', visee: 'missile', vitesse: 0.85,
      lancer(w, b, p) {
        const groupe = { dernier: new Map() }, couleur = '#b9bdc9';
        let lx = null, ly = null;
        w.tirer(b, p, {
          kind: 'cigarette', vitesse: this.vitesse,
          pendant(w, q) {
            if (lx !== null && Math.hypot(w.dx(q.x, lx), q.y - ly) < 55) return;
            lx = q.x; ly = q.y;
            w.zones.push({ kind: 'fumee', x: q.x, y: q.y, r: 30, t: 0, duree: 5, tick: 1, dmg: 5, owner: b.i, groupe, couleur });
          },
          toucher(w, q, o) {
            if (o && o.equipe !== b.equipe) { w.frapper(o, 15, b.i, Math.sign(q.vx) * 160, -160, 2); w.popup(o.x, o.y - 150, 'Brûlé !'); }
            w.zones.push({ kind: 'fumee', x: q.x, y: q.y - 10, r: 70, t: 0, duree: 5, tick: 1, dmg: 5, owner: b.i, groupe, couleur });
            w.events.push('pouf');
          }
        });
      },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { vitesse: this.vitesse, maxT }); },
      ia(w, b, ctx) { return ctx.best && ctx.best.score < 120 && rnd() < 0.5 ? { angle: ctx.best.angle, power: G.clamp(ctx.best.power / this.vitesse, 0.1, 1) } : null; }
    },
    bouteille: { // corps à corps : gros coup devant lui
      nom: 'Coup de bouteille', icone: '🍾', visee: 'direction', portee: 110,
      lancer(w, b, p) {
        const d = dirDe(p.angle);
        effet(w, 0.45, (c, k) => dessinCoupBouteille(c, b.x, b.y - R - 10, d, k));
        w.apres(0.15, () => {
          if (!b.alive) return;
          let touche = false;
          for (const o of w.ennemis(b)) {
            const dx = w.dx(o.x, b.x);
            if (Math.hypot(dx, o.y - b.y) > this.portee + R || dx * d < -12) continue;
            w.frapper(o, 25, b.i, d * 560, -340, d * 8);
            w.popup(o.x, o.y - 150, 'BONK !');
            touche = true;
          }
          w.events.push(touche ? 'bouteille' : 'saut');
        });
      },
      apercu(w, b, a) { return { zone: { x: b.x + dirDe(a) * 50, y: b.y - R, r: this.portee - 25 } }; },
      ia(w, b) {
        const o = proche(w, b, this.portee + R - 8);
        return o ? { angle: w.dx(o.x, b.x) > 0 ? -0.2 : -Math.PI + 0.2, power: 0.5 } : null;
      }
    },
    balle: { // ultime : balle rebondissante très rapide, -15 à chaque ennemi touché, ne peut pas tomber
      nom: 'Balle rebondissante', icone: '🏀', visee: 'saut',
      lancer(w, b, p) { b.balle = { t: 0, duree: 4, deja: new Map() }; w.sauter(b, p.angle, Math.max(0.5, p.power), 1.25); w.events.push('ballon'); },
      apercu(w, b, a, power) { return w.apercuSaut(b, a, Math.max(0.5, power), { facteur: 1.25, maxT: 1.2 }); },
      ia(w, b) {
        const o = proche(w, b);
        return o ? { angle: w.dx(o.x, b.x) > 0 ? -Math.PI / 3 : (-2 * Math.PI) / 3, power: 0.8 } : null;
      }
    },

    // Ultime provisoire (gardé au cas où)
    megamissile: {
      nom: 'Méga-missile', icone: '☄️', visee: 'missile',
      lancer(w, b, p) { w.tirer(b, p, { kind: 'mega', rayon: 108, degats: 60, taille: 1.7 }); },
      apercu(w, b, a, power, plan, maxT) { return w.apercuMissile(b, a, power, { maxT }); },
      ia(w, b, ctx) { return ctx.best ? { angle: ctx.best.angle, power: ctx.best.power } : null; }
    }
  };

  // ---------- l'ordi choisit-il un pouvoir ? ----------
  G.iaPouvoir = function (w, b, ctx) {
    const essais = [];
    if (b.ulti >= 100 && w.defPour(b, 'ulti') && rnd() < 0.8) essais.push('ulti');
    if (b.statuts.vol && rnd() < 0.7) essais.push('vol');
    const autres = ['p2', 'p3'].filter((s) => b.recharge[s] === 0 && w.defPour(b, s) && !b.statuts['bloque' + s.toUpperCase()] && rnd() < 0.5);
    if (rnd() < 0.5) autres.reverse();
    essais.push(...autres);
    for (const action of essais) {
      const def = w.defPour(b, action), r = def.ia ? def.ia(w, b, ctx) : null;
      if (r) return Object.assign({ action, angle: b.aimAngle, power: 0.6 }, r);
    }
    return null;
  };

  // ---------- dessins ----------
  function ink(c, fill, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 3; c.strokeStyle = INK; c.stroke(); }

  G.dessinsPouvoirs = {
    // les projectiles spéciaux (renvoie true si dessiné ici)
    projectile(c, p, t) {
      if (p.kind === 'calendrier') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        c.beginPath(); c.roundRect(-15, -17, 30, 34, 4); ink(c, '#ffffff', 3);
        c.fillStyle = '#e8453c'; c.fillRect(-13.5, -15.5, 27, 9);
        c.fillStyle = INK; c.font = '900 9px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('OCT', 0, 5);
        for (const x of [-7, 7]) { c.beginPath(); c.arc(x, -17, 2.5, 0, TAU); c.fill(); }
        c.restore();
        return true;
      }
      if (p.kind === 'valise') {
        c.save(); c.translate(p.x, p.y); c.rotate(t * 7); c.lineJoin = 'round';
        c.beginPath(); c.roundRect(-6, -19, 12, 6, 3); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
        c.beginPath(); c.roundRect(-16, -14, 32, 26, 5); ink(c, '#2ed3a0', 3);
        c.fillStyle = 'rgba(255,255,255,0.35)'; for (const x of [-9, -1, 7]) c.fillRect(x, -12, 2.5, 22);
        c.fillStyle = '#14324f'; c.fillRect(-16, -2, 32, 2.5);
        c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(-8, 5, 3.5, 0, TAU); c.fill();
        c.restore();
        return true;
      }
      if (p.kind === 'seringue') {
        c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx)); c.lineJoin = 'round';
        c.beginPath(); c.moveTo(10, 0); c.lineTo(24, 0); c.lineWidth = 2.5; c.strokeStyle = '#8d96ab'; c.stroke();
        c.beginPath(); c.roundRect(-12, -5, 22, 10, 3); ink(c, '#e6fbff', 2.5);
        c.fillStyle = '#ff5d8f'; c.fillRect(-2, -3, 11, 6);
        c.beginPath(); c.roundRect(-18, -7, 6, 14, 2); ink(c, '#8d96ab', 2);
        c.restore();
        return true;
      }
      if (p.kind === 'cigarette') {
        c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx));
        c.beginPath(); c.roundRect(-14, -3.5, 26, 7, 2); ink(c, '#ffffff', 2.5);
        c.fillStyle = '#e8a04a'; c.fillRect(-12.5, -2, 7, 4);
        c.beginPath(); c.arc(13, 0, 4 + Math.sin(t * 30), 0, TAU); c.fillStyle = Math.sin(t * 20) > 0 ? '#ff5d2a' : '#ffd23f'; c.fill();
        c.restore();
        return true;
      }
      return false;
    },

    // les nuages qui font mal
    zones(c, w) {
      for (const z of w.zones) {
        const fin = Math.min(1, (z.duree - z.t) / 0.7, z.t / 0.25);
        c.save(); c.globalAlpha = 0.5 * fin;
        c.fillStyle = z.couleur;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU + z.t * 0.6, rr = z.r * (0.45 + 0.12 * Math.sin(z.t * 2 + k));
          c.beginPath(); c.arc(z.x + Math.cos(a) * z.r * 0.45, z.y + Math.sin(a) * z.r * 0.3, rr, 0, TAU); c.fill();
        }
        c.restore();
      }
    },

    // ce qui s'affiche sur un robot (bouclier, miroir, piquant, colle…). cy = centre du corps
    surRobot(c, b, t, cy) {
      const pulse = Math.sin(t * 6);
      if (b.statuts.bouclierActif) { // bulle hexagonale dorée, avec des alvéoles et un reflet qui passe
        const R0 = 56 + pulse * 1.5;
        const hex = (x, y, r) => { c.moveTo(x + r, y); for (let k = 1; k < 6; k++) c.lineTo(x + Math.cos((k * TAU) / 6) * r, y + Math.sin((k * TAU) / 6) * r); c.closePath(); };
        c.save();
        c.beginPath(); hex(0, cy, R0);
        const g = c.createRadialGradient(0, cy, R0 * 0.35, 0, cy, R0);
        g.addColorStop(0, 'rgba(255,214,90,0.03)'); g.addColorStop(0.7, 'rgba(255,200,61,0.16)'); g.addColorStop(1, 'rgba(255,224,130,0.45)');
        c.fillStyle = g; c.fill();
        c.shadowColor = 'rgba(255,180,40,0.9)'; c.shadowBlur = 16;
        c.lineWidth = 3.5; c.strokeStyle = '#ffd25a'; c.stroke();
        c.shadowBlur = 0;
        c.clip();
        c.beginPath();
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) hex(i * 18, cy + j * 20.8 + (i % 2 ? 10.4 : 0), 11);
        c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,232,160,0.32)'; c.stroke();
        const s = ((t * 0.7) % 1.6) - 0.8; // reflet
        const lg = c.createLinearGradient(-R0, cy - R0, R0, cy + R0);
        lg.addColorStop(G.clamp(0.5 + s - 0.12, 0, 1), 'rgba(255,255,255,0)');
        lg.addColorStop(G.clamp(0.5 + s, 0, 1), 'rgba(255,250,220,0.38)');
        lg.addColorStop(G.clamp(0.5 + s + 0.12, 0, 1), 'rgba(255,255,255,0)');
        c.fillStyle = lg; c.fillRect(-R0, cy - R0, R0 * 2, R0 * 2);
        c.restore();
      }
      if (b.statuts.miroir) {
        c.beginPath(); c.arc(0, cy, 48 + pulse * 2, 0, TAU); c.lineWidth = 5; c.strokeStyle = 'rgba(230,251,255,0.9)'; c.stroke();
        c.beginPath(); c.arc(0, cy, 48 + pulse * 2, -2.4, -1.6); c.lineWidth = 3; c.strokeStyle = '#6fd3ff'; c.stroke();
      }
      if (b.statuts.piquant) {
        c.beginPath();
        for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU + t, r = k % 2 ? 40 : 52 + pulse * 3; c.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r); }
        c.closePath(); c.fillStyle = 'rgba(255,80,60,0.28)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#ff5d2a'; c.stroke();
      }
      if (b.statuts.colle) {
        c.fillStyle = '#f4f6fb'; c.strokeStyle = INK; c.lineWidth = 2;
        for (const [x, y, r] of [[-28, -4, 11], [-10, 0, 13], [12, -2, 12], [30, -5, 9], [-20, cy + 6, 7], [22, cy, 6]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); }
      }
      if (b.clignote > 0 && Math.sin(t * 30) > 0) { c.beginPath(); c.arc(0, cy, 44, 0, TAU); c.fillStyle = 'rgba(255,60,40,0.45)'; c.fill(); }
      if (b.antigrav && !b.grounded) {
        c.globalAlpha = 0.7;
        for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-14 + k * 14, 10 + ((t * 40 + k * 9) % 22), 4, 0, TAU); c.lineWidth = 2; c.strokeStyle = '#bfe8ff'; c.stroke(); }
        c.globalAlpha = 1;
      }
    }
  };

  function dessinColle(c, x, y, r, k) {
    c.save(); c.globalAlpha = 1 - k;
    c.fillStyle = '#f4f6fb'; c.strokeStyle = INK; c.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, d = r * (0.3 + 0.7 * Math.min(1, k * 2.2));
      c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 12 - k * 6, 0, TAU); c.fill(); c.stroke();
    }
    c.restore();
  }
  // la valise s'ouvre : t-shirts, chaussettes et pantalons volent puis retombent autour
  function dessinHabits(c, x, y, k, graine) {
    const cols = ['#ff5d8f', '#3fa7ff', '#ffd23f', '#7ed957', '#ffffff', '#c77dff', '#ff8a1f', '#2ed3a0'];
    c.save(); c.globalAlpha = Math.min(1, (1 - k) * 3); c.lineJoin = 'round';
    for (let i = 0; i < 10; i++) {
      const h = Math.sin((graine + i) * 91.7) * 0.5 + 0.5, a = -Math.PI / 2 + (h - 0.5) * 2.6, v = 180 + h * 160, tt = k * 1.6;
      const px = x + Math.cos(a) * v * tt, py = y + Math.sin(a) * v * tt + 420 * tt * tt;
      c.save(); c.translate(px, py); c.rotate((h - 0.5) * 10 * tt + i); c.fillStyle = cols[i % cols.length]; c.strokeStyle = INK; c.lineWidth = 2.2;
      c.beginPath();
      if (i % 3 === 0) { c.moveTo(-9, -7); c.lineTo(-4, -9); c.lineTo(4, -9); c.lineTo(9, -7); c.lineTo(11, -2); c.lineTo(6, -2); c.lineTo(6, 9); c.lineTo(-6, 9); c.lineTo(-6, -2); c.lineTo(-11, -2); c.closePath(); } // t-shirt
      else if (i % 3 === 1) { c.moveTo(-3, -9); c.lineTo(3, -9); c.lineTo(3, 3); c.lineTo(8, 5); c.lineTo(8, 9); c.lineTo(-3, 9); c.closePath(); } // chaussette
      else { c.moveTo(-7, -9); c.lineTo(7, -9); c.lineTo(8, 10); c.lineTo(2, 10); c.lineTo(0, -1); c.lineTo(-2, 10); c.lineTo(-8, 10); c.closePath(); } // pantalon
      c.fill(); c.stroke(); c.restore();
    }
    c.restore();
  }
  function dessinCoupBouteille(c, x, y, d, k) {
    c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(-1.6 + k * 2.6); c.globalAlpha = Math.min(1, 2 - k * 2);
    c.beginPath(); c.roundRect(20, -9, 46, 18, 7); ink(c, '#3fae3a', 3);
    c.beginPath(); c.roundRect(64, -5, 20, 10, 3); ink(c, '#3fae3a', 3);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(26, -6, 30, 4);
    c.restore();
  }
})(window.G);

// ===================== TEXTES DES FICHES POUVOIRS =====================
// C'est ce qui s'affiche quand on touche un pouvoir dans l'écran "Choisis ton robot".
// Tu peux changer les phrases librement.
G.DESC_POUVOIRS = {
  // Kire
  bouclier: 'Un bouclier doré l\'entoure pendant toute la manche : aucun dégât, et il est à peine poussé.',
  calendrier: 'Lance un calendrier qui part tout droit, traverse les murs et revient comme un boomerang. -10 à l\'aller, -10 au retour.',
  octobre: 'Tout le monde change de place d\'un coup ! Pour sortir d\'un mauvais coin… ou y envoyer les autres.',
  // Je Sapel Adam
  pet: 'Il lâche un nuage toxique derrière lui et part vers l\'avant. Dans le nuage : -3 toutes les demi-secondes pendant 3 secondes.',
  teleport: 'Vise comme un missile : il se téléporte là où le tir arrive.',
  belier: 'Il fonce en sautant, couvert de piquants pendant 2 manches : -50 à qui le touche.',
  // Likaboum
  kaboum: 'Il clignote… puis explose 1 seconde plus tard ! -55 autour de lui, sans se faire mal.',
  antigrav: 'Un saut presque sans gravité : il flotte longtemps et va très loin.',
  voleur: 'Il vole un pouvoir à un ennemi pendant 3 manches : il peut s\'en servir, et l\'ennemi ne peut plus.',
  // Choix
  teleguide: 'Choisis une cible : le missile la suit partout, même à travers les murs. -30.',
  inversion: 'Choisis une cible : à la manche suivante, ses commandes sont inversées (gauche devient droite).',
  pluieGuidee: 'Un missile téléguidé part sur chaque ennemi en même temps. -42 chacun.',
  // Ahlee
  valise: 'Elle lance sa valise : -12 à celui qu\'elle touche. La valise s\'ouvre et les habits tombent partout : les ennemis autour sautent et tirent moins loin pendant 2 manches.',
  seringue: 'Un tir de près : -7 à l\'ennemi touché et +10 PV pour Ahlee.',
  colle: 'Tous les ennemis autour d\'elle sont collés au sol : plus de saut pendant 3 manches.',
  // Smicard
  cigarette: 'Elle laisse une traînée de fumée (-5 par seconde dedans) et fait -15 si elle touche quelqu\'un.',
  bouteille: 'Un gros coup de bouteille juste devant lui : -25, et l\'ennemi vole loin.',
  balle: 'Il devient une balle qui rebondit partout pendant 4 secondes : -15 à chaque ennemi touché. Il ne peut pas tomber.',
  megamissile: 'Un énorme missile : grosse explosion, -60.'
};
Object.keys(G.DESC_POUVOIRS).forEach((k) => { if (G.POUVOIRS[k]) G.POUVOIRS[k].desc = G.DESC_POUVOIRS[k]; });