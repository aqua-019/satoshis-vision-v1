/** What verify-contrast presses on this page, and where the words then stand that it has not seen yet. */
export default ({ press, spot }) => [{ list: [
  // on a phone the card stands further down than the row
  { name: 'card of the seven', n: '.p-thesis7 .dock button', open: async (p, i) => { await press('.p-thesis7 .dock button')(p, i); await spot(p, '.p-thesis7 .pin'); }, box: '.p-thesis7 .pin' },
] }];
