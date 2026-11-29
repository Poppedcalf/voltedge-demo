# VoltEdge Energy — concept website

A fictional solar, backup-power and electrical-solutions brand, designed by
**Local Edge** as a portfolio demonstration. It is not a real company, it is not
a registered business, and the site never claims to be one.

## What changed in this version (November 2026)

- **No photographs.** The earlier version used five supplied photos whose
  licence could not be confirmed. They have been removed. All imagery is now
  original SVG diagrams drawn for the concept.
- **A new design**: graphite, electric yellow and blueprint blue, with Space
  Grotesk, JetBrains Mono and Atkinson Hyperlegible Next (self-hosted, SIL Open
  Font License).
- **A "What must stay on?" backup calculator** that estimates peak load, energy
  per outage, inverter size, battery capacity and optional solar, with every
  assumption shown on the page. The maths is in `assets/js/calc.js` and was
  checked with unit tests.
- The problem-led structure and plain-language copy were kept.
- A "Concept by Local Edge" notice sits at the top of the page, and the page is
  `noindex, follow`.

This page is the same as the VoltEdge concept in the Local Edge studio
(`https://local-edge.localedge.workers.dev/studio/voltedge/`), which is the
canonical address. This copy keeps the existing GitHub Pages address working.

## Files

```
index.html          the page
assets/css/         styles
assets/js/calc.js   calculator maths (no DOM; unit-testable)
assets/js/main.js   page behaviour: menu, calculator UI, demonstration form
assets/fonts/       self-hosted fonts (SIL Open Font License)
assets/img/         favicon
assets/og.jpg       sharing image (original artwork)
CREDITS.md          fonts, assumptions and the no-real-data statement
```

## The form

The quote form is a demonstration. It checks what you type and shows the
message it would send, but it never sends or stores anything and never opens
WhatsApp or email.

## Deploy

GitHub Pages: **Settings → Pages → Deploy from a branch → main / (root)**.
The site is served at `https://poppedcalf.github.io/voltedge-demo/`.

This branch (`ccr-3ef1e6d3-4h3gzq`) holds the new version. Merging it into
`main` publishes it, so do that only once the redesign is approved.

---

Concept website designed by Local Edge for portfolio demonstration.
VoltEdge Energy is not a registered business.
