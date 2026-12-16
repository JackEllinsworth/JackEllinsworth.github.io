// A small model of DNS failover between regions. Nothing here talks to AWS.
// Each region is health checked; after three failed checks it's taken out of
// DNS and its traffic goes to the next closest region.

export const REGIONS = [
  { id: 'lon', name: 'London', code: 'eu-west-2' },
  { id: 'vir', name: 'Virginia', code: 'us-east-1' },
  { id: 'sin', name: 'Singapore', code: 'ap-southeast-1' },
];
// order = which region each group of users prefers
const CLIENTS = [
  { id: 'eu', name: 'Europe', order: ['lon', 'vir', 'sin'] },
  { id: 'am', name: 'Americas', order: ['vir', 'lon', 'sin'] },
  { id: 'ap', name: 'Asia Pacific', order: ['sin', 'lon', 'vir'] },
];
const CHECK_EVERY = 1000;
const THRESHOLD = 3;
const NS = 'http://www.w3.org/2000/svg';

const WIDE = {
  box: [900, 380], dns: [400, 190],
  eu: [90, 70], am: [90, 190], ap: [90, 310],
  lon: [790, 70], vir: [790, 190], sin: [790, 310],
  lb: (p) => [p[0] - 170, p[1]],
};
const TALL = {
  box: [380, 500], dns: [190, 190],
  eu: [64, 50], am: [190, 50], ap: [316, 50],
  lon: [64, 440], vir: [190, 440], sin: [316, 440],
  lb: (p) => [p[0], p[1] - 110],
};

function el(name, attrs, parent, text) {
  const node = document.createElementNS(NS, name);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  if (parent) parent.append(node);
  return node;
}

