/** What verify-contrast presses on this page, and where the words then stand that it has not seen yet. */
export default ({ press }) => [{ list: [
  { name: 'what the picture shows', n: '.p-bitcoin .dock button', open: press('.p-bitcoin .dock button'), box: '.p-bitcoin .dock' },
] }];
