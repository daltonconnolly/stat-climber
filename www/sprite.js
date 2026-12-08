// "Your climber": an original, code-drawn character that looks like the user
// and grows stronger and more energetic as they level up.
(() => {
  const SHAPES = [
    { id: 'lean', label: 'Lean', torso: 28, hip: 28, limb: 7, face: 0 },
    { id: 'average', label: 'Average', torso: 34, hip: 34, limb: 8, face: 0 },
    { id: 'curvy', label: 'Curvy', torso: 34, hip: 44, limb: 9, face: 1 },
    { id: 'solid', label: 'Solid', torso: 44, hip: 42, limb: 10, face: 2 },
  ];
  const SKINS = ['#f6d7c3', '#eec09b', '#d6a079', '#b57a52', '#8a5434', '#5e3621'];
  const HAIR_COLORS = ['#1c1410', '#4a2c1a', '#8a5a2b', '#d9b06a', '#b8432f', '#9aa0aa'];
  const HAIRS = [
    { id: 'short', label: 'Short' }, { id: 'long', label: 'Long' }, { id: 'pony', label: 'Ponytail' },
    { id: 'bun', label: 'Bun' }, { id: 'curly', label: 'Curly' }, { id: 'buzz', label: 'Buzz' },
  ];
  const OUTFITS = [
    { id: 'pink', top: '#ff4fa3', bottom: '#2b2140', pro: false },
    { id: 'cyan', top: '#3ee6d2', bottom: '#1f2b33', pro: false },
    { id: 'orange', top: '#ffb547', bottom: '#2d2430', pro: false },
    { id: 'violet', top: '#a78bfa', bottom: '#221d38', pro: true },
    { id: 'black', top: '#2a2a3a', bottom: '#111118', pro: true },
    { id: 'white', top: '#f4f1ff', bottom: '#3a3a52', pro: true },
  ];
  const STAGES = [
    { name: 'Rookie', next: 'a headband' },
    { name: 'Regular', next: 'wristbands' },
    { name: 'Athlete', next: 'the flex pose and glowing sneakers' },
    { name: 'Powerhouse', next: 'a champion medal' },
    { name: 'Champion', next: null },
  ];
  const STAGE_AT = [0, 5, 7, 10, 14]; // total of Stamina + Strength + Consistency levels

  function stageOf(totalLevels) {
    let s = 0; while (s < STAGE_AT.length - 1 && totalLevels >= STAGE_AT[s + 1]) s++;
    return s; // 0..4
  }

  const shade = (hex, amt) => { // darken (amt<0) or lighten (amt>0)
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v + amt * 255))));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  };

  // Pixel-art renderer: builds the character on a 64 x 72 grid from shaded shapes,
  // adds a dark outline, and outputs crisp SVG squares so it stays sharp at any size.
  const W = 64, H = 72, CX = 32, INK = '#221830';
  const BODY = { // shoulders, waist, hips, arm radius, leg radius
    lean: { sh: 9, wa: 7, hip: 8, arm: 2.4, leg: 3.1 },
    average: { sh: 10, wa: 8, hip: 9, arm: 2.8, leg: 3.5 },
    curvy: { sh: 10, wa: 7.5, hip: 11, arm: 2.9, leg: 4.1 },
    solid: { sh: 12, wa: 10.5, hip: 11, arm: 3.4, leg: 4.4 },
  };

  function draw(a, p = {}, size = 150) {
    const skin = SKINS[a.skin ?? 1], hc = HAIR_COLORS[a.hairColor ?? 1];
    const of = OUTFITS.find(o => o.id === a.outfit) || OUTFITS[0];
    const st = p.stage || 0, vit = Math.max(0, Math.min(1, p.vitality || 0));
    const b = BODY[a.shape] || BODY.average, m = st / 4;
    const g = Array.from({ length: H }, () => Array(W).fill(null));
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
    const pal = c => ({ base: c, dark: shade(c, -0.13), deep: shade(c, -0.24), light: shade(c, 0.12) });
    const SK = pal(skin), HC = pal(hc), TOP = pal(of.top), BOT = pal(of.bottom);

    // shaded primitives: light from the upper left
    function ellipse(cx, cy, rx, ry, P, opt = {}) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
        if (d > 1 || (opt.maxY !== undefined && y > opt.maxY)) continue;
        let c = P.base;
        if (!opt.flat) { if (dx > 0.45 || dy > 0.7) c = P.dark; if (dx > 0.78) c = P.deep; if (dx < -0.35 && dy < -0.1 && d > 0.45) c = P.light; }
        set(x, y, c);
      }
    }
    function capsule(x1, y1, x2, y2, r, P) {
      const vx = x2 - x1, vy = y2 - y1, L2 = vx * vx + vy * vy || 1;
      for (let y = Math.floor(Math.min(y1, y2) - r); y <= Math.ceil(Math.max(y1, y2) + r); y++)
        for (let x = Math.floor(Math.min(x1, x2) - r); x <= Math.ceil(Math.max(x1, x2) + r); x++) {
          const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / L2));
          const px = x1 + vx * t, py = y1 + vy * t, dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
          if (d > r) continue;
          const side = dx * 0.85 + dy * 0.5; // toward lower right = shadow
          set(x, y, side > r * 0.45 ? (side > r * 0.8 ? P.deep : P.dark) : side < -r * 0.55 ? P.light : P.base);
        }
    }
    function poly(pts, P) {
      const ys = pts.map(q => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
      for (let y = y0; y <= y1; y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + (y + 0.5 - ay) * (bx - ax) / (by - ay));
        }
        xs.sort((p1, p2) => p1 - p2);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const l = Math.round(xs[k]), r = Math.round(xs[k + 1]) - 1, w = r - l + 1;
          for (let x = l; x <= r; x++) {
            const f = (x - l) / Math.max(1, w - 1);
            set(x, y, f > 0.8 ? P.deep : f > 0.62 ? P.dark : f < 0.14 ? P.light : P.base);
          }
        }
      }
    }

    const sh = b.sh + m * 2.5, armR = b.arm + m * 1.1, legR = b.leg + m * 0.5;
    const flex = st >= 3;

    // ---- hair behind the body ----
    if (a.hair === 'long') { poly([[21, 12], [27, 12], [26, 40], [19, 38]], HC); poly([[37, 12], [43, 12], [45, 38], [38, 40]], HC); }
    if (a.hair === 'pony') { capsule(41, 11, 47, 19, 3.2, HC); capsule(47, 19, 46, 33, 2.8, HC); capsule(46, 33, 44, 38, 1.8, HC); }

    // ---- legs + shoes ----
    const legX = Math.max(legR + 0.6, b.hip * 0.48);
    for (const s of [-1, 1]) {
      const lx = CX + s * legX - (s > 0 ? 0.5 : -0.5);
      capsule(lx, 55, lx + s * 0.4, 64.5, legR, SK);
      if (st >= 2) set(lx + s * 0.4 + 1, 60, SK.dark); // calf/knee definition
      const shoe = st >= 3 ? TOP : pal('#efeef7');
      const sx0 = Math.round(lx - legR - (s < 0 ? 1.5 : 0.5)), sx1 = Math.round(lx + legR + (s > 0 ? 1.5 : 0.5));
      for (let y = 65; y <= 68; y++) for (let x = sx0; x <= sx1; x++) {
        const f = (x - sx0) / (sx1 - sx0);
        if (y === 65 && (x === sx0 || x === sx1)) continue;
        set(x, y, y === 68 ? '#8f8aa6' : f > 0.7 ? shoe.dark : y === 65 ? shoe.light : shoe.base);
      }
      set(Math.round(lx) - 1, 66, shoe.deep); set(Math.round(lx) + 1, 66, shoe.deep); // laces
    }

    // ---- shorts ----
    poly([[CX - b.wa - 0.5, 47], [CX + b.wa + 0.5, 47], [CX + b.hip + 1, 51], [CX + b.hip + 1.5, 57], [CX + 1.5, 57], [CX, 54], [CX - 1.5, 57], [CX - b.hip - 1.5, 57], [CX - b.hip - 1, 51]], BOT);
    for (let x = Math.round(CX - b.wa); x <= Math.round(CX + b.wa); x++) set(x, 47, BOT.light);
    for (const s of [-1, 1]) for (let y = 49; y <= 56; y++) set(CX + s * (b.hip + 0.5) - (s > 0 ? 1 : 0) + (y - 49) * 0.08 * s, y, TOP.base); // side stripe

    // ---- torso (tank top) ----
    poly([[CX - sh + 1.5, 29], [CX + sh - 1.5, 29], [CX + sh, 33], [CX + b.wa + 1, 41], [CX + b.wa + 0.5, 47.5], [CX - b.wa - 0.5, 47.5], [CX - b.wa - 1, 41], [CX - sh, 33]], TOP);
    ellipse(CX, 28.5, 4.2, 3, SK, { flat: true }); // neckline
    for (let x = Math.round(CX - b.wa); x <= Math.round(CX + b.wa); x++) set(x, 47, TOP.deep); // hem
    set(CX - 3, 39, TOP.dark); set(CX - 2, 40, TOP.dark); set(CX + 3, 42, TOP.dark); set(CX + 4, 43, TOP.dark); // folds
    if (st >= 2) for (let i = 0; i < 4; i++) { set(CX - 4 + i, 35 - i * 0.5 + 1.5, TOP.light); set(CX + 3 - i, 35 - i * 0.5 + 1.5, TOP.light); } // chevron
    if (st >= 4) { // champion medal
      for (let i = 0; i < 6; i++) { set(CX - 4 + i * 0.6, 29 + i, '#ff4fa3'); set(CX + 4 - i * 0.6, 29 + i, '#e0337f'); }
      ellipse(CX, 37, 2.8, 2.8, pal('#ffcf4d'));
      set(CX, 36, '#fff3c4'); set(CX - 1, 37, '#fff3c4'); set(CX + 1, 37, '#c9921a'); set(CX, 38, '#c9921a');
    }

    // ---- arms ----
    for (const s of [-1, 1]) {
      const shX = CX + s * (sh - 1.2), shY = 31.5;
      if (flex) {
        const ex = CX + s * (sh + 8.5), ey = 31, hx = ex + s * 0.5, hy = 20;
        capsule(shX, shY, ex, ey, armR, SK);
        ellipse(shX + s * 4.5, ey - 1.4, 2.3 + m * 0.5, 1.9 + m * 0.4, SK); // bicep
        capsule(ex, ey, hx, hy + 2, armR - 0.3, SK);
        ellipse(hx, hy, armR + 0.5, armR + 0.7, SK); // fist
        for (let x = Math.round(hx - armR); x <= Math.round(hx + armR); x++) set(x, hy - 0.5, SK.dark); // knuckles
        for (let x = Math.round(hx - armR - 0.4); x <= Math.round(hx + armR + 0.4); x++) { set(x, hy + 4, TOP.base); set(x, hy + 5, TOP.dark); } // wristband
      } else {
        const ex = CX + s * (sh + 1.5 + m), ey = 40.5, hx = CX + s * (sh + 2.5 + m), hy = 48;
        capsule(shX, shY, ex, ey, armR + 0.2, SK);
        capsule(ex, ey, hx, hy, armR, SK);
        ellipse(hx, hy + 1.6, armR + 0.6, armR + 0.9, SK);
        if (st >= 2) for (let x = Math.round(hx - armR - 0.4); x <= Math.round(hx + armR + 0.4); x++) { set(x, hy - 2, TOP.base); set(x, hy - 1, TOP.dark); }
        if (m > 0) set(shX + s * 2, 35, SK.dark); // shoulder definition
      }
    }

    // ---- neck, ears, head ----
    for (let y = 25; y <= 28; y++) for (let x = CX - 3; x <= CX + 2; x++) set(x, y, x >= CX + 1 || y === 25 ? SK.dark : SK.base);
    ellipse(CX - 10.2, 18.5, 2, 2.8, SK, { flat: true }); ellipse(CX + 10.2, 18.5, 2, 2.8, SK);
    set(CX - 10, 18.5, SK.dark); set(CX + 10, 18.5, SK.deep);
    ellipse(CX, 17, 9.8, 10.6, SK);
    for (let x = CX - 5; x <= CX + 6; x++) set(x, 26.5, SK.dark); // jaw shadow

    // ---- hair on top ----
    const capY = 12.5;
    const cap = (ry = 7.5, maxY = 15) => ellipse(CX, capY, 11, ry, HC, { maxY });
    const fringe = () => { for (let x = CX - 8; x <= CX + 8; x++) { const yb = 11 + ((x * 7) % 3); for (let y = 8; y <= yb; y++) set(x, y, HC.base); } };
    const strands = () => { for (const [x, y] of [[CX - 6, 8], [CX - 5, 9], [CX - 1, 7], [CX, 8], [CX + 4, 8], [CX + 5, 9]]) set(x, y, HC.dark); for (const [x, y] of [[CX - 4, 6], [CX - 3, 6], [CX - 2, 5], [CX + 1, 5]]) set(x, y, HC.light); };
    const sides = (to) => { for (let y = 11; y <= to; y++) { set(CX - 10, y, HC.base); set(CX - 9, y, HC.dark); set(CX + 9, y, HC.dark); set(CX + 10, y, HC.deep); } };
    const hairs = {
      short: () => { cap(); fringe(); sides(18); strands(); },
      long: () => { cap(); fringe(); sides(22); strands(); },
      pony: () => { cap(7.5, 14); fringe(); sides(16); strands(); ellipse(CX + 10, 10, 2.2, 2.2, TOP); },
      bun: () => { ellipse(CX, 4.5, 4.8, 4.2, HC); cap(); fringe(); sides(17); strands(); },
      curly: () => { for (const [x, y] of [[-9, 12], [-8, 8], [-5, 5], [-1, 4], [3, 4], [7, 6], [9, 9], [10, 13], [-10, 16], [10, 17]]) ellipse(CX + x, y + 1, 3.4, 3.2, HC); fringe(); },
      buzz: () => { ellipse(CX, 13, 10.3, 7.2, HC, { maxY: 12 }); for (let x = CX - 8; x <= CX + 8; x += 2) set(x, 9 + (x % 3 === 0 ? 1 : 0), HC.light); },
    };
    (hairs[a.hair] || hairs.short)();
    if (st >= 1) for (let x = CX - 10; x <= CX + 10; x++) { set(x, 10, TOP.light); set(x, 11, x > CX + 5 ? TOP.dark : TOP.base); } // headband

    // ---- face ----
    const ey = 19;
    for (const ex of [CX - 4.5, CX + 3.5]) {
      for (let x = ex - 1; x <= ex + 1; x++) set(x, ey, '#ffffff');
      set(ex, ey - 1, '#ffffff'); set(ex, ey + 1, '#ffffff');
      set(ex, ey, '#3b2618'); set(ex + 1, ey, '#3b2618'); set(ex, ey + 1, '#1a0f0a'); set(ex + 1, ey + 1, '#3b2618');
      set(ex, ey, '#1a0f0a'); set(ex + 1, ey - 1, '#ffffff');
      for (let x = ex - 1; x <= ex + 2; x++) set(x, ey - 3 - (st >= 3 && x === ex - 1 ? 1 : 0), HC.deep); // brows
    }
    set(CX, 21, SK.dark); set(CX, 22, SK.deep); // nose
    if (vit > 0.25 || st >= 2) for (const bx of [CX - 6, CX + 5]) { set(bx, 22, '#ff8fb5'); set(bx + 1, 22, '#ff9ec0'); }
    if (st >= 3) { // big grin
      for (let x = CX - 3; x <= CX + 2; x++) set(x, 24, '#7a2e3a');
      for (let x = CX - 2; x <= CX + 1; x++) set(x, 25, '#ffffff');
      set(CX - 1, 26, '#7a2e3a'); set(CX, 26, '#7a2e3a'); set(CX - 3, 23, '#7a2e3a'); set(CX + 2, 23, '#7a2e3a');
    } else if (st >= 1 || vit > 0.4) { for (let x = CX - 2; x <= CX + 1; x++) set(x, 24, '#7a2e3a'); set(CX - 3, 23, '#7a2e3a'); set(CX + 2, 23, '#7a2e3a'); }
    else { for (let x = CX - 1; x <= CX; x++) set(x, 24, '#7a2e3a'); }

    // ---- outline ----
    const filled = (x, y) => x >= 0 && x < W && y >= 0 && y < H && g[y][x] && g[y][x] !== INK;
    const edge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (!g[y][x] && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) g[y][x] = INK;

    // ---- aura, shadow, sparkles, then pixels ----
    const out = [];
    const glow = 0.12 + vit * 0.35 + m * 0.25;
    for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2 ? 1 : 0; x < W; x += 2) {
      if (g[y][x]) continue;
      const d = Math.hypot((x - 31.5) / 30, (y - 35) / 36);
      if (d < 1) out.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${of.top}" opacity="${(glow * (1 - d) * 1.3).toFixed(2)}"/>`);
    }
    out.push(`<rect x="18" y="69" width="28" height="1" fill="#000" opacity=".35"/><rect x="21" y="70" width="22" height="1" fill="#000" opacity=".22"/>`);
    if (vit > 0.5 || st >= 3) for (const [x, y, r] of [[5, 6, 2], [59, 5, 2], [5, 46, 3], [58, 48, 3]]) {
      out.push(`<rect x="${x}" y="${y - r}" width="1" height="${r * 2 + 1}" fill="#fff"/><rect x="${x - r}" y="${y}" width="${r * 2 + 1}" height="1" fill="#fff"/>`);
    }
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < W) {
        const c = g[y][x];
        if (!c) { x++; continue; }
        let x2 = x; while (x2 + 1 < W && g[y][x2 + 1] === c) x2++;
        out.push(`<rect x="${x}" y="${y}" width="${x2 - x + 1}" height="1" fill="${c}"/>`);
        x = x2 + 1;
      }
    }
    return `<svg viewBox="0 0 ${W} ${H}" width="${size}" height="${Math.round(size * H / W)}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Your climber">${out.join('')}</svg>`;
  }

  window.Climber = { draw, stageOf, SHAPES, SKINS, HAIR_COLORS, HAIRS, OUTFITS, STAGES, STAGE_AT };
})();