// `state` is a reactive Alpine object: { up: {}, inDns: {}, served, failed, log }
export function createFailover(svg, state) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fails = { lon: 0, vir: 0, sin: 0 };
  const passes = { lon: THRESHOLD, vir: THRESHOLD, sin: THRESHOLD };
  let place;
  let links = {};
  let packets = [];
  let packetLayer;
  let visible = false;
  let last = 0;
  let sinceCheck = 0;
  let sinceSpawn = 0;
  let frame = 0;

  const nameOf = (id) => REGIONS.find((r) => r.id === id).name;
  const target = (client) => client.order.find((r) => state.inDns[r]) || null;

  function say(text) {
    state.log = [{ id: performance.now() + Math.random(), text }, ...state.log].slice(0, 5);
  }

  function draw() {
    const mode = svg.getBoundingClientRect().width < 620 ? TALL : WIDE;
    if (mode === place) return;
    place = mode;
    packets = [];
    svg.replaceChildren();
    svg.setAttribute('viewBox', `0 0 ${place.box.join(' ')}`);
    links = {};
    const line = (key, a, b) => { links[key] = el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'f-link' }, svg); };
    CLIENTS.forEach((c) => line(c.id, place[c.id], place.dns));
    REGIONS.forEach((r) => {
      const lb = place.lb(place[r.id]);
      line(r.id, place.dns, lb);
      line(`${r.id}-in`, lb, place[r.id]);
    });
    packetLayer = el('g', {}, svg);

    const box = (p, w, h, title, sub, cls) => {
      const g = el('g', { class: `f-box ${cls}`, transform: `translate(${p[0]},${p[1]})` }, svg);
      el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: cls === 'client' ? h / 2 : 3 }, g);
      el('text', { y: sub ? -3 : 5, class: 'f-title' }, g, title);
      if (sub) el('text', { y: 14, class: 'f-sub' }, g, sub);
      return g;
    };
    const tall = place === TALL;
    CLIENTS.forEach((c) => box(place[c.id], tall ? 112 : 130, 40, c.name, '', 'client'));
    box(place.dns, tall ? 190 : 150, 62, 'Route 53', 'health-checked DNS', 'dns');
    REGIONS.forEach((r) => {
      links[`${r.id}-lb`] = box(place.lb(place[r.id]), tall ? 112 : 124, 44, tall ? 'Balancer' : 'Load balancer', '', 'region');
      links[`${r.id}-box`] = box(place[r.id], tall ? 112 : 150, 62, r.name, tall ? 'Lambda' : `Lambda, ${r.code}`, 'region');
    });
    refresh();
  }

  function refresh() {
    if (!place) return;
    const used = new Set(CLIENTS.map(target));
    REGIONS.forEach((r) => {
      [r.id, `${r.id}-in`].forEach((k) => links[k].classList.toggle('live', used.has(r.id)));
      [`${r.id}-lb`, `${r.id}-box`].forEach((k) => links[k].classList.toggle('down', !state.up[r.id]));
    });
    CLIENTS.forEach((c) => links[c.id].classList.toggle('live', Boolean(target(c))));
  }

  function check() {
    REGIONS.forEach(({ id }) => {
      if (state.up[id]) {
        fails[id] = 0;
        passes[id] += 1;
        if (!state.inDns[id] && passes[id] >= THRESHOLD) {
          state.inDns[id] = true;
          say(`${nameOf(id)} passed ${THRESHOLD} checks. Its traffic returns.`);
        }
      } else {
        passes[id] = 0;
        fails[id] += 1;
        if (state.inDns[id] && fails[id] < THRESHOLD) say(`${nameOf(id)} failed health check ${fails[id]} of ${THRESHOLD}.`);
        if (state.inDns[id] && fails[id] >= THRESHOLD) {
          state.inDns[id] = false;
          const next = CLIENTS.find((c) => c.order[0] === id);
          const to = target(next);
          say(to ? `${nameOf(id)} removed from DNS. ${next.name} now goes to ${nameOf(to)}.` : 'Every region is offline. Requests have nowhere to go.');
        }
      }
    });
    refresh();
  }

  function finish(ok) { if (ok) state.served += 1; else state.failed += 1; }

  function spawn() {
    const client = CLIENTS[Math.floor(Math.random() * CLIENTS.length)];
    const region = target(client);
    const path = [place[client.id], place.dns];
    if (region) path.push(place.lb(place[region]), place[region]);
    if (still.matches) { finish(Boolean(region && state.up[region])); return; }
    packets.push({ region, path, leg: 0, t: 0, dot: el('circle', { r: 4.5, class: 'packet' }, packetLayer) });
  }

  function advance(dt) {
    packets = packets.filter((p) => {
      const [a, b] = [p.path[p.leg], p.path[p.leg + 1]];
      p.t += (dt * 0.3) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (p.t >= 1) {
        p.leg += 1;
        p.t = 0;
        const lost = !p.region || !state.up[p.region];
        const end = p.leg >= p.path.length - 1 || (lost && p.leg >= Math.min(2, p.path.length - 1));
        if (end) {
          finish(!lost);
          p.dot.remove();
          return false;
        }
        if (lost && p.leg === 1) p.dot.classList.add('lost');
      }
      const [c, d] = [p.path[p.leg], p.path[p.leg + 1]];
      p.dot.setAttribute('cx', c[0] + (d[0] - c[0]) * p.t);
      p.dot.setAttribute('cy', c[1] + (d[1] - c[1]) * p.t);
      return true;
    });
  }

  function loop(now) {
    if (!visible || state.paused) { frame = 0; return; }
    const dt = Math.min(now - last, 60);
    last = now;
    sinceCheck += dt;
    sinceSpawn += dt;
    if (sinceCheck > CHECK_EVERY) { sinceCheck = 0; check(); }
    if (sinceSpawn > 110) { sinceSpawn = 0; spawn(); }
    advance(dt);
    frame = requestAnimationFrame(loop);
  }
  function start() {
    if (frame || !visible || state.paused) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  // only runs while it's on screen
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }, { threshold: 0.15 }).observe(svg);
  new ResizeObserver(draw).observe(svg);
  draw();

  return {
    toggle(id) {
      state.up[id] = !state.up[id];
      say(state.up[id] ? `${nameOf(id)} is back. Waiting for ${THRESHOLD} passing checks.` : `${nameOf(id)} went offline.`);
      if (state.paused) state.paused = false;
      refresh();
      start();
    },
    start,
  };
}
