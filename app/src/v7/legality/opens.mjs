/** What opens here, for verify-contrast: the card shows another place after each pick. */
export default ({ press }) => [{ list: [{ name: 'place', n: '.ltab tbody button', open: press('.ltab tbody button'), box: '.lcard' }] }];
