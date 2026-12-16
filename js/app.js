// Page behaviour: theme, the map's detail panel, the command palette and the
// failover controls. Alpine.js keeps the markup in step with this state.
import Alpine from './vendor/alpine.min.js';
import { createMap } from './graph.js';
import { createFailover, REGIONS } from './failover.js';
import { nodes, byId, neighbours, HUBS } from './graph-data.js';

const root = document.documentElement;
const EMAIL = 'jackellinsworth@gmail.com';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

// Kept outside Alpine: they hold DOM nodes and d3 state that shouldn't be proxied.
let map;
let failover;

const KIND_NAMES = { hub: 'Skill area', place: 'Job, project or degree', cert: 'Certification', skill: 'Skill' };

Alpine.data('cv', () => ({
  // ---------- theme ----------
  dark: systemDark.matches,
  initTheme() {
    const saved = root.getAttribute('data-theme');
    if (saved) this.dark = saved === 'dark';
    systemDark.addEventListener('change', (e) => { if (!root.hasAttribute('data-theme')) this.dark = e.matches; });
  },
  toggleTheme() {
    this.dark = !this.dark;
    const theme = this.dark ? 'dark' : 'light';
    root.setAttribute('data-theme', theme);
    // localStorage throws in some private windows, not worth breaking the toggle over
    try { localStorage.setItem('cv-theme', theme); } catch (err) { /* keep going */ }
  },

  // ---------- map ----------
  hubs: HUBS,
  picked: null,
  get node() { return this.picked ? byId.get(this.picked) : null; },
  get kindName() { return this.node ? KIND_NAMES[this.node.kind] : ''; },
  get skills() { return this.node ? neighbours(this.node.id).filter((n) => n.kind === 'skill') : []; },
  get usedIn() { return this.node ? neighbours(this.node.id).filter((n) => n.kind === 'place' || n.kind === 'cert') : []; },
  pick(id, options = {}) {
    this.picked = id;
    map.select(id, options);
    if (options.link !== false) {
      history.replaceState(null, '', id ? `#map/${id}` : location.pathname + location.search);
    }
  },
  mapKey(event) {
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      this.pick(map.step(this.picked, event.key));
    } else if (event.key === 'Escape') this.pick(null);
    else if (event.key === '+' || event.key === '=') map.zoomBy(1.35);
    else if (event.key === '-') map.zoomBy(1 / 1.35);
    else if (event.key === '0') map.fit();
  },
  zoomIn() { map.zoomBy(1.35); },
  zoomOut() { map.zoomBy(1 / 1.35); },
  fit() { map.fit(); },
  showOnMap(id) {
    this.pick(id);
    document.getElementById('top').scrollIntoView();
  },

  // ---------- command palette ----------
  query: '',
  cursor: 0,
  get commands() {
    const go = (label, hash) => ({ id: `go-${hash}`, label, hint: 'Section', run: () => { location.hash = hash; } });
    return [
      go('Experience', 'experience'), go('Failover model', 'failover'), go('AI and agents', 'ai'), go('Projects', 'projects'),
      go('Education and certifications', 'education'), go('All skills', 'skills'), go('Contact', 'contact'),
      { id: 'copy', label: 'Copy email address', hint: 'Action', run: () => this.copyEmail() },
      { id: 'theme', label: this.dark ? 'Switch to light theme' : 'Switch to dark theme', hint: 'Action', run: () => this.toggleTheme() },
      { id: 'print', label: 'Print this CV', hint: 'Action', run: () => setTimeout(() => window.print(), 50) },
      ...nodes.map((n) => ({ id: `node-${n.id}`, label: n.label, hint: KIND_NAMES[n.kind], run: () => this.showOnMap(n.id) })),
    ];
  },
  get results() {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.commands.slice(0, 10);
    const rank = (c) => {
      const label = c.label.toLowerCase();
      if (label.startsWith(q)) return 0;
      return label.includes(` ${q}`) ? 1 : 2;
    };
    return this.commands.filter((c) => c.label.toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b)).slice(0, 10);
  },
  openPalette() {
    if (this.$refs.palette.open) return;
    this.query = '';
    this.cursor = 0;
    this.$refs.palette.showModal();
    this.$refs.search.focus();
  },
  moveCursor(by) {
    const count = this.results.length;
    if (!count) return;
    this.cursor = (this.cursor + by + count) % count;
    this.$nextTick(() => document.getElementById(`cmd-${this.cursor}`)?.scrollIntoView({ block: 'nearest' }));
  },
  run(command) {
    if (!command) return;
    this.$refs.palette.close();
    command.run();
  },

  // ---------- failover ----------
  regions: REGIONS,
  sim: { up: { lon: true, vir: true, sin: true }, inDns: { lon: true, vir: true, sin: true }, served: 0, failed: 0, paused: false, log: [] },
  regionStatus(id) {
    if (this.sim.up[id]) return this.sim.inDns[id] ? 'Healthy' : 'Recovering';
    return this.sim.inDns[id] ? 'Failing checks' : 'Offline';
  },
  toggleRegion(id) { failover.toggle(id); },
  togglePause() { this.sim.paused = !this.sim.paused; failover.start(); },

  // ---------- contact ----------
  message: '',
  async copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      this.message = 'Email address copied';
    } catch (err) {
      this.message = `Copying is blocked here. The address is ${EMAIL}`;
    }
    clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => { this.message = ''; }, 4000);
  },

  async init() {
    this.initTheme();
    failover = createFailover(this.$refs.failover, this.sim);
    // labels are measured to stop them overlapping, so wait for the font
    try { await Promise.all([document.fonts.load('400 12px B612'), document.fonts.load('700 12px B612')]); } catch (err) { /* fallback font is fine */ }
    map = createMap(this.$refs.map, { onSelect: (id) => this.pick(id) });
    const fromLink = () => {
      const id = decodeURIComponent(location.hash).replace('#map/', '');
      return byId.has(id) ? id : null;
    };
    // start on Barclays so the first thing you see is its routes
    this.pick(fromLink() || 'barclays', { link: false, moveTo: Boolean(fromLink()) });
    root.classList.add('map-ready');
    window.addEventListener('hashchange', () => { if (fromLink()) this.pick(fromLink()); });
  },
}));

Alpine.start();

// highlights the nav link for the section being read
const links = new Map([...document.querySelectorAll('.nav-links a')].map((a) => [a.hash.slice(1), a]));
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const link = links.get(entry.target.id);
    if (!link) return;
    if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}, { rootMargin: '-35% 0px -64% 0px' });
links.forEach((link, id) => { const section = document.getElementById(id); if (section) spy.observe(section); });
