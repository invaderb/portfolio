// Easter egg: click the orbiting satellite in Contact to laser the earth. Each hit digs a crater inward along the
// laser's line; keep blasting until a crater reaches the glowing red core, then it goes critical and explodes, then respawns.
(() => {
	const orbit = document.querySelector('.orbit');
	if (!orbit) return;
	const earth = orbit.querySelector('.earth'), fx = orbit.querySelector('.fx'), sat = orbit.querySelector('.sat');
	const NS = 'http://www.w3.org/2000/svg';
	const C = 78, R = 57;                                      // earth center and radius in the 156x156 .fx viewBox (match .orbit size in CSS)
	const CORE = 12;                                           // core radius; a crater "sees" it once they overlap by a few px
	const INK = 'currentColor', LASER = '#ff4d4d';
	const rnd = (a, b) => a + Math.random() * (b - a);
	let craters = [], busy = false;                            // craters: [x, y, r]

	const el = (tag, attrs, parent = fx) => {
		const e = document.createElementNS(NS, tag);
		for (const k in attrs) e.setAttribute(k, attrs[k]);
		parent.append(e);
		return e;
	};
	const defs = el('defs', {});
	const glow = el('radialGradient', { id: 'egg-core-glow' }, defs);
	el('stop', { offset: '0', 'stop-color': '#ffd27a' }, glow);
	el('stop', { offset: '.55', 'stop-color': LASER }, glow);
	el('stop', { offset: '1', 'stop-color': '#a01010' }, glow);
	const holes = el('clipPath', { id: 'egg-holes' }, defs);  // same circles as the craters, so the core only shows through them
	const bites = el('g', { style: 'fill: var(--bg)' });       // page background, so craters look like missing chunks
	const core = el('circle', { cx: C, cy: C, r: CORE, fill: 'url(#egg-core-glow)', 'clip-path': 'url(#egg-holes)' });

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

	function shake(px, ms, iterations = 1) {
		const k = [0, 1, -1, 1, 0].map(f => ({ transform: `translate(${f * px}px, ${-f * px / 2}px)` }));
		for (const e of [earth, bites, core]) e.animate(k, { duration: ms, iterations });
	}

	// core exposed: it flickers and the planet rumbles for a moment before it blows
	function critical() {
		busy = true;
		core.animate([{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 160, iterations: 5 });
		shake(2, 160, 5);
		setTimeout(explode, 800);
	}

	function explode() {
		const ring = el('circle', { cx: C, cy: C, r: 10, fill: 'none', stroke: INK, 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke' });
		ring.style.cssText = 'transform-box: fill-box; transform-origin: center';
		ring.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(11)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).finished.then(() => ring.remove());
		flash(el('circle', { cx: C, cy: C, r: 62, fill: LASER }), 450);
		debris(C, C, 36, [0, Math.PI * 2], [40, 150]);
		shake(6, 400);
		earth.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 350, fill: 'forwards' });
		setTimeout(() => { bites.replaceChildren(); holes.replaceChildren(); craters = []; }, 350);
		setTimeout(() => { // a new earth pops back in
			earth.getAnimations().forEach(a => a.cancel());
			earth.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.3, 1.6, .6, 1)' });
			busy = false;
		}, 4000);
	}

	sat.addEventListener('click', () => {
		if (busy) return;
		// the satellite is mid-orbit, so read where it is right now and aim at the earth's center
		const o = orbit.getBoundingClientRect(), s = sat.getBoundingClientRect();
		const sx = s.left + s.width / 2 - o.left, sy = s.top + s.height / 2 - o.top;
		const a = Math.atan2(sy - C, sx - C), cos = Math.cos(a), sin = Math.sin(a);
		// walk inward from the surface to the first spot that isn't already dug out: that's where this shot lands
		let d = R;
		while (d > 0 && craters.some(([x, y, r]) => Math.hypot(C + cos * d - x, C + sin * d - y) < r - 1)) d--;
		const ix = C + cos * d, iy = C + sin * d;
		const r = rnd(11, 15), bx = ix - cos * r * .5, by = iy - sin * r * .5; // crater sits just past the impact, digging deeper
		craters.push([bx, by, r]);
		el('circle', { cx: bx, cy: by, r }, bites);
		el('circle', { cx: bx, cy: by, r }, holes);
		flash(el('line', { x1: sx, y1: sy, x2: ix, y2: iy, stroke: LASER, 'stroke-width': 3, 'stroke-linecap': 'round' }), 300);
		flash(el('circle', { cx: ix, cy: iy, r: 6, fill: LASER }), 300);
		debris(ix, iy, 8, [a - .9, a + .9], [15, 40]);
		shake(3, 200);
		if (Math.hypot(bx - C, by - C) < r + CORE - 4) setTimeout(critical, 250);
	});
})();
