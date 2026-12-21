'use strict';
// Lanterne : aucun film n'est hébergé ici. On indique où le voir légalement.
const $ = s => document.querySelector(s);
const view = $('#view');

// url(titre) : page de recherche du service. Sans url : on ouvre l'accueil et on copie le titre.
const PLATFORMS = [
  { name: 'Netflix', match: /netflix/i, home: 'https://www.netflix.com/', url: t => 'https://www.netflix.com/search?q=' + t },
  { name: 'Prime Video', match: /amazon|prime video/i, home: 'https://www.primevideo.com/', url: t => 'https://www.primevideo.com/search?phrase=' + t },
  { name: 'Canal+', match: /canal/i, home: 'https://www.canalplus.com/' },
  { name: 'Disney+', match: /disney/i, home: 'https://www.disneyplus.com/' },
  { name: 'Apple TV', match: /apple/i, home: 'https://tv.apple.com/', url: t => 'https://tv.apple.com/search?term=' + t },
  { name: 'HBO Max', match: /\bmax\b/i, home: 'https://www.hbomax.com/' },
  { name: 'Paramount+', match: /paramount/i, home: 'https://www.paramountplus.com/' },
  { name: 'YouTube', match: /youtube/i, home: 'https://www.youtube.com/', url: t => 'https://www.youtube.com/results?search_query=' + t },
  { name: 'Mubi', match: /mubi/i, home: 'https://mubi.com/' },
  { name: 'Arte', match: /^arte/i, home: 'https://www.arte.tv/fr/', url: t => 'https://www.arte.tv/fr/search/?q=' + t },
  { name: 'Rakuten TV', match: /rakuten/i, home: 'https://www.rakuten.tv/' },
  { name: 'Crunchyroll', match: /crunchyroll/i, home: 'https://www.crunchyroll.com/', url: t => 'https://www.crunchyroll.com/search?q=' + t },
];

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('lanterne.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lanterne.' + k, JSON.stringify(v)); } catch { toast('Enregistrement impossible sur cet appareil'); } },
};
const key = () => store.get('key', '');
const country = () => store.get('country', 'CI');

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return e;
}
let toastTimer;
function toast(m) {
  $('#toast').textContent = m;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3500);
}
const first = v => Array.isArray(v) ? v[0] : v;

async function getJSON(url, opt) {
  let r;
  try { r = await fetch(url, opt); } catch { throw new Error('Connexion impossible. Vérifiez votre réseau, puis réessayez.'); }
  if (r.status === 401) throw new Error('La clé TMDB est refusée. Vérifiez-la dans Réglages.');
  if (!r.ok) throw new Error('Le service ne répond pas (erreur ' + r.status + '). Réessayez plus tard.');
  return r.json();
}
function tmdb(path, params = {}, k = key()) {
  const u = new URL('https://api.themoviedb.org/3/' + path);
  u.search = new URLSearchParams({ language: 'fr-FR', ...params });
  if (k.startsWith('ey')) return getJSON(u, { headers: { Authorization: 'Bearer ' + k } });
  u.searchParams.set('api_key', k);
  return getJSON(u);
}
const fromTmdb = m => ({ id: 't/' + m.id, title: m.title, year: (m.release_date || '').slice(0, 4), img: m.poster_path && 'https://image.tmdb.org/t/p/w342' + m.poster_path });

