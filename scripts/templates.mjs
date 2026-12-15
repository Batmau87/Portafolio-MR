// Plantillas HTML. Solo funciones que devuelven texto, sin librerías.
// Si un dato no existe, su bloque no se escribe: nunca se publican textos de relleno.
import { UI, urlOf, LANGS } from './i18n.mjs';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const has = (v) => (Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && v !== '' && !(typeof v === 'object' && Object.keys(v).length === 0));
const pad = (n) => String(n).padStart(2, '0');

// Etiquetas tipo consola: van en inglés en los dos idiomas.
export const TYPE_MONO = { videojuego: 'Game', vr: 'VR', '3d': '3D', motion: 'Motion', diseno: 'Design', fotografia: 'Photo', impresion3d: '3D print' };
const typeLabel = (t) => TYPE_MONO[t] || t;

// Íconos de la interfaz (trazo de 24x24).
export const ICON = {
  game: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 00-3.9 3.1l-1.5 6.2A2.5 2.5 0 003.7 17.5c.9 0 1.7-.5 2.1-1.3L7 14h10l1.2 2.2c.4.8 1.2 1.3 2.1 1.3a2.5 2.5 0 002.4-3.2l-1.5-6.2A4 4 0 0017.3 5z',
  vr: 'M3 8h18a1 1 0 011 1v7a1 1 0 01-1 1h-5l-2-3h-4l-2 3H3a1 1 0 01-1-1V9a1 1 0 011-1z',
  cube: 'M12 2l9 5v10l-9 5-9-5V7l9-5zM12 22V12M21 7l-9 5-9-5',
  play: 'M12 3a9 9 0 100 18 9 9 0 000-18zM10 8.5l6 3.5-6 3.5v-7z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7'
};
const TYPE_ICON = { videojuego: 'game', vr: 'vr', '3d': 'cube', motion: 'play', diseno: 'cube', fotografia: 'cube', impresion3d: 'cube' };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

/** Degradado azul de cada elemento del menú (mismo cálculo que usa app.js). */
export const bgFor = (ci, ii) => `linear-gradient(135deg, hsl(${214 + (((ci * 3 + ii) * 19) % 84)} 58% 21%), hsl(${240 + (((ci * 3 + ii) * 19) % 70)} 55% 6%) 72%)`;

