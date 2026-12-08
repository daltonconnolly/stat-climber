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

  // a: { shape, skin, hair, hairColor, outfit }   p: { stage 0..4, vitality 0..1 }
  function draw(a, p = {}, size = 150) {
    const sh = SHAPES.find(s => s.id === a.shape) || SHAPES[1];
    const skin = SKINS[a.skin ?? 1], hc = HAIR_COLORS[a.hairColor ?? 1];
    const of = OUTFITS.find(o => o.id === a.outfit) || OUTFITS[0];
    const st = p.stage || 0, vit = Math.max(0, Math.min(1, p.vitality || 0));
    const m = st / 4; // muscle tone 0..1
    const uid = Math.random().toString(36).slice(2, 7);

    const cx = 60, headY = 38 - st * 0.6;      // stands a little taller as it grows
    const shoulder = sh.torso / 2 + 3 + m * 5;  // broader shoulders
    const limb = sh.limb + m * 3;               // thicker arms and legs
    const torsoTop = 62 - st * 0.6, waistY = 96, hipW = sh.hip / 2, legTop = 100, legBot = 138;
    const glow = 0.15 + vit * 0.45 + m * 0.25;
    const out = [];

    // aura
    out.push(`<defs><radialGradient id="au${uid}"><stop offset="0" stop-color="${of.top}" stop-opacity="${glow.toFixed(2)}"/>
      <stop offset="1" stop-color="${of.top}" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="${cx}" cy="86" rx="58" ry="74" fill="url(#au${uid})"/>
      <ellipse cx="${cx}" cy="150" rx="${30 + m * 6}" ry="5" fill="#000" opacity=".35"/>`);
    if (vit > 0.5) for (let i = 0; i < 5; i++) {
      const x = 14 + i * 23, y = 30 + ((i * 37) % 70);
      out.push(`<path d="M${x} ${y - 4}L${x + 1.2} ${y - 1.2}L${x + 4} ${y}L${x + 1.2} ${y + 1.2}L${x} ${y + 4}L${x - 1.2} ${y + 1.2}L${x - 4} ${y}L${x - 1.2} ${y - 1.2}Z" fill="#fff" opacity=".75"/>`);
    }

    // long hair behind the body
    if (a.hair === 'long') out.push(`<path d="M${cx - 22} ${headY} Q${cx - 26} ${headY + 34} ${cx - 16} ${headY + 40} L${cx + 16} ${headY + 40} Q${cx + 26} ${headY + 34} ${cx + 22} ${headY} Z" fill="${hc}"/>`);
    if (a.hair === 'pony') out.push(`<path d="M${cx + 16} ${headY - 10} Q${cx + 34} ${headY + 2} ${cx + 26} ${headY + 30} Q${cx + 22} ${headY + 12} ${cx + 14} ${headY - 2} Z" fill="${hc}"/>`);

    // legs + shoes
    const legGap = Math.max(3, hipW - limb - 2);
    for (const s of [-1, 1]) {
      const x = cx + s * (legGap / 2 + limb / 2) - limb / 2;
      out.push(`<rect x="${x}" y="${legTop}" width="${limb + 1}" height="${legBot - legTop}" rx="${limb / 2}" fill="${skin}"/>`);
      const shoe = st >= 3 ? of.top : '#e9e6f5';
      out.push(`<rect x="${x - 2}" y="${legBot - 4}" width="${limb + 6}" height="8" rx="4" fill="${shoe}" ${st >= 3 ? `style="filter:drop-shadow(0 0 4px ${of.top})"` : ''}/>`);
    }
    // shorts
    out.push(`<path d="M${cx - hipW} ${waistY - 4} L${cx + hipW} ${waistY - 4} L${cx + hipW + 1} ${legTop + 12} L${cx + 2} ${legTop + 12} L${cx} ${legTop + 4} L${cx - 2} ${legTop + 12} L${cx - hipW - 1} ${legTop + 12} Z" fill="${of.bottom}"/>`);

    // arms
    const armY = torsoTop + 4;
    for (const s of [-1, 1]) {
      const sx = cx + s * shoulder;
      if (st >= 3) { // flex pose: upper arm out, forearm up
        const ex = sx + s * 18, ey = armY + 2;
        out.push(`<path d="M${sx} ${armY + 4} L${ex} ${ey + 4}" stroke="${skin}" stroke-width="${limb + 1}" stroke-linecap="round"/>`);
        out.push(`<path d="M${ex} ${ey + 4} L${ex + s * 2} ${ey - 18}" stroke="${skin}" stroke-width="${limb}" stroke-linecap="round"/>`);
        out.push(`<circle cx="${sx + s * 10}" cy="${armY + 1}" r="${limb / 2 + 2 + m * 2}" fill="${skin}"/>`); // bicep
        out.push(`<circle cx="${ex + s * 2}" cy="${ey - 20}" r="${limb / 2 + 1}" fill="${skin}"/>`);
        if (st >= 1) out.push(`<rect x="${ex + s * 2 - limb / 2 - 1}" y="${ey - 12}" width="${limb + 2}" height="5" rx="2" fill="${of.top}"/>`);
      } else {
        const hx = sx + s * (4 + st * 2), hy = waistY + 8;
        out.push(`<path d="M${sx} ${armY + 2} L${hx} ${hy}" stroke="${skin}" stroke-width="${limb}" stroke-linecap="round"/>`);
        if (st >= 2) { // wristband 75-85% of the way down the arm
          const at = t => [sx + (hx - sx) * t, armY + 2 + (hy - armY - 2) * t];
          const [x1, y1] = at(0.74), [x2, y2] = at(0.84);
          out.push(`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${of.top}" stroke-width="${limb + 2}" stroke-linecap="butt"/>`);
        }
        if (m > 0) out.push(`<path d="M${sx + s * 2} ${armY + 8} q${s * 4} 6 ${s * 1} 12" stroke="${shade(skin, -0.12)}" stroke-width="1.6" fill="none"/>`);
      }
    }

    // torso (tank top)
    const tw = sh.torso / 2 + m * 3;
    out.push(`<path d="M${cx - shoulder + 2} ${torsoTop + 2} Q${cx} ${torsoTop - 4} ${cx + shoulder - 2} ${torsoTop + 2}
      L${cx + tw} ${waistY - 14} Q${cx + hipW} ${waistY - 6} ${cx + hipW} ${waistY} L${cx - hipW} ${waistY} Q${cx - hipW} ${waistY - 6} ${cx - tw} ${waistY - 14} Z" fill="${of.top}"/>`);
    out.push(`<path d="M${cx - 7} ${torsoTop - 1} Q${cx} ${torsoTop + 6} ${cx + 7} ${torsoTop - 1}" fill="${skin}"/>`);
    if (st >= 2) out.push(`<path d="M${cx - 8} ${torsoTop + 16} L${cx} ${torsoTop + 12} L${cx + 8} ${torsoTop + 16}" stroke="${shade(of.top, 0.25)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`);
    if (st >= 4) out.push(`<circle cx="${cx}" cy="${torsoTop + 24}" r="7" fill="#ffd166" stroke="#fff3c4" stroke-width="2"/>
      <path d="M${cx} ${torsoTop + 20} l1.5 3 3.2.4-2.4 2.2.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.4-2.2 3.2-.4Z" fill="#b8860b"/>
      <path d="M${cx - 5} ${torsoTop + 2} L${cx} ${torsoTop + 17} L${cx + 5} ${torsoTop + 2}" stroke="#ff4fa3" stroke-width="3" fill="none"/>`);

    // neck + head
    out.push(`<rect x="${cx - 5}" y="${headY + 16}" width="10" height="10" fill="${shade(skin, -0.06)}"/>`);
    const headR = 21 + sh.face * 0.8;
    out.push(`<circle cx="${cx}" cy="${headY}" r="${headR}" fill="${skin}"/>`);

    // hair on top
    const hTop = headY - headR;
    const hairs = {
      short: `<path d="M${cx - headR} ${headY - 2} Q${cx - headR} ${hTop - 4} ${cx} ${hTop - 3} Q${cx + headR + 2} ${hTop - 2} ${cx + headR} ${headY - 2} Q${cx + 8} ${hTop + 8} ${cx - headR} ${headY - 2}Z" fill="${hc}"/>`,
      long: `<path d="M${cx - headR - 1} ${headY + 6} Q${cx - headR - 2} ${hTop - 4} ${cx} ${hTop - 3} Q${cx + headR + 2} ${hTop - 4} ${cx + headR + 1} ${headY + 6} Q${cx + headR - 4} ${hTop + 10} ${cx} ${hTop + 8} Q${cx - headR + 4} ${hTop + 10} ${cx - headR - 1} ${headY + 6}Z" fill="${hc}"/>`,
      pony: `<path d="M${cx - headR} ${headY - 1} Q${cx - headR} ${hTop - 4} ${cx} ${hTop - 3} Q${cx + headR + 1} ${hTop - 3} ${cx + headR} ${headY - 1} Q${cx} ${hTop + 9} ${cx - headR} ${headY - 1}Z" fill="${hc}"/>`,
      bun: `<circle cx="${cx}" cy="${hTop - 6}" r="9" fill="${hc}"/><path d="M${cx - headR} ${headY - 1} Q${cx - headR} ${hTop - 3} ${cx} ${hTop - 2} Q${cx + headR} ${hTop - 3} ${cx + headR} ${headY - 1} Q${cx} ${hTop + 9} ${cx - headR} ${headY - 1}Z" fill="${hc}"/>`,
      curly: Array.from({ length: 9 }, (_, i) => { const ang = Math.PI * (1.05 + i * 0.112); return `<circle cx="${(cx + Math.cos(ang) * (headR + 1)).toFixed(1)}" cy="${(headY + Math.sin(ang) * (headR + 1)).toFixed(1)}" r="8" fill="${hc}"/>`; }).join(''),
      buzz: `<path d="M${cx - headR + 1} ${headY - 4} Q${cx} ${hTop - 3} ${cx + headR - 1} ${headY - 4} Q${cx} ${hTop + 4} ${cx - headR + 1} ${headY - 4}Z" fill="${hc}" opacity=".85"/>`,
    };
    out.push(hairs[a.hair] || hairs.short);
    if (st >= 1) out.push(`<rect x="${cx - headR}" y="${headY - 9}" width="${headR * 2}" height="6" rx="3" fill="${of.top}"/>`);

    // face: gets more confident with stage
    const eyeY = headY + 2;
    out.push(`<circle cx="${cx - 7}" cy="${eyeY}" r="2.4" fill="#1c1410"/><circle cx="${cx + 7}" cy="${eyeY}" r="2.4" fill="#1c1410"/>
      <circle cx="${cx - 6.2}" cy="${eyeY - 0.8}" r=".8" fill="#fff"/><circle cx="${cx + 7.8}" cy="${eyeY - 0.8}" r=".8" fill="#fff"/>
      <ellipse cx="${cx - 12}" cy="${eyeY + 6}" rx="3.4" ry="2" fill="#ff7aa8" opacity="${(0.25 + vit * 0.35).toFixed(2)}"/>
      <ellipse cx="${cx + 12}" cy="${eyeY + 6}" rx="3.4" ry="2" fill="#ff7aa8" opacity="${(0.25 + vit * 0.35).toFixed(2)}"/>`);
    const smile = 2 + st * 0.9 + vit * 1.5;
    out.push(`<path d="M${cx - 5} ${eyeY + 8} Q${cx} ${eyeY + 8 + smile} ${cx + 5} ${eyeY + 8}" stroke="#7a2e3a" stroke-width="2" fill="${st >= 3 ? '#fff' : 'none'}" stroke-linecap="round"/>`);

    return `<svg viewBox="0 0 120 160" width="${size}" height="${size * 4 / 3}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Your climber">${out.join('')}</svg>`;
  }

  window.Climber = { draw, stageOf, SHAPES, SKINS, HAIR_COLORS, HAIRS, OUTFITS, STAGES, STAGE_AT };
})();
