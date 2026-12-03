// Connexion du jeu en ligne. Avant, les appareils se parlaient en direct (PeerJS), ce qui échoue souvent
// en 4G ou derrière une box. Ici tout passe par un relais public gratuit (MQTT), joignable de partout.
// Même façon de s'en servir que PeerJS : new G.Relais(id), .on('open' | 'connection' | 'error'), .connect(id), .destroy().
window.G = window.G || {};
(function (G) {
  const BROKER = 'wss://broker.hivemq.com:8884/mqtt';
  const BASE = 'boum-arena/v2/';
  const PING = 4000, MORT = 15000; // sans nouvelles pendant 15 s, l'autre est considéré parti
  const rid = () => Math.random().toString(36).slice(2, 10);

  function emetteur(o) {
    const h = {};
    o.on = (e, f) => ((h[e] = h[e] || []).push(f), o);
    o.emit = (e, ...a) => (h[e] || []).forEach((f) => f(...a));
    return o;
  }

  // shortcut: deux salons avec le même code se mélangeraient (1 chance sur 280 000), passer à un vrai serveur si ça arrive
  G.Relais = function (id) {
    const peer = emetteur({ id: id || rid(), conns: {} });
    const client = window.mqtt.connect(BROKER, { clientId: 'ba-' + rid(), clean: false, reconnectPeriod: 2000, connectTimeout: 8000 });
    const envoi = (to, m) => client.publish(BASE + to, JSON.stringify(Object.assign({ f: peer.id }, m)), { qos: 1 });

    function conn(autre) {
      const c = emetteur({ peer: autre, open: false, vu: Date.now() });
      c.send = (d) => envoi(autre, { k: 'd', d });
      c.close = () => {
        if (c.fini) return;
        c.fini = true;
        clearInterval(c.tic);
        if (peer.conns[autre] === c) delete peer.conns[autre];
        c.emit('close');
      };
      c.ouvrir = () => {
        c.open = true;
        c.vu = Date.now();
        c.tic = setInterval(() => { envoi(autre, { k: 'ping' }); if (Date.now() - c.vu > MORT) c.close(); }, PING);
        c.emit('open');
      };
      return (peer.conns[autre] = c);
    }

    let ouvert = false;
    client.on('connect', () => client.subscribe(BASE + peer.id, { qos: 1 }, (e) => {
      if (e) return peer.emit('error', { type: 'network' });
      if (!ouvert) { ouvert = true; peer.emit('open', peer.id); }
    }));
    client.on('error', () => { if (!ouvert) peer.emit('error', { type: 'network' }); });
    client.on('message', (t, buf) => {
      let m;
      try { m = JSON.parse(buf.toString()); } catch (e) { return; }
      let c = peer.conns[m.f];
      if (m.k === 'hi') {
        if (!c) { c = conn(m.f); peer.emit('connection', c); }
        envoi(m.f, { k: 'ok' });
        if (!c.open) c.ouvrir();
        return;
      }
      if (!c) return;
      c.vu = Date.now();
      if (m.k === 'ok' && !c.open) c.ouvrir();
      else if (m.k === 'd') c.emit('data', m.d);
      else if (m.k === 'bye') c.close();
    });

    peer.connect = (autre) => {
      const c = conn(autre);
      envoi(autre, { k: 'hi' });
      setTimeout(() => {
        if (c.open || c.fini) return;
        c.fini = true;
        delete peer.conns[autre];
        peer.emit('error', { type: 'peer-unavailable' });
      }, 7000);
      return c;
    };
    peer.destroy = () => {
      for (const k of Object.keys(peer.conns)) { envoi(k, { k: 'bye' }); peer.conns[k].close(); }
      setTimeout(() => client.end(true), 300);
    };
    return peer;
  };
})(window.G);
