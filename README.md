# Boum Arena (titre provisoire)

Jeu de combat de robots en 2D, au tour par tour **simultanÃ©** : tout le monde vise en mÃªme temps, puis toutes les actions partent d'un coup. Le dernier robot debout gagne.

Il se joue dans le navigateur, sur **PC** comme sur **tÃ©lÃ©phone**, en style **cartoon** : robots brillants avec un Ã©cran-visiÃ¨re, interface en plaques de mÃ©tal aux coins coupÃ©s, et 10 cartes en plateformes inspirÃ©es de vrais lieux.

## Lancer le jeu

- **En ligne** : une fois sur GitHub Pages (voir plus bas), il suffit d'ouvrir le lien.
- **Sur ce PC** : double-clique sur `index.html`, le jeu s'ouvre dans le navigateur.

## Jouer

- **Sur tÃ©lÃ©phone** : glisse ton doigt sur l'Ã©cran pour viser. Plus ton doigt est loin du robot, plus le tir est puissant. Appuie ensuite sur **TIRER**.
- **Sur PC** : clique-glisse avec la souris, ou utilise les flÃ¨ches (ou Z/Q/S/D). Maj permet un rÃ©glage fin, Espace tire, les touches 1 Ã  5 choisissent l'action (Saut, Missile, P2, P3, Ultime) et B active le bouclier.
- **Choisir son robot** : appuie sur Â« Changer Â» sous un joueur. Fais dÃ©filer les robots en glissant, avec les flÃ¨ches Ã  l'Ã©cran ou avec â† â†’, puis **Confirmer** (ou EntrÃ©e). Appuie sur un pouvoir en bas pour lire ce qu'il fait.
- **Effets forts ou doux** : dans le menu Pause, le bouton **Effets** rÃ¨gle les tremblements d'Ã©cran, les flashs et les arrÃªts sur image. En Â« doux Â», ils sont trÃ¨s rÃ©duits (c'est aussi le rÃ©glage par dÃ©faut si le tÃ©lÃ©phone demande moins d'animations). Le choix est gardÃ©.
- On peut jouer Ã  2, 3 ou 4, chaque joueur Ã©tant **humain** ou **ordi**. Ã€ 4, on peut choisir **Chacun pour soi** ou **2 contre 2** (joueurs 1 + 2 contre 3 + 4). Si plusieurs humains partagent le mÃªme appareil, un Ã©cran Â« passe le tÃ©lÃ©phone Â» cache la visÃ©e des autres.
- **Jouer en ligne avec des amis** : chacun ouvre le lien sur son appareil et appuie sur **Jouer en ligne**. L'un appuie sur **CrÃ©er un salon** et donne le code de 4 lettres aux autres, qui le tapent puis appuient sur **Rejoindre**. L'hÃ´te peut ajouter des ordis, choisir la carte, puis **Lancer la partie** (2 Ã  4 joueurs, chacun pour soi). Les messages passent par un relais public gratuit, donc ça marche aussi en 4G : il faut internet, pas de compte. Si quelqu'un part en pleine partie, l'ordi prend son tank.
- Un robot est Ã©liminÃ© s'il n'a plus de vie (il explose et blesse ses voisins), s'il tombe dans l'eau ou dans le vide, ou s'il sort de l'Ã©cran.
- Les explosions font basculer les robots. Un robot renversÃ© **ne se relÃ¨ve pas** : il reste sur le dos ou sur le cÃ´tÃ©, comme il est tombÃ© (il peut quand mÃªme sauter et tirer).

## Les cartes

Andalousia, Place Lehon, ChaussÃ©e de Gand, Assilah, Kumanove, Alep, Rue Fin, Heusden, Rue d'Asc et Brabant. On choisit la carte avant la partie (bouton **Carte**), ou **AlÃ©atoire** pour en tirer une au hasard.

Certains blocs se cassent sous les explosions, d'autres non : les blocs **indestructibles** ont un bord sombre et des boulons aux coins.

Sur **Place Lehon, ChaussÃ©e de Gand, Heusden et Rue d'Asc**, il n'y a pas de bord : un robot qui sort Ã  gauche revient Ã  droite (et pareil pour les missiles). On peut toujours tomber par le bas.

