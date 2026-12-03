// Le monde : robots, missiles, explosions, et la résolution d'un tour.
(function (G) {
  const R = G.BOT_R;
  const wrap = (a) => { while (a > Math.PI) a -= G.TAU; while (a < -Math.PI) a += G.TAU; return a; };

  class World {
    // joueurs : [{ robot, type: 'humain' | 'ordi' }]
    // carte : id d'une carte de js/maps.js, ou 'aleatoire'
    // opts : { equipes: true } pour le mode 2 contre 2 (joueurs 1+2 contre 3+4)
    constructor(joueurs, seed, carte, opts) {
      this.seed = seed;
      this.map = G.mapById(carte) || G.MAPS[Math.floor(G.rng(seed + 5)() * G.MAPS.length)];
      this.terrain = new G.Terrain(this.map);
      this.equipes = !!(opts && opts.equipes) && joueurs.length === 4;
      const pts = this.terrain.spawns(joueurs.length, seed);
      // en 2 contre 2, les coéquipiers démarrent du même côté
      const ordre = this.equipes ? [...pts].sort((a, b) => a.x - b.x) : pts;
      this.bots = joueurs.map((j, i) => ({
        i,
        robot: j.robot,
        type: j.type,
        color: G.PLAYER_COLORS[i],
        equipe: this.equipes ? (i < 2 ? 0 : 1) : i,
        x: ordre[i].x, y: ordre[i].y, vx: 0, vy: 0,
        rot: 0, spin: 0, flips: 0, couche: false, // inclinaison (radians), vitesse de rotation, retournements, tombé sur le dos/côté
        hp: j.robot.pv, maxHp: j.robot.pv,
        alive: true, grounded: true,
        aimAngle: ordre[i].x < G.W / 2 ? -Math.PI / 4 : (-3 * Math.PI) / 4,
        aimPower: 0.6,
        recharge: { p2: 0, p3: 0 }, // manches restantes avant de pouvoir réutiliser P2 / P3
        ulti: 0,        // jauge d'ultime, de 0 à 100
        statuts: {},    // bonus / malus en cours (voir js/bonus.js)
        dernier: -1,    // le dernier robot qui l'a touché (pour savoir qui a fait l'élimination)
        kills: 0,
        hurt: 0,
        death: null
      }));
      this.manche = 0;
      this.phase = 'attente'; // 'attaque' -> ('annonce' -> 'evenement') pendant une manche
      this.annonce = null;    // alertes de fin de manche à afficher (lu par main.js)
      this.bonus = [];        // cadeaux qui flottent dans le ciel
      this.zones = [];        // nuages qui font mal (pet, fumée de cigarette…)
      this.minuteurs = [];    // actions à retardement (pouvoirs)
      this.projectiles = [];
      this.fx = [];
      this.particles = [];
      this.popups = [];
      this.shake = 0;
      this.time = 0;
      this.resolving = false;
      this.events = []; // sons à jouer
      this.visuals = []; // effets visuels à lancer (explosions, plouf, saut)
      // événements (js/events.js) : objets qui roulent, personnages qui passent, vent
      this.objets = [];
      this.acteurs = [];
      this.programme = [];
      this.vent = 0;
    }

    // Début d'une manche : prépare les bombes / événements / bonus de FIN de manche.
    // Renvoie ce qui est prévu (pour le petit rappel en haut de l'écran).
    prepareRound(round) {
      this.manche = round;
      this.alertes = G.Events.prepare(this, round);
      return this.alertes;
    }

    // ---------- Bonus / malus ----------
    a(b, nom) { return !!b.statuts[nom]; }
    // ne prend aucun dégât cette manche (bouclier, ou Brume de Moustik)
    protege(b) { return this.a(b, 'bouclierActif') || this.a(b, 'brume'); }
    lent(b) { return this.a(b, 'lourd') || this.a(b, 'habits'); }                   // Lourd (bonus) ou habits de la valise d'Ahlee
    portee(b) { return this.lent(b) ? 0.75 : 1; }                                    // missiles moins loin
    sautMax(b) { return G.MAX_JUMP * b.robot.lest.jump * (this.lent(b) ? 0.65 : 1); }
    coequipier(b, o) { return o !== b && o.equipe === b.equipe; }

    // enlève des PV et note qui a tiré (pour la jauge d'ultime et les éliminations)
    blesser(b, dmg, owner) {
      if (dmg <= 0) return;
      b.hp -= dmg;
      b.hurt = 0.35;
      this.visuals.push({ kind: 'coup', i: b.i, dmg }); // pour l'image seulement (écrasement, secousse)
      if (owner >= 0 && owner !== b.i) {
        b.dernier = owner;
        const t = this.bots[owner];
        if (t && t.equipe !== b.equipe) t.ulti = Math.min(100, t.ulti + dmg * G.ULTI.parDegat);
      }
    }

    // un missile (ou un pouvoir qui tire) part du canon. o : options en plus (kind, rayon, degats, g, toucher…)
    tirer(b, p, o) {
      o = o || {};
      const A = G.BASE_ACTIONS.missile;
      const dx = Math.cos(p.angle), dy = Math.sin(p.angle), s = p.power * G.MAX_SHOT * this.portee(b) * (o.vitesse || 1);
      const q = Object.assign({
        kind: 'missile', owner: b.i, age: 0,
        x: b.x + dx * (R + 8), y: b.y - R + dy * (R + 8), vx: dx * s, vy: dy * s, trail: [],
        rayon: A.rayon, degats: A.degats, taille: 1
      }, o);
      delete q.vitesse;
      this.projectiles.push(q);
      this.events.push('tir');
      this.visuals.push({ kind: 'tir', x: q.x, y: q.y, a: Math.atan2(q.vy, q.vx), owner: b.i }); // flamme du canon + recul
      return q;
    }

    // ---------- Outils pour les pouvoirs (js/pouvoirs.js) ----------
    ennemis(b) { return this.alive().filter((o) => o.equipe !== b.equipe); }
    // gelé ou collé : pas de saut (seulement à partir de la manche d'après)
    sautBloque(b) { return ['gele', 'colle'].some((k) => b.statuts[k] && b.statuts[k].m < this.manche); }
    // commandes inversées : on tire / saute dans l'autre sens
    angleReel(b, a) { const s = b.statuts.inverse; return s && s.m < this.manche ? wrap(Math.PI - a) : a; }
    apres(t, fn) { this.minuteurs.push({ t, fn }); }
    zone(z) { this.zones.push(Object.assign({ t: 0, groupe: { dernier: new Map() } }, z)); }
    popup(x, y, text, color) { this.popups.push({ x: G.clamp(x, 80, G.W - 80), y, text, color: color || '#bfe8ff', t: 0 }); }
    sauter(b, angle, power, facteur) {
      const s = power * this.sautMax(b) * (facteur || 1);
      this.visuals.push({ kind: 'saut', x: b.x, y: b.y });
      b.vx = Math.cos(angle) * s; b.vy = Math.sin(angle) * s; b.grounded = false; b.y -= 2;
      this.events.push('saut');
    }
    // un coup direct (pas une explosion) : le bouclier protège
    // multiplicateur de dégâts de celui qui attaque (stat "dégâts" sur 100 + bonus "dégâts +50 %")
    force(owner) {
      const t = owner >= 0 ? this.bots[owner] : null;
      return t ? (t.robot.force || 1) * (this.a(t, 'force') ? 1.5 : 1) : 1;
    }
    frapper(b, dmg, owner, vx, vy, spin) {
      if (!b.alive) return;
      dmg = Math.round(dmg * this.force(owner));
      let k = b.robot.lest.knock;
      if (this.protege(b)) { dmg = 0; k *= this.a(b, 'brume') ? 0 : 0.35; this.popup(b.x, b.y - R - 40, 'Bloqué !'); }
      this.blesser(b, dmg, owner);
      if (dmg > 0) this.popup(b.x, b.y - R - 40, '-' + dmg, '#fff');
      if (vx || vy) { b.vx = vx * k; b.vy = vy * Math.min(1, k * 1.5); b.spin += (spin || 0) * k; b.grounded = false; b.y -= 2; }
      this.events.push('touche');
    }
    soigner(b, n) {
      const gain = Math.max(0, Math.min(n, b.maxHp - b.hp));
      b.hp += gain;
      this.popup(b.x, b.y - 120, '+' + n + ' PV');
    }
    // un endroit libre pour poser un robot, au plus près de (x, y)
    posePres(x, y) {
      x = this.wrapX(G.clamp(x, 30, G.W - 30));
      let k = 0;
      while (k < 400 && (this.terrain.isSolid(x, y - 2) || this.terrain.isSolid(x, y - R) || this.terrain.isSolid(x, y - 2 * R))) { y -= 3; k += 3; }
      return { x, y: Math.min(y, G.WATER - 2 * R) };
    }
    // aperçus de visée
    apercuMissile(b, angle, power, o) {
      o = o || {};
      const dx = Math.cos(angle), dy = Math.sin(angle), s = power * G.MAX_SHOT * this.portee(b) * (o.vitesse || 1);
      return this.trace(b.x + dx * (R + 8), b.y - R + dy * (R + 8), dx * s, dy * s, { maxT: o.maxT || 6, owner: b.i, g: o.g });
    }
    apercuSaut(b, angle, power, o) {
      o = o || {};
      const s = power * this.sautMax(b) * (o.facteur || 1);
      return this.trace(b.x, b.y - R, Math.cos(angle) * s, Math.sin(angle) * s, { maxT: o.maxT || 1.6, owner: b.i, bots: false, g: o.g });
    }
    // le pouvoir derrière une action : 'p2', 'p3', 'ulti' ou 'vol' (pouvoir volé par Likaboum)
    defPour(b, action) {
      if (action === 'vol') return b.statuts.vol ? G.POUVOIRS[b.statuts.vol.id] : null;
      const d = b.robot.pouvoirs[action === 'ulti' ? 'ultime' : action];
      return d && d.id ? G.POUVOIRS[d.id] || null : null;
    }

    // distance horizontale (sur les cartes où l'on passe d'un bord à l'autre, on prend le plus court chemin)
    dx(a, b) {
      let d = a - b;
      if (this.map.wrap) { if (d > G.W / 2) d -= G.W; else if (d < -G.W / 2) d += G.W; }
      return d;
    }
    wrapX(x) { return this.map.wrap ? ((x % G.W) + G.W) % G.W : x; }

    alive() { return this.bots.filter((b) => b.alive); }
    center(b) { return { x: b.x, y: b.y - R }; }

    // ---------- Début d'un tour : tout le monde agit en même temps ----------
    startResolve(plans) {
      // les recharges baissent d'une manche (avant d'agir : "recharge 3" = 3 manches sans pouvoir l'utiliser)
      for (const b of this.bots) for (const k in b.recharge) b.recharge[k] = Math.max(0, b.recharge[k] - 1);
      for (const b of this.bots) {
        const p = plans[b.i];
        if (!b.alive || !p) continue;
        b.aimAngle = p.angle;
        b.aimPower = p.power;
        // bouclier activé pour cette manche
        if (p.bouclier && this.a(b, 'bouclier')) {
          delete b.statuts.bouclier;
          b.statuts.bouclierActif = { n: 1, m: this.manche };
          this.popups.push({ x: b.x, y: b.y - 130, text: 'Bouclier !', color: '#bfe8ff', t: 0 });
          this.events.push('apparait');
        }
        // commandes inversées (pouvoir de Choix) : tout part dans l'autre sens
        const q = Object.assign({}, p, { angle: this.angleReel(b, p.angle) });
        const annonce = (nom) => this.popups.push({ x: b.x, y: b.y - 130, text: nom + ' !', color: '#fff', t: 0 });
        if (p.action === 'missile') this.tirer(b, q);
        else if (p.action === 'saut' && !this.sautBloque(b)) this.sauter(b, q.angle, q.power);
        else if (p.action === 'p2' || p.action === 'p3') {
          const d = b.robot.pouvoirs[p.action], def = this.defPour(b, p.action);
          if (def && b.recharge[p.action] === 0 && !this.a(b, 'bloque' + p.action.toUpperCase())) {
            def.lancer(this, b, q);
            b.recharge[p.action] = d.recharge ?? 2; // 0 = utilisable à chaque manche
            annonce(d.nom);
          }
        } else if (p.action === 'ulti') {
          const d = b.robot.pouvoirs.ultime, def = this.defPour(b, 'ulti');
          if (def && b.ulti >= 100) { def.lancer(this, b, q); b.ulti = 0; annonce(d.nom); }
        } else if (p.action === 'vol') {
          const v = b.statuts.vol, def = this.defPour(b, 'vol');
          if (def) { delete b.statuts.vol; def.lancer(this, b, q); annonce(v.nom); }
        }
      }
      this.resolving = true;
      this.resolveTime = 0;
      this.calm = 0;
      this.phase = 'attaque';
      this.effetsFaits = false;
      G.Events.start(this);
    }

    // Quand tout le monde a fini d'attaquer : le poison fait effet, la réanimation (2 contre 2) aussi.
    // Renvoie true si quelque chose a bougé (il faut alors attendre que ça se calme).
    effetsFinDeManche() {
      let change = false;
      for (const b of this.bots) {
        if (!b.alive || !this.a(b, 'empoisonne')) continue;
        b.hp -= 5; b.hurt = 0.35;
        this.popups.push({ x: b.x, y: b.y - R - 40, text: '-5 ☠', color: '#fff', t: 0 });
        change = true;
      }
      if (change) this.events.push('touche');
      for (const b of this.bots) if (b.alive && b.hp > 0 && this.a(b, 'reanimation') && G.Bonus.reanimer(this, b)) change = true;
      return change;
    }

    // Fin complète de la manche (après les événements) : les bonus s'usent, l'ultime se charge un peu
    finManche() {
      for (const b of this.bots) {
        for (const k of Object.keys(b.statuts)) {
          const s = b.statuts[k];
          if (k === 'bouclierActif' || k === 'miroir' || k === 'renvoi' || k === 'brume') { delete b.statuts[k]; continue; } // seulement pour cette manche
          if (s.n >= 99) continue; // dure jusqu'à ce qu'on l'utilise (ou jusqu'à la fin)
          if (s.m < this.manche) s.n--; // un bonus pris pendant cette manche ne compte pas encore
          if (s.n <= 0) delete b.statuts[k];
        }
        if (b.alive) b.ulti = Math.min(100, b.ulti + G.ULTI.parManche);
      }
      this.phase = 'attente';
    }

    // ---------- Collisions des robots avec le terrain ----------
    feetSolid(x, y) {
      const t = this.terrain;
      return t.isSolid(x, y) || t.isSolid(x - 9, y) || t.isSolid(x + 9, y);
    }
    wallHit(x, y, dir) {
      const t = this.terrain, sx = x + dir * R * 0.9;
      return t.isSolid(sx, y - R) || t.isSolid(sx, y - R * 1.6) || t.isSolid(x + dir * R * 0.7, y - 6);
    }

    // pente du sol sous le robot (radians)
    // (au bord d'une plateforme ou d'un trou, on ne penche pas : le robot reste droit)
    slopeAt(x, y) {
      const l = this.terrain.surfaceY(x - 14, y), r = this.terrain.surfaceY(x + 14, y);
      if (l === null || r === null || Math.abs(l - y) > 12 || Math.abs(r - y) > 12) return 0;
      return G.clamp(Math.atan2(r - l, 28), -0.45, 0.45);
    }

    // La position de repos la plus proche : debout, sur un côté ou sur le dos (en suivant la pente).
    // Un robot renversé NE SE RELÈVE PAS tout seul : il reste comme il est tombé.
    repos(b) {
      const pente = this.slopeAt(b.x, b.y), q = Math.PI / 2;
      return wrap(pente + Math.round(wrap(b.rot - pente) / q) * q);
    }

    // Le robot touche le sol : il se pose (et reste dans la position où il est tombé) ou rebondit
    land(b, impact) {
      const cible = this.repos(b), diff = wrap(b.rot - cible);
      if (impact > 420) { // gros choc : petit rebond
        b.vy = -impact * 0.3;
        b.spin = b.spin * 0.5 - diff * 4;
        this.events.push('atterrit');
        return false;
      }
      const couche = Math.abs(wrap(cible - this.slopeAt(b.x, b.y))) > 0.5;
      if (couche && !b.couche) { // il vient de tomber sur le dos ou sur le côté
        b.flips++;
        this.events.push('retourne');
        this.popups.push({ x: b.x, y: b.y - 110, text: 'Renversé !', color: '#bfe8ff', t: 0 });
      } else if (impact > 260) this.events.push('atterrit');
      b.couche = couche;
      b.vy = 0;
      return true;
    }

    // Ultime de Smicard : il rebondit partout comme une balle, très vite, et ne peut pas tomber
    // (aussi Boing et Super-ressort de Ressort : m.dmg = dégâts au contact, m.boum = explosion à chaque rebond au sol)
    moveBalle(b, dt) {
      const m = b.balle;
      m.t += dt;
      b.grounded = false;
      b.vy += G.GRAV * dt;
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 3)), sdt = dt / n;
      for (let k = 0; k < n; k++) {
        const nx = b.x + b.vx * sdt;
        if (this.wallHit(nx, b.y, Math.sign(b.vx) || 1)) { b.vx = -b.vx; this.events.push('ballon'); }
        else b.x = nx;
        if (!this.map.wrap && (b.x < 30 || b.x > G.W - 30)) { b.x = G.clamp(b.x, 30, G.W - 30); b.vx = -b.vx; }
        b.x = this.wrapX(b.x);
        const ny = b.y + b.vy * sdt;
        if (b.vy > 0 && this.feetSolid(b.x, ny)) {
          let y = ny, c = 0;
          while (this.feetSolid(b.x, y) && c < 30) { y -= 1; c++; }
          b.y = c < 30 ? y : b.y;
          if (m.t > m.duree) { // c'est fini : il se pose
            b.balle = null; b.vx = 0; b.vy = 0; b.spin = 0; b.grounded = true; b.rot = this.repos(b); b.couche = false;
            this.events.push('atterrit');
            return;
          }
          // m.saut / m.amorti : rebonds plus bas (Ressort), il reste près du sol et touche plus souvent
          b.vy = -Math.max(Math.abs(b.vy) * (m.amorti ?? 0.92), m.saut ?? 600);
          this.events.push('ballon');
          if (m.boum && m.t - (m.dernierBoum ?? -9) > 0.25) {
            m.dernierBoum = m.t;
            this.explode(b.x, b.y, m.boum.r, m.boum.dmg, b.i, { sauf: b.i, trou: false });
          }
        } else if (b.vy < 0 && this.terrain.isSolid(b.x, ny - 2 * R)) b.vy = Math.abs(b.vy) * 0.8;
        else b.y = ny;
        // filet invisible : il rebondit sur l'eau / le vide au lieu de tomber
        if (b.y > G.WATER - 30) { b.y = G.WATER - 30; b.vy = -Math.max(Math.abs(b.vy), 980); this.splash(b.x, G.WATER, 0.6); }
        if (b.y < -150) b.vy = Math.abs(b.vy);
      }
      if (Math.abs(b.vx) < 380) b.vx = (Math.sign(b.vx) || 1) * 380; // toujours très rapide
      b.rot = wrap(b.rot + (b.vx * dt) / (R * 1.6));
      for (const o of this.ennemis(b)) {
        if (Math.hypot(this.dx(o.x, b.x), o.y - b.y) > (m.portee ?? 2 * R + 10)) continue;
        if (m.t - (m.deja.get(o.i) ?? -9) < (m.cd ?? 0.6)) continue;
        // m.max : nombre de coups maximum sur un même ennemi (Ressort)
        const nb = m.nb || (m.nb = new Map());
        if (m.max && (nb.get(o.i) || 0) >= m.max) continue;
        nb.set(o.i, (nb.get(o.i) || 0) + 1);
        m.deja.set(o.i, m.t);
        const s = Math.sign(this.dx(o.x, b.x)) || 1;
        this.frapper(o, m.dmg ?? 15, b.i, s * 520, -380, s * 8);
      }
      if (m.t > 12) { // sécurité : on le repose sur un sol
        const p = this.terrain.spawns(1, (G.rand() * 1e9) | 0)[0];
        b.x = p.x; b.y = p.y; b.vx = b.vy = 0;
        m.duree = 0;
      }
    }

    moveBot(b, dt) {
      if (b.balle) return this.moveBalle(b, dt);
      if (b.grounded) {
        if (this.feetSolid(b.x, b.y + 1)) {
          b.vx = 0; b.vy = 0; b.spin = 0;
          b.rot = wrap(b.rot - wrap(b.rot - this.repos(b)) * Math.min(1, dt * 12)); // se pose bien à plat sur sa face
          return;
        }
        b.grounded = false;
      }
      b.rot = wrap(b.rot + b.spin * dt);
      b.spin *= Math.pow(0.55, dt);
      b.vy += G.GRAV * (b.antigrav ? 0.12 : 1) * dt; // antigravité (Likaboum) : il plane
      b.vx += this.vent * 0.35 * dt;
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 3));
      const sdt = dt / n;
      for (let k = 0; k < n; k++) {
        // horizontal
        if (b.vx !== 0) {
          const nx = b.x + b.vx * sdt, dir = Math.sign(b.vx);
          if (this.wallHit(nx, b.y, dir)) {
            let stepped = false;
            for (let s = 1; s <= 7; s++) {
              if (!this.wallHit(nx, b.y - s, dir) && !this.feetSolid(nx, b.y - s)) { b.y -= s; b.x = nx; stepped = true; break; }
            }
            if (!stepped) b.vx *= -0.3;
          } else b.x = nx;
          b.x = this.wrapX(b.x);
        }
        // vertical
        const ny = b.y + b.vy * sdt;
        if (b.vy > 0) {
          if (this.feetSolid(b.x, ny)) {
            let y = ny, c = 0;
            while (this.feetSolid(b.x, y) && c < 30) { y -= 1; c++; }
            b.y = c < 30 ? y : b.y;
            if (!this.land(b, b.vy)) continue;
            const f = 1600 * sdt;
            b.vx = Math.abs(b.vx) <= f ? 0 : b.vx - Math.sign(b.vx) * f;
            b.antigrav = false;
            if (b.vx === 0) { b.grounded = true; break; }
          } else b.y = ny;
        } else {
          if (this.terrain.isSolid(b.x, ny - 2 * R)) b.vy = 0;
          else b.y = ny;
        }
      }
      if (b.y - R > G.WATER) this.kill(b, this.map.bas === 'eau' ? 'eau' : 'chute');
      else if (!this.map.wrap && (b.x < -80 || b.x > G.W + 80)) this.kill(b, 'dehors');
    }

    kill(b, cause) {
      if (!b.alive) return;
      b.alive = false;
      b.death = cause;
      // élimination : gros bonus d'ultime pour celui qui l'a touché en dernier
      const t = b.dernier >= 0 && b.dernier !== b.i ? this.bots[b.dernier] : null;
      if (t && t.equipe !== b.equipe) { t.kills++; t.ulti = Math.min(100, t.ulti + G.ULTI.parElimination); }
      if (cause === 'eau') {
        this.splash(b.x, G.WATER, 1.4);
        this.popups.push({ x: b.x, y: G.WATER - 60, text: 'Plouf !', color: '#bfe8ff', t: 0 });
      } else if (cause === 'chute' || cause === 'dehors') {
        this.events.push('chute');
        this.popups.push({ x: G.clamp(b.x, 60, G.W - 60), y: Math.min(b.y, G.WATER) - 60, text: 'Éjecté !', color: '#bfe8ff', t: 0 });
      }
    }

    // ---------- Explosions ----------
    // opts : { sauf: index d'un robot qui ne prend rien (Kaboum de Likaboum),
    //         amis: true = les coéquipiers du tireur ne prennent rien, trou: false = ne creuse pas le terrain,
    //         pousse: multiplicateur du recul (feu d'artifice…) }
    explode(x, y, rayon, degats, owner, opts) {
      opts = opts || {};
      if (opts.trou !== false) this.terrain.carve(x, y, rayon * 0.72);
      let touche = false;
      const tireur = owner >= 0 ? this.bots[owner] : null;
      const mult = this.force(owner); // stat "dégâts" du robot + bonus "dégâts +50 %"
      for (const b of this.bots) {
        if (!b.alive || opts.sauf === b.i) continue;
        if (opts.amis && tireur && b.equipe === tireur.equipe) continue;
        const cx = b.x, cy = b.y - R;
        const dx = this.dx(cx, x), dy = cy - y, d = Math.hypot(dx, dy);
        const reach = rayon + R;
        if (d >= reach) continue;
        const f = 1 - d / reach;
        let dmg = Math.round(degats * mult * (0.35 + 0.65 * f)), kb = opts.pousse || 1;
        if (this.protege(b)) { // le bouclier encaisse tout
          dmg = 0; kb = this.a(b, 'brume') ? 0 : 0.35;
          this.popups.push({ x: cx, y: cy - 40, text: 'Bloqué !', color: '#bfe8ff', t: 0 });
        } else {
          this.blesser(b, dmg, owner);
          this.popups.push({ x: cx, y: cy - 40, text: '-' + dmg, color: '#fff', t: 0 });
          // les bonus du tireur : poison, gel
          if (tireur && tireur.equipe !== b.equipe) {
            if (this.a(tireur, 'poison') && !this.a(b, 'empoisonne')) {
              b.statuts.empoisonne = { n: Infinity, m: this.manche };
              this.popups.push({ x: cx, y: cy - 80, text: 'Empoisonné !', color: '#bfe8ff', t: 0 });
            }
            if (this.a(tireur, 'gel')) {
              delete tireur.statuts.gel; // une seule victime, puis l'objet est perdu
              b.statuts.gele = { n: 2, m: this.manche };
              this.popups.push({ x: cx, y: cy - 80, text: 'Gelé !', color: '#bfe8ff', t: 0 });
            }
          }
        }
        const nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
        const k = b.robot.lest.knock * kb;
        const imp = 330 * f * k;
        b.vx += nx * imp;
        b.vy += ny * imp - 150 * f * k;
        // ça fait tourner : poussé vers la droite = il bascule vers la droite
        b.spin += (nx * 7 + (G.rand() - 0.5) * 3) * f * k;
        b.grounded = false;
        touche = true;
      }
      G.Events.souffle(this, x, y, rayon);
      this.visuals.push({ kind: 'boum', x, y, r: rayon });
      this.shake = Math.min(1, this.shake + rayon / 110);
      this.events.push('boum');
      if (touche) this.events.push('touche');
    }

    splash(x, y, s) {
      if (this.map.bas !== 'eau') return;
      this.visuals.push({ kind: 'plouf', x, y, big: s > 1 });
      this.events.push('plouf');
    }

    // ---------- Boucle physique ----------
    update(dt) {
      this.time += dt;
      let done = false;
      if (this.resolving) {
        this.resolveTime += dt;
        this.stepProjectiles(dt);
        for (const b of this.bots) if (b.alive) this.moveBot(b, dt);
        this.separateBots();
        G.Events.update(this, dt);
        G.Bonus.update(this, dt);
        this.stepPouvoirs(dt);
        // l'alerte de fin de manche s'affiche ~2 s, puis l'événement se déroule
        if (this.phase === 'annonce') {
          this.phaseT += dt;
          if (this.phaseT >= 2.1) { this.phase = 'evenement'; this.resolveTime = 0; }
        }
        const busy = this.phase === 'annonce' || this.projectiles.length > 0 || this.bots.some((b) => b.alive && !b.grounded) ||
          this.minuteurs.length > 0 || this.zones.length > 0 ||
          G.Events.busy(this) || G.Bonus.busy(this);
        this.calm = busy ? 0 : this.calm + dt;
        if (this.resolveTime > 16) {
          this.projectiles.length = 0;
          this.zones.length = 0;
          for (const m of this.minuteurs.splice(0)) m.fn();
          G.Events.timeout(this);
          for (const b of this.bots) if (b.alive) { b.grounded = true; b.balle = null; b.antigrav = false; b.vx = b.vy = 0; b.spin = 0; b.rot = this.repos(b); }
          this.calm = 1;
        }
        if (this.calm > 0.45) {
          const dying = this.bots.filter((b) => b.alive && b.hp <= 0);
          if (dying.length) {
            for (const b of dying) {
              this.kill(b, 'detruit');
              this.explode(b.x, b.y - R, 70, 22, b.i); // autodestruction !
            }
            this.calm = 0;
            this.resolveTime = Math.min(this.resolveTime, 9);
          } else if (this.phase === 'attaque' && !this.effetsFaits) {
            // tout le monde a fini d'attaquer : poison, réanimation…
            this.effetsFaits = true;
            if (this.effetsFinDeManche()) this.calm = 0;
          } else if (this.phase === 'attaque' && G.Events.prevu(this)) {
            // … puis l'alerte, puis les bombes / l'événement / les bonus
            this.phase = 'annonce';
            this.phaseT = 0;
            this.resolveTime = 0;
            this.annonce = this.alertes || [];
            this.calm = 0;
          } else {
            this.finManche();
            this.resolving = false;
            done = true;
          }
        }
      }
      for (const b of this.bots) b.hurt = Math.max(0, b.hurt - dt);
      // entre deux manches, un robot finit de se poser bien à plat (sans jamais se relever)
      if (!this.resolving) for (const b of this.bots) {
        if (b.alive && b.grounded) b.rot = wrap(b.rot - wrap(b.rot - this.repos(b)) * Math.min(1, dt * 8));
      }
      for (const f of this.fx) f.t += dt;
      this.fx = this.fx.filter((f) => f.t < 0.5);
      for (const p of this.particles) {
        p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.grav) p.vy += G.GRAV * dt;
      }
      this.particles = this.particles.filter((p) => p.t < p.life);
      for (const p of this.popups) { p.t += dt; p.y -= 40 * dt; }
      this.popups = this.popups.filter((p) => p.t < 1.2);
      this.shake = Math.max(0, this.shake - dt * 1.8);
      return done;
    }

    // minuteurs, nuages qui font mal, contact du Bélier (ultime d'Adam)
    stepPouvoirs(dt) {
      if (this.minuteurs.length) {
        const prets = [];
        for (const m of this.minuteurs) { m.t -= dt; if (m.t <= 0) prets.push(m); }
        if (prets.length) { this.minuteurs = this.minuteurs.filter((m) => m.t > 0); for (const m of prets) m.fn(); }
      }
      for (const z of this.zones) {
        z.t += dt;
        const owner = z.owner >= 0 ? this.bots[z.owner] : null;
        if (z.suit !== undefined) { const s = this.bots[z.suit]; if (s && s.alive) { z.x = s.x; z.y = s.y - R; } } // aura qui suit son robot
        for (const o of this.bots) {
          if (!o.alive || (owner && o.equipe === owner.equipe)) continue;
          const d = Math.hypot(this.dx(o.x, z.x), o.y - R - z.y);
          if (d > z.r + R * 0.6) continue;
          const last = z.groupe.dernier.get(o.i);
          if (last !== undefined && this.time - last < z.tick) continue; // les dégâts s'accumulent tant qu'on reste dedans
          z.groupe.dernier.set(o.i, this.time);
          const base = z.degrade ? z.dmg * (2 - d / (z.r + R * 0.6)) : z.dmg; // plus fort tout près
          const dmg = this.protege(o) ? 0 : Math.round(base * this.force(z.owner));
          this.blesser(o, dmg, z.owner);
          if (dmg > 0) this.popup(o.x, o.y - R - 40, '-' + dmg, '#fff');
        }
      }
      if (this.zones.some((z) => z.t >= z.duree)) this.zones = this.zones.filter((z) => z.t < z.duree);
      for (const b of this.bots) {
        if (!b.alive || !this.a(b, 'piquant')) continue;
        const deja = b.piquantDeja || (b.piquantDeja = new Set());
        for (const o of this.ennemis(b)) {
          if (deja.has(o.i) || Math.hypot(this.dx(o.x, b.x), o.y - b.y) > 2 * R + 12) continue;
          deja.add(o.i);
          const s = Math.sign(this.dx(o.x, b.x)) || 1;
          this.frapper(o, 50, b.i, s * 700, -480, s * 10);
          this.shake = Math.min(1, this.shake + 0.5);
          this.events.push('atterrit');
        }
      }
      // Revers (Raquette) : ceux qui le touchent sont renvoyés
      for (const b of this.bots) {
        if (!b.alive || !this.a(b, 'renvoi')) continue;
        const deja = b.renvoiDeja || (b.renvoiDeja = new Map());
        for (const o of this.ennemis(b)) {
          if (Math.hypot(this.dx(o.x, b.x), o.y - b.y) > 2 * R + 10 || this.time - (deja.get(o.i) ?? -9) < 0.5) continue;
          deja.set(o.i, this.time);
          const s = Math.sign(this.dx(o.x, b.x)) || 1;
          o.vx = s * 620 * o.robot.lest.knock; o.vy = -360; o.grounded = false; o.y -= 2;
          this.popup(o.x, o.y - 110, 'Renvoyé !');
          this.events.push('clink');
        }
      }
    }

    stepProjectiles(dt) {
      for (const p of this.projectiles) {
        p.age += dt;
        // projectile qui bouge tout seul (calendrier boomerang…)
        if (p.maj) { if (p.maj(this, p, dt) === false) p.dead = true; continue; }
        const cible = p.cible !== undefined ? this.bots[p.cible] : null;
        if (cible && cible.alive) { // missile téléguidé : il vire vers sa cible
          const dx = this.dx(cible.x, p.x), dy = cible.y - R - p.y, d = Math.hypot(dx, dy) || 1;
          const sp = Math.min(1100, Math.hypot(p.vx, p.vy) + 900 * dt), k = Math.min(1, dt * (3 + p.age * 7));
          p.vx += ((dx / d) * sp - p.vx) * k; p.vy += ((dy / d) * sp - p.vy) * k;
        } else {
          p.vy += G.GRAV * (p.g ?? 1) * dt;
          p.vx += this.vent * dt;
        }
        const n = Math.max(1, Math.ceil((Math.hypot(p.vx, p.vy) * dt) / 4));
        const sdt = dt / n;
        for (let k = 0; k < n && !p.dead; k++) {
          p.x += p.vx * sdt; p.y += p.vy * sdt;
          if (this.map.wrap) { p.x = this.wrapX(p.x); if (p.age > 9) { p.dead = true; break; } }
          else if (p.x < -300 || p.x > G.W + 300) { p.dead = true; break; }
          if (p.y > G.WATER) { p.dead = true; this.splash(p.x, G.WATER, 0.6); break; }
          let hit = !p.traverse && (this.terrain.isSolid(p.x, p.y) || G.Events.touchePiece(this, p.x, p.y)), bot = null;
          if (!hit) {
            const tireur = this.bots[p.owner];
            for (const b of this.bots) {
              if (!b.alive || (b.i === p.owner && p.age < 0.25)) continue;
              if (p.traverse && tireur && b.equipe === tireur.equipe) continue; // les missiles guidés ne visent que les ennemis
              if (this.a(b, 'brume')) continue; // Brume (Moustik) : les tirs passent à travers
              if (Math.hypot(this.dx(p.x, b.x), p.y - (b.y - R)) >= R + 3) continue;
              // Miroir (Ahlee) ou Revers (Raquette) : l'attaque repart vers celui qui l'a lancée
              if ((this.a(b, 'miroir') || this.a(b, 'renvoi')) && tireur && tireur.equipe !== b.equipe && !p.renvoye) {
                p.renvoye = true; p.cible = p.owner; p.owner = b.i; p.traverse = true; p.age = 0;
                p.duree = 2.5; p.finBoum = true; p.toucher = null; p.pendant = null; // il devient un missile guidé
                p.rayon = p.rayon || G.BASE_ACTIONS.missile.rayon; p.degats = p.degats || 20;
                const v = Math.hypot(p.vx, p.vy) || 1, sp = Math.max(700, v);
                p.vx = (-p.vx / v) * sp; p.vy = (-p.vy / v) * sp - 200;
                this.popup(b.x, b.y - 110, 'Renvoyé !');
                this.events.push('clink');
                break;
              }
              hit = true; bot = b; break;
            }
          }
          if (hit) {
            p.dead = true;
            if (p.toucher) p.toucher(this, p, bot);
            else this.explode(p.x, p.y, p.rayon, p.degats, p.owner);
          }
          if (!p.dead && p.pendant) p.pendant(this, p);
        }
        if (!p.dead && p.duree && p.age > p.duree) { // fin de vie (missile guidé : il explose là où il est)
          p.dead = true;
          if (p.finBoum) this.explode(p.x, p.y, p.rayon, p.degats, p.owner);
        }
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 14) p.trail.shift();
      }
      this.projectiles = this.projectiles.filter((p) => !p.dead);
    }

    separateBots() {
      const a = this.alive();
      for (let i = 0; i < a.length; i++) {
        for (let j = i + 1; j < a.length; j++) {
          const p = a[i], q = a[j];
          const dx = q.x - p.x, dy = q.y - p.y;
          if (Math.abs(dy) > R * 1.6 || Math.abs(dx) >= R * 1.8) continue;
          const push = (R * 1.8 - Math.abs(dx)) / 2, s = dx === 0 ? 1 : Math.sign(dx);
          if (!this.wallHit(p.x - s * push, p.y, -s)) p.x -= s * push;
          if (!this.wallHit(q.x + s * push, q.y, s)) q.x += s * push;
        }
      }
    }

    // ---------- Trajectoire prévue (visée + ordi) ----------
    // Simule un projectile ponctuel ; s'arrête au premier contact.
    trace(x, y, vx, vy, opts) {
      const maxT = opts.maxT || 6, owner = opts.owner, botsCheck = opts.bots !== false;
      const pts = [{ x, y }];
      const dt = 1 / 60;
      let age = 0;
      const g = opts.g ?? 1;
      for (let t = 0; t < maxT; t += dt) {
        vy += G.GRAV * g * dt;
        vx += this.vent * dt;
        age += dt;
        const n = Math.max(1, Math.ceil((Math.hypot(vx, vy) * dt) / 4));
        const sdt = dt / n;
        for (let k = 0; k < n; k++) {
          x += vx * sdt; y += vy * sdt;
          if (this.map.wrap) x = this.wrapX(x);
          if (x < -300 || x > G.W + 300 || y > G.WATER) return { pts, hit: null, water: y > G.WATER, x, y };
          if (this.terrain.isSolid(x, y) || G.Events.touchePiece(this, x, y)) { pts.push({ x, y }); return { pts, hit: { x, y } }; }
          if (botsCheck) {
            for (const b of this.bots) {
              if (!b.alive || (b.i === owner && age < 0.25)) continue;
              if (Math.hypot(this.dx(x, b.x), y - (b.y - R)) < R + 3) { pts.push({ x, y }); return { pts, hit: { x, y, bot: b } }; }
            }
          }
        }
        pts.push({ x, y });
      }
      return { pts, hit: null, x, y };
    }

    // ce que montre la visée : une trajectoire { pts, hit }, une zone { zone }, ou une cible { cible }
    previewFor(b, action, angle, power, plan) {
      angle = this.angleReel(b, angle);
      const maxT = 0.18 + b.robot.precision * 0.16; // plus précis = ligne plus longue
      if (action === 'saut') return this.apercuSaut(b, angle, power, { maxT: maxT * 1.6 });
      if (action === 'missile') return this.apercuMissile(b, angle, power, { maxT });
      const def = this.defPour(b, action);
      return def && def.apercu ? def.apercu(this, b, angle, power, plan || {}, maxT) : null;
    }
  }
  G.World = World;
})(window.G);
