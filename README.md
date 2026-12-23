# braydonharris.com

Static portfolio site for [braydonharris.com](https://braydonharris.com). Plain HTML and CSS, plus one small hand-written script for the animated hero background. No build step, no frameworks, no libraries.

## Run locally

Requires [Node.js](https://nodejs.org).

```sh
npx serve -l 4321 .
```

Open http://localhost:4321.

Use a local server instead of opening `index.html` directly from disk. The pages use root-relative paths (`/style.css`, `/icons.svg#…`), and those don't resolve from a `file://` URL.

## Structure

```
index.html            Home: hero, mission log (portfolio), technology orbit, contact
portfolio/<slug>/     One page per project
blog/                 Blog index and one folder per post (add new posts to blog/index.html and sitemap.xml)
style.css             All styles for the site, colors as CSS variables with light and dark values
icons.svg             SVG icon sprite (Font Awesome 5 Free paths + custom icons)
theme.js              Light/dark toggle (follows the system until clicked) and the pinned-nav logo
space.js              Hero canvas: drifting stars and space objects on random paths
egg.js                Easter egg (home only): click the orbiting satellite in Contact, blast to the core
arcade.js             Easter egg (home only): Konami code at the top turns the hero into a shooter
term.js               Mission log prompt (home only): type a section, mission or filter
sitemap.xml           Page list for search engines (robots.txt points to it)
build.sh              Builds the minified site into dist/ for upload
img/                  Images, WebP
img/space/            Line-art sprites for the hero (ship, satellite, UFO); asteroids are drawn in code
space/                Standalone solar system CSS experiment (separate legacy project)
favicon-*.png         Favicons
```

## Editing

### Add a portfolio project

1. Copy an existing folder in `portfolio/`, rename it to the new slug, and edit its `index.html`: `<title>`, meta tags, image, heading and text.
2. Add images to `img/` as WebP. Feature images should be at most 1600px wide, thumbnails 640px:
   ```sh
   cwebp -q 80 -resize 1600 0 input.png -o img/<slug>.webp
   cwebp -q 80 -resize 640 0 input.png -o img/<slug>-thumb.webp
   ```
3. Add an entry at the top of the mission log in `index.html`, give it the next `BH-` number, and update the entry count in the log header. The class sets the filter category: `game`, `music` or `web`. For a mission that isn't finished, use `<span class="m-status wip">IN PROGRESS</span>`.
   ```html
   <li class="mission web"><details>
     <summary><span class="m-id">BH-014</span><time datetime="2026-12-20">2026.12.20</time><span class="m-name">Title</span><span class="m-tag">WEB</span><span class="m-status">COMPLETE</span></summary>
     <div class="brief"><img src="/img/<slug>-thumb.webp" alt="" loading="lazy"><div><p>One-line summary.</p><a href="/portfolio/<slug>/">&gt; open mission file</a></div></div>
   </details></li>
   ```

### Hero animation

`space.js` draws on the `<canvas class="sky">` in each page header. Add `data-objects` to the canvas to get asteroids, satellites, the ship and the UFO. Without it you get stars only, as on the portfolio pages.

Object types, sizes, speeds and spawn weights are in the `TYPES` list at the top of the file. The sprites in `img/space/` are single-color line drawings in the same style as the site icons. If the visitor has "reduce motion" turned on, the script draws still stars and no objects.

### Icons

Icons are `<symbol>`s in `icons.svg`, used like this:

```html
<svg class="ico"><use href="/icons.svg#github"/></svg>
```

To add one, copy the `viewBox` and `<path>` of an SVG (for example, from [Font Awesome](https://fontawesome.com/v5/search?m=free)) into a new `<symbol id="name">` in `icons.svg`.

### Portfolio filter

The `[ALL] [GAME] [MUSIC] [WEB]` toggles are hidden radio inputs with `<label>`s. The CSS hides other entries with `.log:has(#f-music:checked) .mission:not(.music)`. To add a category, add an input and label in the log header and one matching selector in `style.css`. Each row expands and collapses with the browser's built-in `<details>` element, so there's no JavaScript.

The prompt at the bottom of the log is `term.js`. It reads the missions straight from the page, so a new entry works there automatically. Its commands, the sections plus `help`, `ls`, `clear` and the filters, are defined at the top of the file.

## Deploy

```sh
./build.sh         # builds the minified site into dist/
npx serve dist     # optional: preview the build at http://localhost:3000
```

`build.sh` copies the site into `dist/`, leaving out source-only files (README, `new-portfolio/`, `img/profile.jpg`). It minifies CSS and JS with esbuild and HTML with html-minifier-terser, both run through `npx`, so nothing is installed. Building needs Node; the server doesn't.

Upload the **contents** of `dist/` to `/var/www/braydonharris` on the server. A local, git-ignored `deploy.sh` does this: it runs `build.sh`, then copies `dist/` over with `scp`. Remove any files there from an old version of the site first, so stale pages don't linger.

nginx only needs a plain static `server` block with `root /var/www/braydonharris;` and `index index.html;`. The default `try_files $uri $uri/ =404;` serves `/portfolio/<slug>/` from its `index.html`.
