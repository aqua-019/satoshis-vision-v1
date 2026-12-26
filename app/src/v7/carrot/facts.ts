/** What the page says and no day changes: each with its day and where it can be read. */
export const FACTS = {
  /**
   * The lines that the pull request adds, at its last commit of that day: `core` in src/carrot_core and src/carrot_impl,
   * `tests` in the files tests/unit_tests/carrot_*. As git counts them, a last line without an end mark too.
   */
  code: { day: "2026-12-04", href: "https://github.com/monero-project/monero/pull/9559", name: "pull request #9559", pull: "9559", core: 5686, tests: 4470 },
} as const;
