# RVL by Mauricio Rivera

Sitio estático. No usa frameworks: el contenido vive en `data/*.json` y un script genera las páginas HTML en `docs/`, en español (`/`) y en inglés (`/en/`).

Los textos en inglés están en `data/en.json`. Solo se escribe lo que cambia respecto al español; lo que falta se muestra en español.

## Agregar un proyecto

1. Copia un bloque de `data/projects.json` y cambia `slug` (minúsculas y guiones) y `name`.
2. Pon las imágenes en `src/img/<slug>/` (originales, en buena calidad).
3. En el JSON escribe solo el nombre del archivo: `"cover": { "src": "portada.png", "alt": "Qué se ve" }`.
4. Corre `npm run build`. Te dice qué le falta a cada ficha.

Todo campo en `null` o vacío no se muestra. Con `"published": false` el proyecto queda oculto.

## Comandos

```
npm install        # una sola vez
npm run build      # genera /docs (imágenes WebP, CSS y JS minificados, páginas ES/EN, sitemap)
npm run check      # solo muestra qué falta en las fichas
```

## Publicar en GitHub Pages

1. Sube el repo a GitHub (incluye la carpeta `docs/` ya generada).
2. En el repo: Settings, Pages, Source: "Deploy from a branch", rama `main`, carpeta `/docs`.
3. Pon la URL final en `data/site.json` (`"url"`) para activar sitemap y enlaces canónicos, y vuelve a correr `npm run build`.

## Estructura

```
data/site.json       datos generales y contacto
data/projects.json   una ficha por proyecto
data/skills.json     habilidades por área
data/en.json         traducción al inglés (se mezcla sobre los otros JSON)
src/static/cv/       CV en PDF (se publica en /cv/)
src/static/fonts/    tipografías propias (woff2)
src/img/<slug>/      imágenes originales de cada proyecto
src/static/brand/    logo original de RVL (de aquí salen favicon e imagen para redes)
src/css, src/js      estilos y scripts propios
scripts/             el generador
docs/                lo que se publica (no editar a mano)
```

## Archivos viejos de la raíz

La carpeta `/docs` es independiente. Los archivos del portafolio anterior en la raíz (`index.html`, `about.html`, etc.) ya no se usan y se pueden borrar. Mientras Pages apunte a `/docs`, no se publican.
