/* ---- the page: names, words and hands. The scene draws, and says where things stand ------------------------------------- */
const $ = (q, from = document) => from.querySelector(q), stage = $(".stage"), canvas = $("canvas"), names = $(".g-names"), hubName = $(".g-hub"), far = $(".g-far"), panel = $(".g-panel");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, sky = galaxies(canvas, G, calm);
let peer = -1, planet = -1, W = 0, H = 0, narrow = false, seen = true;

const name = (cls, colour, html, go) => { const a = document.createElement("a"); a.className = `g-name ${cls}`; a.href = "#"; a.draggable = false; a.style.setProperty("--c", colour); a.innerHTML = html; a.onclick = (e) => { e.preventDefault(); go(); }; names.append(a); return a; };
const ofPeers = PEERS.map((p, i) => name("", p.colour, `<b>${p.name}</b><span>${p.kind}</span>`, () => fly(i)));
let ofPlanets = [], ofWhom = -1;

/** Three levels: all nine (-1, -1), one galaxy (i, -1), one of its planets (i, j). */
function fly(i, j = -1) {
  if (i === peer && j === planet) return;
  peer = i; planet = j;
  const p = PEERS[i], o = p?.planets[j];
  stage.style.setProperty("--c", p?.colour ?? "#ffb070");
  far.classList.toggle("off", !!p); far.inert = !!p; panel.classList.toggle("off", !p); panel.inert = !p;
  $(".all").hidden = $(".low").hidden = !!p;
  if (p) {
    $(".kind", panel).textContent = o ? p.name : p.kind; $("h2", panel).textContent = o ? o[0] : p.name;
    const [one, two] = panel.querySelectorAll("p"); one.textContent = o ? o[1] : p.text; two.textContent = o ? p.unit ?? `A page of ${p.site[0]}.` : p.shape;
    const go = $(".go", panel), href = o ? o[2] : p.site?.[1]; go.hidden = !href;
    if (href) { go.href = href; const inside = href.startsWith("/"); go.target = inside ? "" : "_blank"; go.textContent = inside ? "See it on this site" : `${o ? "Open" : "Visit"} ${new URL(href).host}\u00a0↗`; }
    $(".back", panel).textContent = o ? `Back to ${p.name}` : "All nine";
  }
  if (ofWhom !== i) { ofWhom = i; ofPlanets.forEach((n) => n.remove()); ofPlanets = (p?.planets ?? []).map(([is], k) => name("planet off", p.colour, is, () => fly(i, k))); }
  sky?.go(i, j); shade(); place();
}
/** Where the words stand over the picture, it stays dark enough to read them. */
let box = null;
function shade() {
  const o = canvas.getBoundingClientRect(), r = (peer < 0 ? $(".lede") : panel).getBoundingClientRect();
  box = narrow ? null : [r.left - o.left - 8, r.top - o.top - 8, peer < 0 ? r.right - o.left : r.left - o.left + 390, r.bottom - o.top + 8];
  sky?.words(box, peer < 0 ? 40 : 100);
}
const out = () => (planet >= 0 ? fly(peer) : peer >= 0 && fly(-1));
const step = (k) => { if (planet >= 0) { const n = PEERS[peer].planets.length; fly(peer, (planet + k + n) % n); } else fly(peer < 0 ? (k > 0 ? 0 : 8) : (peer + k + 9) % 9); };
const zoom = (k, x, y) => { const to = sky?.zoom(k, x, y); if (to) fly(...to); };

