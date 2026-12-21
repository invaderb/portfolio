// Light/dark: follows the system until the visitor clicks the toggle, then remembers their choice.
// Loaded without defer in <head> so a saved theme applies before first paint (no flash).
// Also marks <html class="stuck"> while the nav is pinned, which shows the nav logo and moves the toggle onto the nav.
(() => {
	const root = document.documentElement, KEY = 'theme', sys = matchMedia('(prefers-color-scheme: dark)');
	const saved = localStorage.getItem(KEY);
	if (saved) root.dataset.theme = saved;
	const isDark = () => (root.dataset.theme || (sys.matches ? 'dark' : 'light')) === 'dark';

	addEventListener('DOMContentLoaded', () => {
		const nav = document.querySelector('.nav'), hero = document.querySelector('.hero'), heroLogo = document.querySelector('.logo-link');
		if (!nav) return;

		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'theme-toggle';
		btn.setAttribute('aria-label', 'Dark mode');
		const sync = () => {
			btn.setAttribute('aria-pressed', isDark());
			btn.innerHTML = `<svg class="ico" aria-hidden="true"><use href="/icons.svg#${isDark() ? 'sun' : 'moon'}"/></svg>`;
		};
		btn.onclick = () => {
			const next = isDark() ? 'light' : 'dark';
			// clicking back to the system's own setting clears the override, so it follows the system again
			if (next === (sys.matches ? 'dark' : 'light')) { delete root.dataset.theme; localStorage.removeItem(KEY); }
			else { root.dataset.theme = next; localStorage.setItem(KEY, next); }
			sync();
		};
		sys.addEventListener('change', sync);
		sync();
		document.body.append(btn);

		if (heroLogo) {
			const logo = heroLogo.cloneNode(true);
			logo.className = 'nav-logo';
			nav.prepend(logo);
		}
		// the nav sticks exactly when the hero above it has scrolled out of view
		if (hero) new IntersectionObserver(([e]) => root.classList.toggle('stuck', !e.isIntersecting)).observe(hero);
	});
})();
