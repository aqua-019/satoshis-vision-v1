---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261227-84
branch: claude/epic-cray-autonc
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Home tells Monero's whole story on one river, the header says when numbers are late, and a shared link to any page shows that page."
written_by: cowork
owner: claude-code
---

# HANDOFF — the river on Home, and what V7 still needs before it goes live

Base: `git fetch origin`. `origin/v7` has to have `handoffs/HANDOFF-XMRIRISH-20261227-83.md` with `status: done`. If not, STOP and tell Aqua. Put the session's assigned branch on the head of `origin/v7`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261227-84.md` first. The pull request goes into `v7`, never `main`.

Nobody else works on `v7` now. This handoff takes the place of -79, which was never run. What that one had and this one has not comes after the launch.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **The timeline on Home tells the whole story:** upgrades, delistings, attacks and the theft, and what comes next with Jamtis beside FCMP++.
- **When live numbers stop, the header says it,** in a few words and without covering anything.
- **Whoever opens or shares a protocol or a simulator gets that page,** with its own title and picture, and never sees another one first.

## 2 · CONTEXT

- Home's strip is `.h-line` in `src/landing/Learn.tsx`, six upgrades and `FCMP++`. Aqua ruled on 27 Dec 2026 that it is too thin for the final V7, and approved the mockup of part A the same day.
- The Timeline page (`src/v7/timeline`) has 48 events in `facts.ts`, then `Today` and `Next: FCMP++`, which `river.ts` adds. It reads `?e=<name>` for the links of the old page (`after/old.ts`), finds the stop by its day or its word, and opens there.
- How the next fork and Jamtis hang together is decided by one function, `tieOf` in `src/v7/protocols/lib/ties.ts`, out of the daily facts. For Jamtis it says 1 today: the developers lean that way.
- Home has one WebGL context, made in `index.html`. `src/landing/boot/engine.ts` draws the boot, the orb and the three doors with it, and copies each picture into its place.
- Home on a wide screen: the header keeps the 44 px of its second row (`is-bare`), though Home has none. So whatever scrolls is cut off 44 px below the words, with an empty band above the cut.
- 26 pages have an address that ends in `?p=`: five protocols at `/future/protocol` and 21 simulators at `/learn/sim`. The server looks at the path only and sends the file of the page above them. Without a script that page is all the reader gets, a shared link shows its picture, and with a script it stands there until the right one is drawn.
- Vercel gives a file before it looks at `rewrites`: "The `source` must not be a file". So a rewrite for `?p=` does nothing as long as the build has `future/protocol/index.html` and `learn/sim/index.html`. `scripts/serve-dist.mjs` keeps the same order. Of `has` it knows `host` only and throws at any other kind.
- `src/main.tsx` takes a static file over where `data-prerender` is the path and nothing stands behind it, else it clears the page and draws it. `scripts/folders.mjs` gives a folder whose address has a `?` no file. `prerender.mjs` writes the head of each file from `heads.json`, which has words for all 26.

## 3 · SCOPE

**IN**

**A. The river on Home.** It takes the place of `.h-line`. What Aqua approved stands in three files:

- `https://raw.githubusercontent.com/aqua-019/irishupdates/0b84d577021cf637f06dd01a7fb7057df7275c1a/home-timeline/home-timeline.html`
- `https://raw.githubusercontent.com/aqua-019/irishupdates/0b84d577021cf637f06dd01a7fb7057df7275c1a/home-timeline/desktop.jpg`
- `https://raw.githubusercontent.com/aqua-019/irishupdates/0b84d577021cf637f06dd01a7fb7057df7275c1a/home-timeline/phone.jpg`

They go into `docs/v7-mockups/home-timeline/`, with a line in the README there. The page is L2's own work, so its code may be taken over. Port it by form, place, colour and word.

