// Les bruitages du jeu : des fichiers mp3 dans le dossier sons/.
// Pour changer un son, remplace le fichier par un autre du même nom.
// Si un fichier manque, le jeu fabrique un petit son de secours à la place.
(function (G) {
  // nom du son -> fichiers (plusieurs prises = un peu de variété) et volume
  const FICHIERS = {
    boum: { f: ['boum_1', 'boum_2', 'boum_3', 'boum_4'], vol: 0.9 },
    tir: { f: ['tir_1', 'tir_2', 'tir_3'], vol: 0.7 },
    saut: { f: ['saut_1', 'saut_2', 'saut_3'], vol: 0.6 },
    touche: { f: ['touche_1', 'touche_2'], vol: 0.55 },        // le robot est touché : clang métallique
    atterrit: { f: ['atterrit_1', 'atterrit_2'], vol: 0.7 },   // gros atterrissage
    retourne: { f: ['retourne_1', 'retourne_2'], vol: 0.6 },   // tombé sur le dos, il se retourne
    chute: { f: ['chute_1', 'chute_2'], vol: 0.7 },            // éjecté de l'arène
    plouf: { f: ['plouf'], vol: 0.8 },
    // événements (js/events.js)
    alerte: { f: ['alerte'], vol: 0.45 },          // sirène : un événement arrive
    grenade: { f: ['grenade'], vol: 0.6 },         // coup de sifflet : pluie de bombes
    meche: { f: ['meche'], vol: 0.7 },             // tic-tac des grenades
    clink: { f: ['clink_1', 'clink_2'], vol: 0.35 }, // une bombe rebondit
    tram_cloche: { f: ['tram_cloche'], vol: 0.7 },
    tram: { f: ['tram'], vol: 0.8 },
    klaxon: { f: ['klaxon'], vol: 0.6 },
    freinage: { f: ['freinage'], vol: 0.5 },
    ballon: { f: ['ballon_1', 'ballon_2', 'ballon_3'], vol: 0.8 },
    mouton: { f: ['mouton_1', 'mouton_2'], vol: 0.7 },
    bouteille: { f: ['bouteille'], vol: 0.7 },
    sifflement: { f: ['sifflement'], vol: 0.7 },   // le gros missile d'Alep
    miam: { f: ['miam'], vol: 0.8 },
    vent: { f: ['vent'], vol: 0.9 },
    pouf: { f: ['pouf'], vol: 0.5 },
    apparait: { f: ['apparait'], vol: 0.5 },
    chute_homme: { f: ['chute_homme'], vol: 0.7 },
    conteneur: { f: ['conteneur'], vol: 0.9 },
    clic: { f: ['clic'], vol: 0.5 },
    victoire: { f: ['victoire'], vol: 0.7 },
    foule: { f: ['foule'], vol: 0.5 }
  };

  const S = {
    ctx: null, on: true, noise: null, sons: {}, derniers: {}, quand: {},
    charger() {
      for (const [nom, d] of Object.entries(FICHIERS)) {
        this.sons[nom] = d.f.map((f) => {
          const a = new Audio('sons/' + f + '.mp3');
          a.preload = 'auto';
          a.ok = false;
          a.addEventListener('canplaythrough', () => (a.ok = true), { once: true });
          return a;
        });
      }
    },
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    // joue une des prises au hasard (jamais deux fois la même d'affilée)
    fichier(nom) {
      const prises = (this.sons[nom] || []).filter((a) => a.ok);
      if (!prises.length) return false;
      let k = Math.floor(Math.random() * prises.length);
      if (prises.length > 1 && k === this.derniers[nom]) k = (k + 1) % prises.length;
      this.derniers[nom] = k;
      const a = prises[k].cloneNode();
      a.volume = FICHIERS[nom].vol;
      a.play().catch(() => {});
      return true;
    },
    burst(dur, freq, vol, type) {
      if (!this.ctx) return;
      const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = this.noise;
      f.type = type || 'lowpass';
      f.frequency.setValueAtTime(freq, c.currentTime);
      f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.15), c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(); src.stop(c.currentTime + dur);
    },
    tone(f0, f1, dur, vol, wave) {
      if (!this.ctx) return;
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = wave || 'square';
      o.frequency.setValueAtTime(f0, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    },
    play(name) {
      if (!this.on) return;
      // pas deux fois le même son dans le même instant (plusieurs robots qui atterrissent ensemble…)
      const now = performance.now();
      if (now - (this.quand[name] || 0) < 90) return;
      this.quand[name] = now;
      if (name === 'victoire') this.fichier('foule'); // la foule acclame en même temps que la fanfare
      if (this.fichier(name)) return;
      // sons de secours
      if (name === 'boum') { this.burst(0.7, 900, 0.9); this.tone(120, 40, 0.5, 0.35, 'sine'); }
      else if (name === 'tir') this.burst(0.18, 3000, 0.25, 'bandpass');
      else if (name === 'saut') this.tone(220, 520, 0.18, 0.08);
      else if (name === 'plouf') this.burst(0.4, 1800, 0.3, 'bandpass');
      else if (name === 'touche') this.tone(900, 300, 0.12, 0.06);
      else if (name === 'atterrit') this.burst(0.15, 400, 0.4);
      else if (name === 'retourne') this.burst(0.2, 2500, 0.2, 'bandpass');
      else if (name === 'chute') this.tone(600, 120, 0.6, 0.06, 'sine');
      else if (name === 'clic') this.tone(600, 900, 0.05, 0.05);
      else if (name === 'victoire') { this.tone(392, 784, 0.25, 0.08); setTimeout(() => this.tone(523, 1046, 0.4, 0.08), 180); }
    }
  };
  S.charger();
  G.Sound = S;
})(window.G);
