// The map. d3 does the physics, zoom and dragging; this file decides what
// goes where and how it looks when something is selected.
import { forceSimulation, forceLink, forceManyBody, forceX, forceY, select, zoom, zoomIdentity, drag } from './vendor/d3-graph.min.js';
import { nodes as source, spokes, routes, byId } from './graph-data.js';

// Positions as fractions of the map. Places sit in the middle and hubs go
// round the edge, so routes fan outwards. Tall is for phones.
const WIDE = {
  resilience: [0.17, 0.2], cloud: [0.5, 0.12], delivery: [0.85, 0.2],
  ai: [0.14, 0.75], software: [0.53, 0.84], people: [0.88, 0.74],
  barclays: [0.5, 0.42], zeura: [0.66, 0.56], errbnb: [0.4, 0.6], boardgame: [0.53, 0.62], bots: [0.72, 0.43],
  degree: [0.29, 0.5], 'cert-aws': [0.33, 0.34], 'cert-az': [0.14, 0.47], 'cert-ai': [0.3, 0.66], coachlane: [0.35, 0.8],
};
const TALL = {
  resilience: [0.24, 0.12], cloud: [0.76, 0.14], delivery: [0.8, 0.44],
  ai: [0.2, 0.62], software: [0.58, 0.84], people: [0.8, 0.64],
  barclays: [0.46, 0.38], zeura: [0.5, 0.61], errbnb: [0.4, 0.7], boardgame: [0.66, 0.71], bots: [0.6, 0.53],
  degree: [0.4, 0.5], 'cert-aws': [0.5, 0.27], 'cert-az': [0.18, 0.36], 'cert-ai': [0.16, 0.48], coachlane: [0.3, 0.78],
};

const LABEL_ZOOM = 0.9; // below this only hub and selected labels are drawn
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Pushes overlapping labels apart. d3's forceCollide only knows circles and
// labels are wide and short, so this compares boxes instead.
function forceBoxes() {
  let nodes;
  const force = (alpha) => {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y + b.oy - (a.y + a.oy);
        const overX = (a.w + b.w) / 2 - Math.abs(dx);
        const overY = (a.h + b.h) / 2 - Math.abs(dy);
        if (overX > 0 && overY > 0) {
          const strength = 0.5 * Math.max(alpha, 0.3);
          if (overY < overX) {
            const push = overY * strength * (dy < 0 ? -1 : 1);
            if (a.fx == null) a.y -= push;
            if (b.fx == null) b.y += push;
          } else {
            const push = overX * strength * (dx < 0 ? -1 : 1);
            if (a.fx == null) a.x -= push;
            if (b.fx == null) b.x += push;
          }
        }
      }
    }
  };
  force.initialize = (n) => { nodes = n; };
  return force;
}

// gentle curve, always bending away from the middle of the map
function arc(a, b, centre) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const side = (mx - centre[0]) * -dy + (my - centre[1]) * dx >= 0 ? 1 : -1;
  return `M${a.x},${a.y}Q${mx - dy * 0.14 * side},${my + dx * 0.14 * side} ${b.x},${b.y}`;
}

function drawSymbol(g, kind) {
  if (kind === 'hub') {
    // compass rose: 36 ticks, longer every 30 degrees
    let ticks = '';
    for (let i = 0; i < 36; i += 1) {
      const angle = (i * Math.PI) / 18;
      const inner = i % 3 === 0 ? 17 : 20;
      ticks += `M${Math.cos(angle) * inner},${Math.sin(angle) * inner}L${Math.cos(angle) * 24},${Math.sin(angle) * 24}`;
    }
    g.append('path').attr('class', 'rose').attr('d', ticks);
    g.append('path').attr('class', 'mark').attr('d', 'M-10,0L-5,-8.7L5,-8.7L10,0L5,8.7L-5,8.7Z');
  } else if (kind === 'place') {
    g.append('circle').attr('class', 'mark').attr('r', 10);
    g.append('path').attr('class', 'runway').attr('d', 'M-5.5,3.5L5.5,-3.5');
  } else if (kind === 'cert') {
    g.append('path').attr('class', 'mark').attr('d', 'M0,-9.5L9.5,0L0,9.5L-9.5,0Z');
  } else {
    g.append('path').attr('class', 'mark').attr('d', 'M0,-6L5.6,4L-5.6,4Z');
  }
}

