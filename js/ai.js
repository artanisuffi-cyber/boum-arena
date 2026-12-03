// L'ordinateur : il teste plein de tirs et garde celui qui tombe le plus près d'un ennemi.
// Il va aussi chercher les cadeaux quand il peut les atteindre, et utilise son ultime / son bouclier.
(function (G) {
  const R = G.BOT_R;

  // un saut qui passe par un cadeau ?
  function sautVersBonus(world, b) {
    if (world.sautBloque(b)) return null;
    let best = null, approche = null;
    for (const bo of world.bonus) {
      if (!bo.arrive || Math.abs(world.dx(bo.x, b.x)) > 520) continue;
      // le sol juste sous le cadeau (souvent une plateforme : on y monte d'abord)
      let solY = null;
      for (let y = bo.y + 20; y < G.WATER; y += 4) if (world.terrain.isSolid(bo.x, y)) { solY = y; break; }
      const dejaDessous = solY !== null && Math.abs(world.dx(b.x, bo.x)) < 90 && Math.abs(b.y - solY) < 20;
      for (let deg = -170; deg <= -10; deg += 5) {
        const ang = (deg * Math.PI) / 180, dx = Math.cos(ang), dy = Math.sin(ang);
        for (let pw = 0.3; pw <= 1.001; pw += 0.1) {
          const s = pw * world.sautMax(b);
          const res = world.trace(b.x, b.y - R, dx * s, dy * s, { maxT: 2.2, owner: b.i, bots: false });
          let d = Infinity;
          for (const q of res.pts) d = Math.min(d, Math.hypot(world.dx(q.x, bo.x), q.y - bo.y));
          // il faut aussi retomber sur quelque chose (pas dans le vide)
          if (d < R + 18 && res.hit && (!best || pw < best.power)) best = { angle: ang, power: pw };
          // sinon : atterrir sur le sol sous le cadeau
          if (!dejaDessous && solY !== null && res.hit && Math.abs(world.dx(res.hit.x, bo.x)) < 60 && Math.abs(res.hit.y - solY) < 30 &&
            (!approche || pw < approche.power)) approche = { angle: ang, power: pw };
        }
      }
    }
    return best || approche;
  }

  G.AI = {
    decide(world, b) {
      const bouclier = world.a(b, 'bouclier'); // il l'active tout de suite
      // commandes inversées : il vise dans l'autre sens pour compenser
      const fin = (p) => Object.assign(p, { angle: world.angleReel(b, p.angle), bouclier });
      const enemies = world.alive().filter((o) => o.equipe !== b.equipe);
      const amis = world.alive().filter((o) => world.coequipier(b, o));
      if (!enemies.length) return { action: 'missile', angle: -Math.PI / 2, power: 0.2, bouclier };
      // un cadeau atteignable ? (une fois sur deux)
      if (world.bonus.length && Math.random() < 0.55) {
        const s = sautVersBonus(world, b);
        if (s) return fin({ action: 'saut', angle: s.angle, power: s.power });
      }
      enemies.sort((p, q) => Math.abs(world.dx(p.x, b.x)) - Math.abs(world.dx(q.x, b.x)));
      const target = Math.random() < 0.7 || enemies.length === 1 ? enemies[0] : enemies[1];
      const tc = world.center(target), me = world.center(b);
      const vitesse = G.MAX_SHOT * world.portee(b);
      let best = null;
      for (let deg = -172; deg <= -8; deg += 4) {
        const ang = (deg * Math.PI) / 180, dx = Math.cos(ang), dy = Math.sin(ang);
        for (let pw = 0.25; pw <= 1.001; pw += 0.05) {
          const s = pw * vitesse;
          const res = world.trace(b.x + dx * (R + 8), b.y - R + dy * (R + 8), dx * s, dy * s, { maxT: 5, owner: b.i });
          if (!res.hit) continue;
          let score = Math.hypot(world.dx(res.hit.x, tc.x), res.hit.y - tc.y);
          if (res.hit.bot === target) score -= 25;
          if (Math.hypot(world.dx(res.hit.x, me.x), res.hit.y - me.y) < 95) score += 1000; // ne pas se tirer dessus
          for (const a of amis) if (Math.hypot(world.dx(res.hit.x, a.x), res.hit.y - (a.y - R)) < 90) score += 1000; // ni sur son coéquipier
          if (!best || score < best.score) best = { score, angle: ang, power: pw };
        }
      }
      // un pouvoir (P2, P3, ultime, pouvoir volé) ?
      const pouvoir = G.iaPouvoir(world, b, { best, target, enemies });
      if (pouvoir) return fin(pouvoir);
      // Pas de bon tir ? On saute pour se rapprocher (sauf s'il est gelé ou collé).
      if ((!best || best.score > 170) && !world.sautBloque(b)) {
        const dir = world.dx(tc.x, b.x) > 0 ? -1 : 1;
        const ang = dir < 0 ? -Math.PI / 3 : (-2 * Math.PI) / 3;
        return fin({ action: 'saut', angle: ang, power: 0.55 + Math.random() * 0.2 });
      }
      if (!best) return fin({ action: 'missile', angle: -Math.PI / 2 + (Math.random() - 0.5), power: 0.5 });
      // un peu d'imprécision pour qu'il reste battable
      const err = 0.05 + (5 - b.robot.precision) * 0.015;
      return fin({
        action: 'missile',
        angle: best.angle + (Math.random() - 0.5) * err * 2,
        power: G.clamp(best.power + (Math.random() - 0.5) * 0.1, 0.1, 1)
      });
    }
  };
})(window.G);