// Films anciens déclarés dans le domaine public sur Internet Archive.
const FREE = 'collection:feature_films AND mediatype:movies AND licenseurl:*publicdomain* AND year:[1895 TO 1970] AND NOT title:(sex OR nudist OR nudists OR nude OR naked OR teaserama OR varietease OR nazi)';
async function archive(text, page = 1) {
  const words = (text || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().toLowerCase();
  const u = new URL('https://archive.org/advancedsearch.php');
  u.searchParams.set('q', FREE + (words ? ` AND title:(${words})` : ''));
  for (const f of ['identifier', 'title', 'year']) u.searchParams.append('fl[]', f);
  u.searchParams.append('sort[]', 'downloads desc');
  u.searchParams.set('rows', 24); u.searchParams.set('page', page); u.searchParams.set('output', 'json');
  const { response } = await getJSON(u);
  return { more: page * 24 < response.numFound, films: response.docs.map(d => ({ id: 'a/' + d.identifier, title: String(first(d.title) || d.identifier), year: String(first(d.year) || ''), img: 'https://archive.org/services/img/' + encodeURIComponent(d.identifier) })) };
}

function poster(f) {
  const box = h('div', { class: 'poster' }, 'Pas d’affiche');
  if (f.img) { const i = h('img', { src: f.img, alt: '', loading: 'lazy', onerror: () => box.replaceChildren('Pas d’affiche') }); box.replaceChildren(i); }
  return box;
}
const grid = films => h('div', { class: 'grid' }, films.map(f => h('a', { class: 'film', href: '#film/' + f.id }, poster(f), h('b', {}, f.title), h('small', {}, f.year))));

function openOn(p, title) {
  if (!title || p.url) return;
  navigator.clipboard?.writeText(title).then(() => toast('Titre copié : collez-le dans la recherche de ' + p.name), () => {});
}
const platLink = (p, title, cls = 'btn') => h('a', { class: cls, target: '_blank', rel: 'noopener', href: title && p.url ? p.url(encodeURIComponent(title)) : p.home, onclick: () => openOn(p, title) }, p.name);
const platGrid = title => h('div', { class: 'plats' }, PLATFORMS.map(p => platLink(p, title)));

function fill(load, render) {
  const box = h('div', {}, h('p', { class: 'muted' }, 'Chargement…'));
  const run = () => load().then(d => box.replaceChildren(...[render(d)].flat())).catch(e => box.replaceChildren(h('p', {}, e.message), h('button', { onclick: run }, 'Réessayer')));
  run();
  return box;
}
// Grille qui se complète avec « Voir plus ».
function paged(fetchPage, empty) {
  const box = h('div');
  const load = page => {
    const part = fill(() => fetchPage(page), r => {
      if (!r.films.length && page === 1) return h('p', { class: 'muted' }, empty);
      const more = r.more && h('div', { class: 'row' }, h('button', { onclick: () => { more.remove(); load(page + 1); } }, 'Voir plus'));
      return [grid(r.films), more].filter(Boolean);
    });
    if (page > 1) part.style.marginTop = '20px';
    box.append(part);
  };
  load(1);
  return box;
}
const pageOf = r => ({ films: r.results.map(fromTmdb), more: r.page < Math.min(r.total_pages, 500) });
const keyNote = () => h('div', { class: 'note' },
  h('p', {}, 'Ajoutez une clé TMDB gratuite pour voir les affiches, les nouveautés et la plateforme qui propose chaque film dans votre pays.'),
  h('p', {}, h('a', { href: '#reglages' }, 'Ajouter ma clé')));

const pages = {
  accueil() {
    const subs = store.get('subs', []);
    const out = [h('h1', {}, 'Que voulez-vous regarder ?')];
    if (key()) {
      out.push(h('h2', {}, subs.length ? 'Sur vos abonnements' : 'Populaires en ce moment'),
        paged(p => tmdb(subs.length ? 'discover/movie' : 'movie/popular', subs.length ? { page: p, sort_by: 'popularity.desc', watch_region: country(), with_watch_providers: subs.join('|'), with_watch_monetization_types: 'flatrate' } : { page: p }).then(pageOf), 'Aucun film trouvé pour ces abonnements dans ce pays.'));
    } else out.push(h('p', { class: 'muted' }, 'Tapez un titre en haut : vous pourrez l’ouvrir sur la plateforme de votre choix.'));
    out.push(h('h2', {}, 'Vos plateformes'), platGrid());
    if (!key()) out.push(keyNote(), h('h2', {}, 'Gratuits, à lire ici'), fill(() => archive(), r => grid(r.films.slice(0, 12))), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#gratuits' }, 'Tous les films gratuits')));
    return out;
  },
  gratuits: () => [h('h1', {}, 'Films gratuits'), h('p', { class: 'muted' }, 'Des classiques déclarés dans le domaine public, lus depuis Internet Archive. La plupart sont en anglais ou muets.'), paged(p => archive('', p), 'Aucun film trouvé.')],
  recherche(t) {
    $('#q').value = t;
    return [h('h1', {}, `« ${t} »`),
      key() ? paged(p => tmdb('search/movie', { query: t, page: p }).then(pageOf), 'Aucun film trouvé. Vérifiez l’orthographe du titre.') : null,
      h('h2', {}, 'Chercher ce titre sur'), platGrid(t), key() ? null : keyNote(),
      h('h2', {}, 'Gratuits, à lire ici'), paged(p => archive(t, p), 'Aucun film gratuit à ce titre.')];
  },
  liste() {
    const l = store.get('list', []);
    return [h('h1', {}, 'Ma liste'), l.length ? grid(l) : h('p', { class: 'muted' }, 'Votre liste est vide. Ouvrez un film et touchez « Ajouter à ma liste ».')];
  },
  film(id) {
    const [src, ref] = [id.slice(0, 1), id.slice(2)];
    return src === 'a' ? fill(() => getJSON('https://archive.org/metadata/' + encodeURIComponent(ref)), d => freeFilm(ref, d))
      : key() ? fill(() => tmdb('movie/' + encodeURIComponent(ref), { append_to_response: 'videos,watch/providers', include_video_language: 'fr,en' }), tmdbFilm) : keyNote();
  },
  reglages,
};

function listButton(f) {
  const has = () => store.get('list', []).some(x => x.id === f.id);
  const b = h('button', { onclick() {
    const l = store.get('list', []);
    store.set('list', has() ? l.filter(x => x.id !== f.id) : [f, ...l]);
    label();
  } });
  const label = () => { b.textContent = has() ? 'Retirer de ma liste' : 'Ajouter à ma liste'; };
  label();
  return b;
}
function freeFilm(ref, d) {
  if (!d.metadata) return h('p', {}, 'Ce film n’est plus disponible.');
  const f = { id: 'a/' + ref, title: String(first(d.metadata.title) || ref), year: String(first(d.metadata.year) || first(d.metadata.date) || '').slice(0, 4), img: 'https://archive.org/services/img/' + encodeURIComponent(ref) };
  return [h('h1', {}, f.title), h('p', { class: 'muted' }, f.year),
    h('iframe', { class: 'player', src: 'https://archive.org/embed/' + encodeURIComponent(ref), title: 'Lecture : ' + f.title, allow: 'fullscreen; autoplay', allowfullscreen: true }),
    h('div', { class: 'row' }, listButton(f), h('a', { class: 'btn', target: '_blank', rel: 'noopener', href: 'https://archive.org/details/' + encodeURIComponent(ref) }, 'Voir sur Internet Archive'))];
}
function tmdbFilm(m) {
  const f = fromTmdb(m), w = m['watch/providers']?.results?.[country()] || {};
  const group = (label, items) => items?.length ? [h('h2', {}, label), h('div', { class: 'row' }, items.map(p => {
    const known = PLATFORMS.find(x => x.match.test(p.provider_name));
    return known ? platLink({ ...known, name: p.provider_name }, m.title, 'btn primary') : h('a', { class: 'btn', href: w.link, target: '_blank', rel: 'noopener' }, p.provider_name);
  }))] : [];
  const offers = [...group('Avec un abonnement', w.flatrate), ...group('Gratuit', [...(w.free || []), ...(w.ads || [])]), ...group('À louer', w.rent), ...group('À acheter', w.buy)];
  const vids = (m.videos?.results || []).filter(v => v.site === 'YouTube' && v.type === 'Trailer');
  const v = vids.find(x => x.iso_639_1 === 'fr') || vids[0];
  return h('div', { class: 'detail' }, poster(f), h('div', {},
    h('h1', {}, m.title),
    h('p', { class: 'muted' }, [f.year, m.runtime && m.runtime + ' min', (m.genres || []).map(g => g.name).join(', ')].filter(Boolean).join(' · ')),
    h('p', {}, m.overview || 'Pas de résumé en français.'), h('div', { class: 'row' }, listButton(f)),
    offers.length ? [offers, h('small', {}, 'Disponibilités fournies par JustWatch.')] : [h('h2', {}, 'Où le regarder'), h('p', {}, 'Aucune offre connue dans votre pays. Vous pouvez vérifier directement :'), platGrid(m.title)],
    v ? [h('h2', {}, 'Bande-annonce'), h('iframe', { class: 'player', src: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.key), title: 'Bande-annonce', allow: 'fullscreen; encrypted-media', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' })] : null));
}
function reglages() {
  const input = h('input', { id: 'key', value: key(), autocomplete: 'off', spellcheck: 'false' });
  const save = async e => {
    e.preventDefault();
    const k = input.value.trim();
    try { if (k) await tmdb('configuration', {}, k); store.set('key', k); route(); toast(k ? 'Clé enregistrée' : 'Clé retirée'); } catch (err) { toast(err.message); }
  };
  const out = [h('h1', {}, 'Réglages'),
    h('form', { class: 'field', onsubmit: save }, h('label', { for: 'key' }, 'Clé TMDB'), input, h('div', { class: 'row' }, h('button', { class: 'primary' }, 'Enregistrer la clé')),
      h('small', {}, 'Gratuite : créez un compte sur ', h('a', { href: 'https://www.themoviedb.org/settings/api', target: '_blank', rel: 'noopener' }, 'themoviedb.org'), ', puis Paramètres, API. Elle reste sur cet appareil.'))];
  if (key()) out.push(fill(async () => {
    const [r, p] = await Promise.all([tmdb('watch/providers/regions'), tmdb('watch/providers/movie', { watch_region: country() })]);
    return [r.results, p.results];
  }, ([regions, provs]) => {
    let subs = store.get('subs', []);
    const names = new Intl.DisplayNames(['fr'], { type: 'region' });
    const list = regions.map(r => [r.iso_3166_1, names.of(r.iso_3166_1)]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
    if (!list.some(c => c[0] === country())) list.unshift([country(), names.of(country())]);
    const prio = p => p.display_priorities?.[country()] ?? p.display_priority;
    return [h('div', { class: 'field' }, h('label', { for: 'country' }, 'Pays'),
      h('select', { id: 'country', onchange: e => { store.set('country', e.target.value); store.set('subs', []); route(); } }, list.map(([c, n]) => h('option', { value: c, selected: c === country() }, n)))),
    h('h2', {}, 'Mes abonnements'), provs.length ? h('div', { class: 'checks' }, provs.sort((a, b) => prio(a) - prio(b)).slice(0, 40).map(p => h('label', {}, h('input', { type: 'checkbox', checked: subs.includes(p.provider_id), onchange: e => { subs = subs.filter(x => x !== p.provider_id); if (e.target.checked) subs.push(p.provider_id); store.set('subs', subs); } }), p.provider_name))) : h('p', { class: 'muted' }, 'Aucune plateforme connue pour ce pays.')];
  }));
  out.push(h('h2', {}, 'À propos'), h('p', { class: 'muted' }, 'Lanterne n’héberge aucun film. Les films des plateformes payantes s’ouvrent chez elles, avec votre abonnement. This product uses the TMDB API but is not endorsed or certified by TMDB.'));
  return out;
}

function route() {
  const hash = location.hash.slice(1) || 'accueil', i = hash.indexOf('/');
  const name = i < 0 ? hash : hash.slice(0, i);
  let arg = i < 0 ? '' : hash.slice(i + 1);
  try { arg = decodeURIComponent(arg); } catch {}
  const page = Object.hasOwn(pages, name) ? name : 'accueil';
  view.replaceChildren(...[pages[page](arg)].flat().filter(Boolean));
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
$('#search').addEventListener('submit', e => { e.preventDefault(); const t = $('#q').value.trim(); if (t) location.hash = 'recherche/' + encodeURIComponent(t); });
addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
