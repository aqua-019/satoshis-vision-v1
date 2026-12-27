/* Two pictures that no page of this folder has: the Mempool's and the upgrade's. They run in the page that build.mjs makes. */
(() => {
  const frame = (id, h1) => { const m = document.createElement('main'); m.id = 'p-' + id; m.hidden = true; m.innerHTML = '<div class="stage"><div class="over"><h1 class="t">' + h1 + '</h1></div></div>'; document.body.append(m); return m; };
  /* the Mempool: mined blocks on their chain, and the next one, into which the waiting payments fall */
  const N = 6, S = 50, X = i => [-560 + i * 168, -96 + i * 26 + Math.sin(i * 1.7) * 10, -900 + i * 176], Z = X(N - 1), B = 78;
  App.pages.cmem = { hue: '#FF9A4A', hue2: '#FFD9B8', cap: 260000, still: 8, pins: [], root: frame('cmem', 'The next block <em>is filling.</em>'),
    cam: Camera({ yaw: -.16, pitch: .12, d: 900, tx: 120, ty: 44, tz: -60, fov: 41 }),
    glsl: `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.34*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.);
  if(kind<2.5){ float a=.14*sin(u_t*.45+aux*1.3)*step(aux,4.5)+.42; vec3 v=p; v=vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a)); p=q+v; c*=(kind>.5&&kind<1.5)?.62+.45*tw:.9; }
  else if(kind<3.5){ c*=.75+.25*tw; }
  else if(kind<4.5){ float f=fract(u_t*(.16+.10*fract(seed*3.7))+seed*9.); float e=f*f; float a=seed*37.+u_t*.5*(1.-f); float r=mix(aux,q.x,smoothstep(0.,.8,f)); p=vec3(${Z[0].toFixed(1)}+cos(a)*r,mix(p.y,q.y,e),${Z[2].toFixed(1)}+sin(a)*r); c*=smoothstep(0.,.10,f)*(.55+1.1*f)*(.7+.4*tw); }
  else if(kind<5.5){ p.y+=sin(u_t*.4+seed*30.)*5.; c*=.4+.8*tw; }
  else c*=.5+.7*tw;
}`,
    build(G) {
      const r = rng(77), E = []; [-1, 1].forEach(a => [-1, 1].forEach(b => E.push([a, b, 0], [a, b, 1], [a, b, 2])));
      const cube = (C, id, S, edge, face, ng, gc, k) => {
        for (let i = 0; i < 2600 * k; i++) { const e = E[i % 12], u = r() * 2 - 1, j = () => (r() - .5) * 1.8, p = e[2] === 0 ? [u, e[0], e[1]] : e[2] === 1 ? [e[0], u, e[1]] : [e[0], e[1], u]; G.pt(p[0] * S + j(), p[1] * S + j(), p[2] * S + j(), mul(edge, .44 + .44 * r()), 1.6, 0, r(), id, ...C); }
        for (let i = 0; i < 1900 * k; i++) { const f = r() * 6 | 0, u = r() * 2 - 1, v = r() * 2 - 1, s = f & 1 ? 1 : -1, p = f < 2 ? [s, u, v] : f < 4 ? [u, s, v] : [u, v, s]; G.pt(p[0] * S, p[1] * S, p[2] * S, mul(face, .05 + .09 * r()), 1.6, 1, r(), id, ...C); }
        const st = S * 2 / 9.4, g = st * .28; for (let i = 0; i < ng; i++) { const lv = Math.floor(i / 64), x = ((i % 8) - 3.5) * st, z = ((Math.floor(i / 8) % 8) - 3.5) * st, y = -S + st * .86 + lv * st; for (let q = 0; q < 30; q++) { const h = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - h * h); G.pt(x + Math.cos(a) * w * g, y + h * g, z + Math.sin(a) * w * g, mul(gc, .24 + .42 * r()), 1.4, 1, r(), id, ...C); } }
        G.pt(0, 0, 0, mul(edge, .034), 250 * S / 50, 2, .5, id, ...C);
      };
      const link = (A, D, n) => { for (let k = 0; k < n; k++) { const f = (k + .5) / n, c = [0, 1, 2].map(i => A[i] + (D[i] - A[i]) * f), d = [0, 1, 2].map(i => D[i] - A[i]), L = Math.hypot(...d), u = d.map(x => x / L), w = k % 2 ? [0, 1, 0] : [-u[2], 0, u[0]], hl = L / n * .72; for (let i = 0; i < 620; i++) { const a = r() * 6.283, b = r() * 6.283, x = Math.cos(a) * hl, y = Math.sin(a) * 7.6, t = 2.1; G.pt(c[0] + u[0] * x + w[0] * y + Math.cos(b) * t * w[0] + (r() - .5), c[1] + u[1] * x + w[1] * y + Math.sin(b) * t, c[2] + u[2] * x + w[2] * y + Math.cos(b) * t * w[2] + (r() - .5), mul([.62, .68, .84], .22 + .42 * Math.max(0, Math.sin(b)) + .12 * r()), 1.4, 3, r(), 0); } } };
      const bl = [.52, .74, 1.55], blf = [.30, .42, .95], og = [1.55, .78, .30], ogf = [1.25, .55, .20];
      for (let i = 0; i < N - 1; i++) cube(X(i), i, S, bl, blf, [96, 40, 150, 64, 118][i], [.62, .80, 1.3], 1);
      cube(Z, N - 1, B, og, ogf, 232, [1.75, 1.05, .5], 2);
      for (let i = 0; i < N - 1; i++) { const A = X(i), D = X(i + 1), d = [0, 1, 2].map(k => D[k] - A[k]), L = Math.hypot(...d), e = i === N - 2 ? B + 12 : 58; link(A.map((x, k) => x + d[k] / L * 58), D.map((x, k) => x - d[k] / L * e), i === N - 2 ? 3 : 4); }
      /* payments: they wait in a cloud, and fall into the block */
      for (let k = 0; k < 260; k++) { const R = 40 + 210 * Math.sqrt(r()), y0 = Z[1] + 250 + r() * 210, y1 = Z[1] - B * .1 + r() * 20, sd = r(), x1 = 10 + r() * 50; for (let i = 0; i < 34; i++) { const h = (r() - .5) * 7; G.pt(0, y0 + h, 0, mul([1.7, 1.0, .48], .5 + .5 * r()), 1.7, 4, sd + (r() - .5) * .0006, R + (r() - .5) * 6, x1 + (r() - .5) * 5, y1 + h, 0); } }
      for (let i = 0; i < 9000; i++) { const a = r() * 6.283, R = 250 * Math.sqrt(r()), y = Z[1] + 210 + 260 * r(); G.pt(Z[0] + Math.cos(a) * R, y, Z[2] + Math.sin(a) * R, mul([1.4, .72, .30], .10 + .34 * Math.pow(r(), 3)), 1.5, 5, r(), 0); }
      for (let i = 0; i < 9500; i++) G.pt((r() - .5) * 6200, (r() - .42) * 3400, -2700 - r() * 700, mul(mix3([1, .92, .86], [.76, .86, 1.2], r()), .10 + 1.2 * Math.pow(r(), 9)), 2 + r() * 2.8, 6, r(), 0);
    },
    state(t) { return { exp: 1.14, ap: 3.2, focus: 900, fog: [2100, 4100], bloom: 1.1, cam: this.cam, glow: [[.70, .40, 1.9, 1.6, [.060, .026, .010]], [.25, .35, 1.6, 2.4, [.010, .016, .034]]], bg: [.0090, .0086, .0110] }; } };
  /* the upgrade: the four gates of the Protocols page, seen as a road that leads away */
  const g = App.pages.ogates;
  App.pages.cupd = Object.assign(Object.create(g), { still: 1, pins: [], G: null, root: frame('cupd', 'What comes next <em>for Monero.</em>'), hue: '#FF9A4A', hue2: '#FFD9B8', aux: false, state(t) { const s = g.state.call(this, t), c = s.cam || g.cam; s.cam = Object.assign({}, c, { d: c.d * 1.24, ox: .05, oy: (c.oy || 0) + .20 }); if (s.focus) s.focus *= 1.24; if (s.fog) s.fog = s.fog.map(x => x * 1.24); return s; } });
})();
