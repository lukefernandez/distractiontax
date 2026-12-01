---
name: verify-distractiontax
description: Drive the packaged DistractionTax extensions in real Chromium and check the store assets. Use before landing any change to packages/ or store/.
---

# Verify DistractionTax

Unit tests cover the pure modules only. This skill checks the extensions themselves, loaded from the same zips the Chrome Web Store gets.

## Drive the extensions

From the repo root:

```sh
bun run package
cd store/tools
node verify-dtx.mjs
node verify-x.mjs
```

`bun run package` builds both extensions and writes `store/<extension>/<extension>-v<version>.zip`, with the version from `packages/<extension>/src/manifest.json`.

Each verify script extracts its zip, starts its own Xvfb display, and loads the extension in Playwright's Chromium. Extensions do not load in headless Chromium. Each check prints `PASS` or `FAIL`, and the script ends with `N/N checks passed`, exiting 1 on any failure. `verify-dtx.mjs` also writes screenshots to `/tmp/dt-proof/dtx`. Open them when a check fails.

The machine needs `Xvfb`, `xdotool` (it answers Chrome's permission prompt), and `python3` (it extracts the zip). The first run needs `npm install --no-package-lock` and `npx playwright install chromium` in `store/tools`.

## Store assets

Regenerate only the assets your change affects, from `store/tools`:

```sh
npm run icons    # packages/*/src/icons
npm run shots    # store/*/assets/screenshots, from the packaged zips
npm run promo    # store/*/assets/promo-*.png
```

Run `bun run package` before `npm run shots`, because the screenshots come from the zips. Open every regenerated PNG and look at it before committing. A passing script does not mean the image is right.
