# Kihn's Plumbing & Heating

Website for Kihn's Plumbing & Heating, 845 Main Street, Steinbach, Manitoba. Family owned since 1964.

- `site/` is the static site that gets deployed (no build step).
- `tools/build-logo.mjs` regenerates the SVG logo and injects it into `site/index.html`: `node tools/build-logo.mjs`.
- Hosted on Vercel; every push to `main` redeploys.
