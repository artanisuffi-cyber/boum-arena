// ===================== LES BONUS =====================
// Toutes les 3-4 manches (en fin de manche), un cadeau mystère descend du ciel, accroché à un ballon.
// Il reste en l'air jusqu'à ce qu'un robot aille le toucher (en sautant dessus).
// On ne sait ce qu'il y a dedans qu'une fois qu'on l'a pris… même les malus !
// =====================================================
window.G = window.G || {};
(function (G) {
  const R = G.BOT_R, TAU = G.TAU, INK = '#161824', rnd = G.rand;
  const MAX_SUR_CARTE = 2;   // pas plus de 2 cadeaux en même temps
  const RAYON_PRISE = 26;    // taille du cadeau pour l'attraper

  // poids = chance de tomber dessus (plus c'est grand, plus c'est fréquent)
  const TYPES = {
    soin: { poids: 30 },                       // +10 à +100 PV (les gros soins sont rares)
    force: { poids: 14 },                      // dégâts +50 % pendant 2-3 manches
    poison: { poids: 12 },                     // tes tirs empoisonnent (-5 PV par manche jusqu'à la fin)
    gel: { poids: 11 },                        // ton prochain tir gèle 1 ennemi (pas de saut pendant 2 manches)
    bouclier: { poids: 12 },                   // à activer quand tu veux (garde-le max 2 manches)
    lourd: { poids: 10 },                      // MALUS : sauts et missiles moins loin pendant 2 manches
    ultime: { poids: 7 },                      // ultime chargé à 100 %
    reanimation: { poids: 5, equipes: true }   // RARE, seulement en 2 contre 2 : ramène ton coéquipier
  };
  // [PV, chance]
  const SOINS = [[10, 34], [20, 26], [35, 18], [50, 11], [75, 7], [100, 4]];

  // les bonus/malus en cours, affichés au-dessus des robots et dans le panneau
  G.STATUTS = {
    force: { icone: '💪', nom: 'Dégâts +50 %' },
    poison: { icone: '🧪', nom: 'Tirs empoisonnés' },
    gel: { icone: '🧊', nom: 'Tir gelant (1 ennemi)' },
    bouclier: { icone: '🛡️', nom: 'Bouclier en réserve' },
    bouclierActif: { icone: '🛡️', nom: 'Bouclier actif' },
    lourd: { icone: '🐌', nom: 'Lourd : sauts et tirs plus courts' },
    reanimation: { icone: '💖', nom: 'Réanimation' },
    empoisonne: { icone: '☠️', nom: 'Empoisonné : -5 PV par manche' },
    gele: { icone: '❄️', nom: 'Gelé : pas de saut' },
    // effets des pouvoirs (js/pouvoirs.js)
    inverse: { icone: '🔄', nom: 'Commandes inversées' },
    colle: { icone: '🥛', nom: 'Collé : pas de saut' },
    miroir: { icone: '🪞', nom: 'Miroir : renvoie les attaques' },
    habits: { icone: '👕', nom: 'Habits partout : sauts et tirs plus courts' },
    piquant: { icone: '🐏', nom: 'Bélier : -50 au contact' },
    bloqueP2: { icone: '🚫', nom: 'P2 volé' },
    bloqueP3: { icone: '🚫', nom: 'P3 volé' },
    vol: { icone: '🦹', nom: 'Pouvoir volé à utiliser' }
  };

  function tirage(liste) { // liste de [valeur, chance]
    let tot = 0; for (const [, p] of liste) tot += p;
    let r = rnd() * tot;
    for (const [v, p] of liste) { r -= p; if (r <= 0) return v; }
    return liste[0][0];
  }
  function popup(w, x, y, text) { w.popups.push({ x: G.clamp(x, 80, G.W - 80), y, text, color: '#bfe8ff', t: 0 }); }
  function statut(w, b, nom, n) { b.statuts[nom] = { n, m: w.manche }; }

  // un endroit en l'air, au-dessus du sol, qu'on peut atteindre en sautant
  function place(w) {
    let best = null;
    for (let i = 0; i < 40; i++) {
      const x = 110 + rnd() * (G.W - 220);
      let sol = null;
      for (let y = 30; y < G.WATER; y += 2) if (w.terrain.isSolid(x, y)) { sol = y; break; }
      if (sol === null || sol < 230) continue;
      const y = sol - (95 + rnd() * 55);
      if (w.terrain.isSolid(x - 22, y) || w.terrain.isSolid(x + 22, y)) continue;
      const d = Math.min(999, ...w.bonus.map((o) => Math.abs(w.dx(o.x, x))));
      if (!best || d > best.d) best = { x, y, d };
      if (d > 300) break;
    }
    return best;
  }

  G.Bonus = {
    types: TYPES,

    // un cadeau tombe du ciel (appelé en fin de manche, voir js/events.js)
    lacher(w, type) {
      if (w.bonus.length >= MAX_SUR_CARTE) return null;
      const p = place(w);
      if (!p) return null;
      if (!type) type = tirage(Object.entries(TYPES).filter(([, d]) => !d.equipes || w.equipes).map(([k, d]) => [k, d.poids]));
      const bo = { type, x: p.x, y: -70, cible: p.y, t: 0, arrive: false };
      w.bonus.push(bo);
      w.events.push('apparait');
      return bo;
    },

    update(w, dt) {
      for (const bo of w.bonus) {
        bo.t += dt;
        if (!bo.arrive) {
          bo.y += Math.max(70, Math.min(260, (bo.cible - bo.y) * 2.2)) * dt;
          if (bo.y >= bo.cible) { bo.y = bo.cible; bo.arrive = true; }
        }
        // un robot le touche ?
        for (const b of w.bots) {
          if (!b.alive || bo.pris) continue;
          if (Math.hypot(w.dx(b.x, bo.x), b.y - R - bo.y) < R + RAYON_PRISE) this.prendre(w, b, bo);
        }
      }
      if (w.bonus.some((bo) => bo.pris)) w.bonus = w.bonus.filter((bo) => !bo.pris);
    },

    busy(w) { return w.bonus.some((bo) => !bo.arrive); },

    prendre(w, b, bo) {
      bo.pris = true;
      w.events.push('apparait');
      w.visuals.push({ kind: 'saut', x: bo.x, y: bo.y + 16 });
      const y = b.y - 135;
      switch (bo.type) {
        case 'soin': {
          const n = tirage(SOINS);
          b.hp = Math.min(b.maxHp, b.hp + n);
          popup(w, b.x, y, '+' + n + ' PV');
          w.events.push('miam');
          break;
        }
        case 'force': statut(w, b, 'force', 2 + (rnd() < 0.5 ? 1 : 0)); popup(w, b.x, y, 'Dégâts +50 % !'); break;
        case 'poison': statut(w, b, 'poison', 2); popup(w, b.x, y, 'Tirs empoisonnés !'); break;
        case 'gel': statut(w, b, 'gel', 99); popup(w, b.x, y, 'Tir gelant !'); break;
        case 'bouclier': statut(w, b, 'bouclier', 2); popup(w, b.x, y, 'Bouclier !'); break;
        case 'lourd': statut(w, b, 'lourd', 2); popup(w, b.x, y, 'Oh non… LOURD !'); break;
        case 'ultime': b.ulti = 100; popup(w, b.x, y, 'ULTIME PRÊT !'); break;
        case 'reanimation':
          statut(w, b, 'reanimation', 999);
          if (!this.reanimer(w, b)) popup(w, b.x, y, 'Réanimation en réserve !');
          break;
      }
    },

    // 2 contre 2 : ramène un coéquipier éliminé à côté de celui qui a la réanimation
    reanimer(w, b) {
      if (!w.equipes) return false;
      const o = w.bots.find((q) => q !== b && q.equipe === b.equipe && !q.alive);
      if (!o) return false;
      delete b.statuts.reanimation;
      let x = b.x;
      for (const d of [70, -70, 120, -120]) {
        const nx = w.wrapX(G.clamp(b.x + d, 40, G.W - 40));
        let ok = false;
        for (let y = b.y - 60; y < b.y + 80 && !ok; y += 4) if (w.terrain.isSolid(nx, y)) ok = true;
        if (ok && !w.terrain.isSolid(nx, b.y - 2 * R - 40)) { x = nx; break; }
      }
      Object.assign(o, {
        alive: true, death: null, hp: Math.round(o.maxHp * 0.5), x, y: b.y - 2 * R - 40,
        vx: 0, vy: -200, rot: 0, spin: 0, couche: false, grounded: false, statuts: {}, dernier: -1, hurt: 0
      });
      w.visuals.push({ kind: 'saut', x, y: o.y });
      w.events.push('apparait');
      popup(w, x, o.y - 100, 'Réanimé !');
      return true;
    },

    draw(c, w) {
      for (const bo of w.bonus) dessinCadeau(c, bo.x, bo.y + (bo.arrive ? Math.sin(bo.t * 2.4) * 5 : 0), bo.t, w.time);
    }
  };

  // ---------- dessin : un cadeau mystère accroché à un ballon ----------
  function ink(c, fill, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 3; c.strokeStyle = INK; c.stroke(); }
  function dessinCadeau(c, x, y, t, time) {
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
    // halo qui pulse
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 58);
    g.addColorStop(0, 'rgba(255,230,120,0.55)'); g.addColorStop(1, 'rgba(255,230,120,0)');
    c.fillStyle = g; c.globalAlpha = 0.6 + 0.4 * Math.sin(time * 5); c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fill(); c.globalAlpha = 1;
    // ficelle + ballon
    const sway = Math.sin(time * 2 + x) * 4;
    c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(sway, -30, sway * 0.6, -40); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(sway * 0.6, -58, 15, 18, 0, 0, TAU); ink(c, '#ff5d8f', 3);
    c.beginPath(); c.moveTo(sway * 0.6 - 3, -40); c.lineTo(sway * 0.6 + 3, -40); c.lineTo(sway * 0.6, -36); c.closePath(); ink(c, '#ff5d8f', 2);
    c.beginPath(); c.ellipse(sway * 0.6 - 5, -64, 4, 6, -0.4, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
    // boîte
    c.rotate(Math.sin(time * 2.2 + x) * 0.06);
    c.beginPath(); c.roundRect(-18, -14, 36, 30, 5); ink(c, '#a66bff', 3);
    c.fillStyle = '#ffd23f'; c.fillRect(-4, -14, 8, 30); c.fillRect(-18, -2, 36, 7);
    c.beginPath(); c.roundRect(-18, -14, 36, 30, 5); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    // nœud
    c.beginPath(); c.ellipse(-7, -17, 7, 4, -0.5, 0, TAU); ink(c, '#ffd23f', 2.5);
    c.beginPath(); c.ellipse(7, -17, 7, 4, 0.5, 0, TAU); ink(c, '#ffd23f', 2.5);
    // point d'interrogation
    c.font = '900 17px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = INK; c.strokeText('?', -10.5, 7); c.fillStyle = '#fff'; c.fillText('?', -10.5, 7);
    c.strokeText('?', 10.5, 7); c.fillText('?', 10.5, 7);
    c.restore();
  }
})(window.G);
