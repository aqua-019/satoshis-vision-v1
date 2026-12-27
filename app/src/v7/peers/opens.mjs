/** What opens on this page, for verify-contrast.mjs. */
export default ({ press }) => [{ list: [{
  name: 'the panel of a light', n: '[data-light]', open: press('[data-light]'), box: '[data-panel]',
  close: async ({ page }) => { await page.keyboard.press('Escape'); await page.waitForSelector('[data-panel]', { state: 'detached' }); },
}] }];
