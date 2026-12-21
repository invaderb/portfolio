// Mission log prompt: type a section, a mission (name, slug or BH number) or a filter and hit Enter.
(() => {
  const form = document.querySelector('.log-foot'), out = document.querySelector('.log-out');
  if (!form || !out) return;
  const input = form.querySelector('input');
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  const SECTIONS = { about: 'about', home: 'about', portfolio: 'portfolio', projects: 'portfolio', tech: 'tech', technology: 'tech', skills: 'tech', contact: 'contact' };
  const FILTERS = { all: 'all', game: 'game', games: 'game', music: 'music', web: 'web' };
  const missions = [...document.querySelectorAll('.mission')].map(li => {
    const href = li.querySelector('.brief a').getAttribute('href');
    return {
      id: li.querySelector('.m-id').textContent.toLowerCase(),       // "bh-013"
      name: li.querySelector('.m-name').textContent,
      slug: href.split('/').filter(Boolean).pop(),                     // "acra-business"
      href,
    };
  });
  const words = [...Object.keys(SECTIONS), ...Object.keys(FILTERS), 'help', 'ls', 'clear', ...missions.map(m => m.slug)];
  const history = [];
  let hpos = 0;

  function print(...lines) {
    for (const l of lines) out.append(Object.assign(document.createElement('div'), { textContent: l }));
    while (out.childElementCount > 12) out.firstElementChild.remove(); // keep the panel short
  }

  function findMission(q) {
    const n = norm(q), num = q.replace(/^bh-?/, '');
    if (/^\d+$/.test(num)) return missions.filter(m => +m.id.slice(3) === +num);
    const exact = missions.filter(m => norm(m.name) === n || norm(m.slug) === n);
    return exact.length ? exact : missions.filter(m => norm(m.name).includes(n) || norm(m.slug).includes(n));
  }

  function run(raw) {
    const q = raw.trim().toLowerCase().replace(/^(open|cd|goto|go)\s+/, '');
    if (!q) return;
    if (q === 'help') return print('sections:  about  portfolio  tech  contact', 'filters:   all  game  music  web', 'missions:  type a name, slug or number (e.g. dustbloom, bh-005)', 'other:     ls  clear  help');
    if (q === 'ls') return print(...missions.map(m => `${m.id.toUpperCase()}  ${m.slug}`));
    if (q === 'clear') return out.replaceChildren();
    if (SECTIONS[q]) {
      print(`navigating to #${SECTIONS[q]}...`);
      return document.getElementById(SECTIONS[q]).scrollIntoView({ behavior: 'smooth' });
    }
    if (FILTERS[q]) {
      document.getElementById('f-' + FILTERS[q]).checked = true;
      return print(`filter: ${FILTERS[q]}`);
    }
    const found = q.length > 1 ? findMission(q) : [];
    if (found.length === 1) {
      print(`opening mission file ${found[0].id.toUpperCase()} ${found[0].name}...`);
      return setTimeout(() => location.href = found[0].href, 350);
    }
    if (found.length > 1) return print(`${found.length} missions match "${q}":`, ...found.map(m => `  ${m.slug}`));
    print(`command not found: ${q}. type "help"`);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value;
    print(`> ${v}`);
    if (v.trim()) history.push(v);
    hpos = history.length;
    input.value = '';
    run(v);
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Tab' && input.value) { // complete when there's exactly one match
      const n = input.value.toLowerCase(), hits = words.filter(w => w.startsWith(n));
      if (hits.length === 1) { e.preventDefault(); input.value = hits[0]; }
      else if (hits.length > 1) { e.preventDefault(); print(hits.join('  ')); }
    } else if (e.key === 'ArrowUp' && hpos > 0) {
      e.preventDefault(); input.value = history[--hpos];
    } else if (e.key === 'ArrowDown' && hpos < history.length) {
      e.preventDefault(); input.value = history[++hpos] ?? '';
    }
  });
})();
