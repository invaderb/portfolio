// Easter egg (home page): type the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) while the hero is on screen and it becomes
// an arcade shooter. Asteroids, satellites, ships and UFOs fly at you out of the screen; aim the box with the mouse
// (or arrow keys / WASD) and click or press space to fire. Three hits and it's game over. Esc quits.
(() => {
	const hero = document.querySelector('.hero.full'), sky = document.querySelector('.sky');
	if (!hero || !sky || !sky.sky) return;
	const { makeRock, sprites, INK } = sky.sky;
	const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
	const LASER = '#ff4d4d', MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
	const Z0 = 7, LIVES = 3, AIM_SPEED = 560, BEST_KEY = 'arcade-best';
	// size = px across when it reaches you (at a 1200px-wide hero); speed = depth units per second
	const TYPES = [
		{ kind: 'rock', weight: 6, size: [70, 130], speed: 1, points: 10 },
		{ kind: 'satellite', weight: 2, size: [150, 190], speed: .8, points: 25 },
		{ kind: 'ship', weight: 1, size: [100, 120], speed: 1.9, points: 40 },
		{ kind: 'ufo', weight: 1, size: [130, 160], speed: 1.1, points: 50 },
	];
	const totalWeight = TYPES.reduce((s, t) => s + t.weight, 0);
	const rnd = (a, b) => a + Math.random() * (b - a);
	const dpr = Math.min(devicePixelRatio || 1, 2);
	const keys = new Set();
	let seq = 0, state = 'off', cv, ctx, ro, io, raf, w, h, k, visible = true, last;
	let objs, stars, bits, pops, lasers, score, lives, time, nextSpawn, cool, hurt, overAt, aim;
	let best = +localStorage.getItem(BEST_KEY) || 0;

	// --- trigger ---
	addEventListener('keydown', e => {
		if (state !== 'off') return onKey(e);
		if (e.target.closest && e.target.closest('input, textarea')) return; // typing in the mission log terminal
		const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
		if (key === CODE[seq]) seq++;
		else if (!(seq === 2 && key === 'ArrowUp')) seq = key === CODE[0] ? 1 : 0; // ↑↑↑↓↓… still counts
		if (seq === CODE.length) {
			seq = 0;
			if (hero.getBoundingClientRect().bottom > innerHeight / 2) open(); // only from the top of the page
		}
	});
	addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

	function open() {
		scrollTo({ top: 0, behavior: 'smooth' });
		hero.classList.add('arcade');
		cv = Object.assign(document.createElement('canvas'), { className: 'arcade-cv' });
		cv.setAttribute('role', 'img');
		cv.setAttribute('aria-label', 'Asteroid blaster game. Aim with the mouse or arrow keys, click or press space to fire, Escape to quit.');
		hero.append(cv);
		ctx = cv.getContext('2d');
		ro = new ResizeObserver(resize);
		ro.observe(cv);
		resize();
		io = new IntersectionObserver(([e]) => visible = e.isIntersecting);
		io.observe(hero);
		aim = { x: w / 2, y: h / 2 };
		stars = Array.from({ length: 160 }, () => newStar(rnd(.2, Z0)));
		objs = []; bits = []; pops = []; lasers = [];
		cv.addEventListener('pointermove', e => aim = local(e));
		cv.addEventListener('pointerdown', e => { if (e.button === 0) { aim = local(e); act(); } });
		state = 'title';
		last = performance.now();
		raf = requestAnimationFrame(frame);
	}

	function close() {
		cancelAnimationFrame(raf);
		ro.disconnect();
		io.disconnect();
		cv.remove();
		hero.classList.remove('arcade');
		keys.clear();
		state = 'off';
	}

	function resize() {
		w = cv.clientWidth; h = cv.clientHeight;
		cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		k = Math.max(.5, Math.min(w / 1200, h / 700)); // object scale for the hero's size
	}

	const local = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

	function onKey(e) {
		if (!visible) return; // scrolled away: let the page have its keys back
		const key = e.key.toLowerCase();
		if (key === 'escape') return close();
		if (key === ' ' || key === 'enter') {
			e.preventDefault();
			if (!e.repeat || state === 'play') act(); // holding space auto-fires (rate-limited by cool)
		}
		if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
			e.preventDefault();
			keys.add(key);
		}
	}

	// click / space: start, restart or fire depending on the screen
	function act() {
		if (state === 'title' || (state === 'over' && time - overAt > .8)) start();
		else if (state === 'play') fire();
	}

	function start() {
		objs = []; bits = []; pops = []; lasers = [];
		score = 0; lives = LIVES; time = 0; nextSpawn = .6; cool = 0; hurt = 0;
		state = 'play';
	}

	function gameOver() {
		state = 'over';
		for (const o of objs) { const p = project(o); burst(p.x, p.y, p.s); } // clear the field
		objs = [];
		overAt = time;
		if (score > best) { best = score; localStorage.setItem(BEST_KEY, best); }
	}

	// --- world ---
	function newStar(z = Z0) { return { wx: rnd(-1.6, 1.6), wy: rnd(-1.6, 1.6), z }; }

	function spawn() {
		let r = Math.random() * totalWeight;
		const t = TYPES.find(t => (r -= t.weight) < 0);
		const size = rnd(...t.size);
		objs.push({
			t, size, wx: rnd(-.85, .85), wy: rnd(-.75, .75), z: Z0, age: 0, phase: rnd(0, 6.3),
			vz: Math.min(t.speed * (1 + time * .025), t.speed * 3) * rnd(.85, 1.15), // they get faster the longer you last
			rot: rnd(0, 6.3), spin: t.kind === 'rock' ? rnd(-1.2, 1.2) : rnd(-.3, .3),
			img: t.kind === 'rock' ? makeRock(Math.round(size * k)) : sprites[t.kind],
		});
	}

	// perspective: things far away (big z) sit near the center and grow as they come at you
	function project(o) {
		const f = 1 / o.z;
		return { x: w / 2 + o.wx * w / 2 * f, y: h / 2 + o.wy * h / 2 * f, s: o.size * k * f };
	}

	function burst(x, y, s, color = INK) {
		for (let i = 0; i < 18; i++) {
			const a = rnd(0, 6.3), sp = rnd(60, 260) * Math.max(.6, s / 100);
			bits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(.5, .9), size: rnd(2, 5), rot: rnd(0, 6.3), color });
		}
	}

	function fire() {
		if (cool > 0) return;
		cool = .16;
		lasers.push({ x: aim.x, y: aim.y, life: .09 });
		const target = targetAt(aim.x, aim.y);
		if (!target) return;
		const p = project(target);
		objs.splice(objs.indexOf(target), 1);
		score += target.t.points;
		pops.push({ x: p.x, y: p.y, text: '+' + target.t.points, life: .8 });
		burst(p.x, p.y, p.s);
	}

	// the closest object under the aim box (generous hitbox: arcade, not a sim)
	function targetAt(x, y) {
		let hit = null;
		for (const o of objs) {
			const p = project(o);
			if (Math.hypot(p.x - x, p.y - y) < p.s * .45 + 10 && (!hit || o.z < hit.z)) hit = o;
		}
		return hit;
	}

	function update(dt) {
		const warp = state === 'play' ? 2.2 + time * .03 : 1.2;
		for (const s of stars) { s.z -= warp * dt; if (s.z < .15) Object.assign(s, newStar()); }
		const dx = (keys.has('arrowright') || keys.has('d')) - (keys.has('arrowleft') || keys.has('a'));
		const dy = (keys.has('arrowdown') || keys.has('s')) - (keys.has('arrowup') || keys.has('w'));
		aim.x = Math.max(0, Math.min(w, aim.x + dx * AIM_SPEED * dt));
		aim.y = Math.max(0, Math.min(h, aim.y + dy * AIM_SPEED * dt));
		time = (time || 0) + dt;
		hurt -= dt;
		if (state === 'play') {
			cool -= dt; nextSpawn -= dt;
			if (nextSpawn <= 0) {
				spawn();
				nextSpawn = Math.max(.35, 1.5 - time * .02) * rnd(.7, 1.3);
			}
			for (const o of [...objs]) {
				o.z -= o.vz * dt; o.rot += o.spin * dt; o.age += dt;
				if (o.z > 1) continue;
				// it reached you
				const p = project(o);
				objs.splice(objs.indexOf(o), 1);
				burst(p.x, p.y, p.s, LASER);
				hurt = .45;
				if (--lives <= 0) gameOver();
			}
		}
		for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .97; b.vy *= .97; b.rot += 5 * dt; b.life -= dt; }
		bits = bits.filter(b => b.life > 0);
		for (const p of pops) { p.y -= 40 * dt; p.life -= dt; }
		pops = pops.filter(p => p.life > 0);
		for (const l of lasers) l.life -= dt;
		lasers = lasers.filter(l => l.life > 0);
	}

	// --- drawing ---
	function drawObj(o) {
		const { x, y, s } = project(o), img = o.img;
		const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
		if (!iw) return;
		ctx.save();
		ctx.globalAlpha = Math.min(1, (Z0 - o.z) / 1.2); // fade in from the distance
		ctx.translate(x, y + (o.t.kind === 'ufo' ? Math.sin(o.age * 3 + o.phase) * s * .06 : 0));
		ctx.rotate(o.t.kind === 'ufo' ? Math.sin(o.age * 2 + o.phase) * .1 : o.rot);
		ctx.drawImage(img, -s / 2, -s * ih / iw / 2, s, s * ih / iw);
		ctx.restore();
	}

	function text(str, x, y, size, color = INK, font = MONO) {
		ctx.font = `600 ${size}px ${font}`;
		ctx.fillStyle = color;
		ctx.fillText(str, x, y);
	}

	function draw() {
		ctx.clearRect(0, 0, w, h);
		ctx.save();
		if (hurt > 0) ctx.translate(rnd(-1, 1) * hurt * 18, rnd(-1, 1) * hurt * 18);
		// warp starfield: short streaks from where each star was a moment ago
		ctx.strokeStyle = '#fff';
		ctx.lineCap = 'round';
		for (const s of stars) {
			const f = 1 / s.z, f0 = 1 / (s.z + .25);
			ctx.globalAlpha = Math.min(1, (Z0 - s.z) / Z0 + .15);
			ctx.lineWidth = Math.min(2.5, f * .9);
			ctx.beginPath();
			ctx.moveTo(w / 2 + s.wx * w / 2 * f0, h / 2 + s.wy * h / 2 * f0);
			ctx.lineTo(w / 2 + s.wx * w / 2 * f, h / 2 + s.wy * h / 2 * f);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		for (const o of [...objs].sort((a, b) => b.z - a.z)) drawObj(o); // far ones first
		for (const b of bits) {
			ctx.save();
			ctx.globalAlpha = Math.min(1, b.life * 2);
			ctx.fillStyle = b.color;
			ctx.translate(b.x, b.y);
			ctx.rotate(b.rot);
			ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
			ctx.restore();
		}
		ctx.textAlign = 'center';
		for (const p of pops) { ctx.globalAlpha = Math.min(1, p.life * 2); text(p.text, p.x, p.y, 16, LASER); }
		ctx.globalAlpha = 1;
		// twin cannons from the bottom corners
		ctx.strokeStyle = LASER;
		ctx.lineWidth = 3;
		for (const l of lasers) {
			ctx.globalAlpha = l.life / .09;
			ctx.beginPath();
			ctx.moveTo(w * .12, h); ctx.lineTo(l.x, l.y);
			ctx.moveTo(w * .88, h); ctx.lineTo(l.x, l.y);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		ctx.restore();
		if (hurt > 0) { ctx.fillStyle = `rgba(255, 77, 77, ${hurt * .5})`; ctx.fillRect(0, 0, w, h); }
		ctx.textAlign = 'center';

		const pad = n => String(n).padStart(6, '0');
		if (state === 'play') {
			drawAim(targetAt(aim.x, aim.y) ? LASER : INK);
			text(`SCORE ${pad(score)}    HULL ${'■ '.repeat(lives)}${'□ '.repeat(LIVES - lives)}   BEST ${pad(best)}`, w / 2, 32, 14);
		} else if (state === 'title') {
			text('ASTEROID BLASTER', w / 2, h / 2 - 40, Math.min(56, w / 12), INK, 'Futura, "Trebuchet MS", sans-serif');
			text('aim: mouse or arrow keys   fire: click or space   quit: esc', w / 2, h / 2 + 4, Math.min(14, w / 50));
			if (best) text(`BEST ${pad(best)}`, w / 2, h / 2 + 32, 14);
			if (time % 1.2 < .8) text('CLICK OR PRESS SPACE TO START', w / 2, h / 2 + 76, 16, LASER);
		} else if (state === 'over') {
			text('GAME OVER', w / 2, h / 2 - 40, Math.min(56, w / 10), LASER, 'Futura, "Trebuchet MS", sans-serif');
			text(`SCORE ${pad(score)}    BEST ${pad(best)}${score && score === best ? '  NEW BEST!' : ''}`, w / 2, h / 2 + 4, 16);
			if (time - overAt > .8) text('click or space to play again   esc to quit', w / 2, h / 2 + 48, Math.min(14, w / 50));
		}
	}

	// aim box: corner brackets plus a center dot; turns red when something is in the sights
	function drawAim(color) {
		const { x, y } = aim, r = 20, c = 8;
		ctx.strokeStyle = color;
		ctx.fillStyle = color;
		ctx.lineWidth = 2;
		ctx.beginPath();
		for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
			ctx.moveTo(x + sx * r, y + sy * (r - c));
			ctx.lineTo(x + sx * r, y + sy * r);
			ctx.lineTo(x + sx * (r - c), y + sy * r);
		}
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(x, y, 2, 0, 7);
		ctx.fill();
	}

	function frame(now) {
		const dt = Math.min((now - last) / 1000, .05);
		last = now;
		if (visible) { update(dt); draw(); } // paused while scrolled away
		raf = requestAnimationFrame(frame);
	}
})();
