/**
 * Has a scene the mockup's points, all of them and in the same order? Both are built from the mockup's own
 * numbers: how many there are, and a sum over the places, the ways, the colours and the kinds. For a check.mjs.
 */
const sums = (G) => [G.n, ...[[G.P, 3], [G.Q, 3], [G.C, 3], [G.K, 4]].map(([a, w]) => {
  let h = 2166136261;
  for (const v of new Uint32Array(a.buffer, a.byteOffset, G.n * w)) h = Math.imul(h ^ v, 16777619);
  return h >>> 0;
})];
export async function points({ load, mock }, id, data) {
  const { Geo } = await load('../../../stage/geo.ts'), { default: scene } = await load('scene.ts'), G = Geo(1000), steps = scene().build(G, data);
  if (steps) for (const _ of steps);
  return { G, mine: sums(G).join(' '), theirs: (await mock.evaluate(`(() => { const A = App.pages[${JSON.stringify(id)}], G = Geo(A.cap); A.build(G); return (${sums})(G); })()`)).join(' ') };
}
