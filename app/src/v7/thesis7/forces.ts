/** The seven, in the order in which they are counted: the page writes them, and the scene lets them stream. */
import type { V3 } from "@/stage/types";

export interface Force { no: string; name: string; hue: string; /** Where its stream begins. */ from: V3 }

export const FORCES: readonly Force[] = [
  { no: "I", name: "Everything reported", hue: "#FFC46B", from: [-452, -6, 120] },
  { no: "II", name: "Money with a switch", hue: "#FF6B7F", from: [-262, -236, 150] },
  { no: "III", name: "Eyes on every road", hue: "#7FC4FF", from: [60, 300, -60] },
  { no: "IV", name: "Nothing comes back", hue: "#6FE8C4", from: [470, 196, 60] },
  { no: "V", name: "Those who need it first", hue: "#B99BFF", from: [540, -60, 90] },
  { no: "VI", name: "Countries cut off", hue: "#FF9A4A", from: [290, -250, 150] },
  { no: "VII", name: "It keeps growing", hue: "#8CFFB8", from: [-60, 300, 40] },
];
