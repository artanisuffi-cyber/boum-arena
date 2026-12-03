# Boum Arena (titre provisoire)

Jeu de combat de robots en 2D, au tour par tour **simultané** : tout le monde vise en même temps, puis toutes les actions partent d'un coup. Le dernier robot debout gagne.

Il se joue dans le navigateur, sur **PC** comme sur **téléphone**, en style **cartoon** : robots brillants avec un écran-visière, interface en plaques de métal aux coins coupés, et 10 cartes en plateformes inspirées de vrais lieux.

## Lancer le jeu

- **En ligne** : une fois sur GitHub Pages (voir plus bas), il suffit d'ouvrir le lien.
- **Sur ce PC** : double-clique sur `index.html`, le jeu s'ouvre dans le navigateur.

## Jouer

- **Sur téléphone** : glisse ton doigt sur l'écran pour viser. Plus ton doigt est loin du robot, plus le tir est puissant. Appuie ensuite sur **TIRER**.
- **Sur PC** : clique-glisse avec la souris, ou utilise les flèches (ou Z/Q/S/D). Maj permet un réglage fin, Espace tire, les touches 1 à 5 choisissent l'action (Saut, Missile, P2, P3, Ultime) et B active le bouclier.
- **Choisir son robot** : appuie sur « Changer » sous un joueur. Fais défiler les robots en glissant, avec les flèches à l'écran ou avec ← →, puis **Confirmer** (ou Entrée). Appuie sur un pouvoir en bas pour lire ce qu'il fait.
- **Effets forts ou doux** : dans le menu Pause, le bouton **Effets** règle les tremblements d'écran, les flashs et les arrêts sur image. En « doux », ils sont très réduits (c'est aussi le réglage par défaut si le téléphone demande moins d'animations). Le choix est gardé.
- On peut jouer à 2, 3 ou 4, chaque joueur étant **humain** ou **ordi**. À 4, on peut choisir **Chacun pour soi** ou **2 contre 2** (joueurs 1 + 2 contre 3 + 4). Si plusieurs humains partagent le même appareil, un écran « passe le téléphone » cache la visée des autres.
- **Jouer en ligne avec des amis** : chacun ouvre le lien sur son appareil et appuie sur **Jouer en ligne**. L'un appuie sur **Créer un salon** et donne le code de 4 lettres aux autres, qui le tapent puis appuient sur **Rejoindre**. L'hôte peut ajouter des ordis, choisir la carte, puis **Lancer la partie** (2 à 4 joueurs, chacun pour soi). Les appareils se parlent directement (PeerJS) : il faut internet, pas de compte. Si quelqu'un part en pleine partie, l'ordi prend son tank.
- Un robot est éliminé s'il n'a plus de vie (il explose et blesse ses voisins), s'il tombe dans l'eau ou dans le vide, ou s'il sort de l'écran.
- Les explosions font basculer les robots. Un robot renversé **ne se relève pas** : il reste sur le dos ou sur le côté, comme il est tombé (il peut quand même sauter et tirer).

## Les cartes

Andalousia, Place Lehon, Chaussée de Gand, Assilah, Kumanove, Alep, Rue Fin, Heusden, Rue d'Asc et Brabant. On choisit la carte avant la partie (bouton **Carte**), ou **Aléatoire** pour en tirer une au hasard.

Certains blocs se cassent sous les explosions, d'autres non : les blocs **indestructibles** ont un bord sombre et des boulons aux coins.

Sur **Place Lehon, Chaussée de Gand, Heusden et Rue d'Asc**, il n'y a pas de bord : un robot qui sort à gauche revient à droite (et pareil pour les missiles). On peut toujours tomber par le bas.

## Les pouvoirs

| Action | Quand |
|---|---|
| **Saut** (mouvement) | toujours, sauf si le robot est gelé ou collé |
| **P1 = missile de base** | toujours |
| **P2, P3** | un pouvoir spécial par robot, avec une recharge en manches (le gros chiffre et les petits points sur le bouton) |
| **Ultime** | quand la jauge dorée est à 100 % (le bouton se met à briller) |

La jauge d'ultime (sous la barre de vie) se remplit : +6 % par manche, +0,6 % par point de dégât fait à un ennemi, +30 % par élimination. Les réglages sont en haut de [`js/pouvoirs.js`](js/pouvoirs.js).

