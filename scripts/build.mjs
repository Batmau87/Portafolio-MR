// Genera el sitio estático en /docs a partir de data/*.json y src/.
// Uso: npm run build   (o: npm run check, solo revisa qué falta en las fichas)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import crypto from 'node:crypto';
import { transform } from 'esbuild';
import { renderHome, renderProject, renderAbout, renderNotFound, makeCtx } from './templates.mjs';
import { LANGS, urlOf, localize } from './i18n.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'docs');
const CHECK = process.argv.includes('--check');
const WIDTHS = [480, 960, 1600];
const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);
const COPY_EXT = new Set(['.gif', '.mp4', '.webm', '.svg', '.pdf']);

const readJson = async (rel) => JSON.parse(await fs.readFile(path.join(ROOT, rel), 'utf8'));
const exists = (p) => fs.access(p).then(() => true, () => false);
const mtime = async (p) => (await fs.stat(p)).mtimeMs;
const write = async (rel, text) => {
  const f = path.join(OUT, rel);
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, text);
};

/** Convierte una imagen a WebP en varios anchos. Salta lo que ya está al día. */
async function processImage(file, outRel) {
  const name = path.basename(file, path.extname(file));
  const meta = await sharp(file).metadata();
  const widths = [...new Set(WIDTHS.filter((w) => w < meta.width).concat(Math.min(meta.width, WIDTHS.at(-1))))].sort((a, b) => a - b);
  const srcTime = await mtime(file);
  const variants = [];
  for (const w of widths) {
    const rel = `${outRel}/${name}-${w}.webp`;
    const dest = path.join(OUT, rel);
    if (!(await exists(dest)) || (await mtime(dest)) < srcTime) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await sharp(file).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(dest);
    }
    variants.push({ w, file: rel });
  }
  return { width: meta.width, height: meta.height, variants };
}

/** Procesa src/img/<slug>/* y devuelve { slug: { 'archivo.png': {variants...} } } */
async function processProjectImages(projects) {
  const result = {};
  for (const p of projects) {
    const dir = path.join(SRC, 'img', p.slug);
    result[p.slug] = {};
    if (!(await exists(dir))) continue;
    for (const f of await fs.readdir(dir)) {
      const ext = path.extname(f).toLowerCase();
      const full = path.join(dir, f);
      if (IMG_EXT.has(ext)) {
        result[p.slug][f] = CHECK ? { width: 1, height: 1, variants: [{ w: 1, file: '' }] } : await processImage(full, `img/${p.slug}`);
      } else if (COPY_EXT.has(ext) && !CHECK) {
        await fs.mkdir(path.join(OUT, 'img', p.slug), { recursive: true });
        await fs.copyFile(full, path.join(OUT, 'img', p.slug, f));
      }
    }
  }
  return result;
}

/** Logo, íconos e imagen para compartir, a partir de src/static/brand. */
async function brandAssets() {
  const brand = path.join(SRC, 'static', 'brand');
  const logo = path.join(brand, 'rvl-logo-src.png');
  const profile = path.join(brand, 'rvl-studio-profile-src.png');
  await fs.mkdir(path.join(OUT, 'img'), { recursive: true });
  if (await exists(logo)) {
    await sharp(logo).resize({ width: 480 }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, 'img/rvl-logo-480.webp'));
    await sharp(logo).resize({ width: 1200 }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, 'img/rvl-logo-1200.webp'));
    // Ícono: la R del logo (primer tramo del ancho) centrada sobre negro.
    const meta = await sharp(logo).metadata();
    // La R sola: arriba llega más a la derecha que abajo, donde empieza la V, así que se arma en dos tramos.
    const cut = Math.round(meta.height * 0.5);
    const top = await sharp(logo).extract({ left: 0, top: 0, width: Math.round(meta.width * 0.62), height: cut }).toBuffer();
    const bottom = await sharp(logo).extract({ left: 0, top: cut, width: Math.round(meta.width * 0.585), height: meta.height - cut }).toBuffer();
    const rCrop = await sharp({ create: { width: Math.round(meta.width * 0.62), height: meta.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: top, left: 0, top: 0 }, { input: bottom, left: 0, top: cut }])
      .png()
      .toBuffer();
    const sizes = { 'icon-512.png': 512, 'apple-touch-icon.png': 180, 'icon-32.png': 32 };
    for (const [file, size] of Object.entries(sizes)) {
      const inner = await sharp(rCrop).resize({ width: Math.round(size * 0.78), height: Math.round(size * 0.78), fit: 'inside' }).toBuffer();
      await sharp({ create: { width: size, height: size, channels: 4, background: '#000000' } })
        .composite([{ input: inner, gravity: 'center' }])
        .png()
        .toFile(path.join(OUT, 'img', file));
    }
    await fs.copyFile(path.join(OUT, 'img/icon-32.png'), path.join(OUT, 'favicon.ico'));
  }
  if (await exists(profile)) {
    // Imagen para compartir en redes: 1200x630, el logo con STUDIO sobre negro.
    const inner = await sharp(profile).resize({ height: 630 }).toBuffer();
    await sharp({ create: { width: 1200, height: 630, channels: 4, background: '#000000' } })
      .composite([{ input: inner, gravity: 'center' }])
      .png()
      .toFile(path.join(OUT, 'img/og.png'));
  }
}

