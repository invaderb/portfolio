// Hero sky: drifting, twinkling stars plus objects (asteroids, satellites, a ship, a UFO) on random paths.
// Plain JS, no dependencies. Objects only appear when the canvas has data-objects.
(() => {
  const cv = document.querySelector('.sky');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const withObjects = 'objects' in cv.dataset && !still;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0, h = 0, stars = [], objs = [], nextSpawn = 0, last = 0, running = false;

  const sprite = src => Object.assign(new Image(), { src });
  const sprites = { satellite: sprite('/img/space/satellite.svg'), ship: sprite('/img/space/ship.svg'), ufo: sprite('/img/space/ufo.svg') };

  // weight = how often it spawns; speeds in px/s; spin in rad/s
  const TYPES = [
    { kind: 'rock', weight: 6, size: [10, 34], speed: [12, 40], spin: [-.7, .7] },
    { kind: 'satellite', weight: 2, size: [60, 90], speed: [16, 30], spin: [-.12, .12] },
    { kind: 'ship', weight: 1, size: [40, 56], speed: [110, 170], face: true },
    { kind: 'ufo', weight: 1, size: [70, 90], speed: [35, 60], wobble: true },
  ];
  const totalWeight = TYPES.reduce((s, t) => s + t.weight, 0);

  const INK = '#e6e6e6', BG = '#0e1219'; // same mono line style as the site icons; BG fill hides stars behind shapes

  // Each asteroid is unique: a lumpy outline with a few crater rings.
  function makeRock(size) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), R = size / 2, lw = size < 20 ? 1.3 : 2;
    c.width = c.height = Math.ceil((size + 4) * dpr);
    g.scale(dpr, dpr);
    g.translate(R + 2, R + 2);
    // angular outline (straight edges, rounded joins) reads as rock; smooth curves read as a bubble
    const n = 7 + (Math.random() * 3 | 0), off = rnd(0, 6.3);
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = off + (i + rnd(-.25, .25)) / n * Math.PI * 2, r = R * rnd(.68, .98);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = BG;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.stroke();
    // craters: uneven sizes at asymmetric spots (matching pairs look like eyes); small rocks get fewer
    g.lineWidth = lw * .8;
    const craters = [[-.22, .12, .22], [.3, -.28, .12], [.18, .38, .08]].slice(0, size < 16 ? 1 : size < 26 ? 2 : 3);
    for (const [cx, cy, cr] of craters) {
      g.beginPath();
      g.arc(cx * R, cy * R, cr * R, 0, 7);
      g.stroke();
    }
    return c;
  }

  function spawn(inside) {
    let r = Math.random() * totalWeight;
    const t = TYPES.find(t => (r -= t.weight) < 0);
    const size = rnd(...t.size), sp = rnd(...t.speed);
    let x, y, ang;
    if (inside) {
      x = rnd(0, w); y = rnd(0, h); ang = rnd(0, Math.PI * 2);
    } else {
      // enter from a random edge, aimed at a random point in the middle area so it crosses the screen
      const edge = Math.random() * 4 | 0;
      x = edge === 0 ? -size : edge === 1 ? w + size : rnd(0, w);
      y = edge === 2 ? -size : edge === 3 ? h + size : rnd(0, h);
      ang = Math.atan2(rnd(h * .2, h * .8) - y, rnd(w * .2, w * .8) - x);
    }
    objs.push({
      t, size, x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      img: t.kind === 'rock' ? makeRock(size) : sprites[t.kind],
      rot: t.face ? ang : rnd(0, Math.PI * 2), spin: t.spin ? rnd(...t.spin) : 0,
      age: 0, phase: rnd(0, 6.3),
    });
  }

  function drawObj(o, time) {
    const { img, size, t } = o;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw) return; // sprite not loaded yet
    const dw = size, dh = size * ih / iw;
    ctx.save();
    ctx.translate(o.x, o.y + (t.wobble ? Math.sin(o.age * 2 + o.phase) * 6 : 0));
    ctx.rotate(t.wobble ? Math.sin(o.age * 1.4 + o.phase) * .07 : o.rot);
    if (t.kind === 'ship') { // flickering exhaust lines off the back of the disc
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const ey of [-dh * .14, 0, dh * .14]) {
        ctx.moveTo(-dw * .42, ey);
        ctx.lineTo(-dw * .42 - rnd(.1, .25) * dw, ey);
      }
      ctx.stroke();
    }
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    if (t.kind === 'satellite' && (time + o.phase) % 1.6 < .12) { // blinking beacon on the body
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, -dh * .22, Math.max(1.2, size / 50), 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  function resize() {
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round(w * h / 5000) }, () => {
      const a = rnd(0, Math.PI * 2), sp = rnd(1, 5);
      return { x: rnd(0, w), y: rnd(0, h), r: rnd(.3, 1.3), a: rnd(.35, 1), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, tw: rnd(.5, 2.2), ph: rnd(0, 6.3) };
    });
    draw(0, performance.now() / 1000);
  }

  function draw(dt, time) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (const s of stars) {
      s.x = (s.x + s.vx * dt + w) % w;
      s.y = (s.y + s.vy * dt + h) % h;
      ctx.globalAlpha = s.a * (.65 + .35 * Math.sin(time * s.tw + s.ph));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    objs = objs.filter(o => {
      o.age += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.spin * dt;
      const m = o.size * 2;
      if (o.x < -m || o.x > w + m || o.y < -m || o.y > h + m) return false;
      drawObj(o, time);
      return true;
    });
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, .05); // clamp so a background tab doesn't make things jump
    last = now;
    if (withObjects && now > nextSpawn) {
      if (objs.length < 5) spawn(false);
      nextSpawn = now + rnd(2500, 6500);
    }
    draw(dt, now / 1000);
    requestAnimationFrame(frame);
  }

  resize(); // size first so the initial objects are placed on screen
  new ResizeObserver(resize).observe(cv);
  if (withObjects) for (let i = 0; i < 3; i++) spawn(true);
  if (still) return; // reduced motion: static stars only (drawn by resize)
  // only animate while the hero is on screen
  new IntersectionObserver(([e]) => {
    running = e.isIntersecting;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  }).observe(cv);
})();
