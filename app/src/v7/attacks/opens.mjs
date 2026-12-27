/** What opens here, for verify-contrast: another card for each of the ten, and the row that is pressed. */
export default ({ press }) => [{ list: [
  { name: 'card', n: '.alist button', open: press('.alist button'), box: '.pin' },
  { name: 'row', n: '.alist button', open: press('.alist button'), box: '.alist button[aria-pressed="true"]' },
] }];
