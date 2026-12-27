/** What verify-contrast presses on this page, and where the words then stand that it has not seen yet: each button changes the row and the list. */
export default ({ press }) => [{ list: ['.dock', '.steps'].map((part) => (
  { name: `step back, ${part}`, n: '.p-bottom .dock button', open: press('.p-bottom .dock button'), box: `.p-bottom ${part}` }
)) }];
