/** The nine galaxies in their order: the id, the colour, and how many planets it has. */
export const SKY = [
  ["xmrhub", "#FF9A4A", 7],
  ["kycrip", "#FF7A92", 7],
  ["xmrclub", "#C79BFF", 6],
  ["superbrain", "#4FDDF2", 5],
  ["monerica", "#A3B5FF", 7],
  ["privacygateway", "#B7EE5A", 4],
  ["kathie", "#7DEBDA", 5],
  ["cakewallet", "#5CC3F7", 5],
  ["mac", "#DCE4EE", 0],
] as const;

/** These names are addresses, too: /operate/peers?p=<id> has shown a project since before V7, so none is ever renamed. */
export type PeerId = (typeof SKY)[number][0];