/** Copia src/static (menos los originales del logo) a /docs. */
async function copyStatic() {
  const dir = path.join(SRC, 'static');
  const walk = async (d, rel = '') => {
    for (const e of await fs.readdir(d, { withFileTypes: true })) {
      if (rel === '' && e.name === 'brand') continue;
      const from = path.join(d, e.name);
      const to = path.join(OUT, rel, e.name);
      if (e.isDirectory()) await walk(from, path.join(rel, e.name));
      else {
        await fs.mkdir(path.dirname(to), { recursive: true });
        await fs.copyFile(from, to);
      }
    }
  };
  if (await exists(dir)) await walk(dir);
}

/** CSS y JS minificados, con un hash corto para que el navegador no use versiones viejas. */
async function buildAssets() {
  const read = (f) => fs.readFile(path.join(SRC, f), 'utf8');
  const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
  const css = (await transform(await read('css/main.css'), { loader: 'css', minify: true })).code;
  const bundle = [await read('js/fx.js'), await read('js/app.js'), await read('js/egg.js')].join('\n;\n');
  const rvl = (await transform(bundle, { loader: 'js', minify: true, target: 'es2018' })).code;
  const boot = (await transform(await read('js/boot.js'), { loader: 'js', minify: true, target: 'es2018' })).code;
  for (const [rel, code] of [['css/main.css', css], ['js/rvl.js', rvl], ['js/boot.js', boot]]) await write(rel, code);
  return { css: hash(css), js: hash(rvl), boot: hash(boot) };
}

/** Qué le falta a cada ficha. Es solo un aviso, nunca frena el build. */
function report(projects, images) {
  const need = [
    ['summary', 'resumen'], ['type', 'tipo'], ['year', 'año'], ['status', 'estado'], ['role', 'rol'],
    ['tools', 'herramientas'], ['challenge', 'reto'], ['results', 'resultado'], ['links', 'enlaces'], ['cover', 'portada']
  ];
  const empty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
  console.log('\nFichas de proyectos');
  for (const p of projects) {
    const miss = need.filter(([k]) => empty(p[k])).map(([, l]) => l);
    if (p.cover && !images[p.slug]?.[p.cover.src]) miss.push(`archivo de portada ${p.cover.src} (no está en src/img/${p.slug}/)`);
    const bad = (p.gallery || []).filter((g) => !images[p.slug]?.[g.src]).map((g) => g.src);
    if (bad.length) miss.push(`imágenes de galería sin archivo: ${bad.join(', ')}`);
    console.log(`  ${miss.length ? '·' : '✓'} ${p.name}${miss.length ? `: falta ${miss.join(', ')}` : ''}`);
  }
}

async function main() {
  const site = await readJson('data/site.json');
  const skills = await readJson('data/skills.json');
  const en = await readJson('data/en.json');
  const { projects: all } = await readJson('data/projects.json');
  const projects = all.filter((p) => p.published !== false);
  const slugs = new Set();
  for (const p of projects) {
    if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Slug inválido: ${p.slug}`);
    if (slugs.has(p.slug)) throw new Error(`Slug repetido: ${p.slug}`);
    slugs.add(p.slug);
  }
  const images = await processProjectImages([...projects, { slug: 'about' }]);
  report(projects, images);
  if (CHECK) return;

  for (const d of ['proyectos', 'sobre-mi', 'en', 'css', 'js']) await fs.rm(path.join(OUT, d), { recursive: true, force: true });
  await fs.rm(path.join(OUT, 'boot.json'), { force: true });
  await fs.mkdir(OUT, { recursive: true });
  await copyStatic();
  await brandAssets();
  const v = await buildAssets();

  for (const lang of LANGS) {
    const other = LANGS.find((l) => l !== lang);
    const L = localize(lang, { site, projects, skills }, en);
    const mk = (path_, altPath) => makeCtx({ site: L.site, lang, depth: path_.split('/').filter(Boolean).length, altPath, v, all: L });
    const homePath = urlOf(lang, 'home');
    await write(`${homePath}index.html`, renderHome(mk(homePath, urlOf(other, 'home')), { projects: L.projects, skills: L.skills, images }));
    const aboutPath = urlOf(lang, 'about');
    await write(`${aboutPath}index.html`, renderAbout(mk(aboutPath, urlOf(other, 'about')), { skills: L.skills, projects: L.projects, images }));
    for (const [i, p] of L.projects.entries()) {
      const pp = urlOf(lang, 'project', p.slug);
      await write(`${pp}index.html`, renderProject(mk(pp, urlOf(other, 'project', p.slug)), { project: p, index: i, projects: L.projects, images }));
    }
  }
  const esAll = localize('es', { site, projects, skills }, en);
  await write('404.html', renderNotFound(makeCtx({ site: esAll.site, lang: 'es', depth: 0, altPath: null, v, all: esAll })));
  await write('.nojekyll', '');
  await write('robots.txt', `User-agent: *\nAllow: /\n${site.url ? `Sitemap: ${site.url.replace(/\/$/, '')}/sitemap.xml\n` : ''}`);
  if (site.url) {
    const base = site.url.replace(/\/$/, '');
    const urls = LANGS.flatMap((l) => [urlOf(l, 'home'), urlOf(l, 'about'), ...projects.map((p) => urlOf(l, 'project', p.slug))]);
    await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  }
  console.log(`\nListo: ${projects.length} proyectos en 2 idiomas, sitio en /docs`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
