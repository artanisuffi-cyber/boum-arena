// Constantes et petits outils partagés par tout le jeu.
window.G = window.G || {};
(function (G) {
  G.W = 1600;          // largeur du monde (en pixels "logiques")
  G.H = 900;           // hauteur du monde
  G.WATER = 845;       // niveau de l'eau : un robot qui tombe dedans est éliminé
  G.GRAV = 900;        // gravité
  G.BOT_R = 22;        // rayon d'un robot
  G.MAX_SHOT = 1050;   // vitesse max d'un missile (puissance 100 %)
  G.MAX_JUMP = 700;    // vitesse max d'un saut (puissance 100 %)

  G.PLAYER_COLORS = ['#ff5d5d', '#4fc3ff', '#ffd23f', '#8cff6b'];

  // Effet du poids : les légers sautent plus haut mais volent plus loin quand ils sont touchés.
  G.WEIGHT = {
    1: { jump: 1.18, knock: 1.45, label: 'Léger' },
    2: { jump: 1.0, knock: 1.0, label: 'Moyen' },
    3: { jump: 0.82, knock: 0.62, label: 'Lourd' }
  };

  // Les deux actions de base, communes à tous les robots.
  G.BASE_ACTIONS = {
    saut: { id: 'saut', nom: 'Saut', icone: '🦘' },
    missile: { id: 'missile', nom: 'Missile', icone: '🚀', rayon: 58, degats: 32 }
  };

  // Générateur aléatoire avec graine (même graine = même carte).
  G.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Le hasard de la partie (bombes, événements, pouvoirs…) : avec une graine, pour que le jeu en ligne
  // donne exactement la même chose sur tous les écrans.
  let tirage = G.rng((Math.random() * 1e9) | 0);
  G.rand = () => tirage();
  G.seedRand = (seed) => { tirage = G.rng(seed); };

  G.clamp =(v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.TAU = Math.PI * 2;
  G.deg = (r) => Math.round((r * 180) / Math.PI);
})(window.G);