## Les pouvoirs

| Action | Quand |
|---|---|
| **Saut** (mouvement) | toujours, sauf si le robot est gelÃ© ou collÃ© |
| **P1 = missile de base** | toujours |
| **P2, P3** | un pouvoir spÃ©cial par robot, avec une recharge en manches (le gros chiffre et les petits points sur le bouton) |
| **Ultime** | quand la jauge dorÃ©e est Ã  100 % (le bouton se met Ã  briller) |

La jauge d'ultime (sous la barre de vie) se remplit : +6 % par manche, +0,6 % par point de dÃ©gÃ¢t fait Ã  un ennemi, +30 % par Ã©limination. Les rÃ©glages sont en haut de [`js/pouvoirs.js`](js/pouvoirs.js).

Les pouvoirs viennent de la fiche Word **Pouvoirs - Boum Arena.docx**. Â« Une fois toutes les 3 manches Â» = recharge 2 (2 manches d'attente).

| Robot | P2 | P3 | Ultime |
|---|---|---|---|
| **Kire** | **Bouclier** : bloque tous les dÃ©gÃ¢ts de la manche (1 fois / 3 manches) | **Calendrier** : boomerang qui traverse les murs, -10 Ã  l'aller et -10 au retour (1 fois / 2 manches) | **Octobre** : tout le monde change de place |
| **Je Sapel Adam** | **Pet toxique** : nuage derriÃ¨re lui, -3 toutes les 0,5 s pendant 3 s (1 fois / 2 manches) | **TÃ©lÃ©portation** : lÃ  oÃ¹ tombe la visÃ©e (1 fois / 3 manches) | **BÃ©lier** : il saute, et qui touche son tank prend -50 (cette manche et la suivante) |
| **Likaboum** | **Kaboum** : il explose 1 s aprÃ¨s, gros dÃ©gÃ¢ts autour, lui ne prend rien (1 fois / 3 manches) | **AntigravitÃ©** : il vole presque sans gravitÃ© pendant son saut (1 fois / 2 manches) | **Voleur** : il prend un P2 ou P3 d'un ennemi ; la victime ne peut plus l'utiliser pendant 3 manches |
| **Choix** | **Missile tÃ©lÃ©guidÃ©** : suit la cible choisie, explose au contact ou aprÃ¨s 2 s (1 fois / 3 manches) | **Inversion** : la cible a les commandes inversÃ©es Ã  la manche suivante (1 fois / 3 manches) | **Pluie tÃ©lÃ©guidÃ©e** : un missile tÃ©lÃ©guidÃ© plus fort sur chaque ennemi |
| **Ahlee** | **Valise** : -12 Ã  qui elle touche, puis les habits ralentissent les ennemis autour pendant 2 manches (1 fois / 2 manches) | **Seringue** : de prÃ¨s, -7 Ã  l'ennemi et +10 PV pour elle (1 fois / 3 manches) | **Colle** : les ennemis autour d'elle ne peuvent plus sauter pendant 3 manches |
| **Smicard** | **Cigarette** : traÃ®nÃ©e de fumÃ©e (-5 par seconde dedans, pendant 5 s), -15 si elle touche (1 fois / 3 manches) | **Coup de bouteille** : gros coup de prÃ¨s, -25 (1 fois / 2 manches) | **Balle rebondissante** : 4 s de rebonds trÃ¨s rapides, -15 Ã  chaque ennemi touchÃ©, il ne peut pas tomber |

Pour **Missile tÃ©lÃ©guidÃ©**, **Inversion** et **Voleur**, des boutons apparaissent au-dessus de la barre d'actions pour choisir la cible (ou le pouvoir Ã  voler). Un pouvoir volÃ© apparaÃ®t comme un 6e bouton rose chez Likaboum.
Les effets sont Ã©crits dans [`js/pouvoirs.js`](js/pouvoirs.js) (dÃ©gÃ¢ts, durÃ©es, rayons) ; les noms et les recharges sont dans [`js/robots.js`](js/robots.js).
Les textes des fiches de pouvoir (ce qui s'affiche quand on appuie sur un pouvoir au choix du robot) sont tout en bas de [`js/pouvoirs.js`](js/pouvoirs.js), dans `G.DESC_POUVOIRS`. Si tu changes un pouvoir, change aussi sa phrase lÃ .

### Les 16 nouveaux robots

Leurs deux attaques reprennent des idÃ©es de jeux d'artillerie (grenades qui rebondissent, rayons, foreuseâ€¦), avec des noms et des looks inventÃ©s pour Boum Arena. Leur ultime est nouveau.

| Robot | P2 | P3 | Ultime |
|---|---|---|---|
| **ikm.asd** | **Grappe** : grenade qui roule puis lÃ¢che 3 petites roquettes (1 fois / 3 manches) | **Rebondeuse** : roquette qui rebondit partout, -30 (1 fois / 3 manches) | **Barrage** : 7 obus tombent en ligne sur la cible |
| **Ressort** | **Boing** : il devient une balle qui rebondit 3 s, -20 par ennemi touchÃ© (1 fois / 2 manches) | **Bouquet** : roquette qui se sÃ©pare en 5 en haut de sa course (1 fois / 3 manches) | **Super-ressort** : 4,5 s de rebonds, chaque rebond explose |
| **Raquette** | **Revers** : renvoie les tirs de la manche vers leur lanceur (1 fois / 2 manches) | **Ananas** : grenade lourde, -45 (1 fois / 3 manches) | **Smash** : balle gÃ©ante qui explose Ã  chaque rebond |
| **Pondeuse** | **Ponte** : elle saute et pond 3 Å“ufs qui explosent (1 fois / 3 manches) | **Foreuse** : perce tout droit Ã  travers les murs, -35 (1 fois / 3 manches) | **Å’uf gÃ©ant** : un Å“uf Ã©norme tombe sur la cible, -60 |
| **PÃ©tard** | **Danse des pÃ©tards** : il saute, 4 pÃ©tards explosent quand il retombe (1 fois / 3 manches) | **Coup de pelle** : coup explosif de prÃ¨s, -30 (1 fois / 2 manches) | **Feu de joie** : 8 pÃ©tards autour de lui pendant 3 s |
| **Volt** | **Piles** : 3 piles en Ã©ventail, un Ã©clair tombe sur chacune (1 fois / 3 manches) | **Arc Ã©lectrique** : rayon Ã  travers tout, -25 (1 fois / 3 manches) | **Orage** : 2 Ã©clairs sur chaque ennemi, oÃ¹ qu'il soit |
| **ShÃ©rif** | **Barillet** : 1 balle par manche attendue, jusqu'Ã  6 (chaque manche) | **Lasso** : attrape l'ennemi proche, le tire et le colle (1 fois / 3 manches) | **Duel Ã  midi** : 6 balles qui suivent les ennemis |
| **Furtif** | **Disparition** : se tÃ©lÃ©porte et lance 8 Ã©toiles (1 fois / 3 manches) | **Boule puante** : nuage qui fait mal pendant 4 s (1 fois / 2 manches) | **Pluie d'Ã©toiles** : 3 vagues de 16 Ã©toiles |
| **Toupie** | **Tourbillon** : il saute et frappe chaque ennemi proche en retombant (1 fois / 3 manches) | **Triple fusÃ©e** : 3 roquettes en Ã©ventail (1 fois / 2 manches) | **Typhon** : une tornade traverse la carte et soulÃ¨ve les ennemis |
| **Bulldozer** | **Atterrissage lourd** : -30 au sol autour de lui en retombant (1 fois / 3 manches) | **Laser** : rayon Ã  travers tout, -40 (1 fois / 3 manches) | **Rouleau compresseur** : il fonce et Ã©crase, -40 |
| **Klaxon** | **PouÃªÃªt** : onde qui repousse les ennemis proches, -20 (1 fois / 2 manches) | **FusÃ©e-poing** : grosse explosion, -50 (1 fois / 3 manches) | **Fanfare** : 3 ondes de plus en plus grandes |
| **Moustik** | **Brume** : les tirs le traversent pendant la manche (1 fois / 3 manches) | **NuÃ©e** : 3 moustiques suivent la cible et le soignent (1 fois / 2 manches) | **Grande nuÃ©e** : 4 moustiques sur chaque ennemi |
| **Souffleur** | **Rafale** : coup de vent qui pousse ennemis, mines et grenades (1 fois / 2 manches) | **Feu d'artifice** : explosion qui repousse trÃ¨s fort, -25 (1 fois / 3 manches) | **TempÃªte** : le vent emporte robots et missiles jusqu'Ã  la fin de la manche |
| **Capitaine Soda** | **RuÃ©e pÃ©tillante** : il fonce droit devant, -30 (1 fois / 3 manches) | **Gant Ã  ressort** : gant de boxe qui explose, -30 (1 fois / 2 manches) | **Geyser** : un geyser envoie chaque ennemi en l'air |
| **Aimant** | **Attraction** : attire tous les ennemis vers lui (1 fois / 3 manches) | **Mauvaises ondes** : aura qui fait mal autour de lui (1 fois / 2 manches) | **Super-aimant** : il attire tout le monde, puis explose, -45 |
| **Chewing** | **Chewing-gum** : -35, et les ennemis autour sont collÃ©s (1 fois / 3 manches) | **Bagarre** : nuage de bagarre pendant 4 s (1 fois / 2 manches) | **Bulle gÃ©ante** : la cible s'envole dans une bulle et retombe de haut |

Leurs effets sont dans [`js/pouvoirs2.js`](js/pouvoirs2.js), avec leurs textes tout en bas (`G.DESC_POUVOIRS`).

## Les bonus

Toutes les 3 ou 4 manches, Ã  la fin de la manche, un **cadeau mystÃ¨re** descend du ciel accrochÃ© Ã  un ballon. Il reste en l'air : il faut sauter dessus pour le prendre. On dÃ©couvre ce qu'il y a dedans en le prenant :

- **Soin** : +10 Ã  +100 PV (les gros soins sont rares)
- **DÃ©gÃ¢ts +50 %** pendant 2 ou 3 manches
- **Poison** : pendant 2 manches, les ennemis que tu touches perdent 5 PV par manche jusqu'Ã  la fin de la partie
- **Gel** : le prochain ennemi touchÃ© ne peut plus sauter pendant 2 manches (1 seule victime, puis l'objet est perdu)
- **Bouclier** : gardÃ© 2 manches max ; tu l'actives quand tu veux (bouton bouclier), il bloque tous les dÃ©gÃ¢ts de la manche
- **Lourd** (malus !) : sauts et missiles beaucoup moins loin pendant 2 manches
- **Ultime chargÃ©** : la jauge passe Ã  100 %
- **RÃ©animation** (trÃ¨s rare, 2 contre 2 seulement) : ramÃ¨ne ton coÃ©quipier Ã©liminÃ©

Les bonus et malus en cours s'affichent en petites icÃ´nes au-dessus du robot. Tout est dans [`js/bonus.js`](js/bonus.js) (les chances de chaque bonus sont en haut du fichier).

## Les Ã©vÃ©nements

Les bombes, les Ã©vÃ©nements et les bonus arrivent **Ã  la fin de la manche** : quand tout le monde a fini d'attaquer, une grande alerte s'affiche, puis Ã§a se passe. Pendant la manche, un petit rappel en haut de l'Ã©cran montre ce qui va arriver (ðŸ’£ âš  ðŸŽ ðŸ¥ª).

- **Tous les 2 ou 3 rounds**, sur toutes les cartes : Â« Attention les jeunesâ€¦ grenaaaade ! Â». 3 ou 4 bombes tombent du ciel, l'une aprÃ¨s l'autre :
  - les **grenades** (noires, avec une mÃ¨che) roulent et explosent 3 secondes aprÃ¨s avoir touchÃ© le sol ;
  - les **mines** (grises, Ã  picots, lumiÃ¨re rouge) sont lourdes, roulent peu, et n'explosent que si un robot les touche. Elles restent sur la carte. Un tir Ã  cÃ´tÃ© peut les envoyer valser.
- **Tous les 5 rounds**, un Ã©vÃ©nement propre Ã  chaque carte (l'alerte ne dit pas lequel) :
  - **Brabant** : un tram traverse la rue. Ceux qui sont sur la route (ou le trottoir) se font percuter : il faut Ãªtre en hauteur. La rue va d'un bord Ã  l'autre : ce qui sort d'un cÃ´tÃ© (robot ou missile) revient de l'autre.
  - **Alep** : un Ã©norme missile tombe au hasard (une cible rouge montre oÃ¹, juste avant).
  - **Rue Fin** : une voiture arrive, pousse ce qu'elle trouve et se gare au milieu jusqu'Ã  la fin de la partie (indestructible).
  - **Place Lehon** : un ballon de basket rebondit partout et bouscule les robots.
  - **Kumanove** : un mouton fonce sur un joueur au hasard et le pousse vers le bord.
  - **Assilah** : un gars saute du ciel pour plonger dans la mer et blesse ceux sur qui il tombe.
  - **Andalousia** : un serveur apparaÃ®t, pose une grande bouteille, et repart. La bouteille reste et peut Ãªtre poussÃ©e ou renversÃ©e.
  - **ChaussÃ©e de Gand** : livraison ! Des cartons tombent et deviennent de nouveaux abris (cassables).
  - **Heusden** : un coup de vent pousse les robots, puis continue de dÃ©vier les missiles pendant toute la manche suivante.
  - **Rue d'Asc** : la grue lÃ¢che un conteneur qui Ã©crase ce qu'il y a dessous, puis reste comme plateforme.
- **Place Lehon** : tous les 2 Ã  4 rounds, des sandwichs tombent. Un robot qui en touche un rÃ©cupÃ¨re 25 PV.

Tout Ã§a est dans [`js/events.js`](js/events.js). En haut du fichier, on peut changer le nombre de rounds entre deux Ã©vÃ©nements, les PV d'un sandwich, et les cartes oÃ¹ tombent des sandwichs.

Les cartes sont toutes dans [`js/maps.js`](js/maps.js). Chaque carte est une liste de blocs (`B('matiere', x, y, largeur, hauteur)`) posÃ©s sur un Ã©cran de 1600 Ã— 900, plus un dÃ©cor de fond. Les matiÃ¨res sont dans [`js/terrain.js`](js/terrain.js) (`G.MAT`) : `dur: true` veut dire indestructible.

## Les robots

Il y en a 22, tous dans [`js/robots.js`](js/robots.js) (leur dessin de tank, sans visage, est dans [`js/tanks.js`](js/tanks.js)) : Kire, Je Sapel Adam, Likaboum, Choix, Ahlee et Smicard, puis les 16 nouveaux (ikm.asd, Ressort, Raquette, Pondeuse, PÃ©tard, Volt, ShÃ©rif, Furtif, Toupie, Bulldozer, Klaxon, Moustik, Souffleur, Capitaine Soda, Aimant et Chewing).
Au choix du robot, le compteur (par exemple **15 / 22**) montre oÃ¹ tu en es dans la liste.
Pour en ajouter un, copie un bloc et change le nom, les couleurs, la forme et les stats.
Leurs pouvoirs P2, P3 et Ultime se choisissent dans `pouvoirs: { ... }` (voir Â« Les pouvoirs Â» plus haut).

**Les stats** sont 4 notes sur 100 (`stats: { pv, degats, precision, poids }`), les mÃªmes que dans la fiche Word **Stats - Boum Arena.docx** :

| Note | 0 | 50 | 100 |
|---|---|---|---|
| Vie | 50 PV | 100 PV | 150 PV |
| DÃ©gÃ¢ts | moitiÃ© des dÃ©gÃ¢ts | normal | 1,5 fois plus (missile et pouvoirs) |
| PrÃ©cision | visÃ©e trÃ¨s courte | moyenne | visÃ©e la plus longue |
| Poids | plume : saute trÃ¨s haut, vole loin | moyen | enclume : presque impossible Ã  pousser |

**Mettre une photo de visage sur un robot** : place la photo dans `img/visages/`, puis ajoute au robot, dans `js/robots.js`, une ligne comme `visage: 'img/visages/kire.jpg',`.
La photo s'affiche dans l'Ã©cran (la visiÃ¨re) du robot, avec un petit effet d'Ã©cran. Le mieux, c'est un visage bien centrÃ© sur un fond simple.
Si le jeu est publiÃ©, ces photos seront visibles par tout le monde : demande d'abord leur accord Ã  tes amis.

## Les fichiers

| Fichier | RÃ´le |
|---|---|
| `index.html` | la page du jeu |
| `css/style.css` | l'apparence des menus, des boutons et du choix des robots. Les couleurs sont en haut du fichier. Les polices (Bungee et Chakra Petch) viennent de Google Fonts ; sans internet, le jeu prend une police normale |
| `js/robots.js` | **la liste des robots** |
| `js/maps.js` | **les 10 cartes** (blocs et dÃ©cors) |
| `js/terrain.js` | les matiÃ¨res des blocs, la destruction et les cratÃ¨res |
| `js/pouvoirs.js` | **les pouvoirs** (P2, P3, ultime) des 6 premiers robots et la charge de l'ultime |
| `js/pouvoirs2.js` | **les pouvoirs des 16 nouveaux robots** et leurs dessins (Å“ufs, piles, tornade, moustiquesâ€¦) |
| `js/events.js` | **les bombes et les Ã©vÃ©nements des cartes** (tram, mouton, voitureâ€¦) |
| `js/bonus.js` | **les bonus du ciel** et les effets (poison, gel, bouclierâ€¦) |
| `Pouvoirs - Boum Arena.docx` | la fiche Word des pouvoirs de chaque robot (remplie) |
| `Stats - Boum Arena.docx` | la fiche Word des stats (vie, dÃ©gÃ¢ts, prÃ©cision, poids) sur 100 |
| `js/world.js` | physique (sauts, rebonds, retournements), missiles, explosions, dÃ©roulement d'un tour |
| `js/render.js` | dessin du dÃ©cor, des robots (avec leurs accessoires : chapeau, ailes, hÃ©lice, gyrophareâ€¦), des visages et des explosions |
| `js/sprites.js` | charge les images du dossier `img/kenney/` et leur ajoute le contour du jeu |
| `img/kenney/` | images du pack Â« Tanks Â» de Kenney (missile, Ã©toile d'explosion, nuages de fumÃ©e), licence CC0 : libres d'utilisation, mÃªme en ligne |
| `img/visages/` | les photos de visages |
| `sons/` | les bruitages (mp3). Pour changer un son, remplace le fichier par un autre du mÃªme nom |
| `js/audio.js` | joue les bruitages |
| `js/ai.js` | l'ordinateur |
| `js/main.js` | menus, tours de jeu, contrÃ´les |

## Mettre le jeu en ligne avec GitHub Pages

1. CrÃ©e un dÃ©pÃ´t sur GitHub et envoies-y tous ces fichiers.
2. Dans le dÃ©pÃ´t, va dans **Settings â†’ Pages**, choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
3. Au bout d'une minute, le jeu est accessible Ã  l'adresse `https://<ton-pseudo>.github.io/<nom-du-depot>/`.
4. Sur tÃ©lÃ©phone, ouvre ce lien et choisis Â« Ajouter Ã  l'Ã©cran d'accueil Â» : le jeu s'ouvre alors comme une appli.

## CrÃ©dits

- Images du missile, de l'Ã©toile d'explosion et de la fumÃ©e : pack Â« Tanks Â» de Kenney (www.kenney.nl), licence CC0.

## Prochaines Ã©tapes

- [x] Le systÃ¨me de pouvoirs (saut, missile, P2, P3, ultime) et les bonus du ciel
- [x] Les vrais P2, P3 et ultimes de chaque robot (d'aprÃ¨s la fiche Word)
- [ ] Les stats de chaque robot (d'aprÃ¨s la fiche Word des stats)
- [ ] Le jeu en ligne entre amis, avec un code de salon
- [ ] D'autres cartes
