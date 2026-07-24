# Mutalib Osman — Portfolio

Personal portfolio. Hand-built static site — no framework, no build step.

- **Stack:** HTML + CSS + vanilla JS
- **Motion:** GSAP + ScrollTrigger + Lenis (vendored in `/vendor`)
- **Hero:** custom WebGL particle sphere in raw WebGL (`js/hero-gl.js`, no three.js)
- **Type:** Archivo · Space Grotesk · JetBrains Mono

## Run locally

Any static server works:

```
python -m http.server 4173
```

Then open http://localhost:4173.

## Structure

```
index.html        the whole site
css/style.css     styles (dark, lime accent)
js/main.js        preloader, smooth scroll, reveals, cursor
js/hero-gl.js     WebGL hero
assets/           covers, favicon
vendor/           gsap, scrolltrigger, lenis
```
