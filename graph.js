/* Diagram state berbasis SVG: node bisa digeser, kanvas bisa digeser dan di-zoom. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const R = 26;

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  /* Tata letak berlapis: kolom = jarak (BFS) dari state awal. */
  function layout(m) {
    const depth = { [m.initial]: 0 };
    const queue = [m.initial];
    while (queue.length) {
      const s = queue.shift();
      m.transitions.forEach((t) => {
        if (t.from === s && !(t.to in depth)) {
          depth[t.to] = depth[s] + 1;
          queue.push(t.to);
        }
      });
    }
    const last = Math.max(...Object.values(depth));
    const columns = [];
    m.states.forEach((s) => {
      const d = s in depth ? depth[s] : last + 1; // state tak terjangkau di kolom akhir
      (columns[d] = columns[d] || []).push(s);
    });
    const pos = {};
    columns.forEach((col, x) => {
      col.forEach((s, i) => {
        pos[s] = { x: x * 150, y: (i - (col.length - 1) / 2) * 140 };
      });
    });
    return pos;
  }

  function create(svg) {
    let machine = null;
    let pos = {};
    let view = { x: 0, y: 0, w: 600, h: 400 };
    let marks = { states: [], used: [], result: null };
    let drag = null;

    const key = (a, b) => JSON.stringify([a, b]);

    function setView() {
      svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
    }

    function fit() {
      const box = svg.querySelector('.scene').getBBox();
      const ratio = (svg.clientWidth || 600) / (svg.clientHeight || 400);
      let w = Math.max(box.width + 60, 420);
      let h = Math.max(box.height + 60, 280);
      if (w / h < ratio) w = h * ratio;
      else h = w / ratio;
      view = { x: box.x + box.width / 2 - w / 2, y: box.y + box.height / 2 - h / 2, w, h };
      setView();
    }

    /* Lengkungan panah u -> v agar tidak menimpa panah balik atau node lain. */
    function bendFor(from, to, hasReverse) {
      const a = pos[from];
      const b = pos[to];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const n = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
      const blocked = (bend) => machine.states.some((s) => {
        if (s === from || s === to) return false;
        for (let i = 1; i < 20; i++) {
          const t = i / 20;
          const k = 2 * t * (1 - t) * bend;
          const x = a.x + (b.x - a.x) * t + n.x * k;
          const y = a.y + (b.y - a.y) * t + n.y * k;
          if (Math.hypot(pos[s].x - x, pos[s].y - y) < R + 10) return true;
        }
        return false;
      });
      const base = hasReverse ? 45 : 0;
      if (!blocked(base)) return base;
      for (let extra = 80; extra <= 320; extra += 40) {
        if (!blocked(extra)) return extra;
        if (!hasReverse && !blocked(-extra)) return -extra;
      }
      return base;
    }

    /* Arah self-loop: celah sudut terbesar di antara tetangga node. */
    function loopAngle(state) {
      const used = [];
      machine.transitions.forEach((t) => {
        const other = t.from === state ? t.to : t.to === state ? t.from : null;
        if (other && other !== state) {
          used.push(Math.atan2(pos[other].y - pos[state].y, pos[other].x - pos[state].x));
        }
      });
      if (state === machine.initial) used.push(Math.PI);
      let best = -Math.PI / 2;
      let score = -1;
      // Urutan kandidat: atas dipilih lebih dulu bila sama baiknya.
      [-90, 90, -45, -135, 45, 135, 0, 180].forEach((deg) => {
        const c = (deg * Math.PI) / 180;
        const gap = Math.min(Math.PI / 2, ...used.map((u) => Math.abs(Math.atan2(Math.sin(c - u), Math.cos(c - u)))));
        if (gap > score + 0.01) {
          score = gap;
          best = c;
        }
      });
      return best;
    }

    function edgeGeometry(from, to, hasReverse) {
      const a = pos[from];
      const at = (p, ang, r) => ({ x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r });
      if (from === to) {
        const ang = loopAngle(from);
        const s = at(a, ang - 0.45, R);
        const e = at(a, ang + 0.45, R);
        const c1 = at(a, ang - 0.6, R * 3.1);
        const c2 = at(a, ang + 0.6, R * 3.1);
        return {
          d: `M${s.x},${s.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${e.x},${e.y}`,
          label: at(a, ang, R * 2.85),
        };
      }
      const b = pos[to];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const n = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
      const bend = bendFor(from, to, hasReverse);
      const c = { x: (a.x + b.x) / 2 + n.x * bend, y: (a.y + b.y) / 2 + n.y * bend };
      const s = at(a, Math.atan2(c.y - a.y, c.x - a.x), R);
      const e = at(b, Math.atan2(c.y - b.y, c.x - b.x), R + 1);
      return {
        d: `M${s.x},${s.y} Q${c.x},${c.y} ${e.x},${e.y}`,
        label: {
          x: 0.25 * s.x + 0.5 * c.x + 0.25 * e.x + n.x * 11,
          y: 0.25 * s.y + 0.5 * c.y + 0.25 * e.y + n.y * 11,
        },
      };
    }

    function draw() {
      svg.textContent = '';
      if (!machine) return;
      const defs = el('defs', {}, svg);
      ['arrow', 'arrow-on'].forEach((id) => {
        const marker = el('marker', {
          id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 9, markerHeight: 9,
          markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse', class: id,
        }, defs);
        el('path', { d: 'M0,0 L10,5 L0,10 z' }, marker);
      });
      const scene = el('g', { class: 'scene' }, svg);

      const edges = new Map(); // panah dengan asal dan tujuan sama digabung
      machine.transitions.forEach((t) => {
        const k = key(t.from, t.to);
        if (!edges.has(k)) edges.set(k, { from: t.from, to: t.to, symbols: [] });
        edges.get(k).symbols.push(t.symbol);
      });

      edges.forEach(({ from, to, symbols }) => {
        const on = marks.used.some((u) => u.from === from && u.to === to);
        const g = el('g', { class: on ? 'edge on' : 'edge' }, scene);
        const geo = edgeGeometry(from, to, from !== to && edges.has(key(to, from)));
        el('path', { d: geo.d, 'marker-end': `url(#${on ? 'arrow-on' : 'arrow'})` }, g);
        const text = el('text', { x: geo.label.x, y: geo.label.y }, g);
        text.textContent = symbols.map((s) => (s === '$' ? 'ε' : s)).join(', ');
      });

      const init = pos[machine.initial];
      const start = el('g', { class: 'edge start' }, scene);
      el('path', { d: `M${init.x - R - 36},${init.y} L${init.x - R - 1},${init.y}`, 'marker-end': 'url(#arrow)' }, start);

      machine.states.forEach((s) => {
        const p = pos[s];
        const accepting = machine.accepting.includes(s);
        let cls = 'node';
        if (marks.states.includes(s)) {
          cls += ' active';
          if (marks.result === 'accepted' && accepting) cls += ' accepted';
          if (marks.result === 'rejected') cls += ' rejected';
        }
        const g = el('g', { class: cls, transform: `translate(${p.x},${p.y})`, 'data-state': s }, scene);
        el('circle', { r: R }, g);
        if (accepting) el('circle', { r: R - 5, class: 'inner' }, g);
        el('text', {}, g).textContent = s;
        el('title', {}, g).textContent = s;
      });
    }

    function point(evt) {
      const p = new DOMPoint(evt.clientX, evt.clientY);
      return p.matrixTransform(svg.getScreenCTM().inverse());
    }

    svg.addEventListener('pointerdown', (e) => {
      if (!machine) return;
      const node = e.target.closest('.node');
      const p = point(e);
      if (node) {
        const s = node.getAttribute('data-state');
        drag = { state: s, dx: pos[s].x - p.x, dy: pos[s].y - p.y };
      } else {
        drag = { pan: p };
      }
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = point(e);
      if (drag.state) {
        pos[drag.state] = { x: p.x + drag.dx, y: p.y + drag.dy };
        draw();
      } else {
        view.x += drag.pan.x - p.x;
        view.y += drag.pan.y - p.y;
        setView();
      }
    });
    ['pointerup', 'pointercancel'].forEach((n) => svg.addEventListener(n, () => { drag = null; }));

    function zoom(factor, center) {
      const c = center || { x: view.x + view.w / 2, y: view.y + view.h / 2 };
      const w = view.w * factor;
      if (w < 150 || w > 6000) return;
      view = { x: c.x - (c.x - view.x) * factor, y: c.y - (c.y - view.y) * factor, w, h: view.h * factor };
      setView();
    }
    svg.addEventListener('wheel', (e) => {
      if (!machine) return;
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1, point(e));
    }, { passive: false });

    return {
      load(m) {
        machine = m;
        marks = { states: [], used: [], result: null };
        if (m) {
          pos = layout(m);
          draw();
          fit();
        } else draw();
      },
      highlight(next) {
        marks = next;
        draw();
      },
      relayout() {
        if (!machine) return;
        pos = layout(machine);
        draw();
        fit();
      },
      zoom,
    };
  }

  root.Graph = { create };
})(this);