const keep = (v, a, b) => Math.min(b, Math.max(a, v)), move = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
function place() {
  if (!sky) return;
  const at = sky.places(), all = peer < 0 && at.far >= 0.6;
  hubName.classList.toggle("off", at.far < 0.6); move(hubName, at.hub.x - hubName.offsetWidth / 2, at.hub.y + 4);
  at.peers.forEach((p, i) => { const n = ofPeers[i]; n.classList.toggle("off", !all); n.tabIndex = all ? 0 : -1; move(n, keep(p.x - n.offsetWidth / 2, 3, W - n.offsetWidth - 3), p.above ? p.y - p.r * 0.8 - n.offsetHeight : p.y + p.r * 0.68); });
  at.planets.forEach((p, j) => { const n = ofPlanets[j]; if (!n) return; const on = at.far <= 0.12 && p.seen && !(at.near > 0.4 && j === planet) && (!box || p.x - n.offsetWidth / 2 > box[2] + 16 || p.y > box[3]); n.classList.toggle("off", !on); move(n, keep(p.x - n.offsetWidth / 2, 5, W - n.offsetWidth - 5), keep(p.y + p.r * 1.05 + 4, 2, H - 24)); });
}
/** The scene stands in the middle of what the words leave free. */
function room() {
  W = canvas.clientWidth; H = canvas.clientHeight; narrow = W < 1200;
  sky?.room(narrow ? [0, 0, W, H] : [W * 0.2, 40, W + 8, H - 20], narrow ? [0, 0, W, H] : [430, 44, W, H - 40], W < 560); shade(); place();
}

/* hands: a click on a galaxy or a planet flies there, on nothing one level out. Drag turns, two fingers zoom, the wheel scrolls the page. */
const fingers = new Map(); let moved = 0;
const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
canvas.addEventListener("pointerdown", (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
addEventListener("pointermove", (e) => {
  const was = fingers.get(e.pointerId), [x, y] = local(e);
  if (!was) { if (e.pointerType !== "touch") { sky?.lean(keep((x / W) * 2 - 1, -1, 1), keep((y / H) * 2 - 1, -1, 1)); canvas.style.cursor = e.target === canvas && sky?.hit(x, y) ? "pointer" : ""; } return; }
  if (fingers.size === 2) {
    const l = (q) => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), before = l([...fingers.values()]); fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const now = [...fingers.values()], b = canvas.getBoundingClientRect(); zoom(-Math.log(l(now) / before) * 1.2, (now[0][0] + now[1][0]) / 2 - b.left, (now[0][1] + now[1][1]) / 2 - b.top); moved = 99; return;
  }
  const dx = e.clientX - was[0], dy = e.clientY - was[1]; moved += Math.hypot(dx, dy); fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (moved > 4) { stage.classList.add("turning"); sky?.turn(-dx * 0.0062, e.pointerType === "touch" ? 0 : dy * 0.005); }
});
const lift = (e) => { if (!fingers.delete(e.pointerId)) return; stage.classList.remove("turning"); if (moved <= 4 && e.type === "pointerup") { const to = sky?.hit(...local(e)); if (to) fly(...to); else out(); } };
addEventListener("pointerup", lift); addEventListener("pointercancel", lift);
canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY * 0.012, ...local(e)); }, { passive: false });
addEventListener("keydown", (e) => { if (e.key === "Escape") out(); });
$(".back").onclick = out;
for (const b of document.querySelectorAll("[data-do]")) b.onclick = () => ({ prev: () => step(-1), next: () => step(1), out: () => zoom(0.32), in: () => zoom(-0.32) })[b.dataset.do]();

/* time. Pictures that come late for a while make the next ones a little less sharp. */
room(); new ResizeObserver(() => { if (Math.abs(canvas.clientWidth - W) > 1 || Math.abs(canvas.clientHeight - H) > 1) room(); }).observe(canvas); document.fonts.ready.then(place);
new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(canvas);
let last = 0, late = 0;
const tick = (now) => { const gap = now - last, dt = Math.min(0.05, gap / 1000) || 0.016; last = now; if (seen && !document.hidden) { sky.draw(dt); place(); late = gap > 200 ? 0 : gap > 25 ? late + 1 : Math.max(0, late - 2); if (late > 45) { late = 0; sky.softer(); } } requestAnimationFrame(tick); };
if (sky && !calm && !window.__manual) requestAnimationFrame(tick);
window.__peers = { fly, place, sky }; // for a test: set window.__manual before the page loads; sky.at(second) draws one exact picture