/** <img> con srcset en WebP. `img` viene del procesado de imágenes del build. */
export function pic(img, { alt = '', sizes = '100vw', eager = false } = {}, root = '') {
  if (!img) return '';
  const srcset = img.variants.map((v) => `${root}${v.file} ${v.w}w`).join(', ');
  const big = img.variants[img.variants.length - 1];
  const h = Math.round((big.w * img.height) / img.width);
  return `<img src="${root}${big.file}" srcset="${srcset}" sizes="${sizes}" width="${big.w}" height="${h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/** Contexto de una página: idioma, rutas relativas y textos. */
export function makeCtx({ site, lang, depth, altPath, v, all }) {
  const root = '../'.repeat(depth);
  return {
    site,
    lang,
    ui: UI[lang],
    root,
    v,
    all,
    href: (kind, slug) => root + urlOf(lang, kind, slug),
    altHref: altPath != null ? root + altPath : null,
    altLang: lang === 'es' ? 'en' : 'es',
    year: new Date().getFullYear()
  };
}

const jsonScript = (id, data) => `<script type="application/json" id="${id}">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

function menuData(ctx, projects, skills) {
  const { ui, site } = ctx;
  const cats = [];
  const defs = [['videojuego', 'Games'], ['vr', 'VR'], ['3d', '3D'], ['motion', 'Motion'], ['diseno', 'Design']];
  for (const [type, label] of defs) {
    const items = projects
      .filter((p) => (p.type || []).includes(type))
      .slice(0, 4)
      .map((p) => ({
        title: p.name,
        sub: [...(p.type || []).slice(0, 2).map(typeLabel), p.year].filter(Boolean).join(' · '),
        desc: p.summary || '',
        href: ctx.href('project', p.slug)
      }));
    if (items.length) cats.push({ label, d: ICON[TYPE_ICON[type]], items });
  }
  const homeAbout = ctx.href('home') + '#about';
  const aboutItems = [
    { title: ui.profileTitle, sub: 'Quito, EC', desc: ui.profileDesc, href: homeAbout },
    { title: ui.skillsTitle, sub: `${skills.areas.filter((a) => a.items.length).length} areas`, desc: ui.skillsDesc, href: ctx.href('about') + '#skills' }
  ];
  if (site.contact.cv) aboutItems.push({ title: ui.cvTitle, sub: 'PDF', desc: ui.cvDesc, href: ctx.root + site.contact.cv, ext: true });
  cats.push({ label: 'About', d: ICON.user, items: aboutItems });
  const c = site.contact;
  const contact = [];
  if (c.email) contact.push({ title: ui.emailTitle, sub: 'Mail', desc: c.email, href: `mailto:${c.email}` });
  if (c.instagram) contact.push({ title: 'Instagram', sub: '@rvl_studio_', desc: ui.instagramDesc, href: c.instagram, ext: true });
  if (c.channel) contact.push({ title: 'YouTube', sub: 'RVL channel', desc: ui.youtubeDesc, href: c.channel, ext: true });
  if (c.linkedin) contact.push({ title: 'LinkedIn', sub: site.owner, desc: ui.linkedinDesc, href: c.linkedin, ext: true });
  if (contact.length) cats.push({ label: 'Contact', d: ICON.mail, items: contact });
  return cats;
}

function socials(ctx) {
  const c = ctx.site.contact;
  const list = [
    ['Instagram', c.instagram], ['LinkedIn', c.linkedin], ['YouTube', c.channel], ['itch.io', c.itch],
    ['GitHub', c.github], ['ArtStation', c.artstation]
  ].filter(([, u]) => has(u));
  const out = list.map(([l, u]) => `<a class="tg" href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`);
  if (has(c.cv)) out.push(`<a class="tg" href="${ctx.root}${esc(c.cv)}" target="_blank" rel="noopener">CV</a>`);
  return out.length ? `<nav class="soc mono" aria-label="Redes">${out.join('')}</nav>` : '';
}

function layout(ctx, { title, description, canonical, ogImage, body, jsonld, page, boot = '', altPaths = null }) {
  const { site, ui, lang, root } = ctx;
  const fullTitle = title ? `${title} | ${site.name} by ${site.owner}` : `${site.name} by ${site.owner}`;
  const desc = description || site.description;
  const abs = (p) => (site.url ? `${site.url.replace(/\/$/, '')}/${p}` : null);
  const og = abs(ogImage || 'img/og.png');
  const home = ctx.href('home');
  const projectLines = (ctx.all.projects || []).map((p) => `${p.name.padEnd(28)} ${(p.type || []).map(typeLabel).join('/').padEnd(10)} ${p.year || ''}`.trimEnd());
  const cfg = {
    root,
    home,
    lang,
    contact: { email: site.contact.email || '', instagram: '@rvl_studio_', youtube: '@RVL_Studio-v2n', linkedin: 'in/mauriciorivera04' },
    projects: projectLines,
    skills: (ctx.all.skills.areas || []).filter((a) => a.items.length && a.home !== false).map((a) => a.label || a.name),
    cat: ''
  };
  const alts = altPaths && site.url ? altPaths.map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${abs(p)}">`).join('\n') : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#030304">
${canonical != null && abs(canonical) ? `<link rel="canonical" href="${abs(canonical)}">` : ''}
${alts}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:locale" content="${lang === 'es' ? 'es_EC' : 'en_US'}">
${og ? `<meta property="og:image" content="${og}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="${root}favicon.ico" sizes="32x32">
<link rel="icon" href="${root}img/icon-512.png" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="${root}img/apple-touch-icon.png">
<link rel="preload" href="${root}fonts/red-hat-display-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/ibm-plex-mono-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}css/main.css?v=${ctx.v.css}">
<script>(function(){var d=document.documentElement;try{d.classList.add('js');if(sessionStorage.getItem('rvl-boot')==='1'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)||location.hash.length>1){d.classList.add('nb')}else{d.classList.add('boot-lock')}}catch(e){d.classList.add('nb')}})()</script>
<script>window.RVL=${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>
<noscript><style>#bootov{display:none!important}html.boot-lock,html.boot-lock body{overflow:auto!important}</style></noscript>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body data-page="${page}">
<a class="skip" href="#main">${esc(ui.skip)}</a>
${boot}
<div class="pg">
<canvas class="wv" data-waves aria-hidden="true"></canvas>
<div class="buzz">
<header class="wrap hd">
  <a href="${home}" aria-label="${esc(ui.logoAlt)}"><img class="logo-h" src="${root}img/rvl-logo-480.webp" width="240" height="92" alt="RVL"></a>
  <div class="hr">
    <nav class="mono" aria-label="${esc(ui.mainNav)}">
      <a href="${home}#top">Menu</a>
      <a href="${home}#work">Work</a>
      <a href="${home}#about">About</a>
      <a href="${home}#contact">Contact</a>
    </nav>
    <div class="ctl">
      <label class="fad mono"><span>Signal</span><input id="sig" type="range" min="0" max="100" value="70" aria-label="Signal: ${lang === 'es' ? 'intensidad del efecto terminal' : 'terminal effect intensity'}"></label>
      <button class="tg" id="snd" type="button" aria-pressed="false">SND off</button>
      ${ctx.altHref ? `<a class="tg" id="lang" href="${ctx.altHref}" hreflang="${ctx.altLang}" lang="${ctx.altLang}" aria-label="${esc(ui.switchTo)}">${ctx.altLang.toUpperCase()}</a>` : ''}
    </div>
  </div>
</header>
<main id="main">
${body}
</main>
<div class="endlogo" aria-hidden="true"><div class="elw"><img src="${root}img/rvl-logo-1200.webp" width="1200" height="462" alt=""><span class="sweep"></span></div></div>
<footer class="wrap ft mono">
  <span>© ${ctx.year} ${esc(site.name)} by ${esc(site.owner)}</span>
  <span class="rl">Quito, EC</span>
  <a href="#top">Back to top ↑</a>
</footer>
</div>
<div class="halo"></div><div class="grain" data-grain></div><div class="crt"></div>
</div>
<script src="${root}js/rvl.js?v=${ctx.v.js}" defer></script>
${page === 'home' ? `<script src="${root}js/boot.js?v=${ctx.v.boot}" defer></script>` : ''}
</body>
</html>
`;
}

/** Pantalla de arranque. Los datos del registro salen de las fichas, no se inventan. */
function bootOverlay(ctx, projects) {
  const { lang } = ctx;
  const homes = Object.fromEntries(LANGS.map((l) => [l, ctx.root + urlOf(l, 'home')]));
  return `<div class="scr idle" id="bootov" role="dialog" aria-label="RVL/OS boot screen" data-lang="${lang}" data-home-es="${homes.es}" data-home-en="${homes.en}">
  <div class="stage"><div class="buzz">
    <canvas class="wvbg" data-waves aria-hidden="true"></canvas>
    <div class="layer" data-l="rays"><div class="rays"></div></div>
    <div class="layer" data-l="aurora"><div class="aur a1"></div><div class="aur a2"></div></div>
    <div class="floor-wrap"><div class="floor"></div><div class="horizon"></div></div>
    <div class="lq"><canvas data-liquid data-preset="orbit" data-opt='{"blobs":[{"u":0.56,"v":0.5,"r":0.3},{"u":0.9,"v":0.3,"r":0.17}]}' aria-hidden="true"></canvas></div>
    <div class="layer" data-l="near" style="z-index:4">
      <div class="spk big" style="left:18%;top:22%"></div>
      <div class="spk" style="left:74%;top:14%;width:18px;height:18px;animation-delay:-1.4s"></div>
      <div class="spk big" style="left:88%;top:58%;animation-delay:-2.2s"></div>
      <div class="spk" style="left:9%;top:64%;width:16px;height:16px;animation-delay:-.8s"></div>
      <div class="spk" style="left:46%;top:82%;width:20px;height:20px;animation-delay:-2.9s"></div>
    </div>
    <div class="cm a"></div><div class="cm b"></div><div class="cm c"></div><div class="cm d"></div>
    <div class="meta tl mono">RVL/OS 1.0</div>
    <div class="meta tr"><button class="tg" type="button" id="bskip">Skip</button></div>
    <div class="meta bl mono">Quito, EC</div>
    <div class="meta br mono">© ${ctx.year}</div>

    <div class="scene s-idle">
      <div class="idl">
        <div class="pw">
          <div class="ring r1"></div><div class="ring r2"></div>
          <button class="power" id="bpower" type="button" aria-label="Power on"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1011.4 0"/></svg></button>
        </div>
        <p class="hint mono" style="margin:0 0 0 40px">Press to power on</p>
      </div>
    </div>

    <div class="scene s-boot">
      <div class="log" aria-hidden="true">
        <span class="ln l1 hi">RVL/OS 1.0 // boot sequence</span>
        <span class="ln l2">&gt; mount /projects ...... ${pad(projects.length)} found</span>
        <span class="ln l3">&gt; engine ............... unity</span>
        <span class="ln l4">&gt; xr device ............ quest 3s</span>
        <span class="ln l5">&gt; fabricator ........... neptune 4 plus</span>
        <span class="ln l6">&gt; operator ............. mauricio rivera</span>
        <span class="ln l7">&gt; locale ............... quito, ec</span>
        <span class="ln l8 hi">&gt; system ready</span>
      </div>
      <div class="tube"><i id="btube"></i></div>
      <div class="pct" id="bpct" aria-hidden="true">0%</div>
    </div>

    <div class="scene s-ready">
      <div class="mark">
        <div class="glow"></div>
        <h1 style="margin:0;font-size:0;line-height:0"><span class="logo"><img src="${ctx.root}img/rvl-logo-1200.webp" width="1200" height="462" alt="RVL"><span class="sweep"></span></span></h1>
        <p class="by">by Mauricio Rivera</p>
      </div>
      <div class="go">
        <div class="langsel mono" role="group" aria-label="Language">
          <button class="tg" type="button" data-lang="es" aria-pressed="${lang === 'es'}">ES</button>
          <button class="tg" type="button" data-lang="en" aria-pressed="${lang === 'en'}">EN</button>
        </div>
        <button class="enter gbtn" id="benter" type="button">Enter <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15"/><path d="M13 6l6 6-6 6"/></svg></button>
      </div>
    </div>
  </div></div>
  <div class="vig"></div>
  <div class="halo"></div>
  <div class="grain" data-grain></div>
  <div class="crt"></div>
</div>`;
}

function hexOfName(name) {
  // Tamaño del título grande según el largo del nombre, para que nunca se salga de la pantalla.
  const n = name.length;
  return n <= 9 ? 'xl' : n <= 16 ? 'l' : 'm';
}

function coverBlock(img, p, ctx, { sizes, eager }) {
  if (img) return pic(img, { alt: p.cover?.alt || '', sizes, eager }, ctx.root);
  const ic = ICON[TYPE_ICON[(p.type || [])[0]] || 'cube'];
  return `<div class="cv" style="background:${bgFor(0, p.slug.length)}" aria-hidden="true">${svg(ic)}</div>`;
}

export function renderHome(ctx, { projects, skills, images }) {
  const { site, ui } = ctx;
  const menu = menuData(ctx, projects, skills);
  const first = menu[0].items[0];
  const pat = [
    { cls: 'c7', ar: '16/10', sizes: '(min-width: 861px) 58vw, 100vw' },
    { cls: 'c5 off', ar: '4/5', sizes: '(min-width: 861px) 41vw, 100vw' },
    { cls: 'c5', ar: '4/5', sizes: '(min-width: 861px) 41vw, 100vw' },
    { cls: 'c7 off', ar: '16/10', sizes: '(min-width: 861px) 58vw, 100vw' }
  ];
  const card = (p, i) => {
    const q = pat[i % 4];
    const img = p.cover && images[p.slug]?.[p.cover.src];
    return `
      <a class="card tl ${q.cls}" href="${ctx.href('project', p.slug)}">
        <div class="ph" style="aspect-ratio:${q.ar}">
          ${coverBlock(img, p, ctx, { sizes: q.sizes, eager: i < 2 })}
          <span class="chip mono">${(p.type || []).slice(0, 2).map(typeLabel).join(' · ')}</span>
        </div>
        <div class="cap"><span class="mono mu">${pad(i + 1)}</span><h3>${esc(p.name)}</h3>${has(p.year) ? `<span class="mono mu">${esc(p.year)}</span>` : ''}</div>
      </a>`;
  };
  const a = site.about;
  const homeSkills = skills.areas.filter((s) => s.items.length && s.home !== false);
  const photo = a.photo && images.about?.[a.photo.src];
  const body = `
  ${jsonScript('rvl-menu', menu)}
  <section class="xmb" id="top" aria-label="Menu">
    <div class="lqi"><canvas data-liquid data-preset="orbit" data-opt='{"blobs":[{"u":0.5,"v":0.52,"r":0.3}]}' aria-hidden="true"></canvas></div>
    <span class="spk" style="left:6%;top:120px;width:16px;height:16px;animation-delay:-1.9s"></span>
    <span class="spk" style="left:62%;top:30px;width:22px;height:22px"></span>
    <div class="cue mono" aria-hidden="true"><i>◂</i><span>Pick a category</span><i>▸</i></div>
    <div class="clk glass mono" aria-hidden="true"><b>--:--</b><span class="mu">Quito, EC</span></div>

    <nav class="cats" aria-label="Categories">
      ${menu.map((c, i) => `<button class="cat${i === 0 ? ' on' : ''}" type="button" data-cat="${i}" aria-pressed="${i === 0}"><span class="ico glass">${svg(c.d)}</span><span class="lbl mono">${c.label}</span></button>`).join('\n      ')}
    </nav>

    <div class="items">
      ${menu[0].items.map((it, i) => `<a class="it${i === 0 ? ' on' : ''}" href="${esc(it.href)}"><span class="tile glass">${svg(menu[0].d)}</span><span><h3>${esc(it.title)}</h3><span class="sub mono">${esc(it.sub)}</span></span></a>`).join('\n      ')}
    </div>

    <aside class="info glass" aria-live="polite">
      <div class="pv" style="background:${bgFor(0, 0)}">
        <div class="pi">${svg(menu[0].d)}</div>
        <span class="pt mono">${menu[0].label} · preview</span>
      </div>
      <p class="mono mu">${menu[0].label} · 01/${pad(menu[0].items.length)}</p>
      <h2>${esc(first.title)}</h2>
      <p class="d">${esc(first.desc)}</p>
      <div class="act">
        <a class="gbtn" href="${esc(first.href)}">Open →</a>
        <a class="gbtn alt" href="#work">Selected work ↓</a>
      </div>
    </aside>

    <div class="lead">
      <h1>${esc(ui.homeLead)}</h1>
      <span class="mono">Tap or hover to browse · Scroll for selected work ↓</span>
    </div>
  </section>

  <section class="wrap sec" id="work">
    <div class="lab mono"><span>01 — Selected work</span><a class="mu" href="#top" style="white-space:nowrap">All ${projects.length} · menu ↑</a></div>
    <div class="grid cards">${projects.map(card).join('')}
    </div>
  </section>

  <section class="wrap sec" id="about">
    <div class="lab mono"><span>02 — About</span><span class="mu">Quito, EC</span></div>
    <div class="grid ab">
      ${photo ? `<div class="pt"><div class="ph fit" style="aspect-ratio:4/5">${pic(photo, { alt: a.photo.alt, sizes: '(min-width: 861px) 33vw, 100vw' }, ctx.root)}</div></div>` : ''}
      <div class="tx${photo ? '' : ' wide'}">
        ${has(a.paragraphs?.[0]) ? `<p class="st">${esc(a.paragraphs[0])}</p>` : ''}
        ${has(a.paragraphs?.[1]) ? `<p class="sm">${esc(a.paragraphs[1])}</p>` : ''}
        ${has(a.lookingFor) ? `<p class="sm last">${esc(a.lookingFor)}</p>` : ''}
        ${homeSkills.length ? `<div class="sk">${homeSkills.map((s, i) => `<div><span class="mono mu">${pad(i + 1)}</span><span>${esc(s.label || s.name)}</span></div>`).join('')}</div>` : ''}
        <div class="act2"><a class="gbtn alt" href="${ctx.href('about')}">${esc(ui.fullProfile)}</a>${has(site.contact.cv) ? `<a class="gbtn alt" href="${ctx.root}${esc(site.contact.cv)}" target="_blank" rel="noopener">${esc(ui.cv)}</a>` : ''}</div>
      </div>
    </div>
  </section>

  ${contactSection(ctx, '03 — Contact', true)}`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'Person', name: site.owner, jobTitle: site.role, address: { '@type': 'PostalAddress', addressLocality: 'Quito', addressCountry: 'EC' }, ...(site.url ? { url: site.url } : {}) };
  return layout(ctx, { title: '', description: site.description, canonical: urlOf(ctx.lang, 'home'), body, jsonld, page: 'home', boot: bootOverlay(ctx, projects), altPaths: LANGS.map((l) => [l, urlOf(l, 'home')]) });
}

function contactSection(ctx, label, drip) {
  const { site, ui } = ctx;
  const mail = site.contact.email;
  return `<section class="wrap sec" id="contact" style="position:relative">
    <div class="lab mono"><span>${label}</span><span class="mu">Open to work</span></div>
    <div class="grid ct"><h2>${esc(ui.contactH2)}</h2></div>
    ${drip ? `<div class="lqc"><canvas data-liquid data-preset="drip" aria-hidden="true"></canvas></div>
    <span class="spk" style="left:44%;top:150px;width:20px;height:20px;animation-delay:-2.4s"></span>` : ''}
    ${mail ? `<a class="mail" href="mailto:${esc(mail)}">${esc(mail)}</a>` : ''}
    ${socials(ctx)}
  </section>`;
}

/** Carrusel de imágenes de un proyecto. Sin JS funciona como tira con desplazamiento y snap. */
function carousel(gal, imgs, ctx, name) {
  const n = gal.length;
  const ar = (im) => `${im.width}/${im.height}`;
  const slides = gal.map((g, i) => {
    const im = imgs[g.src];
    return `<li class="car-slide" id="${esc(ctx.lang)}-car-${i}" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${n}" data-i="${i}">${pic(im, { alt: g.alt || '', sizes: '(min-width: 1200px) 1100px, 100vw', eager: i === 0 }, ctx.root)}</li>`;
  }).join('');
  const thumbs = gal.map((g, i) => {
    const im = imgs[g.src];
    const v = im.variants[0];
    return `<button type="button" class="car-th${i === 0 ? ' on' : ''}" data-i="${i}" aria-label="${esc(g.caption || String(i + 1))}"><img src="${ctx.root}${v.file}" alt="" width="96" height="${Math.round(96 * im.height / im.width)}" loading="lazy" decoding="async"></button>`;
  }).join('');
  const first = gal[0];
  return `<div class="car" data-car role="region" aria-roledescription="carousel" aria-label="${esc(name)}">
    <div class="car-stage">
      <ul class="car-track" tabindex="0">${slides}</ul>
      <button type="button" class="car-btn prev glass" aria-label="${ctx.lang === 'en' ? 'Previous image' : 'Imagen anterior'}" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="car-btn next glass" aria-label="${ctx.lang === 'en' ? 'Next image' : 'Imagen siguiente'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      <span class="car-count mono glass" aria-hidden="true"><b>01</b> / ${pad(n)}</span>
    </div>
    <p class="car-cap" aria-live="polite"><span class="mono mu car-no">01</span><span class="car-tx">${esc(first.caption || '')}</span></p>
    <div class="car-thumbs" aria-label="${ctx.lang === 'en' ? 'Thumbnails' : 'Miniaturas'}">${thumbs}</div>
  </div>`;
}

export function renderProject(ctx, { project: p, index, projects, images }) {
  const { site, ui } = ctx;
  const imgs = images[p.slug] || {};
  const cover = p.cover && imgs[p.cover.src];
  const portrait = !!cover && cover.width / cover.height < 0.95;
  const L = ui.fieldLabels;
  const facts = [
    [L.type, has(p.type) ? p.type.map(typeLabel).join(' · ') : null],
    [L.role, p.role], [L.year, p.year], [L.status, p.status], [L.duration, p.duration], [L.team, p.team],
    [L.tools, has(p.tools) ? p.tools.join(', ') : null],
    ...Object.entries(p.specs || {})
  ].filter(([, v]) => has(v));
  const sec = (label, sub, inner) => (inner ? `<section class="wrap sec"><div class="lab mono"><span>${label}</span>${sub ? `<span class="mu">${sub}</span>` : ''}</div>${inner}</section>` : '');
  const notes = [['Challenge', p.challenge], ['Solution', p.solution], ['Learned', p.learned]].filter(([, v]) => has(v));
  const gal = (p.gallery || []).filter((g) => imgs[g.src]);
  const next = projects[(index + 1) % projects.length];
  const body = `
  <p class="wrap crumb mono"><a href="${ctx.href('home')}#work">Work</a> / ${pad(index + 1)} — ${esc(p.name)}</p>
  <div class="hero${portrait ? ' po' : ''}">
    ${portrait ? `<div class="pbg" aria-hidden="true">${coverBlock(cover, { ...p, cover: { ...p.cover, alt: '' } }, ctx, { sizes: '40vw', eager: false })}</div>` : ''}
    ${coverBlock(cover, p, ctx, { sizes: portrait ? '(min-width: 861px) 46vw, 100vw' : '100vw', eager: true })}
    <div class="scrim"></div>
    <div class="t"><h1 class="${hexOfName(p.name)}">${esc(p.name)}</h1></div>
  </div>
  ${facts.length ? `<dl class="wrap facts mono">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
  ${has(p.summary) ? `<section class="wrap sec" style="position:relative"><span class="spk" style="left:30%;top:100px;width:20px;height:20px"></span><div class="grid ov"><p class="mono mu k">Overview</p><p class="lead">${esc(p.summary)}</p>${has(p.context) ? `<p class="more">${esc(p.context)}</p>` : ''}</div></section>` : ''}
  ${sec('Scope', '', has(p.did) ? `<ol class="rows">${p.did.map((d, i) => `<li><span class="mono mu">${pad(i + 1)}</span><span>${esc(d)}</span></li>`).join('')}</ol>` : '')}
  ${sec('Results', '', has(p.results) ? `<div class="grid nar">${p.results.map((r) => `<div><h3 class="mono">${esc(r.label)}</h3><p>${esc(r.value)}</p></div>`).join('')}</div>` : '')}
  ${sec('Notes', esc(ui.notesSub), notes.length ? `<div class="grid nar">${notes.map(([k, v]) => `<div><h3 class="mono">${k}</h3><p>${esc(v)}</p></div>`).join('')}</div>` : '')}
  ${sec('Videos', `${(p.videos || []).length} shorts`, has(p.videos) ? `<div class="shorts">${p.videos.map((v, i) => `<div class="vid short"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.youtube)}" title="${esc(p.name)}, ${ui.videoTitle} ${i + 1}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`).join('')}</div>` : '')}
  ${sec('Video', '', p.video?.youtube ? `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${esc(p.video.youtube)}" title="${esc(p.name)}, ${ui.videoTitle}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : '')}
  ${sec('Gallery', `${pad(gal.length)} frames`, gal.length ? carousel(gal, imgs, ctx, p.name) : '')}
  ${sec(has(p.links) && has(p.credits) ? 'Links & credits' : has(p.links) ? 'Links' : 'Credits', '', has(p.links) || has(p.credits) ? `<div class="grid nar">
    ${has(p.links) ? `<div><h3 class="mono">Links</h3><ul class="plain">${p.links.map((l) => `<li><a class="ul" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul></div>` : ''}
    ${has(p.credits) ? `<div><h3 class="mono">Credits</h3><ul class="plain">${p.credits.map((c) => `<li>${c.url ? `<a class="ul" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a>` : esc(c.name)}${has(c.role) ? `<span class="mu">, ${esc(c.role)}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
  </div>` : '')}
  ${projects.length > 1 ? `<section class="wrap sec"><div style="position:relative"><div class="lqn"><canvas data-liquid data-preset="drip" aria-hidden="true"></canvas></div><a class="next" href="${ctx.href('project', next.slug)}"><span class="mono mu">${esc(ui.next)}</span><p class="n">${esc(next.name)} →</p></a></div></section>` : ''}`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.name, description: p.summary || undefined, creator: { '@type': 'Person', name: site.owner }, ...(p.year ? { dateCreated: String(p.year).slice(0, 4) } : {}) };
  const altSlug = p.slug;
  return layout(ctx, { title: p.name, description: p.summary || site.description, canonical: urlOf(ctx.lang, 'project', altSlug), body, jsonld, page: 'project', altPaths: LANGS.map((l) => [l, urlOf(l, 'project', altSlug)]) });
}

export function renderAbout(ctx, { skills, projects, images }) {
  const { site, ui } = ctx;
  const a = site.about;
  const H = ui.h;
  const nameOf = Object.fromEntries(projects.map((p) => [p.slug, p.name]));
  const areas = skills.areas.filter((x) => x.items.length);
  const photo = a.photo && images.about?.[a.photo.src];
  const list = (arr) => `<ol class="rows">${arr.map((t, i) => `<li><span class="mono mu">${pad(i + 1)}</span><span>${esc(t)}</span></li>`).join('')}</ol>`;
  const sec = (label, inner, id = '') => (inner ? `<section class="wrap sec"${id ? ` id="${id}"` : ''}><div class="lab mono"><span>${label}</span></div>${inner}</section>` : '');
  const body = `
  <p class="wrap crumb mono"><a href="${ctx.href('home')}">Home</a> / About</p>
  <header class="wrap abh"><h1>${esc(ui.aboutTitle)}</h1><p class="mono mu">${esc(ui.aboutLead)}</p></header>
  <section class="wrap sec" id="profile">
    <div class="grid ab">
      ${photo ? `<div class="pt"><div class="ph fit" style="aspect-ratio:4/5">${pic(photo, { alt: a.photo.alt, sizes: '(min-width: 861px) 33vw, 100vw', eager: true }, ctx.root)}</div></div>` : ''}
      <div class="tx${photo ? '' : ' wide'}">
        ${has(a.paragraphs?.[0]) ? `<p class="st">${esc(a.paragraphs[0])}</p>` : ''}
        ${(a.paragraphs || []).slice(1).map((t) => `<p class="sm">${esc(t)}</p>`).join('')}
        ${has(site.contact.cv) ? `<div class="act2"><a class="gbtn" href="${ctx.root}${esc(site.contact.cv)}" target="_blank" rel="noopener">${esc(ui.cv)}</a></div>` : ''}
      </div>
    </div>
  </section>
  ${sec(H.education, has(a.education) ? `<div class="grid ov"><p class="lead sm2">${esc(a.education)}</p></div>` : '')}
  ${sec(H.looking, has(a.lookingFor) ? `<div class="grid ov"><p class="lead sm2">${esc(a.lookingFor)}</p></div>` : '')}
  ${sec(H.experience, has(a.experience) ? list(a.experience) : '')}
  ${sec(H.courses, has(a.courses) || has(a.certificates) ? list([...(a.courses || []), ...(a.certificates || [])]) : '')}
  ${sec(H.publications, has(a.publications) ? `<ul class="plain wide">${a.publications.map((x) => `<li><a class="ul" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)} ↗</a></li>`).join('')}</ul>` : '')}
  ${areas.length ? `<section class="wrap sec" id="skills"><div class="lab mono"><span>${H.skills}</span><span class="mu">${pad(areas.length)} areas</span></div>
    ${areas.map((ar) => `<div class="grid sa"><h3 class="mono">${esc(ar.name)}</h3><ul class="plain">${ar.items.map((it) => `<li><strong>${esc(it.name)}</strong>${has(it.level) ? ` <span class="mono mu lvl">${esc(it.level)}</span>` : ''}${has(it.did) ? `<span class="mu d2">${esc(it.did)}</span>` : ''}${has(it.projects) && it.projects.some((s) => nameOf[s]) ? `<span class="in mono">${esc(ui.in)} ${it.projects.filter((s) => nameOf[s]).map((s) => `<a class="ul" href="${ctx.href('project', s)}">${esc(nameOf[s])}</a>`).join(', ')}</span>` : ''}</li>`).join('')}</ul></div>`).join('')}
  </section>` : ''}
  ${contactSection(ctx, 'Contact', false)}`;
  return layout(ctx, { title: ui.aboutTitle, description: site.description, canonical: urlOf(ctx.lang, 'about'), body, page: 'about', altPaths: LANGS.map((l) => [l, urlOf(l, 'about')]) });
}

export function renderNotFound(ctx) {
  const { ui, site } = ctx;
  // La página 404 se sirve desde cualquier ruta: usa rutas absolutas desde la raíz del sitio.
  const base = site.url ? new URL(site.url).pathname.replace(/\/$/, '') + '/' : './';
  const c2 = { ...ctx, root: base, href: (k, s) => base + urlOf(ctx.lang, k, s), altHref: null };
  const body = `<section class="wrap sec"><h1 class="nf">${esc(ui.notFound)}</h1><p class="mt"><a class="gbtn" href="${base}">${esc(ui.backHome)}</a></p></section>`;
  return layout(c2, { title: ui.notFound, description: site.description, body, page: '404' });
}
