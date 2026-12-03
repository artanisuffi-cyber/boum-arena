// Le chef d'orchestre : menus, tours de jeu, contrôles.

(function (G) {
  const $ = (s) => document.querySelector(s);
  const canvas = $('#game');
  const rend = new G.Renderer(canvas);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const robotById = (id) => G.ROBOTS.find((r) => r.id === id) || G.ROBOTS[0];

  const app = {
    state: 'title', world: null, demo: false, paused: false,
    nb: 2, slots: [], plans: [], queue: [], plan: null, round: 0, aiming: false, humansAlive: 0,
    carte: 'aleatoire', mode: 'solo' // 'solo' = chacun pour soi, 'equipes' = 2 contre 2 (à 4 joueurs)
  };

  // ---------- Réglages sauvegardés ----------
  const defaults = [['kire', 'humain'], ['adam', 'ordi'], ['likaboum', 'ordi'], ['choix', 'ordi']];
  try {
    const saved = JSON.parse(localStorage.getItem('boum-setup') || 'null');
    if (saved) {
      app.nb = saved.nb;
      app.slots = saved.slots.map((s) => ({ robot: robotById(s.robot), type: s.type }));
      if (saved.carte && (saved.carte === 'aleatoire' || G.mapById(saved.carte))) app.carte = saved.carte;
      if (saved.mode === 'equipes') app.mode = 'equipes';
    }
  } catch (e) { /* rien */ }
  if (app.slots.length !== 4) app.slots = defaults.map(([r, t]) => ({ robot: robotById(r), type: t }));
  const saveSetup = () => localStorage.setItem('boum-setup', JSON.stringify({ nb: app.nb, carte: app.carte, mode: app.mode, slots: app.slots.map((s) => ({ robot: s.robot.id, type: s.type })) }));

  // ---------- Choix de la carte ----------
  function drawDice(canvas) { // vignette "Aléatoire"
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth || 200, h = canvas.clientHeight || 112;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const c = canvas.getContext('2d'); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#6a3fd0'); g.addColorStop(1, '#e0397a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.12)'; for (let x = -h; x < w; x += 24) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.lineTo(x + h + 10, 0); c.lineTo(x + 10, h); c.fill(); }
    c.font = `900 ${Math.round(h * 0.6)}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = '#161824'; c.strokeText('?', w / 2, h / 2 + 3); c.fillStyle = '#ffd23f'; c.fillText('?', w / 2, h / 2 + 3);
  }
  function renderCarte() {
    const m = G.mapById(app.carte);
    $('#carteNom').textContent = m ? m.nom : 'Aléatoire';
    requestAnimationFrame(() => (m ? G.drawMapThumb($('#carteThumb'), m) : drawDice($('#carteThumb'))));
  }
  function openMapPicker() {
    const grid = $('#mapGrid');
    grid.innerHTML = '';
    const items = [{ id: 'aleatoire', nom: 'Aléatoire', sous: 'Une carte au hasard' }, ...G.MAPS];
    for (const m of items) {
      const b = document.createElement('button');
      b.className = 'mcard' + (app.carte === m.id ? ' sel' : '');
      b.innerHTML = `<canvas></canvas><span class="nm">${m.nom}</span><small>${m.sous}${m.wrap ? ' · ↔ sans bords' : ''}</small>`;
      b.onclick = () => { app.carte = m.id; G.Sound.play('clic'); saveSetup(); revenir(); };
      grid.appendChild(b);
    }
    show('mapPicker');
    // les vignettes se dessinent une par une pour ne pas bloquer l'écran
    const cards = [...grid.querySelectorAll('.mcard')];
    let k = 0;
    const next = () => {
      if (k >= cards.length || !$('#mapPicker').classList.contains('show')) return;
      const m = items[k], cv = cards[k].querySelector('canvas');
      if (m.id === 'aleatoire') drawDice(cv); else G.drawMapThumb(cv, m);
      k++; requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  }

  // après le choix d'un tank ou d'une carte : retour à la préparation, ou au salon en ligne
  let retour = 'setup';
  function revenir() {
    if (retour === 'online') { show('screenOnline'); if (ON && ON.pret && ON.host) envoyerSalon(); else renderOnline(); }
    else { show('screenSetup'); renderSetup(); }
  }

  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('show', s.id === id));
  }
  const hud = (on) => $('#hud').classList.toggle('hidden', !on);

  // ---------- Démo derrière l'écran titre ----------
  function startDemo() {
    const pool = [...G.ROBOTS].sort(() => Math.random() - 0.5).slice(0, 4);
    app.demo = true;
    app.world = new G.World(pool.map((r) => ({ robot: r, type: 'ordi' })), (Math.random() * 1e9) | 0);
    startRound();
  }

  // ---------- Préparation ----------
  function renderSetup() {
    document.querySelectorAll('#nbPlayers button').forEach((b) => b.classList.toggle('on', +b.dataset.n === app.nb));
    $('#modeRow').classList.toggle('hidden', app.nb !== 4);
    document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.m === app.mode));
    const equipes = app.nb === 4 && app.mode === 'equipes';
    const list = $('#slots');
    list.innerHTML = '';
    for (let i = 0; i < app.nb; i++) {
      const s = app.slots[i];
      const el = document.createElement('div');
      el.className = 'slot';
      el.style.setProperty('--pc', G.PLAYER_COLORS[i]);
      el.innerHTML = `
        <div class="slot-head">Joueur ${i + 1}${equipes ? ` · Équipe ${i < 2 ? 1 : 2}` : ''}</div>
        <button class="slot-robot"><canvas class="portrait"></canvas><span>${s.robot.nom}</span><small>Changer</small></button>
        <div class="seg"><button data-t="humain">Humain</button><button data-t="ordi">Ordi</button></div>`;
      el.querySelector('.slot-robot').onclick = () => { retour = 'setup'; openPicker(i); };
      el.querySelectorAll('.seg button').forEach((b) => {
        b.classList.toggle('on', b.dataset.t === s.type);
        b.onclick = () => { s.type = b.dataset.t; G.Sound.play('clic'); saveSetup(); renderSetup(); };
      });
      list.appendChild(el);
    }
    renderCarte();
    requestAnimationFrame(() => list.querySelectorAll('.slot').forEach((el, i) => G.drawPortrait(el.querySelector('canvas'), app.slots[i].robot)));
  }

  // ---------- Choix du robot : un carrousel ----------
  const moinsDeMouvement = window.matchMedia('(prefers-reduced-motion: reduce)');
  const STATS = [
    ['pv', '❤️', 'Vie', '#5be37a'],
    ['degats', '💥', 'Dégâts', '#ff6b5d'],
    ['precision', '🎯', 'Précision', '#3cc8ff'],
    ['poids', '⚖️', 'Poids', '#ffc83d']
  ];
  const sel = { slot: 0, k: 0, raf: 0, items: [] };
  const recharge = (d) => (!d.recharge ? 'à chaque manche' : `une fois toutes les ${d.recharge + 1} manches`);

  function openPicker(i) {
    sel.slot = i;
    sel.k = Math.max(0, G.ROBOTS.indexOf(app.slots[i].robot));
    $('#pickerTitle').textContent = `Joueur ${i + 1} · choisis ton tank`;
    const track = $('#selTrack');
    track.innerHTML = '';
    sel.items = G.ROBOTS.map(() => {
      const d = document.createElement('div');
      d.className = 'item';
      d.innerHTML = '<canvas></canvas>';
      track.appendChild(d);
      return d;
    });
    $('#selDots').innerHTML = '<span class="sel-n"></span>' + G.ROBOTS.map(() => '<i></i>').join('');
    $('#selDots').classList.toggle('many', G.ROBOTS.length > 8);
    $('#selStats').innerHTML = STATS.map(([, ic, nom, col]) =>
      `<div class="stat-row"><span class="si">${ic}</span><span class="sl">${nom}</span><span class="sbar" style="--sc:${col}"><i></i></span><span class="sv"></span></div>`).join('');
    renderSel();
    show('picker');
    requestAnimationFrame(() => {
      sel.items.forEach((el, k) => G.drawPortrait(el.firstChild, G.ROBOTS[k]));
      cancelAnimationFrame(sel.raf);
      if (!moinsDeMouvement.matches) sel.raf = requestAnimationFrame(animSel);
    });
  }

  function renderSel() {
    const n = G.ROBOTS.length, r = G.ROBOTS[sel.k];
    sel.items.forEach((el, k) => {
      let d = (((k - sel.k) % n) + n) % n;
      if (d > n / 2) d -= n;
      const a = Math.abs(d), x = a ? Math.sign(d) * (a > 1 ? 125 : 66) : 0;
      el.style.transform = `translate(-50%, -50%) translateX(${x}%) scale(${a ? (a > 1 ? 0.4 : 0.56) : 1})`;
      el.style.opacity = a ? (a > 1 ? 0 : 0.6) : 1;
      el.style.filter = a ? 'brightness(0.5) saturate(0.6)' : '';
      el.style.zIndex = 3 - a;
    });
    document.querySelectorAll('#selDots i').forEach((el, k) => el.classList.toggle('on', k === sel.k));
    $('#selDots .sel-n').innerHTML = `<b>${sel.k + 1}</b> / ${n}`;
    $('#carousel').style.setProperty('--rc', r.couleur);
    $('#selName').textContent = r.nom;
    $('#selName').style.color = r.couleur;
    $('#selDesc').textContent = r.description;
    document.querySelectorAll('#selStats .stat-row').forEach((row, j) => {
      const v = r.stats[STATS[j][0]];
      row.querySelector('i').style.setProperty('--v', v / 100);
      row.querySelector('.sv').textContent = v;
    });
    const box = $('#selPowers');
    box.innerHTML = '';
    for (const slot of ['p2', 'p3', 'ultime']) {
      const d = r.pouvoirs[slot], def = d && G.POUVOIRS[d.id];
      const b = document.createElement('button');
      b.className = 'ptile' + (slot === 'ultime' ? ' ulti' : '');
      b.title = 'Voir ce que fait ce pouvoir';
      b.innerHTML = `<span class="pi">${def ? def.icone : '❔'}</span><span class="pn">${d ? d.nom : 'À venir'}</span>`
        + `<span class="pr">${slot === 'ultime' ? '★ Ultime' : !d.recharge ? '↻ chaque manche' : `↻ ${d.recharge + 1} manches`}</span>`;
      b.onclick = () => openPower(r, slot);
      box.appendChild(b);
    }
  }

  // le robot au centre bouge un peu (antenne, roues, regard)
  function animSel(now) {
    if (!$('#picker').classList.contains('show')) return;
    const el = sel.items[sel.k];
    if (el) G.drawPortrait(el.firstChild, G.ROBOTS[sel.k], { t: now / 1000, aim: -0.4 + Math.sin(now / 1100) * 0.3 });
    sel.raf = requestAnimationFrame(animSel);
  }

  function moveSel(dir) {
    const n = G.ROBOTS.length, old = sel.items[sel.k];
    if (old) G.drawPortrait(old.firstChild, G.ROBOTS[sel.k]); // celui qui part redevient immobile
    sel.k = (sel.k + dir + n) % n;
    G.Sound.play('clic');
    renderSel();
  }
  function confirmSel() {
    app.slots[sel.slot].robot = G.ROBOTS[sel.k];
    G.Sound.play('clic');
    saveSetup();
    if (retour === 'online') choixTankEnLigne();
    revenir();
  }

  // la fiche d'un pouvoir
  function openPower(r, slot) {
    const d = r.pouvoirs[slot], def = d && G.POUVOIRS[d.id], m = $('#powerModal');
    $('#pmIcone').textContent = def ? def.icone : '❔';
    $('#pmNom').textContent = d ? d.nom : 'À venir';
    $('#pmType').textContent = slot === 'ultime' ? 'Ultime · se charge en jouant' : `Pouvoir · ${recharge(d)}`;
    $('#pmDesc').textContent = (def && def.desc) || 'Pas encore de description.';
    m.querySelector('.modal-card').classList.toggle('ulti', slot === 'ultime');
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    $('#pmOk').focus({ preventScroll: true });
    G.Sound.play('clic');
  }
  function closePower() {
    const m = $('#powerModal');
    m.classList.remove('show');
    m.setAttribute('aria-hidden', 'true');
  }
  const powerOpen = () => $('#powerModal').classList.contains('show');

  // ---------- Partie ----------
  function startGame() {
    const joueurs = app.slots.slice(0, app.nb).map((s) => ({ robot: s.robot, type: s.type }));
    app.demo = false;
    app.paused = false;
    app.online = null;
    app.world = new G.World(joueurs, (Math.random() * 1e9) | 0, app.carte, { equipes: app.nb === 4 && app.mode === 'equipes' });
    app.round = 0;
    show(null);
    hud(true);
    splash('AU COMBAT !', app.world.map.nom);
    startRound();
  }

  function startRound() {
    const w = app.world;
    app.round++;
    app.plans = [];
    // bombes / événement / bonus : ils arrivent à la FIN de la manche (petit rappel en haut de l'écran)
    const on = app.online;
    if (on) G.seedRand(roundSeed(on.seed, app.round)); // même tirage des bombes / événements sur tous les écrans
    const alertes = w.prepareRound(app.round);
    const tags = { evenement: '⚠', grenade: '💣', bonus: '🎁', sandwich: '🥪' };
    app.alerte = alertes.length ? 'fin de manche : ' + alertes.map((a) => tags[a]).join(' ') : '';
    const alive = w.alive();
    if (!on || on.host) for (const b of alive) if (b.type === 'ordi') app.plans[b.i] = G.AI.decide(w, b);
    if (on) { // en ligne : chacun ne joue que son tank, sur son appareil
      const moi = w.bots[on.me];
      app.queue = moi && moi.alive ? [moi] : [];
      app.humansAlive = 1;
      if (on.host && on.early[app.round]) { Object.assign(app.plans, on.early[app.round]); delete on.early[app.round]; }
    } else {
      app.queue = alive.filter((b) => b.type === 'humain');
      app.humansAlive = app.queue.length;
    }
    nextPlanner();
  }

  function nextPlanner() {
    if (!app.queue.length) return app.online ? attenteEnLigne() : beginResolve();
    const b = app.queue.shift();
    if (app.humansAlive > 1 && !app.online) showCover(b);
    else beginPlan(b);
  }

  function showCover(b) {
    app.state = 'cover';
    app.plan = null;
    $('#panel').classList.add('hidden');
    $('#turnCard').classList.add('hidden');
    setBanner();
    $('#coverTitle').innerHTML = `À toi, <span style="color:${b.color}">Joueur ${b.i + 1}</span> !<br><small>${b.robot.nom}</small>`;
    show('screenCover');
    G.drawPortrait($('#coverPortrait'), b.robot, 3);
    $('#btnReady').onclick = () => { G.Sound.play('clic'); show(null); beginPlan(b); };
  }

  function beginPlan(b) {
    app.state = 'plan';
    app.plan = { bot: b, action: 'missile', angle: b.aimAngle, power: b.aimPower, bouclier: false };
    buildPanel();
    $('#panel').classList.remove('hidden');
    setBanner();
    const tc = $('#turnCard');
    tc.style.setProperty('--pc', b.color);
    $('#turnName').textContent = b.robot.nom;
    tc.classList.remove('hidden');
    G.drawPortrait($('#turnPortrait'), b.robot, 'tete');
    app.aide = touch
      ? 'Glisse ton doigt sur l\'écran pour viser. Plus loin = plus fort.'
      : 'Clique-glisse ou flèches pour viser · Espace pour tirer · 1 à 5 pour l\'action · B bouclier';
    $('#help').textContent = app.aide;
    updateAimInfo();
  }

  // la barre d'actions : Saut, Missile (P1), P2, P3, Ultime
  function actionsFor(b) {
    const w = app.world, P = b.robot.pouvoirs, bloque = w.sautBloque(b);
    const pouvoir = (slot) => {
      const d = P[slot], def = w.defPour(b, slot), cd = b.recharge[slot], vole = w.a(b, 'bloque' + slot.toUpperCase());
      return {
        id: slot, nom: !def ? 'À venir' : vole ? 'Volé !' : d.nom, icone: def && !vole ? def.icone || 'special' : 'bientot',
        ok: !!def && cd === 0 && !vole, cd: def && cd > 0 ? cd : 0, total: Math.max(cd, (d && d.recharge) || 0)
      };
    };
    const du = P.ultime, defU = w.defPour(b, 'ulti');
    const l = [
      { id: 'saut', nom: bloque ? (w.a(b, 'colle') ? 'Collé !' : 'Gelé !') : 'Saut', icone: bloque ? 'gele' : 'saut', ok: !bloque },
      { id: 'missile', nom: 'Missile', icone: 'missile', ok: true },
      pouvoir('p2'),
      pouvoir('p3'),
      { id: 'ulti', nom: defU ? du.nom : 'À venir', icone: defU ? defU.icone : 'ultime', ok: !!defU && b.ulti >= 100, jauge: Math.floor(b.ulti), ulti: true }
    ];
    // pouvoir volé par Likaboum (ultime Voleur) : un bouton en plus
    const dv = w.defPour(b, 'vol');
    if (dv) l.push({ id: 'vol', nom: b.statuts.vol.nom, icone: dv.icone, ok: true, badge: b.statuts.vol.n, vol: true });
    return l;
  }

  // choisir la cible (missile téléguidé, inversion) ou le pouvoir à voler
  function optionsCible(b, def) {
    const w = app.world;
    if (def.visee === 'vol') return def.choix(w, b).map((c) => ({ cible: c.i, slot: c.slot, txt: `${w.bots[c.i].robot.nom} : ${c.nom}`, col: w.bots[c.i].color }));
    return w.ennemis(b).map((o) => ({ cible: o.i, txt: o.robot.nom, col: o.color }));
  }
  function cibleParDefaut(b, def) {
    const l = optionsCible(b, def), p = app.plan;
    if (l.some((o) => o.cible === p.cible && (o.slot === undefined || o.slot === p.slot))) return;
    let best = l[0], bd = Infinity;
    for (const o of l) { const t = app.world.bots[o.cible], d = Math.hypot(app.world.dx(t.x, b.x), t.y - b.y); if (d < bd) { bd = d; best = o; } }
    p.cible = best ? best.cible : undefined;
    p.slot = best ? best.slot : undefined;
  }

  function buildPanel() {
    const box = $('#actions');
    box.innerHTML = '';
    actionsFor(app.plan.bot).forEach((a, k) => {
      const btn = document.createElement('button');
      btn.className = 'act' + (app.plan.action === a.id ? ' on' : '') + (a.ulti ? ' ulti' + (a.ok ? ' pret' : '') : '') + (a.vol ? ' vol' : '') + (a.cd ? ' cd' : '');
      btn.disabled = !a.ok;
      btn.title = a.cd ? `${a.nom} : encore ${a.cd} manche${a.cd > 1 ? 's' : ''}` : `${a.nom} (touche ${k + 1})`;
      if (a.ulti) btn.style.setProperty('--jf', a.jauge / 100);
      // en recharge : le nombre de manches qui restent + un petit trait par manche
      const pips = a.cd ? `<span class="pips">${Array.from({ length: a.total }, (_, j) => `<i class="${j < a.total - a.cd ? 'ok' : ''}"></i>`).join('')}</span>` : '';
      btn.innerHTML = `<i class="key">${k + 1}</i><canvas class="ic"></canvas>${a.cd ? `<i class="cdn">${a.cd}</i>` : ''}`
        + `<span class="lb">${a.ulti ? (a.ok ? 'Ultime !' : a.jauge + ' %') : a.nom}</span>${pips}${a.badge ? `<i class="badge">${a.badge}</i>` : ''}`;
      G.drawIcon(btn.querySelector('canvas'), a.icone);
      btn.onclick = () => selectAction(a.id);
      box.appendChild(btn);
    });
    // bouclier en réserve : on l'active pour cette manche
    const b = app.plan.bot;
    if (app.world.a(b, 'bouclier')) {
      const btn = document.createElement('button');
      btn.className = 'act bouclier' + (app.plan.bouclier ? ' on' : '');
      btn.title = 'Activer le bouclier pour cette manche (touche B)';
      btn.innerHTML = `<i class="key">B</i><canvas class="ic"></canvas><span class="lb">${app.plan.bouclier ? 'Activé !' : 'Bouclier'}</span><i class="badge">×${b.statuts.bouclier.n}</i>`;
      G.drawIcon(btn.querySelector('canvas'), 'bouclier');
      btn.onclick = toggleBouclier;
      box.appendChild(btn);
    }
    // les bonus / malus en cours
    $('#statuts').innerHTML = Object.keys(b.statuts).filter((k) => G.STATUTS[k] && k !== 'bouclier').map((k) => {
      const s = b.statuts[k], n = s.n < 99 ? ` <b>${s.n}</b>` : '';
      return `<span title="${G.STATUTS[k].nom}">${G.STATUTS[k].icone} ${G.STATUTS[k].nom}${n}</span>`;
    }).join('');
    const act = app.plan.action;
    $('#fireLabel').textContent = act === 'saut' ? 'Sauter' : act === 'missile' ? 'Tirer' : act === 'ulti' ? 'Ultime !' : 'Lancer';
    // choix de la cible / du pouvoir à voler
    const def = ['p2', 'p3', 'ulti', 'vol'].includes(act) ? app.world.defPour(b, act) : null;
    const cib = $('#cibles');
    cib.innerHTML = '';
    if (def && (def.visee === 'cible' || def.visee === 'vol')) {
      cib.insertAdjacentHTML('beforeend', `<span>${def.visee === 'vol' ? 'Voler :' : 'Cible :'}</span>`);
      for (const o of optionsCible(b, def)) {
        const btn = document.createElement('button');
        btn.className = 'chip' + (app.plan.cible === o.cible && (o.slot === undefined || app.plan.slot === o.slot) ? ' on' : '');
        btn.style.setProperty('--pc', o.col);
        btn.textContent = o.txt;
        btn.onclick = () => { app.plan.cible = o.cible; app.plan.slot = o.slot; G.Sound.play('clic'); buildPanel(); };
        cib.appendChild(btn);
      }
    }
    cib.classList.toggle('hidden', !cib.children.length);
    // petite aide selon la visée
    const aides = {
      aucune: 'Ce pouvoir agit autour de toi : pas besoin de viser.',
      direction: 'Vise à gauche ou à droite pour choisir le côté.',
      cible: 'Choisis ta cible dans la liste.',
      vol: 'Choisis le pouvoir à voler (il sera bloqué 3 manches pour lui).',
      ligne: 'Vise : ça part tout droit, à travers les murs.',
      saut: 'Vise le saut : le pouvoir se déclenche pendant ou à la fin du saut.'
    };
    if (def && aides[def.visee]) $('#help').textContent = aides[def.visee];
  }

  function toggleBouclier() {
    if (app.state !== 'plan' || !app.world.a(app.plan.bot, 'bouclier')) return;
    app.plan.bouclier = !app.plan.bouclier;
    G.Sound.play('clic');
    buildPanel();
  }

  function selectAction(id) {
    if (app.state !== 'plan') return;
    const a = actionsFor(app.plan.bot).find((x) => x.id === id);
    if (!a || !a.ok) return;
    app.plan.action = id;
    const def = ['p2', 'p3', 'ulti', 'vol'].includes(id) ? app.world.defPour(app.plan.bot, id) : null;
    if (def && (def.visee === 'cible' || def.visee === 'vol')) cibleParDefaut(app.plan.bot, def);
    $('#help').textContent = app.aide || '';
    G.Sound.play('clic');
    buildPanel();
  }

  function updateAimInfo() {
    if (!app.plan) return;
    let deg = -G.deg(app.plan.angle);
    if (deg < 0) deg += 360;
    if (deg > 90 && deg <= 270) deg = 180 - deg; // angle par rapport à l'horizontale
    $('#aimInfo').textContent = `Angle ${Math.round(deg)}° · Puissance ${Math.round(app.plan.power * 100)} %`;
  }

  function fire() {
    if (app.state !== 'plan') return;
    const p = app.plan;
    app.plans[p.bot.i] = { action: p.action, angle: p.angle, power: p.power, bouclier: p.bouclier, cible: p.cible, slot: p.slot };
    if (app.online && !app.online.host && app.online.hote) app.online.hote.send({ t: 'plan', round: app.round, i: p.bot.i, plan: app.plans[p.bot.i] });
    p.bot.aimAngle = p.angle;
    p.bot.aimPower = p.power;
    G.Sound.play('clic');
    app.plan = null;
    $('#panel').classList.add('hidden');
    $('#turnCard').classList.add('hidden');
    $('#help').textContent = '';
    nextPlanner();
  }

  function setBanner(extra) {
    extra = extra || app.alerte;
    $('#banner').innerHTML = `<small>MANCHE</small><b>${app.round}</b>${extra ? `<em>${extra}</em>` : ''}`;
  }

  // grande alerte clignotante (grenades, événement)
  function alerte(titre, sous, son) {
    const a = $('#alerte');
    a.className = '';
    a.innerHTML = `<b>${titre}</b><small>${sous}</small>`;
    void a.offsetWidth;
    a.className = 'go';
    G.Sound.play(son);
  }

  // fin de manche : "attention les jeunes…", puis ça se passe
  function annonceFinDeManche(al) {
    const plus = [];
    if (al.includes('bonus')) plus.push('🎁 BONUS');
    if (al.includes('sandwich')) plus.push('🥪 SANDWICHS');
    const extra = (liste) => (liste.length ? ' + ' + liste.join(' + ') : '');
    if (al.includes('evenement')) alerte('⚠ ÉVÉNEMENT !', 'Il se passe quelque chose sur la carte…' + extra(plus), 'alerte');
    else if (al.includes('grenade')) alerte('ATTENTION LES JEUNES…', 'GRENAAAADE ! 💣' + extra(plus), 'grenade');
    else if (al.includes('bonus')) alerte('🎁 BONUS !', 'Un cadeau tombe du ciel… va le chercher !' + extra(plus.slice(1)), 'apparait');
    else if (al.includes('sandwich')) alerte('🥪 SANDWICHS !', 'Des PV tombent du ciel', 'miam');
    setBanner('FIN DE MANCHE');
  }

  function splash(text, sous) {
    const s = $('#splash');
    s.className = '';
    s.innerHTML = `<span class="txt">${text}</span>` + (sous ? `<small>📍 ${sous}</small>` : '');
    void s.offsetWidth; // relance l'animation
    s.className = 'go';
  }

  function beginResolve() {
    app.state = 'resolve';
    $('#turnCard').classList.add('hidden');
    if (!app.demo) setBanner('ACTION !');
    app.world.startResolve(app.plans);
  }

  function afterResolve() {
    const alive = app.world.alive();
    if (new Set(alive.map((b) => b.equipe)).size <= 1) { // dernier robot debout (ou dernière équipe en 2 contre 2)
      app.state = 'wait';
      setTimeout(() => (app.demo ? (app.state === 'wait' && startDemo()) : gameOver(alive[0] || null)), app.demo ? 1500 : 900);
    } else {
      app.state = 'wait';
      setTimeout(() => { if (app.state === 'wait') startRound(); }, 350);
    }
  }

  function gameOver(winner) {
    app.state = 'over';
    $('#btnAgain').classList.toggle('hidden', !!app.online && !app.online.host); // en ligne, seul l'hôte relance
    $('#banner').innerHTML = '';
    $('#panel').classList.add('hidden');
    $('#turnCard').classList.add('hidden');
    if (winner && app.world.equipes) {
      const team = app.world.bots.filter((b) => b.equipe === winner.equipe);
      $('#overTitle').innerHTML = `🏆 Équipe ${winner.equipe + 1} gagne !`;
      $('#overSub').innerHTML = team.map((b) => `<span style="color:${b.color}">${b.robot.nom}</span>`).join(' & ') + ` · victoire en ${app.round} manche${app.round > 1 ? 's' : ''}`;
      $('#winPortrait').classList.remove('hidden');
    } else if (winner) {
      $('#overTitle').innerHTML = `🏆 <span style="color:${winner.color}">${winner.robot.nom}</span> gagne !`;
      $('#overSub').textContent = `Joueur ${winner.i + 1}${winner.type === 'ordi' ? ' (ordi)' : ''} · victoire en ${app.round} manche${app.round > 1 ? 's' : ''}`;
      $('#winPortrait').classList.remove('hidden');
    } else {
      $('#overTitle').textContent = 'Égalité !';
      $('#overSub').textContent = 'Tout le monde a sauté en même temps 💥';
      $('#winPortrait').classList.add('hidden');
    }
    show('screenOver');
    if (winner) G.drawPortrait($('#winPortrait'), winner.robot, 3);
    G.Sound.play('victoire');
  }

  function toMenu() {
    if (app.online) quitterEnLigne();
    hud(false);
    app.paused = false;
    show('screenTitle');
    startDemo();
  }

  // ---------- Jeu en ligne ----------
  // Connexion directe entre les appareils (PeerJS, gratuit, pas de serveur à nous).
  // L'hôte crée un salon avec un code. Chacun choisit son tir sur son appareil ; l'hôte rassemble les tirs
  // et les renvoie à tous avec l'état des tanks. Comme le hasard a la même graine partout,
  // chaque écran joue exactement la même manche.
  const PREFIXE = 'boum-arena-v1-';
  const LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const SNAP = ['x', 'y', 'vx', 'vy', 'rot', 'spin', 'flips', 'couche', 'hp', 'alive', 'grounded', 'ulti', 'dernier', 'kills', 'aimAngle', 'aimPower'];
  const roundSeed = (s, r) => (s ^ Math.imul(r + 1, 0x9e3779b1)) | 0;
  let ON = null; // le salon en cours
  const onMsg = (t) => { $('#onMsg').textContent = t || ''; };
  const monTank = () => app.slots[0].robot;

  function ouvrirEnLigne() {
    retour = 'online';
    show('screenOnline');
    onMsg(window.Peer ? '' : 'Le jeu en ligne a besoin d\'internet.');
    renderOnline();
  }

  function slotHtml(i, robot, label, change) {
    return `<div class="slot" style="--pc:${G.PLAYER_COLORS[i]}"><div class="slot-head">${label}</div>`
      + `<button class="slot-robot" ${change ? '' : 'disabled'}><canvas class="portrait"></canvas><span>${robot.nom}</span>${change ? '<small>Changer</small>' : ''}</button></div>`;
  }

  function renderOnline() {
    const salon = !!(ON && ON.pret);
    $('#onChoix').classList.toggle('hidden', salon);
    $('#onSalon').classList.toggle('hidden', !salon);
    $('#onLancer').classList.toggle('hidden', !(salon && ON.host));
    $('#onHote').classList.toggle('hidden', !(salon && ON.host));
    const list = $('#onJoueurs');
    let robots;
    if (!salon) {
      list.innerHTML = slotHtml(0, monTank(), 'Ton tank', true);
      robots = [monTank()];
    } else {
      $('#onCodeAff').textContent = ON.code;
      const m = G.mapById(ON.host ? app.carte : ON.carte);
      $('#onCarteNom').textContent = m ? m.nom : 'Aléatoire';
      robots = ON.joueurs.map((j) => robotById(j.robot));
      list.innerHTML = ON.joueurs.map((j, i) => slotHtml(i, robots[i], i === ON.me ? 'Toi' : j.type === 'ordi' ? `Ordi ${i + 1}` : `Joueur ${i + 1}`, i === ON.me)).join('');
      $('#onAttente').textContent = ON.host
        ? (ON.joueurs.length < 2 ? 'Donne le code à tes amis, ou ajoute un ordi.' : 'Prêt ? Lance la partie quand tout le monde est là.')
        : 'En attente de l\'hôte…';
    }
    list.querySelectorAll('.slot').forEach((el, i) => {
      const btn = el.querySelector('.slot-robot');
      if (!btn.disabled) btn.onclick = () => { retour = 'online'; openPicker(0); };
    });
    requestAnimationFrame(() => list.querySelectorAll('canvas').forEach((cv, i) => G.drawPortrait(cv, robots[i])));
  }

  // nouveau tank choisi dans le salon : on prévient tout le monde
  function choixTankEnLigne() {
    if (!ON || !ON.pret) return;
    ON.joueurs[ON.me].robot = monTank().id;
    if (ON.host) envoyerSalon();
    else ON.hote.send({ t: 'robot', robot: monTank().id });
  }

  function nouveauPeer(id) {
    // serveur de mise en relation gratuit de PeerJS (il ne fait que présenter les appareils)
    return id ? new window.Peer(id) : new window.Peer();
  }

  function creerSalon() {
    if (!window.Peer) return onMsg('Le jeu en ligne a besoin d\'internet.');
    quitterEnLigne();
    const code = Array.from({ length: 4 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join('');
    onMsg('Création du salon…');
    const peer = nouveauPeer(PREFIXE + code);
    ON = { peer, host: true, code, joueurs: [], conns: [], me: 0, early: {}, pret: false };
    peer.on('open', () => {
      ON.pret = true;
      ON.joueurs = [{ robot: monTank().id, type: 'humain', conn: null }];
      onMsg('');
      renderOnline();
    });
    peer.on('connection', (conn) => {
      conn.on('data', (d) => hoteRecoit(conn, d));
      conn.on('close', () => hotePerd(conn));
    });
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') return creerSalon(); // code déjà pris : on en tire un autre
      onMsg('Souci de connexion (' + e.type + '). Réessaie.');
    });
  }

  function envoyerSalon() {
    ON.joueurs.forEach((j, k) => { if (j.conn) j.conn.send({ t: 'salon', joueurs: ON.joueurs.map((x) => ({ robot: x.robot, type: x.type })), you: k, carte: app.carte, code: ON.code }); });
    renderOnline();
  }

  function hoteRecoit(conn, d) {
    if (!ON) return;
    const k = ON.joueurs.findIndex((j) => j.conn === conn);
    if (d.t === 'hello') {
      if (ON.jeu) { conn.send({ t: 'refus', raison: 'La partie a déjà commencé.' }); return; }
      if (ON.joueurs.length >= 4) { conn.send({ t: 'refus', raison: 'Le salon est plein (4 joueurs).' }); return; }
      ON.joueurs.push({ robot: d.robot, type: 'humain', conn });
      G.Sound.play('apparait');
      envoyerSalon();
    } else if (d.t === 'robot' && k >= 0 && !ON.jeu) {
      ON.joueurs[k].robot = d.robot;
      envoyerSalon();
    } else if (d.t === 'plan' && ON.jeu) {
      if (d.round === app.round) { app.plans[d.i] = d.plan; essayerGo(); }
      else if (d.round > app.round) (ON.early[d.round] = ON.early[d.round] || {})[d.i] = d.plan;
    }
  }

  function hotePerd(conn) {
    if (!ON) return;
    const k = ON.joueurs.findIndex((j) => j.conn === conn);
    if (k < 0) return;
    if (!ON.jeu) { ON.joueurs.splice(k, 1); envoyerSalon(); return; }
    // en pleine partie : l'ordi prend sa place
    ON.joueurs[k].conn = null;
    const b = app.world && app.world.bots[k];
    if (b) {
      b.type = 'ordi';
      app.world.popup(b.x, b.y - 120, 'Parti… l\'ordi prend le relais', '#ffd23f');
      if (b.alive && app.state === 'attente' && !app.plans[k]) app.plans[k] = G.AI.decide(app.world, b);
      essayerGo();
    }
  }

  function ajouterOrdi() {
    if (!ON || !ON.host || ON.joueurs.length >= 4) return;
    const pris = ON.joueurs.map((j) => j.robot), libres = G.ROBOTS.filter((r) => !pris.includes(r.id));
    const r = (libres.length ? libres : G.ROBOTS)[Math.floor(Math.random() * (libres.length || G.ROBOTS.length))];
    ON.joueurs.push({ robot: r.id, type: 'ordi', conn: null });
    G.Sound.play('clic');
    envoyerSalon();
  }

  function rejoindre() {
    if (!window.Peer) return onMsg('Le jeu en ligne a besoin d\'internet.');
    const code = $('#onCode').value.trim().toUpperCase();
    if (code.length !== 4) return onMsg('Le code fait 4 lettres.');
    quitterEnLigne();
    onMsg('Connexion au salon ' + code + '…');
    const peer = nouveauPeer();
    ON = { peer, host: false, code, joueurs: [], me: 0, pret: false, pendingGo: null };
    peer.on('open', () => {
      const conn = peer.connect(PREFIXE + code, { reliable: true, serialization: 'json' });
      ON.hote = conn;
      conn.on('open', () => conn.send({ t: 'hello', robot: monTank().id }));
      conn.on('data', clientRecoit);
      conn.on('close', () => {
        if (!ON || ON.fini) return;
        const enJeu = ON.jeu;
        quitterEnLigne();
        if (enJeu) toMenu();
        ouvrirEnLigne();
        onMsg('L\'hôte a quitté le salon.');
      });
    });
    peer.on('error', (e) => onMsg(e.type === 'peer-unavailable' ? 'Salon introuvable : vérifie le code.' : 'Souci de connexion (' + e.type + '). Réessaie.'));
  }

  function clientRecoit(d) {
    if (!ON) return;
    if (d.t === 'salon') {
      Object.assign(ON, { pret: true, joueurs: d.joueurs, me: d.you, carte: d.carte });
      if (!ON.jeu) { onMsg(''); if ($('#screenOnline').classList.contains('show')) renderOnline(); }
    } else if (d.t === 'refus') {
      quitterEnLigne(); onMsg(d.raison); renderOnline();
    } else if (d.t === 'start') lancerEnLigne(d);
    else if (d.t === 'go') {
      if (app.state === 'attente' && d.round === app.round) appliquerGo(d);
      else ON.pendingGo = d;
    }
  }

  function lancerPartieHote() {
    if (!ON || !ON.host) return;
    if (ON.joueurs.length < 2) return onMsg('Il faut au moins 2 joueurs (ajoute un ordi ?).');
    const d = { t: 'start', seed: (Math.random() * 1e9) | 0, carte: app.carte, joueurs: ON.joueurs.map((j) => ({ robot: j.robot, type: j.type })) };
    ON.joueurs.forEach((j, k) => { if (j.conn) j.conn.send(Object.assign({ you: k }, d)); });
    lancerEnLigne(Object.assign({ you: 0 }, d));
  }

  function lancerEnLigne(d) {
    Object.assign(ON, { jeu: true, me: d.you, seed: d.seed, early: {}, pendingGo: null });
    app.online = ON;
    app.demo = false;
    app.paused = false;
    app.world = new G.World(d.joueurs.map((j) => ({ robot: robotById(j.robot), type: j.type })), d.seed, d.carte, {});
    app.round = 0;
    G.Sound.unlock();
    show(null);
    hud(true);
    splash('AU COMBAT !', app.world.map.nom);
    startRound();
  }

  // mon tir est parti (ou je suis éliminé) : on attend les autres
  function attenteEnLigne() {
    app.state = 'attente';
    $('#help').textContent = '';
    const moi = app.world.bots[ON.me];
    setBanner(moi && moi.alive ? 'EN ATTENTE DES AUTRES…' : 'TU REGARDES');
    if (ON.host) essayerGo();
    else if (ON.pendingGo && ON.pendingGo.round === app.round) { const g = ON.pendingGo; ON.pendingGo = null; appliquerGo(g); }
  }

  // l'hôte : tous les tirs sont là ? on lance la manche partout
  function essayerGo() {
    if (!ON || !ON.host || app.state !== 'attente') return;
    const w = app.world;
    for (const b of w.alive()) {
      if (app.plans[b.i]) continue;
      if (b.type === 'ordi') app.plans[b.i] = G.AI.decide(w, b);
      else return; // un joueur réfléchit encore
    }
    const go = {
      t: 'go', round: app.round, rs: (Math.random() * 1e9) | 0,
      plans: w.bots.map((b) => app.plans[b.i] || null),
      snap: w.bots.map((b) => { const s = {}; for (const k of SNAP) s[k] = b[k]; s.recharge = Object.assign({}, b.recharge); return s; })
    };
    for (const j of ON.joueurs) if (j.conn) j.conn.send(go);
    appliquerGo(go);
  }

  function appliquerGo(g) {
    const w = app.world;
    g.snap.forEach((s, i) => Object.assign(w.bots[i], s));
    app.plans = g.plans;
    G.seedRand(g.rs);
    w.time = g.round * 100000; // même horloge partout
    beginResolve();
  }

  function quitterEnLigne() {
    if (!ON) return;
    ON.fini = true;
    try { ON.peer.destroy(); } catch (e) { /* déjà fermé */ }
    if (app.online === ON) app.online = null;
    ON = null;
  }

  $('#btnOnline').onclick = () => { G.Sound.unlock(); G.Sound.play('clic'); ouvrirEnLigne(); };
  $('#onCreer').onclick = () => { G.Sound.play('clic'); creerSalon(); };
  $('#onRejoindre').onclick = () => { G.Sound.play('clic'); rejoindre(); };
  $('#onCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') rejoindre(); });
  $('#onOrdi').onclick = ajouterOrdi;
  $('#onCarte').onclick = () => { G.Sound.play('clic'); retour = 'online'; openMapPicker(); };
  $('#onLancer').onclick = () => { G.Sound.play('clic'); lancerPartieHote(); };
  $('#onRetour').onclick = () => { quitterEnLigne(); onMsg(''); show('screenTitle'); };

  // ---------- Boutons ----------
  $('#btnPlay').onclick = () => { G.Sound.unlock(); G.Sound.play('clic'); show('screenSetup'); renderSetup(); };
  $('#btnBack').onclick = () => show('screenTitle');
  $('#btnStart').onclick = () => { G.Sound.play('clic'); startGame(); };
  $('#btnPickerClose').onclick = () => { closePower(); revenir(); };
  $('#selPrev').onclick = () => moveSel(-1);
  $('#selNext').onclick = () => moveSel(1);
  $('#btnConfirm').onclick = confirmSel;
  $('#pmOk').onclick = closePower;
  $('#powerModal').addEventListener('click', (e) => { if (e.target.id === 'powerModal') closePower(); });
  // glisser le doigt sur le carrousel (ou toucher un robot sur le côté)
  let selX = null;
  $('#carousel').addEventListener('pointerdown', (e) => { if (!e.target.closest('.arrow')) selX = e.clientX; });
  $('#carousel').addEventListener('pointerup', (e) => {
    if (selX === null) return;
    const dx = e.clientX - selX, box = $('#carousel').getBoundingClientRect();
    selX = null;
    if (Math.abs(dx) > 36) moveSel(dx < 0 ? 1 : -1);
    else if (e.clientX < box.left + box.width * 0.28) moveSel(-1);
    else if (e.clientX > box.right - box.width * 0.28) moveSel(1);
  });
  $('#carousel').addEventListener('pointercancel', () => (selX = null));
  // effets forts / doux (secousses, flashs)
  const majEffets = () => ($('#btnEffets').textContent = G.feel.reduit ? 'Effets : doux' : 'Effets : forts');
  $('#btnEffets').onclick = () => {
    G.feel.reduit = !G.feel.reduit;
    localStorage.setItem('boum-effets', G.feel.reduit ? 'doux' : 'forts');
    G.Sound.play('clic');
    majEffets();
  };
  majEffets();
  $('#btnCarte').onclick = () => { G.Sound.play('clic'); retour = 'setup'; openMapPicker(); };
  $('#btnMapClose').onclick = revenir;
  document.querySelectorAll('#modeSeg button').forEach((b) => (b.onclick = () => { app.mode = b.dataset.m; G.Sound.play('clic'); saveSetup(); renderSetup(); }));
  document.querySelectorAll('#nbPlayers button').forEach((b) => (b.onclick = () => { app.nb = +b.dataset.n; G.Sound.play('clic'); saveSetup(); renderSetup(); }));
  $('#btnFire').onclick = fire;
  $('#btnAgain').onclick = () => (app.online && app.online.host ? lancerPartieHote() : startGame());
  $('#btnMenu').onclick = toMenu;
  $('#btnPause').onclick = () => {
    if (!app.online) app.paused = true; // en ligne, le jeu continue pour les autres
    $('#btnRestart').classList.toggle('hidden', !!app.online);
    show('screenPause');
  };
  $('#btnResume').onclick = () => { app.paused = false; show(app.state === 'cover' ? 'screenCover' : null); };
  $('#btnRestart').onclick = startGame;
  $('#btnQuit').onclick = toMenu;
  $('#btnSound').onclick = () => { G.Sound.on = !G.Sound.on; $('#btnSound').textContent = G.Sound.on ? '🔊' : '🔇'; };
  $('#btnRotateOk').onclick = () => document.body.classList.add('rotate-ok');
  document.querySelectorAll('.btnFull').forEach((b) => (b.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (e) { /* pas supporté (iPhone) */ }
  }));

  // ---------- Visée au doigt / à la souris ----------
  function aimAt(e) {
    const p = rend.toWorld(e.clientX, e.clientY), b = app.plan.bot;
    const dx = p.x - b.x, dy = p.y - (b.y - G.BOT_R);
    if (Math.hypot(dx, dy) < 4) return;
    app.plan.angle = Math.atan2(dy, dx);
    app.plan.power = G.clamp(Math.hypot(dx, dy) / 380, 0.1, 1);
    updateAimInfo();
  }
  canvas.addEventListener('pointerdown', (e) => {
    G.Sound.unlock();
    if (app.state !== 'plan' || app.paused) return;
    app.aiming = true;
    canvas.setPointerCapture(e.pointerId);
    aimAt(e);
  });
  canvas.addEventListener('pointermove', (e) => { if (app.aiming && app.state === 'plan') aimAt(e); });
  const stopAim = () => (app.aiming = false);
  canvas.addEventListener('pointerup', stopAim);
  canvas.addEventListener('pointercancel', stopAim);

  // ---------- Clavier (PC) ----------
  const held = {};
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (powerOpen()) {
      if (k === 'escape' || k === 'enter' || k === ' ') { e.preventDefault(); closePower(); }
      return;
    }
    if ($('#picker').classList.contains('show')) {
      if (k === 'arrowleft' || k === 'q' || k === 'a') moveSel(-1);
      else if (k === 'arrowright' || k === 'd') moveSel(1);
      else if (k === 'enter') { e.preventDefault(); confirmSel(); }
      else if (k === 'escape') $('#btnPickerClose').onclick();
      return;
    }
    if (k === 'escape') {
      if (app.state === 'plan' || app.state === 'resolve' || app.state === 'cover') {
        if (app.paused) $('#btnResume').onclick(); else $('#btnPause').onclick();
      }
      return;
    }
    if (app.state === 'cover' && (k === 'enter' || k === ' ') && !app.paused) { e.preventDefault(); $('#btnReady').onclick(); return; }
    if (app.state !== 'plan' || app.paused) return;
    if (k === ' ' || k === 'enter') { e.preventDefault(); if (!e.repeat) fire(); return; }
    if (k >= '1' && k <= '6') { const a = actionsFor(app.plan.bot)[+k - 1]; if (a) selectAction(a.id); return; }
    if (k === 'b') { toggleBouclier(); return; }
    held[k] = true;
    if (k.startsWith('arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { held[e.key.toLowerCase()] = false; });
  function keyboardAim(dt) {
    if (app.state !== 'plan' || app.paused) return;
    const left = held.arrowleft || held.q || held.a, right = held.arrowright || held.d;
    const up = held.arrowup || held.z || held.w, down = held.arrowdown || held.s;
    const fine = held.shift ? 0.3 : 1;
    let changed = false;
    if (left) { app.plan.angle -= 1.3 * dt * fine; changed = true; }
    if (right) { app.plan.angle += 1.3 * dt * fine; changed = true; }
    if (up) { app.plan.power = G.clamp(app.plan.power + 0.45 * dt * fine, 0.1, 1); changed = true; }
    if (down) { app.plan.power = G.clamp(app.plan.power - 0.45 * dt * fine, 0.1, 1); changed = true; }
    if (changed) {
      if (app.plan.angle > Math.PI) app.plan.angle -= G.TAU;
      if (app.plan.angle < -Math.PI) app.plan.angle += G.TAU;
      updateAimInfo();
    }
  }

  window.addEventListener('resize', () => rend.resize());

  // ---------- Boucle principale (pas de temps fixe) ----------
  const STEP = 1 / 120;
  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    keyboardAim(dt);
    const w = app.world;
    if (w) {
      if (!app.paused) {
        acc += dt * G.feel.scale; // G.feel.scale < 1 pendant un "gel" d'impact (voir render.js)
        while (acc >= STEP) {
          acc -= STEP;
          const done = w.update(STEP);
          if (done && app.state === 'resolve') afterResolve();
        }
        if (w.annonce) { if (!app.demo) annonceFinDeManche(w.annonce); w.annonce = null; }
        if (!app.demo) for (const ev of w.events) G.Sound.play(ev);
        w.events.length = 0;
      }
      rend.draw(w, { plan: app.state === 'plan' ? app.plan : null, paused: app.paused });
    }
    requestAnimationFrame(frame);
  }


  show('screenTitle');
  startDemo();
  requestAnimationFrame(frame);
  G.app = app; // pratique pour déboguer dans la console
})(window.G);
