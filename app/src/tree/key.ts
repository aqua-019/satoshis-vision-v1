/* The key: how to read the tree. The same rows stand under the tree for everybody and in the panel over it. Each is a
   drawing, 44 by 18, and what it means. */

const twig = (d: string, color: string, more = ""): string => `<path d="${d}" stroke="${color}" stroke-width="2" fill="none"${more}/>`;
const dot = (x: number, y: number, r: number, color: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const ring = (x: number, y: number, rx: number, ry: number, color: string, width = 1.3): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const MOTES = [[6, 9], [10, 6], [13, 11], [17, 8], [20, 5], [22, 10], [25, 7], [27, 12], [30, 8], [33, 6], [37, 10]];

const ROWS: [drawing: string, means: string][] = [
  ['<path d="M2 5h40" stroke="#B8651A"/><path d="M2 9h40" stroke="#6F8F3A"/><path d="M2 13h40" stroke="#2BD673"/>',
    "<b>Fibre</b> · one for every six commits of a year. This year’s wood is green. Older wood turns amber."],
  ['<path d="M2 15C12 14 24 10 38 5" stroke="#B8651A" stroke-width="1.6" fill="none"/>' + dot(39, 4.6, 2.6, "#FF6600"),
    "<b>Amber twig, orange bead</b> · a merged pull request. Its length is the time from first commit to merge. <span data-slot=\"merges\">#</span> of them since 2014."],
  [twig("M2 14C14 14 22 9 40 4", "#2BD673") + dot(40, 4, 2.4, "#8CFFB8"), "<b>Solid twig</b> · an open pull request."],
  [twig("M2 14C14 14 22 9 37 5", "#FF6600") + dot(39, 4, 3, "#FF8C3B"), "<b>Orange</b> · just merged. Over the months it cools to amber and stays as wood."],
  [twig("M2 14C14 14 22 9 35 5", "#8A938D"), "<b>Grey</b> · closed without merging. It fades and is gone."],
  [twig("M2 14C14 14 22 9 40 4", "#7FE9C6", ' stroke-dasharray="1.5 4" stroke-linecap="round"'), "<b>Dotted twig</b> · an issue, a gist or a funding proposal."],
  ['<path d="M4 14h36" stroke="#2BD673" stroke-width="1.4"/>' + dot(12, 14, 2.6, "#D8FFE6") + '<path d="M28 14L24 4M28 14L33 5" stroke="#2BD673" opacity=".7"/>' + dot(24, 4, 2, "#D8FFE6") + dot(33, 5, 2, "#D8FFE6"),
    "<b>Bead</b> · a commit. <b>Leaf</b> · a comment, or a reviewer named in the merge."],
  ['<path d="M2 12C14 11 28 8 42 4" stroke="#6F8F3A" stroke-width="1.6" fill="none"/>' + ring(18, 10, 2.6, 6, "#FFD9B8") + ring(31, 7, 2.6, 6, "#FFD9B8"),
    "<b>Bough with pale rings</b> · a release branch and its tags."],
  ['<path d="M22 1v16" stroke="#2BD673" stroke-width="1.4" opacity=".7"/>' + ring(22, 6, 16, 3, "#4CA37A", 1) + ring(22, 13, 18, 3.4, "#FFD173"),
    "<b>Hoop</b> · a new year. <b>Gold hoop</b> · a network upgrade."],
  [MOTES.map(([x, y]) => dot(x, y, 1, "#8FC8FF")).join(""),
    "<b>Blue motes</b> · chat messages. Each channel is a tilted orbit round the tip. Angle is the hour (UTC), height is the day."],
  ['<path d="M3 12C10 3 30 2 41 9" fill="none" stroke="#CFC4FF" stroke-width="1.3"/><path d="M8 15C16 9 30 9 37 14" fill="none" stroke="#CFC4FF" opacity=".6"/>',
    "<b>Pale arcs</b> · weather. Dated statements from outside the project, at the height of their day."],
  ['<path d="M22 2C22 10 12 12 3 15M22 2C22 10 32 12 41 15" stroke="#8a4a17" stroke-width="1.6" fill="none"/>' + dot(3, 15, 2, "#FFBC6B") + dot(41, 15, 2, "#FFBC6B"),
    "<b>Roots</b> · the sources read every day. One rootlet for each."],
  ['<path d="M3 15C14 13 26 9 41 3" stroke="#FF9E5C" stroke-width="1.6" stroke-dasharray="1 4.5" stroke-linecap="round" fill="none"/>',
    "<b>Dotted peach</b> · room. It always reaches three years past the day shown."],
];

export const keyRows = (merges: string): string =>
  ROWS.map(([drawing, means]) => `<li><svg viewBox="0 0 44 18" aria-hidden="true">${drawing}</svg><p>${means.replace("#", merges)}</p></li>`).join("");
