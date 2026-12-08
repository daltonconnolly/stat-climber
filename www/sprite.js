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

  // Pixel-art renderer: builds the character on a 32 x 36 grid, adds a dark outline,
  // and outputs crisp SVG squares so it stays sharp at any size.
  const W = 32, H = 36, CX = 16, INK = '#241a33';
  const PX = { lean: 3, average: 4, curvy: 4, solid: 5 };   // torso half-width
  const HIP = { lean: 3, average: 4, curvy: 5, solid: 5 };  // hip half-width
  const LEG = { lean: 2, average: 2, curvy: 3, solid: 3 };  // leg width

  function draw(a, p = {}, size = 150) {
    const skin = SKINS[a.skin ?? 1], hc = HAIR_COLORS[a.hairColor ?? 1];
    const of = OUTFITS.find(o => o.id === a.outfit) || OUTFITS[0];
    const st = p.stage || 0, vit = Math.max(0, Math.min(1, p.vitality || 0));
    const shape = PX[a.shape] ? a.shape : 'average';
    const g = Array.from({ length: H }, () => Array(W).fill(null));
    const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
    // mirrored fill: offset from the centre line, width w
    const sym = (off, w, y0, y1, c) => { rect(CX + off, y0, CX + off + w - 1, y1, c); rect(CX - off - w, y0, CX - off - 1, y1, c); };

    const skinD = shade(skin, -0.1), topL = shade(of.top, 0.22), topD = shade(of.top, -0.14), hcL = shade(hc, 0.14);
    const half = PX[shape] + (st >= 2 ? 1 : 0), hip = HIP[shape], legW = LEG[shape], armW = shape === 'solid' || st >= 2 ? 3 : 2;
    const lift = st >= 4 ? 1 : 0; // stands a touch taller at the top stage

    // hair behind the head
    if (a.hair === 'long') { rect(11, 5 - lift, 12, 15 - lift, hc); rect(19, 5 - lift, 20, 15 - lift, hc); }
    if (a.hair === 'pony') { rect(20, 5 - lift, 21, 7 - lift, hc); rect(21, 8 - lift, 22, 12 - lift, hc); set(21, 13 - lift, hc); }

    // legs + shoes
    for (const s of [1, -1]) {
      const x0 = s > 0 ? CX + 1 : CX - 1 - legW;
      rect(x0, 24, x0 + legW - 1, 29, skin);
      set(s > 0 ? x0 : x0 + legW - 1, 29, skinD);
      const shoe = st >= 3 ? of.top : '#ecebf5';
      rect(s > 0 ? x0 : x0 - 1, 30, s > 0 ? x0 + legW : x0 + legW - 1, 31, shoe);
      if (st >= 3) set(s > 0 ? x0 + legW : x0 - 1, 30, '#fff');
    }
    // shorts
    sym(0, hip, 21, 22, of.bottom); sym(1, Math.max(2, legW), 23, 23, of.bottom);

    // torso
    sym(0, half, 13 - lift, 15 - lift, of.top);
    sym(0, half, 16 - lift, 18, of.top);
    sym(0, hip, 19, 20, of.top);
    rect(CX - half, 13 - lift, CX - half, 20, topD); // side shading
    set(CX - 1, 13 - lift, skin); set(CX, 13 - lift, skin); // neckline
    if (st >= 2) { set(CX - 2, 16 - lift, topL); set(CX - 1, 15 - lift, topL); set(CX, 15 - lift, topL); set(CX + 1, 16 - lift, topL); }
    if (st >= 4) { // champion medal
      set(CX - 2, 14 - lift, '#ff4fa3'); set(CX + 1, 14 - lift, '#ff4fa3'); set(CX - 1, 15 - lift, '#ff4fa3'); set(CX, 15 - lift, '#ff4fa3');
      rect(CX - 1, 16 - lift, CX, 17 - lift, '#ffd166'); set(CX - 1, 16 - lift, '#fff3c4');
    }

    // arms
    for (const s of [1, -1]) {
      const ax = s > 0 ? CX + half : CX - half - armW; // inner edge of the arm column
      if (st >= 3) { // flex pose: upper arm out, forearm up, fist
        const ux0 = s > 0 ? CX + half : CX - half - 4, ux1 = ux0 + 3;
        rect(ux0, 13 - lift, ux1, 14 - lift, skin);
        const fx0 = s > 0 ? ux1 - 1 : ux0, fx1 = fx0 + 1;
        rect(fx0, 9 - lift, fx1, 12 - lift, skin);
        rect(fx0 - (s > 0 ? 0 : 1), 7 - lift, fx1 + (s > 0 ? 1 : 0), 8 - lift, skin); // fist
        set(s > 0 ? ux0 + 1 : ux1 - 1, 12 - lift, skin); // bicep bump
        set(s > 0 ? ux0 + 2 : ux1 - 2, 12 - lift, skinD);
        rect(fx0, 10 - lift, fx1, 10 - lift, of.top); // wristband
      } else {
        rect(ax, 13 - lift, ax + armW - 1, 20, skin);
        rect(s > 0 ? ax + armW - 1 : ax, 14 - lift, s > 0 ? ax + armW - 1 : ax, 19, skinD);
        rect(ax, 21, ax + armW - 1, 21, skin); // hand
        if (st >= 2) rect(ax, 19, ax + armW - 1, 19, of.top); // wristband
      }
    }

    // neck + head
    rect(CX - 1, 12 - lift, CX, 12 - lift, skinD);
    const hy = 4 - lift;
    rect(12, hy, 19, hy + 7, skin);
    for (const [x, y] of [[12, hy], [19, hy], [12, hy + 7], [19, hy + 7]]) set(x, y, null);

    // hair on top
    const hairTop = {
      short: () => { rect(13, hy - 1, 18, hy - 1, hc); rect(12, hy, 19, hy + 1, hc); set(12, hy + 2, hc); set(19, hy + 2, hc); rect(14, hy - 1, 16, hy - 1, hcL); },
      buzz: () => { rect(13, hy - 1, 18, hy - 1, hc); rect(12, hy, 19, hy, hc); set(12, hy + 1, hc); set(19, hy + 1, hc); },
      long: () => { rect(13, hy - 1, 18, hy - 1, hc); rect(12, hy, 19, hy + 1, hc); rect(12, hy + 2, 12, hy + 6, hc); rect(19, hy + 2, 19, hy + 6, hc); rect(14, hy - 1, 16, hy - 1, hcL); },
      pony: () => { rect(13, hy - 1, 18, hy - 1, hc); rect(12, hy, 19, hy + 1, hc); set(12, hy + 2, hc); set(19, hy + 2, hc); rect(14, hy - 1, 16, hy - 1, hcL); },
      bun: () => { rect(14, hy - 3, 17, hy - 2, hc); rect(13, hy - 1, 18, hy - 1, hc); rect(12, hy, 19, hy + 1, hc); set(12, hy + 2, hc); set(19, hy + 2, hc); set(15, hy - 3, hcL); },
      curly: () => { for (const x of [12, 13, 15, 16, 18, 19]) set(x, hy - 2, hc); rect(11, hy - 1, 20, hy + 1, hc); rect(11, hy + 2, 11, hy + 4, hc); rect(20, hy + 2, 20, hy + 4, hc); for (const x of [13, 16, 19]) set(x, hy - 1, hcL); },
    };
    (hairTop[a.hair] || hairTop.short)();
    if (st >= 1) rect(12, hy + 1, 19, hy + 1, of.top); // headband

    // face
    rect(14, hy + 3, 14, hy + 4, INK); rect(17, hy + 3, 17, hy + 4, INK);
    set(14, hy + 3, '#3a2b4a'); set(17, hy + 3, '#3a2b4a');
    if (vit > 0.25 || st >= 2) { set(13, hy + 5, '#ff8fb5'); set(18, hy + 5, '#ff8fb5'); }
    if (st >= 3) { rect(15, hy + 6, 16, hy + 6, '#7a2e3a'); set(14, hy + 5, '#7a2e3a'); set(17, hy + 5, '#7a2e3a'); }
    else rect(15, hy + 6, 16, hy + 6, '#7a2e3a');

    // outline pass
    const filled = (x, y) => x >= 0 && x < W && y >= 0 && y < H && g[y][x] && g[y][x] !== INK;
    const outline = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (!g[y][x] && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) outline.push([x, y]);
    for (const [x, y] of outline) g[y][x] = INK;

    // aura, shadow, sparkles
    const out = [];
    const glow = 0.12 + vit * 0.35 + (st / 4) * 0.25;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (g[y][x]) continue;
      const d = Math.hypot((x - 15.5) / 14, (y - 17) / 17);
      if (d < 1 && (x + y) % 2 === 0) out.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${of.top}" opacity="${(glow * (1 - d)).toFixed(2)}"/>`);
    }
    out.push(`<rect x="9" y="33" width="14" height="1" fill="#000" opacity=".35"/><rect x="11" y="34" width="10" height="1" fill="#000" opacity=".2"/>`);
    if (vit > 0.5 || st >= 3) for (const [x, y] of [[4, 6], [27, 10], [5, 22], [26, 25]]) {
      out.push(`<rect x="${x}" y="${y - 1}" width="1" height="3" fill="#fff"/><rect x="${x - 1}" y="${y}" width="3" height="1" fill="#fff"/>`);
    }
    // pixels, merged into horizontal runs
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