- **Form.** From 1,200 px on the river lies, under it it runs down the page. The heading, the four cards, Node and Mine stay. The key stands beside the heading, and under the river the line with the link to the Timeline page.
- **Names.** Their places are the tables `WIDE` (from 1,440 px, 21 names) and `LAPTOP` (from 1,200 px, 18 names) of the mockup. The upright river has 12. L2 measured 19 widths from 320 to 2,560 px: no name meets another, and no stem crosses one.
- **One source.** Events, days and kinds are those of `src/v7/timeline/facts.ts` from Monero's first block on. Home does not load that file. The build takes the days and kinds out of it, or a gate holds the two against each other, both ways: every event has its light, and every name its event. The words of the names are the strip's own.
- **Addresses.** A name leads to its stop: `/learn/timeline?e=<day>`. Where the mockup has `#`, take `?e=`. The page learns the days themselves, `next` and `jamtis`. A light without a name shows its day, title and sentence when somebody points at it, and leads there, too. The sentences come with the first pointing.
- **What comes next** follows the daily facts and is never typed: the words on the fork are `door.fork`, and the ring of Jamtis follows `tieOf`. At 1 the line is dashed and says `leaning that way`, at 2 it is drawn through and says `on its way`, and else there is no ring.
- **The water moves:** slowly downstream, slower the further back, also on iPhones. It is a fourth picture of `boot/engine.ts`, by the rules of the doors: it begins when the reader comes near and rests when it is out of view. With reduced motion, with the data saver or without WebGL 2 it is one still picture from the same numbers.
- **Without a script** the names, the years and both ends stand in their places by CSS, and the water is a quiet band of light. Nothing moves when the picture comes.
- **The card `Timeline`** says `51 stops on one river` and `Upgrades, delistings, attacks and laws, from 2008 to today.` The number is the count of the river's stops, there and in the link.
- **Size:** Home's first load grows by at most 3,000 bytes gzip, and what draws the river by at most 3,000 in the engine's chunk. `HM_BUDGET` follows what was measured.

**B. Jamtis on the Timeline page.** After `Next: FCMP++` comes one more unlit lantern, `Jamtis`. Its sentence is the `line` of the daily facts, then its `state`, then whether the next fork brings it, by `tieOf`. It stands there as long as that says 1 or 2. Every count on the page follows.

**C. The header.**

- **When numbers are late.** Today a bar with `DEGRADED` or `OFFLINE` lies over the top of the page, on a phone over the title. Aqua ruled on 26 Dec 2026 what comes in its place. Two pictures show it: `https://raw.githubusercontent.com/aqua-019/irishupdates/f7d40c26dfe784c8b56b2b6ca0bf79e2be42ec06/late/late-phone.jpg` and `https://raw.githubusercontent.com/aqua-019/irishupdates/f7d40c26dfe784c8b56b2b6ca0bf79e2be42ec06/late/late-wide.jpg`.
  - When the site finds that live numbers have stopped, by the same measure as today (`feedDegraded`), a small light and the words `The numbers are late. See what is broken` stand in the header before `All pages`, on a phone `Numbers are late`. They lead to `/about/sources`, where the broken thread shows. Without a connection the words are `You are offline`.
  - The header is as high with them as without, and nothing moves when they come or go. Where there is no room, the light and `Late` stand there.
  - Whoever hears the page is told once, in a whole sentence: the Monero nodes do not answer, and every figure is the last good reading, with its age.
  - The old bar goes, with all that makes room for it, wherever the code knows `degraded-banner` or `--degraded-h`: in `ChromeStatus.tsx`, `Inspector.tsx`, the site's stylesheets, `updates.css`, the Tree, and since -83 also in `frame.css` and in single pages in folders. Thirteen gates know the bar, too. NOTES 1 of -83 lists what goes with it. There only those lines go, and what they moved stands where it stands without the bar.
- **A page without a row** (Home, the 404 page) begins right under the words, at every width. When somebody points at a word, the row lies over the page, as it does on the pages in folders. Nothing moves.

**D. Two small things.**

