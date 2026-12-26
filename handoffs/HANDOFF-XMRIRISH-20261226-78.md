---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-78
branch: claude/hopeful-edison-w117ug
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Every page has its own title, its own line for search results, and its own picture when somebody shares its link."
written_by: cowork
owner: claude-code
---

# HANDOFF — A title, a line and a picture for every page

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-78.md` first. The pull request goes into `v7`, never `main`.

**Before -54 is merged:**

- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When everything is done but the draft, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in, merge `origin/v7` with `--no-ff`. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **More than ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **A tab, a bookmark and a search result say which page they lead to.**
- **A shared link shows the page:** its picture, its title and one line.

## 2 · CONTEXT

- **Today all pages share one title and one description,** the ones in `app/index.html`. No page has a canonical address, an `og:` or a `twitter:` tag. Whoever has three pages of the site open sees three equal tabs, and for a reader of the screen a page has no name of its own (WCAG 2.4.2).
- **Two gates hold it that way:** `verify-releases` section 8 (`prerender.mjs emits no <title>`, and the title says `xmr.irish`) and `verify-mobile` section 5 (every route serves the same title). What they protect stays: no version number in a title or a description.
- **The words and the pictures are done.** L2 wrote the titles and lines from the approved pages and took the pictures from the approved mockups, 53 of each: 32 pages and 21 simulators. From the root of the repo:

```
curl -sSfLO https://raw.githubusercontent.com/aqua-019/irishupdates/e983e45d929cf723bf93bab1308199ab05846800/V7-cards.zip
echo "31d236444aa9b1ed98e78936e4662dc3ca3d82b53f157e4f513e790bf1a1c35a  V7-cards.zip" | sha256sum -c &&
  unzip -qo V7-cards.zip; rm V7-cards.zip
```

If the sum differs, STOP. The file itself stays out of the repo. It holds 56 files:

| Files | What they are |
|---|---|
| `app/scripts/heads.json` | For each address: `title`, `line`, `card` and `alt`, what the picture shows |
| `app/public/cards/<card>.jpg` | The pictures, 1,200 by 630, 131 kB at most |
| `docs/v7-mockups/pages/cards/` | `make.mjs`, which makes them again, and two scenes that only it uses |

- **Not every address has a file of its own yet.** The five protocols and the 21 simulators stand at `?p=`, and the server gives them the file of the page above them. They get one each with -69. Until then the script in the browser names them, and a shared link to one shows the page above it. `/future/tree` comes with -58.

## 3 · SCOPE

**IN**

**A. In the static files.** `prerender` writes into each one, from `heads.json`: `<title>`, the description, `<link rel="canonical">`, `og:title`, `og:description`, `og:type` (`website`), `og:url`, `og:site_name`, `og:image` with its width, height and `alt`, and `twitter:card` (`summary_large_image`).

- Addresses are whole, `https://xmr.irish/…`, from `SITE_ORIGIN`. A picture's address ends in `?v=` and eight characters of its hash, so that a new picture is not hidden by an old copy.
- A file that serves several addresses names the one it belongs to: `/monero/overview` says `/monero`.
- `404.html` is titled `No page here · XMR.IRISH`, says `noindex`, and has no picture.
- `/learn/sim` without a `p` takes the words of `/learn/simulators`.
- `app/index.html` keeps one title and one description, those of Home, for the case that nothing else is there.

**B. In the browser.** After a move to another page, the tab says that page's title at the moment at which the page stands, also with Back and Forward. On an address with `?p=` it says it after the first load, too, and there the canonical address, the description and the `og:` tags follow.

- The titles are no part of the first load of any page. They come with the first move, or at once where `?p=` stands, 2,000 bytes gzip at most.
- A block or a payment that is opened on the mempool page never shows in the title, nor in any tag. `verify-degraded` holds that today.

**C. The sitemap** lists every address of `heads.json` that has a static file. Today it lists 17 and leaves out the chapters of `/monero` and `/learn`.

**D. The gate** is `app/verify-p-heads.mjs`. CI finds it by its name, once -54 is there. The two gates in section 2 follow: what they say about version numbers stays, what they say about one title for all goes and is named with its subject.

**YOURS:** the 56 files, `scripts/prerender.mjs`, `scripts/gen-sitemap.mjs`, the head of `index.html` from the description to the title, one new file in `src/routes/` and one line in `SiteLayout.tsx` that calls it, `verify-p-heads.mjs`, `verify-releases` section 8, `verify-mobile` section 5. Of other gates only a line that turns red because of this.

**OUT, whatever happens:** other words or other pictures (what is wrong with one goes into `NOTES:`) · `src/stage`, `src/v7`, `src/nav`, `api/`, `vercel.json` · `scripts/folders.mjs` and `scripts/take-stills.mjs`, which -68 changes · a static file for each `?p=` (-69) · the finished layout for phones (7.1).

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone, and no page loads a picture of `cards/` · no version, no date and no figure of the upgrade in a title or a line · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -78. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: the 56 files, A, B, C, D.

**For this change.**

- A title is text and goes into HTML escaped. A quote or an `&` in one is no accident, it will come.
- The title changes in the same step in which `RouteAnnouncer` reads the new page, not before it: a page that is still on its way keeps the old one.
- No first load grows by more than 200 bytes gzip. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Each static file has the title, the line, the address and the picture that `heads.json` gives to its address, once each. Fails when: one is missing, twice, or another page's.
- [ ] No title and no line is there twice, no title is longer than 60 characters and no line longer than 155, and none has a version number. Fails when: one is added that breaks this.
- [ ] Every address of the router and of the menu is in `heads.json`, but for `/learn/sim` and the 404 page, and every address there leads to a page. One that is not built yet is named by the gate and is no error.
- [ ] Every picture is there, is a JPEG of 1,200 by 630 and at most 140,000 bytes, and none lies in `cards/` that no address uses.
- [ ] From Home through ten pages, two protocols and two simulators, forwards and with Back, the tab always says the page that stands there, and never the one before or after. Fails when: the title is set when the link is pressed.
- [ ] With scripts blocked the tab says the page's title on every static address.
- [ ] A payment and a block opened on the mempool page leave no trace in the title and in the tags.
- [ ] A page that is opened asks for no picture of `cards/`, and for the titles only as B says.
- [ ] The sitemap holds each address that has a static file, once, and none that leads elsewhere.
- [ ] The head of three files was read by a second program that knows the rules for shared links, made for this check and not added to the site, and it found title, line and picture.
- [ ] `make.mjs` makes three of the pictures again, and they are the same.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] `director-quality` re-judged A to D in a fresh context: what is escaped, what a page that comes late does to the title, what a shared link shows today at `?p=`. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
```

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-p-heads`, `verify-mobile`, `verify-nojs`, `verify-hydrate`, `verify-degraded`, `verify-origins`, `verify-csp-dom`. The others are left to CI.

## 7 · REPORT

STATUS: in progress. The base is the head of -54's branch, `2903663f`, because -54 was not in `v7` on 26 Dec 2026. The archive of the 56 files matches its SHA-256.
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
LOG-LINE:
NOTES:

Also give: the base commit · the first load of every page before and after · the head of one static file as it is written · what a link to a simulator shows until -69.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one.