export function createMap(svgEl, { onSelect }) {
  const svg = select(svgEl);
  const view = svg.append('g');
  const grid = view.append('path').attr('class', 'grid');
  const spokeLayer = view.append('g');
  const routeLayer = view.append('g');
  const nodeLayer = view.append('g');

  let width = 0;
  let height = 0;
  let world = [0, 0];
  let nodes = [];
  let lookup = new Map();
  let simulation;
  let selected = null;
  let hovered = null;
  let fitTransform = zoomIdentity;
  let spokeSel;
  let routeSel;
  let nodeSel;

  const zoomer = zoom()
    .scaleExtent([0.3, 3.5])
    // Plain scrolling should scroll the page. Zoom needs pinch or ctrl/cmd,
    // and on touch screens moving the map takes two fingers.
    .filter((event) => {
      if (event.type === 'wheel') return event.ctrlKey || event.metaKey;
      if (event.type.startsWith('touch')) return event.touches.length > 1;
      return !event.button;
    })
    .on('zoom', ({ transform }) => {
      view.attr('transform', transform);
      svgEl.style.setProperty('--k', Math.max(transform.k, 0.35));
      svgEl.classList.toggle('far', transform.k < LABEL_ZOOM);
    });
  svg.call(zoomer).on('dblclick.zoom', null);
  svg.on('click', (event) => { if (event.target === svgEl) onSelect(null); });

  function move(transform) {
    (reducedMotion.matches ? svg : svg.transition().duration(650)).call(zoomer.transform, transform);
  }

  function paint() {
    const centre = [world[0] / 2, world[1] / 2];
    spokeSel.attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
    routeSel.attr('d', (d) => arc(d.source, d.target, centre));
    nodeSel.attr('transform', (d) => `translate(${d.x},${d.y})`);
  }

  function highlight() {
    const focus = hovered || selected;
    svgEl.classList.toggle('has-focus', Boolean(focus));
    const lit = new Set([focus]);
    const mark = (d) => {
      const on = d.source.id === focus || d.target.id === focus;
      if (on) { lit.add(d.source.id); lit.add(d.target.id); }
      return on;
    };
    spokeSel.classed('on', mark);
    routeSel.classed('on', mark);
    nodeSel.classed('on', (d) => lit.has(d.id)).classed('picked', (d) => d.id === selected);
  }

  function build() {
    const box = svgEl.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width;
    height = box.height;
    const tall = width < 700;
    world = tall ? [900, 1180] : [Math.max(width, 860), Math.max(height, 660)];
    const spots = tall ? TALL : WIDE;

    nodes = source.map((n) => ({ ...n }));
    lookup = new Map(nodes.map((n) => [n.id, n]));
    const measure = document.createElement('canvas').getContext('2d');
    nodes.forEach((n, i) => {
      const big = n.kind === 'hub';
      measure.font = `${big ? '700 15px' : n.kind === 'skill' ? '400 12px' : '700 12px'} B612, sans-serif`;
      n.w = Math.max(measure.measureText(n.label).width, big ? 50 : 20) + 12;
      n.h = big ? 78 : n.kind === 'skill' ? 33 : 42;
      n.oy = big ? 10 : 8;
      const spot = spots[n.id];
      if (spot) {
        n.x = spot[0] * world[0];
        n.y = spot[1] * world[1];
        n.fx = n.x;
        n.fy = n.y;
      } else {
        const hub = spots[n.hub];
        n.homeX = hub[0] * world[0];
        n.homeY = hub[1] * world[1];
        n.x = n.homeX + Math.cos(i * 2.4) * 70;
        n.y = n.homeY + Math.sin(i * 2.4) * 70;
      }
    });

    const spokeData = spokes.map((e) => ({ ...e }));
    const routeData = routes.map((e) => ({ source: lookup.get(e.source), target: lookup.get(e.target) }));

    if (simulation) simulation.stop();
    simulation = forceSimulation(nodes)
      .force('link', forceLink(spokeData).id((d) => d.id).distance(85).strength(0.35))
      .force('charge', forceManyBody().strength((d) => (d.kind === 'skill' ? -60 : -110)).distanceMax(220))
      .force('x', forceX((d) => d.homeX ?? d.x).strength(0.07))
      .force('y', forceY((d) => d.homeY ?? d.y).strength(0.1))
      .force('boxes', forceBoxes())
      .force('edges', () => {
        nodes.forEach((n) => {
          if (n.fx != null) return;
          n.x = Math.max(n.w / 2 + 4, Math.min(world[0] - n.w / 2 - 4, n.x));
          n.y = Math.max(16, Math.min(world[1] - 30, n.y));
        });
      })
      .stop();
    simulation.tick(420); // settle before drawing, so nothing jiggles on load

    const step = 120;
    let lines = '';
    for (let x = -step * 4; x <= world[0] + step * 4; x += step) lines += `M${x},${-step * 4}V${world[1] + step * 4}`;
    for (let y = -step * 4; y <= world[1] + step * 4; y += step) lines += `M${-step * 4},${y}H${world[0] + step * 4}`;
    grid.attr('d', lines);

    spokeSel = spokeLayer.selectAll('line').data(spokeData).join('line').attr('class', 'spoke');
    routeSel = routeLayer.selectAll('path').data(routeData).join('path').attr('class', 'route').attr('pathLength', 1);
    nodeLayer.selectAll('*').remove();
    nodeSel = nodeLayer.selectAll('g').data(nodes).join('g').attr('class', (d) => `node ${d.kind}`);
    nodeSel.each(function draw(d) {
      const g = select(this);
      g.append('rect').attr('class', 'hit').attr('x', -d.w / 2).attr('y', d.kind === 'hub' ? -26 : -13).attr('width', d.w).attr('height', d.h);
      drawSymbol(g, d.kind);
      g.append('text').attr('y', d.kind === 'hub' ? 41 : d.kind === 'skill' ? 17 : 24).text(d.label);
    });
    nodeSel
      .on('click', (event, d) => { event.stopPropagation(); onSelect(d.id); })
      .on('pointerenter', (event, d) => { if (event.pointerType === 'mouse') { hovered = d.id; highlight(); } })
      .on('pointerleave', () => { if (hovered) { hovered = null; highlight(); } })
      .call(drag()
        .filter((event) => !event.button && !event.type.startsWith('touch'))
        .clickDistance(4)
        .on('drag', (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
          d.x = event.x;
          d.y = event.y;
          simulation.alphaTarget(0.12).restart();
        })
        .on('end', (event, d) => {
          simulation.alphaTarget(0);
          if (d.kind === 'skill') { d.fx = null; d.fy = null; }
        }));
    simulation.on('tick', paint);

    const k = Math.min(width / world[0], height / world[1]);
    fitTransform = zoomIdentity.translate((width - world[0] * k) / 2, (height - world[1] * k) / 2).scale(k);
    svg.call(zoomer.transform, fitTransform);
    paint();
    highlight();
  }

  // Centres a node. Only moves when needed: on desktop it's all on screen already.
  function reveal(id) {
    const n = lookup.get(id);
    if (!n) return;
    const k = Math.max(fitTransform.k, n.kind === 'place' || n.kind === 'cert' ? fitTransform.k : 1);
    if (k === fitTransform.k) { move(fitTransform); return; }
    move(zoomIdentity.translate(width / 2 - n.x * k, height / 2 - n.y * k).scale(k));
  }

  let resizeTimer;
  new ResizeObserver(([entry]) => {
    const { width: w, height: h } = entry.contentRect;
    if (Math.abs(w - width) < 2 && Math.abs(h - height) < 90) return; // phone address bar showing or hiding
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, width ? 150 : 0);
  }).observe(svgEl);

  build();

  return {
    select(id, { moveTo = true } = {}) {
      selected = byId.has(id) ? id : null;
      hovered = null;
      if (!nodeSel) return;
      highlight();
      if (moveTo && selected) reveal(selected);
    },
    zoomBy(factor) { (reducedMotion.matches ? svg : svg.transition().duration(250)).call(zoomer.scaleBy, factor); },
    fit() { move(fitTransform); },
    // nearest node in the direction of an arrow key
    step(id, key) {
      const from = lookup.get(id) || lookup.get('barclays');
      const [vx, vy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
      let best = null;
      let bestScore = Infinity;
      nodes.forEach((n) => {
        const along = (n.x - from.x) * vx + (n.y - from.y) * vy;
        const across = Math.abs((n.x - from.x) * vy) + Math.abs((n.y - from.y) * vx);
        if (n === from || along <= 4) return;
        const score = along + across * 2;
        if (score < bestScore) { bestScore = score; best = n; }
      });
      return best ? best.id : from.id;
    },
  };
}