- The terms, clause 7, say of the source code `see section 10`. It is section 11. Aqua ruled on 26 Dec 2026 that this is corrected. No other word of the clauses changes, and the fingerprint in `verify-terms` follows.
- A chapter that does not exist, `/monero/<anything>` and `/learn/<anything>`, shows the page for a missing address, as every other unknown address does. Today these two show the old Overview and the old Journey, in the look of V6. Their files, `src/pages/MoneroPage.tsx` and `src/pages/EducationPage.tsx`, lose that way out and nothing else. The old code itself goes with -69.

**E. A file for each of the 26 addresses.**

- **Try it first:** two rewrites on a preview, before anything else of this part is built. If Vercel does not do what section 2 says, leave E out, write what you saw into `NOTES:`, and go on.
- `prerender` writes them, one for each address with `?p=` in `heads.json`: the words of that page, its title and picture, its stylesheet, and `data-prerender` with the whole address. A page that is added later gets its file by itself.
- The files lie in a folder of the build that no page uses, and so do those of `/future/protocol` and `/learn/sim` themselves. `rewrites` in `vercel.json` lead each known `p` to its file, and all else at these two addresses to the page itself.
- An unknown `p` does what it does today, and so does an address with something more behind it, as `?p=fcmp&a=1`. The redirects that end at one of the 26 (`/simulate/<id>`) stay.
- `serve-dist.mjs` learns `has` with a query, exactly as Vercel reads it.
- The browser takes the file over instead of drawing the page anew, on a direct visit. The way from one `p` to the next stays as it is.
- The sitemap names the 26 with their whole address.

**The gates:** `verify-landing`, `verify-home`, `verify-degraded`, `verify-nav`, `verify-terms`, `verify-nojs` and `verify-hydrate` follow, and so do `verify-p-heads` and `verify-redirects` where they know these addresses. What they lose is named with its subject.

**YOURS:** `src/landing`, `src/v7/timeline`, `ChromeStatus.tsx` and its place in the header, `src/styles-nav.css`, the lines of the old bar wherever they are, one word in the terms, the way out of `MoneroPage.tsx` and `EducationPage.tsx`, `scripts/prerender.mjs`, `scripts/folders.mjs`, `scripts/gen-sitemap.mjs`, `scripts/serve-dist.mjs`, `vercel.json` (rewrites only), `src/main.tsx`, `src/entry-ssr.tsx`, `docs/v7-mockups`, and the gates named above. Of other gates only a line that turns red because of this.

**OUT, whatever happens:** the folders of the other pages and simulators, and `frame.css`, but for the lines of the old bar · `src/stage`, `ids.ts` · new addresses in place of `?p=` · the server part, `api/` · the built-in copy of the facts · the old pages and their code (-69) · what else -79 had.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11, R-14.

**PINS:** no address of the site changes · the static pages can be read whole without a script · the browser speaks to the site alone · an address with an unknown `p` never opens another simulator · one `h1#page-title` · text is 12 px or larger and has 4.5 to 1.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- `v7` takes no stamp: no `SITE_PR` and no LOG line.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**The week's usage is nearly used up. So work with little of it.**

- No Ultracode and no workflow. One seat writes. No subagents but the two reviews at the end.
- Work in the order of the letters, with a commit for each. If the usage ends in the middle, the letters before it are whole.
- **CI is the test machine.** Here you run the typecheck, the build, the static gates, the size check and only those browser gates that you have changed yourself.
- Open the draft after part A, with the typecheck, the build and the static gates green, so that CI runs from then on. `aqua-gate` stays red on it until section 7 is filled. That is expected. While CI runs, wait for its event. No polling and no check-ins.
- **Widths:** 1,280 and 1,440 px, and 390 px, where a page only has to be whole: nothing cut off, nothing covered. The finished layout for phones is 7.1. For the names of part A also 320, 1,200 and 1,920.
- The site's stylesheet is 1 byte under its limit (19,099 of 19,100). Take the old bar out before a new rule goes in.
- A gate waits for a state of the page and not for a time.
- Read whole files only where you change them. One planted fault for each new assertion. One round of review.
- If your history was summarized, read this handoff again before you go on.
- Section 7 fits on one screen.

**If something is not plain,** take the reading that keeps closest to the approved pictures, and name it. Only if this handoff contradicts itself or the repo, STOP and return `QUESTION:`.

