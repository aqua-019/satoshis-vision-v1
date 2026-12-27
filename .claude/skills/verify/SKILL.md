---
name: verify
description: Drive a change on xmr.irish the way a reader would and report what you saw. Use before committing any change under app/ or api/, for a handoff's "verify skill run" box, and as the reach route of a SCENARIOS row.
---

# Verify xmr.irish

The gates prove named properties. This step is for what nobody thought to assert: open the changed thing, use it, and write down what happened. A green gate does not replace it.

## Start the site

From `app/`:

```
npm ci                                    # once per clone
npm run build
node scripts/serve-dist.mjs 4173 &
npm run wait-preview
```

- Use `serve-dist`, not `vite preview`. It answers in Vercel's order (redirects, prerendered file, rewrites, a real 404) with the headers from `vercel.json`. `vite preview` returns the home page for every route.
- Locally `/api/*` answers 501, so live panels show their degraded state. That is a real state worth checking, but it says nothing about live data. For live data, push the branch and use its Vercel preview.
- Rebuild after every edit. `serve-dist` serves `dist/`, not `src/`.

## Reach the change

- Routes are in `app/scripts/routes.mjs`. The `?v=`, `?p=` and `?range=` views, the `:tab` paths and `/live/mempool/tx/:txid` are not in that list, so go to them by hand.
- Arrive once through the nav or the command palette and once by typing the URL. The second one tests the prerendered file.
- The boot of Home runs on the first visit of `/` in a session, for 7.5 seconds or until the reader does something. If the change is not the boot, switch it off with `coldBootOffBrowser(browser)` from `verify-lib.mjs`. If it is, start from a clean profile.
- `verify-lib.mjs` also has `launch()`, `mockStatus()` and `PHONE` for a short Playwright probe. Set `VERIFY_BASE` to point a probe or a gate at a preview.

## Look

1. Use the control or view that changed. Say what it did before and what it does now.
2. Widths 390, 768 and 1440, and each theme the change touches (`classic`, `indigo`, `phosphor`). Still shots: `node verify-shots.mjs --route <route> --width 390 --theme indigo`, written to `app/.shots/`, which is not committed.
3. Shots freeze all CSS animation, so they are no evidence about motion. For motion, watch it live and check reduced motion as well.
4. Console: no new errors or warnings.
5. For a change under `api/`, call the route on the branch preview and read the body: one good request, one bad one, and the upstream-down case.
6. Break it once. Block the feed, pass a bad query, or shrink the window while it loads. Say what the reader sees.

For a payment, donation-address or QR surface, also run steps 6 to 9 of `verify-frontend-change`.

## Report

List only the steps you ran, one line each: route, width, theme, what you saw, and the shot's path. Put anything you skipped under UNVERIFIED with the reason. This goes in the handoff's section 7, and in a SCENARIOS row it is the evidence for the stamp.
