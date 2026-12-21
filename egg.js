// Easter egg: click the orbiting satellite in Contact to laser the earth. Each hit chips a chunk off; 5 hits and it explodes, then respawns.
(() => {
  const orbit = document.querySelector('.orbit');
  if (!orbit) return;
  const earth = orbit.querySelector('.earth'), fx = orbit.querySelector('.fx'), sat = orbit.querySelector('.sat');
  const NS = 'http://www.w3.org/2000/svg';
  const C = 78, R = 57;                                      // earth center and radius in the 156x156 .fx viewBox (match .orbit size in CSS)
  const BG = '#212121', INK = '#eee', LASER = '#ff4d4d';     // BG = section background, so "bites" look like missing chunks
  const HITS = 5;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let hits = 0, busy = false;

  const el = (tag, attrs, parent = fx) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.append(e);
    return e;
  };
  const bites = el('g', {});

  const flash = (e, ms) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).finished.then(() => e.remove());

  // square chunks flying out at angles in [a0, a1], distance in [d0, d1]
  function debris(x, y, n, [a0, a1], [d0, d1]) {
    for (let i = 0; i < n; i++) {
      const a = rnd(a0, a1), d = rnd(d0, d1), s = rnd(1.5, 4);
      const p = el('rect', { x: x - s / 2, y: y - s / 2, width: s, height: s, fill: INK });
      p.style.cssText = 'transform-box: fill-box; transform-origin: center';
      p.animate([
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) rotate(${rnd(-360, 360)}deg)`, opacity: 0 },
      ], { duration: rnd(600, 1100), easing: 'cubic-bezier(.2, .7, .4, 1)' }).finished.then(() => p.remove());
    }
  }

  function shake(px, ms) {
    const k = [0, 1, -1, 1, 0].map(f => ({ transform: `translate(${f * px}px, ${-f * px / 2}px)` }));
    earth.animate(k, ms);
    bites.animate(k, ms);
  }

  function explode() {
    busy = true;
    const ring = el('circle', { cx: C, cy: C, r: 10, fill: 'none', stroke: INK, 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke' });
    ring.style.cssText = 'transform-box: fill-box; transform-origin: center';
    ring.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(11)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).finished.then(() => ring.remove());
    flash(el('circle', { cx: C, cy: C, r: 62, fill: '#fff' }), 450);
    debris(C, C, 36, [0, Math.PI * 2], [40, 150]);
    shake(6, 400);
    earth.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 350, fill: 'forwards' });
    setTimeout(() => bites.replaceChildren(), 350);
    setTimeout(() => { // a new earth pops back in
      earth.getAnimations().forEach(a => a.cancel());
      earth.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.3, 1.6, .6, 1)' });
      hits = 0;
      busy = false;
    }, 4000);
  }

  sat.addEventListener('click', () => {
    if (busy) return;
    // the satellite is mid-orbit, so read where it is right now and aim at the earth's center
    const o = orbit.getBoundingClientRect(), s = sat.getBoundingClientRect();
    const sx = s.left + s.width / 2 - o.left, sy = s.top + s.height / 2 - o.top;
    const a = Math.atan2(sy - C, sx - C), ix = C + Math.cos(a) * R, iy = C + Math.sin(a) * R;
    flash(el('line', { x1: sx, y1: sy, x2: ix, y2: iy, stroke: LASER, 'stroke-width': 3, 'stroke-linecap': 'round' }), 300);
    flash(el('circle', { cx: ix, cy: iy, r: 6, fill: LASER }), 300);
    el('circle', { cx: ix + Math.cos(a) * 4, cy: iy + Math.sin(a) * 4, r: rnd(11, 15), fill: BG }, bites); // chunk out of the edge
    debris(ix, iy, 8, [a - .9, a + .9], [15, 40]);
    shake(3, 200);
    if (++hits >= HITS) setTimeout(explode, 250);
  });
})();
