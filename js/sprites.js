// Quelques images du pack Kenney « Tanks » (licence CC0, voir img/kenney/License.txt) :
// le missile, l'étoile d'explosion et les nuages de fumée.
// Au chargement, chaque image reçoit le même contour foncé que le reste du jeu.
// Si une image manque, le jeu garde son ancien dessin.
(function (G) {
  const INK = '#10173a', DOSSIER = 'img/kenney/';
  const LISTE = {
    missile:     { f: 'tank_bullet3.png', bord: 6 },
    missileMega: { f: 'tank_bullet3.png', bord: 6, teinte: '#b25cff' }, // gros missiles, téléguidés, renvoyés
    eclat:       { f: 'tank_explosion4.png', bord: 5 },
    eclatPetit:  { f: 'tank_explosion3.png', bord: 5 },
    nuage:       { f: 'tank_explosion9.png' },
    nuageGris:   { f: 'tank_explosion12.png' }
  };
  const pret = {};

  function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // prépare l'image une fois pour toutes : couleur éventuelle, puis contour tout autour
  function cuire(img, o) {
    const w = img.naturalWidth, h = img.naturalHeight, b = o.bord || 0, p = b + 1;
    let src = img;
    if (o.teinte) {
      const t = toile(w, h), x = t.getContext('2d');
      x.drawImage(img, 0, 0);
      x.globalCompositeOperation = 'hue'; x.fillStyle = o.teinte; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);
      src = t;
    }
    const c = toile(w + p * 2, h + p * 2), ctx = c.getContext('2d');
    if (b) {
      const s = toile(w, h), sx = s.getContext('2d');
      sx.drawImage(img, 0, 0);
      sx.globalCompositeOperation = 'source-in'; sx.fillStyle = INK; sx.fillRect(0, 0, w, h);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        ctx.drawImage(s, p + Math.cos(a) * b, p + Math.sin(a) * b);
      }
    }
    ctx.drawImage(src, p, p);
    return { c, p, w, h };
  }

  for (const nom of Object.keys(LISTE)) {
    const o = LISTE[nom], img = new Image();
    img.onload = () => { pret[nom] = cuire(img, o); };
    img.onerror = () => console.warn('Image introuvable : ' + DOSSIER + o.f);
    img.src = DOSSIER + o.f;
  }

  // Dessine l'image « nom » avec son point (ax, ay) en (x, y) (0.5, 0.5 = le centre),
  // à la largeur L (contour non compté). Renvoie false si l'image n'est pas encore là.
  G.sprite = function (ctx, nom, x, y, L, ax, ay) {
    const s = pret[nom];
    if (!s) return false;
    const k = L / s.w;
    ax = ax === undefined ? 0.5 : ax; ay = ay === undefined ? 0.5 : ay;
    ctx.drawImage(s.c, x - (s.p + s.w * ax) * k, y - (s.p + s.h * ay) * k, s.c.width * k, s.c.height * k);
    return true;
  };
  G.spritePret = (nom) => !!pret[nom];
})(window.G);