Les pouvoirs viennent de la fiche Word **Pouvoirs - Boum Arena.docx**. « Une fois toutes les 3 manches » = recharge 2 (2 manches d'attente).

| Robot | P2 | P3 | Ultime |
|---|---|---|---|
| **Kire** | **Bouclier** : bloque tous les dégâts de la manche (1 fois / 3 manches) | **Calendrier** : boomerang qui traverse les murs, -10 à l'aller et -10 au retour (1 fois / 2 manches) | **Octobre** : tout le monde change de place |
| **Je Sapel Adam** | **Pet toxique** : nuage derrière lui, -3 toutes les 0,5 s pendant 3 s (1 fois / 2 manches) | **Téléportation** : là où tombe la visée (1 fois / 3 manches) | **Bélier** : il saute, et qui touche son tank prend -50 (cette manche et la suivante) |
| **Likaboum** | **Kaboum** : il explose 1 s après, gros dégâts autour, lui ne prend rien (1 fois / 3 manches) | **Antigravité** : il vole presque sans gravité pendant son saut (1 fois / 2 manches) | **Voleur** : il prend un P2 ou P3 d'un ennemi ; la victime ne peut plus l'utiliser pendant 3 manches |
| **Choix** | **Missile téléguidé** : suit la cible choisie, explose au contact ou après 2 s (1 fois / 3 manches) | **Inversion** : la cible a les commandes inversées à la manche suivante (1 fois / 3 manches) | **Pluie téléguidée** : un missile téléguidé plus fort sur chaque ennemi |
| **Ahlee** | **Valise** : -12 à qui elle touche, puis les habits ralentissent les ennemis autour pendant 2 manches (1 fois / 2 manches) | **Seringue** : de près, -7 à l'ennemi et +10 PV pour elle (1 fois / 3 manches) | **Colle** : les ennemis autour d'elle ne peuvent plus sauter pendant 3 manches |
| **Smicard** | **Cigarette** : traînée de fumée (-5 par seconde dedans, pendant 5 s), -15 si elle touche (1 fois / 3 manches) | **Coup de bouteille** : gros coup de près, -25 (1 fois / 2 manches) | **Balle rebondissante** : 4 s de rebonds très rapides, -15 à chaque ennemi touché, il ne peut pas tomber |

Pour **Missile téléguidé**, **Inversion** et **Voleur**, des boutons apparaissent au-dessus de la barre d'actions pour choisir la cible (ou le pouvoir à voler). Un pouvoir volé apparaît comme un 6e bouton rose chez Likaboum.
Les effets sont écrits dans [`js/pouvoirs.js`](js/pouvoirs.js) (dégâts, durées, rayons) ; les noms et les recharges sont dans [`js/robots.js`](js/robots.js).
Les textes des fiches de pouvoir (ce qui s'affiche quand on appuie sur un pouvoir au choix du robot) sont tout en bas de [`js/pouvoirs.js`](js/pouvoirs.js), dans `G.DESC_POUVOIRS`. Si tu changes un pouvoir, change aussi sa phrase là.

### Les 16 nouveaux robots

Leurs deux attaques reprennent des idées de jeux d'artillerie (grenades qui rebondissent, rayons, foreuse…), avec des noms et des looks inventés pour Boum Arena. Leur ultime est nouveau.

| Robot | P2 | P3 | Ultime |
|---|---|---|---|
| **ikm.asd** | **Grappe** : grenade qui roule puis lâche 3 petites roquettes (1 fois / 3 manches) | **Rebondeuse** : roquette qui rebondit partout, -30 (1 fois / 3 manches) | **Barrage** : 7 obus tombent en ligne sur la cible |
| **Ressort** | **Boing** : il devient une balle qui rebondit 3 s, -20 par ennemi touché (1 fois / 2 manches) | **Bouquet** : roquette qui se sépare en 5 en haut de sa course (1 fois / 3 manches) | **Super-ressort** : 4,5 s de rebonds, chaque rebond explose |
| **Raquette** | **Revers** : renvoie les tirs de la manche vers leur lanceur (1 fois / 2 manches) | **Ananas** : grenade lourde, -45 (1 fois / 3 manches) | **Smash** : balle géante qui explose à chaque rebond |
| **Pondeuse** | **Ponte** : elle saute et pond 3 œufs qui explosent (1 fois / 3 manches) | **Foreuse** : perce tout droit à travers les murs, -35 (1 fois / 3 manches) | **Œuf géant** : un œuf énorme tombe sur la cible, -60 |
| **Pétard** | **Danse des pétards** : il saute, 4 pétards explosent quand il retombe (1 fois / 3 manches) | **Coup de pelle** : coup explosif de près, -30 (1 fois / 2 manches) | **Feu de joie** : 8 pétards autour de lui pendant 3 s |
| **Volt** | **Piles** : 3 piles en éventail, un éclair tombe sur chacune (1 fois / 3 manches) | **Arc électrique** : rayon à travers tout, -25 (1 fois / 3 manches) | **Orage** : 2 éclairs sur chaque ennemi, où qu'il soit |
| **Shérif** | **Barillet** : 1 balle par manche attendue, jusqu'à 6 (chaque manche) | **Lasso** : attrape l'ennemi proche, le tire et le colle (1 fois / 3 manches) | **Duel à midi** : 6 balles qui suivent les ennemis |
| **Furtif** | **Disparition** : se téléporte et lance 8 étoiles (1 fois / 3 manches) | **Boule puante** : nuage qui fait mal pendant 4 s (1 fois / 2 manches) | **Pluie d'étoiles** : 3 vagues de 16 étoiles |
| **Toupie** | **Tourbillon** : il saute et frappe chaque ennemi proche en retombant (1 fois / 3 manches) | **Triple fusée** : 3 roquettes en éventail (1 fois / 2 manches) | **Typhon** : une tornade traverse la carte et soulève les ennemis |
| **Bulldozer** | **Atterrissage lourd** : -30 au sol autour de lui en retombant (1 fois / 3 manches) | **Laser** : rayon à travers tout, -40 (1 fois / 3 manches) | **Rouleau compresseur** : il fonce et écrase, -40 |
| **Klaxon** | **Pouêêt** : onde qui repousse les ennemis proches, -20 (1 fois / 2 manches) | **Fusée-poing** : grosse explosion, -50 (1 fois / 3 manches) | **Fanfare** : 3 ondes de plus en plus grandes |
| **Moustik** | **Brume** : les tirs le traversent pendant la manche (1 fois / 3 manches) | **Nuée** : 3 moustiques suivent la cible et le soignent (1 fois / 2 manches) | **Grande nuée** : 4 moustiques sur chaque ennemi |
| **Souffleur** | **Rafale** : coup de vent qui pousse ennemis, mines et grenades (1 fois / 2 manches) | **Feu d'artifice** : explosion qui repousse très fort, -25 (1 fois / 3 manches) | **Tempête** : le vent emporte robots et missiles jusqu'à la fin de la manche |
| **Capitaine Soda** | **Ruée pétillante** : il fonce droit devant, -30 (1 fois / 3 manches) | **Gant à ressort** : gant de boxe qui explose, -30 (1 fois / 2 manches) | **Geyser** : un geyser envoie chaque ennemi en l'air |
| **Aimant** | **Attraction** : attire tous les ennemis vers lui (1 fois / 3 manches) | **Mauvaises ondes** : aura qui fait mal autour de lui (1 fois / 2 manches) | **Super-aimant** : il attire tout le monde, puis explose, -45 |
| **Chewing** | **Chewing-gum** : -35, et les ennemis autour sont collés (1 fois / 3 manches) | **Bagarre** : nuage de bagarre pendant 4 s (1 fois / 2 manches) | **Bulle géante** : la cible s'envole dans une bulle et retombe de haut |

Leurs effets sont dans [`js/pouvoirs2.js`](js/pouvoirs2.js), avec leurs textes tout en bas (`G.DESC_POUVOIRS`).

## Les bonus

Toutes les 3 ou 4 manches, à la fin de la manche, un **cadeau mystère** descend du ciel accroché à un ballon. Il reste en l'air : il faut sauter dessus pour le prendre. On découvre ce qu'il y a dedans en le prenant :

- **Soin** : +10 à +100 PV (les gros soins sont rares)
- **Dégâts +50 %** pendant 2 ou 3 manches
- **Poison** : pendant 2 manches, les ennemis que tu touches perdent 5 PV par manche jusqu'à la fin de la partie
- **Gel** : le prochain ennemi touché ne peut plus sauter pendant 2 manches (1 seule victime, puis l'objet est perdu)
- **Bouclier** : gardé 2 manches max ; tu l'actives quand tu veux (bouton bouclier), il bloque tous les dégâts de la manche
- **Lourd** (malus !) : sauts et missiles beaucoup moins loin pendant 2 manches
- **Ultime chargé** : la jauge passe à 100 %
- **Réanimation** (très rare, 2 contre 2 seulement) : ramène ton coéquipier éliminé

Les bonus et malus en cours s'affichent en petites icônes au-dessus du robot. Tout est dans [`js/bonus.js`](js/bonus.js) (les chances de chaque bonus sont en haut du fichier).

## Les événements

Les bombes, les événements et les bonus arrivent **à la fin de la manche** : quand tout le monde a fini d'attaquer, une grande alerte s'affiche, puis ça se passe. Pendant la manche, un petit rappel en haut de l'écran montre ce qui va arriver (💣 ⚠ 🎁 🥪).

- **Tous les 2 ou 3 rounds**, sur toutes les cartes : « Attention les jeunes… grenaaaade ! ». 3 ou 4 bombes tombent du ciel, l'une après l'autre :
  - les **grenades** (noires, avec une mèche) roulent et explosent 3 secondes après avoir touché le sol ;
  - les **mines** (grises, à picots, lumière rouge) sont lourdes, roulent peu, et n'explosent que si un robot les touche. Elles restent sur la carte. Un tir à côté peut les envoyer valser.
- **Tous les 5 rounds**, un événement propre à chaque carte (l'alerte ne dit pas lequel) :
  - **Brabant** : un tram traverse la rue. Ceux qui sont sur la route (ou le trottoir) se font percuter : il faut être en hauteur. La rue va d'un bord à l'autre : ce qui sort d'un côté (robot ou missile) revient de l'autre.
  - **Alep** : un énorme missile tombe au hasard (une cible rouge montre où, juste avant).
  - **Rue Fin** : une voiture arrive, pousse ce qu'elle trouve et se gare au milieu jusqu'à la fin de la partie (indestructible).
  - **Place Lehon** : un ballon de basket rebondit partout et bouscule les robots.
  - **Kumanove** : un mouton fonce sur un joueur au hasard et le pousse vers le bord.
  - **Assilah** : un gars saute du ciel pour plonger dans la mer et blesse ceux sur qui il tombe.
  - **Andalousia** : un serveur apparaît, pose une grande bouteille, et repart. La bouteille reste et peut être poussée ou renversée.
  - **Chaussée de Gand** : livraison ! Des cartons tombent et deviennent de nouveaux abris (cassables).
  - **Heusden** : un coup de vent pousse les robots, puis continue de dévier les missiles pendant toute la manche suivante.
  - **Rue d'Asc** : la grue lâche un conteneur qui écrase ce qu'il y a dessous, puis reste comme plateforme.
- **Place Lehon** : tous les 2 à 4 rounds, des sandwichs tombent. Un robot qui en touche un récupère 25 PV.

Tout ça est dans [`js/events.js`](js/events.js). En haut du fichier, on peut changer le nombre de rounds entre deux événements, les PV d'un sandwich, et les cartes où tombent des sandwichs.

Les cartes sont toutes dans [`js/maps.js`](js/maps.js). Chaque carte est une liste de blocs (`B('matiere', x, y, largeur, hauteur)`) posés sur un écran de 1600 × 900, plus un décor de fond. Les matières sont dans [`js/terrain.js`](js/terrain.js) (`G.MAT`) : `dur: true` veut dire indestructible.

## Les robots

Il y en a 22, tous dans [`js/robots.js`](js/robots.js) (leur dessin de tank, sans visage, est dans [`js/tanks.js`](js/tanks.js)) : Kire, Je Sapel Adam, Likaboum, Choix, Ahlee et Smicard, puis les 16 nouveaux (ikm.asd, Ressort, Raquette, Pondeuse, Pétard, Volt, Shérif, Furtif, Toupie, Bulldozer, Klaxon, Moustik, Souffleur, Capitaine Soda, Aimant et Chewing).
Au choix du robot, le compteur (par exemple **15 / 22**) montre où tu en es dans la liste.
Pour en ajouter un, copie un bloc et change le nom, les couleurs, la forme et les stats.
Leurs pouvoirs P2, P3 et Ultime se choisissent dans `pouvoirs: { ... }` (voir « Les pouvoirs » plus haut).

**Les stats** sont 4 notes sur 100 (`stats: { pv, degats, precision, poids }`), les mêmes que dans la fiche Word **Stats - Boum Arena.docx** :

| Note | 0 | 50 | 100 |
|---|---|---|---|
| Vie | 50 PV | 100 PV | 150 PV |
| Dégâts | moitié des dégâts | normal | 1,5 fois plus (missile et pouvoirs) |
| Précision | visée très courte | moyenne | visée la plus longue |
| Poids | plume : saute très haut, vole loin | moyen | enclume : presque impossible à pousser |

**Mettre une photo de visage sur un robot** : place la photo dans `img/visages/`, puis ajoute au robot, dans `js/robots.js`, une ligne comme `visage: 'img/visages/kire.jpg',`.
La photo s'affiche dans l'écran (la visière) du robot, avec un petit effet d'écran. Le mieux, c'est un visage bien centré sur un fond simple.
Si le jeu est publié, ces photos seront visibles par tout le monde : demande d'abord leur accord à tes amis.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | la page du jeu |
| `css/style.css` | l'apparence des menus, des boutons et du choix des robots. Les couleurs sont en haut du fichier. Les polices (Bungee et Chakra Petch) viennent de Google Fonts ; sans internet, le jeu prend une police normale |
| `js/robots.js` | **la liste des robots** |
| `js/maps.js` | **les 10 cartes** (blocs et décors) |
| `js/terrain.js` | les matières des blocs, la destruction et les cratères |
| `js/pouvoirs.js` | **les pouvoirs** (P2, P3, ultime) des 6 premiers robots et la charge de l'ultime |
| `js/pouvoirs2.js` | **les pouvoirs des 16 nouveaux robots** et leurs dessins (œufs, piles, tornade, moustiques…) |
| `js/events.js` | **les bombes et les événements des cartes** (tram, mouton, voiture…) |
| `js/bonus.js` | **les bonus du ciel** et les effets (poison, gel, bouclier…) |
| `Pouvoirs - Boum Arena.docx` | la fiche Word des pouvoirs de chaque robot (remplie) |
| `Stats - Boum Arena.docx` | la fiche Word des stats (vie, dégâts, précision, poids) sur 100 |
| `js/world.js` | physique (sauts, rebonds, retournements), missiles, explosions, déroulement d'un tour |
| `js/render.js` | dessin du décor, des robots (avec leurs accessoires : chapeau, ailes, hélice, gyrophare…), des visages et des explosions |
| `js/sprites.js` | charge les images du dossier `img/kenney/` et leur ajoute le contour du jeu |
| `img/kenney/` | images du pack « Tanks » de Kenney (missile, étoile d'explosion, nuages de fumée), licence CC0 : libres d'utilisation, même en ligne |
| `img/visages/` | les photos de visages |
| `sons/` | les bruitages (mp3). Pour changer un son, remplace le fichier par un autre du même nom |
| `js/audio.js` | joue les bruitages |
| `js/ai.js` | l'ordinateur |
| `js/main.js` | menus, tours de jeu, contrôles |

## Mettre le jeu en ligne avec GitHub Pages

1. Crée un dépôt sur GitHub et envoies-y tous ces fichiers.
2. Dans le dépôt, va dans **Settings → Pages**, choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
3. Au bout d'une minute, le jeu est accessible à l'adresse `https://<ton-pseudo>.github.io/<nom-du-depot>/`.
4. Sur téléphone, ouvre ce lien et choisis « Ajouter à l'écran d'accueil » : le jeu s'ouvre alors comme une appli.

## Crédits

- Images du missile, de l'étoile d'explosion et de la fumée : pack « Tanks » de Kenney (www.kenney.nl), licence CC0.

## Prochaines étapes

- [x] Le système de pouvoirs (saut, missile, P2, P3, ultime) et les bonus du ciel
- [x] Les vrais P2, P3 et ultimes de chaque robot (d'après la fiche Word)
- [ ] Les stats de chaque robot (d'après la fiche Word des stats)
- [ ] Le jeu en ligne entre amis, avec un code de salon
- [ ] D'autres cartes
