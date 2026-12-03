// ===================== LISTE DES ROBOTS =====================
// Pour ajouter un robot : copie un bloc { ... } et change les valeurs.
//
//  stats     : 4 notes sur 100 (ce sont celles de la fiche Word "Stats - Boum Arena")
//      pv        : la vie.       0 = 50 PV, 50 = 100 PV, 100 = 150 PV
//      degats    : la force.     0 = moitié des dégâts, 50 = normal, 100 = dégâts x1,5 (missile ET pouvoirs)
//      precision : la visée.     plus c'est haut, plus la ligne de visée est longue
//      poids     : 0 = plume (saute très haut, vole loin quand on le touche), 100 = enclume (presque impossible à pousser)
//  forme     : 'rond', 'carre', 'dome', 'hexa', 'capsule', 'trapeze'
//  deco      : 'antenne', 'casque', 'crete', 'cornes', 'oreilles', 'moustache', 'ressort', 'bandeau', 'meche',
//              'eclairs', 'chapeau', 'ninja', 'aileron', 'gyrophare', 'trompe', 'ailes', 'helice', 'mat',
//              'aimant', 'bulle', 'aucune'
//  base      : 'chenilles', 'roues' ou 'pattes'
//  pouvoirs  : P1 = missile de base (tout le monde l'a, toujours dispo)
//              p2, p3 = pouvoirs spéciaux. recharge = nombre de manches à attendre après l'avoir utilisé
//              (recharge 2 = "une fois toutes les 3 manches"). ultime = se charge pendant la partie.
//              Ce que fait chaque pouvoir est écrit dans js/pouvoirs.js (et js/pouvoirs2.js pour les 16 nouveaux)
//  le dessin de chaque tank (sans visage) est dans js/tanks.js, rangé par id
// ============================================================
window.G = window.G || {};
G.ROBOTS = [
  {
    id: 'kire', nom: 'Kire',
    couleur: '#3fa7ff', couleur2: '#1d5fa3', forme: 'rond', deco: 'antenne', base: 'chenilles',
    stats: { pv: 50, degats: 50, precision: 60, poids: 50 },
    description: 'Le tank-calendrier, maître du temps : bouclier, calendrier boomerang, et Octobre qui mélange tout le monde.',
    pouvoirs: {
      p2: { id: 'bouclier', nom: 'Bouclier', recharge: 2 },
      p3: { id: 'calendrier', nom: 'Calendrier', recharge: 1 },
      ultime: { id: 'octobre', nom: 'Octobre' }
    }
  },
  {
    id: 'adam', nom: 'Je Sapel Adam',
    couleur: '#ff8c42', couleur2: '#a84f14', forme: 'carre', deco: 'casque', base: 'chenilles',
    stats: { pv: 85, degats: 50, precision: 40, poids: 80 },
    description: 'Un ampli sur chenilles, canon-micro et grosse pression : pet toxique, téléportation, et un Bélier qui fait -50 au contact.',
    pouvoirs: {
      p2: { id: 'pet', nom: 'Pet toxique', recharge: 1 },
      p3: { id: 'teleport', nom: 'Téléportation', recharge: 2 },
      ultime: { id: 'belier', nom: 'Bélier' }
    }
  },
  {
    id: 'likaboum', nom: 'Likaboum',
    couleur: '#ff4d6d', couleur2: '#9e1f3a', forme: 'dome', deco: 'crete', base: 'roues',
    stats: { pv: 45, degats: 50, precision: 60, poids: 50 },
    description: 'L\'artificier aux couleurs du kente : il explose, il vole, et il vole aussi les pouvoirs des autres.',
    pouvoirs: {
      p2: { id: 'kaboum', nom: 'Kaboum', recharge: 2 },
      p3: { id: 'antigrav', nom: 'Antigravité', recharge: 1 },
      ultime: { id: 'voleur', nom: 'Voleur' }
    }
  },
  {
    id: 'choix', nom: 'Choix',
    couleur: '#a66bff', couleur2: '#5b2fae', forme: 'hexa', deco: 'cornes', base: 'pattes',
    stats: { pv: 40, degats: 50, precision: 80, poids: 20 },
    description: 'Le bazar ambulant (même son canon est à l\'envers), léger et malin : missiles téléguidés et commandes inversées.',
    pouvoirs: {
      p2: { id: 'teleguide', nom: 'Missile téléguidé', recharge: 2 },
      p3: { id: 'inversion', nom: 'Inversion', recharge: 2 },
      ultime: { id: 'pluieGuidee', nom: 'Pluie téléguidée' }
    }
  },
  {
    id: 'ahlee', nom: 'Ahlee',
    couleur: '#2ed3a0', couleur2: '#127a5b', forme: 'capsule', deco: 'oreilles', base: 'pattes',
    stats: { pv: 30, degats: 50, precision: 100, poids: 20 },
    description: 'La valise volante : elle lance sa valise (les habits ralentissent tout le monde autour), soigne à la seringue et colle les ennemis au sol.',
    pouvoirs: {
      p2: { id: 'valise', nom: 'Valise', recharge: 2 },
      p3: { id: 'seringue', nom: 'Seringue', recharge: 2 },
      ultime: { id: 'colle', nom: 'Colle' }
    }
  },
  {
    id: 'smicard', nom: 'Smicard',
    couleur: '#ffc53d', couleur2: '#a37400', forme: 'trapeze', deco: 'moustache', base: 'roues',
    stats: { pv: 65, degats: 50, precision: 60, poids: 80 },
    description: 'Casquette et clope au bec, solide : cigarette qui enfume, coup de bouteille, et une balle qui rebondit partout.',
    pouvoirs: {
      p2: { id: 'cigarette', nom: 'Cigarette', recharge: 2 },
      p3: { id: 'bouteille', nom: 'Coup de bouteille', recharge: 1 },
      ultime: { id: 'balle', nom: 'Balle rebondissante' }
    }
  },

  // ---------- Les 16 nouveaux (pouvoirs dans js/pouvoirs2.js) ----------
  {
    id: 'mortier', nom: 'ikm.asd',
    couleur: '#8a9a4b', couleur2: '#4b5a22', forme: 'carre', deco: 'casque', base: 'chenilles',
    stats: { pv: 60, degats: 55, precision: 50, poids: 70 },
    description: 'L\'artilleur en capuche : grenade à sous-munitions, roquette qui rebondit partout, et un barrage d\'obus du ciel.',
    pouvoirs: {
      p2: { id: 'grappe', nom: 'Grappe', recharge: 2 },
      p3: { id: 'rebondeuse', nom: 'Rebondeuse', recharge: 2 },
      ultime: { id: 'barrage', nom: 'Barrage' }
    }
  },
  {
    id: 'ressort', nom: 'Ressort',
    couleur: '#ff9f1c', couleur2: '#b35f00', forme: 'rond', deco: 'ressort', base: 'pattes',
    stats: { pv: 45, degats: 50, precision: 55, poids: 15 },
    description: 'Il ne tient pas en place : il rebondit sur tout le monde et sa roquette éclate en 5.',
    pouvoirs: {
      p2: { id: 'boing', nom: 'Boing', recharge: 1 },
      p3: { id: 'bouquet', nom: 'Bouquet', recharge: 2 },
      ultime: { id: 'superRessort', nom: 'Super-ressort' }
    }
  },
  {
    id: 'raquette', nom: 'Raquette',
    couleur: '#a3e635', couleur2: '#4d7c0f', forme: 'capsule', deco: 'bandeau', base: 'chenilles',
    stats: { pv: 55, degats: 50, precision: 65, poids: 50 },
    description: 'Le sportif : il renvoie tout ce qu\'on lui lance, et son Smash explose à chaque rebond.',
    pouvoirs: {
      p2: { id: 'revers', nom: 'Revers', recharge: 1 },
      p3: { id: 'ananas', nom: 'Ananas', recharge: 2 },
      ultime: { id: 'smash', nom: 'Smash' }
    }
  },
  {
    id: 'pondeuse', nom: 'Pondeuse',
    couleur: '#f3ead2', couleur2: '#c9a25a', forme: 'dome', deco: 'crete', base: 'pattes',
    stats: { pv: 50, degats: 55, precision: 50, poids: 40 },
    description: 'Une poule de combat : œufs explosifs, foreuse qui traverse les murs, et un œuf géant du ciel.',
    pouvoirs: {
      p2: { id: 'ponte', nom: 'Ponte', recharge: 2 },
      p3: { id: 'foreuse', nom: 'Foreuse', recharge: 2 },
      ultime: { id: 'oeufGeant', nom: 'Œuf géant' }
    }
  },
  {
    id: 'petard', nom: 'Pétard',
    couleur: '#d62828', couleur2: '#7a1010', forme: 'hexa', deco: 'meche', base: 'roues',
    stats: { pv: 55, degats: 60, precision: 40, poids: 45 },
    description: 'Il aime le bruit : pétards en sautant, coup de pelle explosif, et un feu de joie autour de lui.',
    pouvoirs: {
      p2: { id: 'danse', nom: 'Danse des pétards', recharge: 2 },
      p3: { id: 'pelle', nom: 'Coup de pelle', recharge: 1 },
      ultime: { id: 'feuDeJoie', nom: 'Feu de joie' }
    }
  },
  {
    id: 'volt', nom: 'Volt',
    couleur: '#22d3ee', couleur2: '#0e7490', forme: 'capsule', deco: 'eclairs', base: 'roues',
    stats: { pv: 40, degats: 55, precision: 75, poids: 30 },
    description: 'Électrique : piles qui foudroient, arc qui traverse tout, et un orage sur chaque ennemi.',
    pouvoirs: {
      p2: { id: 'piles', nom: 'Piles', recharge: 2 },
      p3: { id: 'arc', nom: 'Arc électrique', recharge: 2 },
      ultime: { id: 'orage', nom: 'Orage' }
    }
  },
  {
    id: 'sherif', nom: 'Shérif',
    couleur: '#c68642', couleur2: '#6b3e1a', forme: 'trapeze', deco: 'chapeau', base: 'roues',
    stats: { pv: 45, degats: 45, precision: 90, poids: 40 },
    description: 'Le tireur patient : plus il attend, plus son barillet tire de balles. Et son lasso attrape.',
    pouvoirs: {
      p2: { id: 'barillet', nom: 'Barillet', recharge: 0 },
      p3: { id: 'lasso', nom: 'Lasso', recharge: 2 },
      ultime: { id: 'duel', nom: 'Duel à midi' }
    }
  },
  {
    id: 'furtif', nom: 'Furtif',
    couleur: '#3b3f58', couleur2: '#1c1e2b', forme: 'hexa', deco: 'ninja', base: 'pattes',
    stats: { pv: 35, degats: 55, precision: 70, poids: 15 },
    description: 'Il disparaît et réapparaît en lançant des étoiles. Sa boule puante vide la place.',
    pouvoirs: {
      p2: { id: 'disparition', nom: 'Disparition', recharge: 2 },
      p3: { id: 'puante', nom: 'Boule puante', recharge: 1 },
      ultime: { id: 'pluieEtoiles', nom: 'Pluie d\'étoiles' }
    }
  },
  {
    id: 'toupie', nom: 'Toupie',
    couleur: '#14b8a6', couleur2: '#0f5f57', forme: 'rond', deco: 'aileron', base: 'chenilles',
    stats: { pv: 45, degats: 50, precision: 60, poids: 30 },
    description: 'Elle tourbillonne : saut qui frappe tous ceux autour, 3 roquettes, et un typhon qui traverse la carte.',
    pouvoirs: {
      p2: { id: 'tourbillon', nom: 'Tourbillon', recharge: 2 },
      p3: { id: 'triple', nom: 'Triple fusée', recharge: 1 },
      ultime: { id: 'typhon', nom: 'Typhon' }
    }
  },
  {
    id: 'bulldozer', nom: 'Bulldozer',
    couleur: '#f6b400', couleur2: '#7c5a00', forme: 'carre', deco: 'gyrophare', base: 'chenilles',
    stats: { pv: 90, degats: 50, precision: 35, poids: 95 },
    description: 'Énorme et lourd : il fait trembler le sol, tire un laser, et écrase tout sur son passage.',
    pouvoirs: {
      p2: { id: 'atterrissage', nom: 'Atterrissage lourd', recharge: 2 },
      p3: { id: 'laser', nom: 'Laser', recharge: 2 },
      ultime: { id: 'rouleau', nom: 'Rouleau compresseur' }
    }
  },
  {
    id: 'klaxon', nom: 'Klaxon',
    couleur: '#7c3aed', couleur2: '#3b1a7a', forme: 'trapeze', deco: 'trompe', base: 'chenilles',
    stats: { pv: 70, degats: 55, precision: 45, poids: 75 },
    description: 'Le plus bruyant : son klaxon repousse tout le monde, et sa fusée-poing frappe très fort.',
    pouvoirs: {
      p2: { id: 'pouet', nom: 'Pouêêt', recharge: 1 },
      p3: { id: 'poing', nom: 'Fusée-poing', recharge: 2 },
      ultime: { id: 'fanfare', nom: 'Fanfare' }
    }
  },
  {
    id: 'moustik', nom: 'Moustik',
    couleur: '#9b2242', couleur2: '#4a0f20', forme: 'dome', deco: 'ailes', base: 'pattes',
    stats: { pv: 35, degats: 45, precision: 70, poids: 10 },
    description: 'Fragile mais increvable : il devient brume, et ses moustiques piquent pour le soigner.',
    pouvoirs: {
      p2: { id: 'brume', nom: 'Brume', recharge: 2 },
      p3: { id: 'nuee', nom: 'Nuée', recharge: 1 },
      ultime: { id: 'grandeNuee', nom: 'Grande nuée' }
    }
  },
  {
    id: 'souffleur', nom: 'Souffleur',
    couleur: '#86efac', couleur2: '#2f855a', forme: 'rond', deco: 'helice', base: 'roues',
    stats: { pv: 50, degats: 45, precision: 60, poids: 35 },
    description: 'Le maître du vent : il pousse les ennemis et les mines, et lance une tempête sur la carte.',
    pouvoirs: {
      p2: { id: 'rafale', nom: 'Rafale', recharge: 1 },
      p3: { id: 'artifice', nom: 'Feu d\'artifice', recharge: 2 },
      ultime: { id: 'tempete', nom: 'Tempête' }
    }
  },
  {
    id: 'soda', nom: 'Capitaine Soda',
    couleur: '#2c4fb8', couleur2: '#132a6b', forme: 'capsule', deco: 'mat', base: 'roues',
    stats: { pv: 65, degats: 50, precision: 50, poids: 60 },
    description: 'Il pétille : il fonce dans un nuage de bulles, boxe avec un gant à ressort et fait jaillir des geysers.',
    pouvoirs: {
      p2: { id: 'ruee', nom: 'Ruée pétillante', recharge: 2 },
      p3: { id: 'gant', nom: 'Gant à ressort', recharge: 1 },
      ultime: { id: 'geyser', nom: 'Geyser' }
    }
  },
  {
    id: 'aimant', nom: 'Aimant',
    couleur: '#9ca3af', couleur2: '#4b5563', forme: 'hexa', deco: 'aimant', base: 'chenilles',
    stats: { pv: 70, degats: 50, precision: 45, poids: 85 },
    description: 'Il attire tout le monde vers lui… puis il fait mal à ceux qui sont trop près.',
    pouvoirs: {
      p2: { id: 'attraction', nom: 'Attraction', recharge: 2 },
      p3: { id: 'ondes', nom: 'Mauvaises ondes', recharge: 1 },
      ultime: { id: 'superAimant', nom: 'Super-aimant' }
    }
  },
  {
    id: 'chewing', nom: 'Chewing',
    couleur: '#ff8fc8', couleur2: '#b83280', forme: 'rond', deco: 'bulle', base: 'pattes',
    stats: { pv: 55, degats: 50, precision: 55, poids: 50 },
    description: 'Collante : son chewing-gum bloque les sauts, sa bagarre reste sur place, et sa bulle emporte une cible.',
    pouvoirs: {
      p2: { id: 'gum', nom: 'Chewing-gum', recharge: 2 },
      p3: { id: 'bagarre', nom: 'Bagarre', recharge: 1 },
      ultime: { id: 'bulle', nom: 'Bulle géante' }
    }
  }
];

// Transforme les notes sur 100 en vraies valeurs pour le jeu (ne pas toucher)
G.ROBOTS.forEach((r) => {
  const s = r.stats, c = (v) => Math.max(0, Math.min(100, Number(v) || 0));
  r.pv = Math.round(50 + c(s.pv));                       // points de vie
  r.force = 0.5 + c(s.degats) / 100;                      // multiplicateur de dégâts
  r.precision = c(s.precision) / 20;                      // 0 à 5 (longueur de la visée)
  const p = c(s.poids);
  r.lest = {                                              // effet du poids
    jump: 1.05 + (50 - p) * 0.003,                        // force du saut (même les lourds montent sur les plateformes)
    knock: p < 50 ? 1 + (50 - p) * 0.015 : 1 - (p - 50) * 0.0127, // recul quand on est touché
    label: p < 35 ? 'Léger' : p < 65 ? 'Moyen' : 'Lourd'
  };
});