- One green run of CI on the last commit is enough. A shard that is red on a page not touched here runs once more. If it is green then, `NOTES:` name it.
- The box about CI is ticked after that run, with one commit that changes only this file. L2 compares the two commits. Nobody waits for the run that it starts.

## 5 · DONE-CRITERIA

- [ ] At 1,440 px Home's river has 21 names, at 1,280 px 18 and at 390 px 12, at the places of the mockup. At 320, 390, 1,200, 1,280, 1,440 and 1,920 px no name meets another or the edge, measured. Fails when: a word is made longer.
- [ ] Each event of `facts.ts` from 18 April 2014 on has a light of its kind, and no light is without an event. Fails when: an event is added on one side only.
- [ ] Each name opens the Timeline page at its own stop, on a direct visit, too. So do `?e=next` and `?e=jamtis`, and the links of the old page still do.
- [ ] Test facts in which Jamtis is on its way, is off the fork, or in which the fork has a date change both timelines alike, and no word had to be typed for it.
- [ ] The water moves between two pictures a second apart, rests when it is out of view, and is one still picture with reduced motion and without WebGL 2. Home asks for no second context.
- [ ] Without a script the names, dates and links of the river are there and in place, at 390 and 1,440 px. `verify-cls` keeps its limits when the picture comes.
- [ ] With the mempool feed silent, and offline, the words stand in the header at 390, 1,280 and 1,440 px, on Home, on a page in a folder and on the mempool page. They cover no other word, move nothing, have 4.5 to 1 in all three themes, and go when the feed is back. At 320 px the light and `Late` stand there.
- [ ] On Home nothing that scrolls is cut off below the header's line, at 390, 1,280 and 1,440 px.
- [ ] Clause 7 says `see section 11`, on the page and with scripts blocked, and every other clause is what it was, by its fingerprint.
- [ ] `/monero/nope` and `/learn/nope` answer 404 and show the page for a missing address, and every chapter, `/monero/overview` and each redirect stands as before.
- [ ] On a Vercel preview each of the 26 addresses answers 200 with its own `<h1>`, its own title, its own picture for shared links and its own stylesheet, read from the bare answer. Fails when: one has the words of the page above it.
- [ ] `/future/protocol`, `/learn/sim`, `/learn/sim?p=nonsense`, `/future/protocol?p=nonsense` and `/learn/sim?p=decoy&a=1` answer as they did before, or better. `serve-dist.mjs` and the preview give the same answer for all addresses of part E.
- [ ] The browser takes each of the 26 files over without an error and without drawing it anew, and no other page is drawn first.
- [ ] `git diff --name-only origin/v7...HEAD` names nothing outside YOURS.
- [ ] Each new assertion was seen to fail once on a broken copy, listed in section 7.
- [ ] `security-auditor` read the diff of `vercel.json` and `serve-dist.mjs`, and `director-quality` parts A to C, each once in a fresh context. No finding of Medium or higher is left.
- [ ] CI is green on the last commit, every shard of it. Section 7 is filled, with `NOTES:`, and `status:` is `done`. The pull request into `v7` is a draft, with Known limits in its text.

## 6 · VERIFY COMMANDS

Run from `app/`, after part A and at the end:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

The browser gates are left to CI, but for those that this handoff changes.

## 7 · REPORT

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
LOG-LINE: none, `v7` takes no stamp
NOTES:

Also give: the base commit · Home's first load and the engine's chunk before and after · what the preview answered to two rewrites, before the rest of E was built.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 27 Dec 2026 · to -83

- **VERIFY.** L2 compared #311 with its seven branches, file by file: nothing was lost, and nothing that a branch had taken out is back. At `37691a41` the static gates, the server's tests, the build and `verify-bundle` are green here, too, and the pages look as approved.
- **NEXT,** after this one: the release, `v7` into `main`. What stays for after the launch: links in the facts by the stricter rules, one source for the newest version, words that the search does not know, the old code (-69) and the loose ends (-81).
