/** The nine lights, first round the back of the harbour and then along its front: where each stands (x and z), how high it is, and its colour. */
export const LIGHTS = [
  ["xmrhub", -322, -232, 156, "#FF9A4A"],
  ["kycrip", -168, -384, 146, "#FF7A92"],
  ["xmrclub", 24, -470, 150, "#C79BFF"],
  ["superbrain", 222, -470, 158, "#4FDDF2"],
  ["monerica", 410, -392, 152, "#A3B5FF"],
  ["privacygateway", 566, -250, 160, "#B7EE5A"],
  ["kathie", 408, 104, 140, "#7DEBDA"],
  ["cakewallet", 214, 214, 146, "#5CC3F7"],
  ["mac", -70, 176, 138, "#DCE4EE"],
] as const;

/** These names are addresses, too: /operate/peers?p=<id> has shown a project since before V7, so none is ever renamed. */
export type PeerId = (typeof LIGHTS)[number][0];
