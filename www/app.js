(() => {
  const KEY = 'stat-climber-v1';
  const XP_PER_LEVEL = 100;
  const XP_PER_WORKOUT = 10;            // one bar segment per workout; level every 10 workouts with that kind of exercise
  const FREE_LEVEL_CAP = 5;
  const FREE_MAX_ROUTINES = 1;
  const FREE_MAX_EXERCISES = 6;
  const CONSISTENCY_STEPS = [1, 2, 4, 8, 12, 16, 26, 39, 52, 78, 104];
  const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

  const uid = () => Math.random().toString(36).slice(2, 9);
  const defaults = () => ({
    onboarded: false, pro: false,
    name: '', goalType: 'habit', experience: 'new', where: 'gym',
    days: [1, 3, 5], goal: 3, flexMode: 'auto',
    avatar: null, waterGoal: 8, well: {}, // well: { 'YYYY-MM-DD': { water, ate } } cardioGoal: 120, time: '07:00', reminders: false,
    presetId: null, routines: [], dayRoutine: {}, // weekday -> routine id
    day: { date: '', checked: [], skipped: [] },
    log: [], // { date, routine, ex: [{ id, name, type, min }] }
  });

  let S;
  try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = defaults(); }
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  // ---------- dates ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const weekStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => ymd(new Date());
  const minutesOf = s => { const m = /(\d+)\s*min/i.exec(s || ''); return m ? Number(m[1]) : 0; };

  // ---------- plan helpers ----------
  const routineById = id => S.routines.find(r => r.id === id);
  const isWorkoutDay = wd => S.days.includes(wd);
  function routineFor(wd) {
    if (!S.pro || S.routines.length === 1) return S.routines[0];
    return routineById(S.dayRoutine[wd]) || S.routines[0];
  }
  function assignDays() { // cycle routines across workout days, Monday first
    S.dayRoutine = {};
    WEEK_ORDER.filter(isWorkoutDay).forEach((wd, i) => { S.dayRoutine[wd] = S.routines[i % S.routines.length].id; });
  }
  function applyPreset(p) {
    S.presetId = p.id;
    S.routines = p.routines.map(r => ({ id: uid(), name: r.name, exercises: r.exercises.map(e => ({ id: uid(), ...e, paused: false })) }));
    assignDays();
  }
  function dayState() {
    if (S.day.date !== today()) S.day = { date: today(), checked: [], skipped: [] };
    return S.day;
  }

  // ---------- derived stats ----------
  function stats() {
    const now = new Date(), ws = weekStart(now);
    const doneDates = new Set(S.log.map(l => l.date));
    const perWeek = {};
    for (const l of S.log) { const k = ymd(weekStart(parse(l.date))); perWeek[k] = (perWeek[k] || 0) + 1; }
    const thisWeek = perWeek[ymd(ws)] || 0;
    const cardioWeek = S.log.filter(l => parse(l.date) >= ws)
      .reduce((t, l) => t + l.ex.filter(e => e.type === 'cardio').reduce((a, e) => a + (e.min || 0), 0), 0);

    let streak = 0, w = thisWeek >= S.goal ? ws : addDays(ws, -7);
    while ((perWeek[ymd(w)] || 0) >= S.goal) { streak++; w = addDays(w, -7); }
    let best = 0;
    if (S.log.length) {
      let cur = 0, k = weekStart(parse(S.log.map(l => l.date).sort()[0]));
      while (k <= ws) { if ((perWeek[ymd(k)] || 0) >= S.goal) { cur++; best = Math.max(best, cur); } else if (k < ws) cur = 0; k = addDays(k, 7); }
    }
    const month = S.log.filter(l => { const d = parse(l.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;

    let stamina = 0, strength = 0; const counts = {};
    for (const l of S.log) {
      if (l.ex.some(e => e.type === 'cardio')) stamina += XP_PER_WORKOUT;
      if (l.ex.some(e => e.type === 'strength')) strength += XP_PER_WORKOUT;
      for (const e of l.ex) counts[e.name] = (counts[e.name] || 0) + 1;
    }
    let cLvl = 0; while (cLvl < CONSISTENCY_STEPS.length && streak >= CONSISTENCY_STEPS[cLvl]) cLvl++;
    const prev = cLvl ? CONSISTENCY_STEPS[cLvl - 1] : 0, next = CONSISTENCY_STEPS[cLvl] ?? prev + 26;
    return { thisWeek, cardioWeek, streak, best: Math.max(best, streak), month, total: S.log.length, stamina, strength,
      counts, perWeek, doneDates, cLvl: cLvl + 1, cFill: (streak - prev) / (next - prev), doneToday: doneDates.has(today()) };
  }
  function lvl(xp) {
    const level = Math.floor(xp / XP_PER_LEVEL) + 1, fill = (xp % XP_PER_LEVEL) / XP_PER_LEVEL;
    if (!S.pro && level > FREE_LEVEL_CAP) return { level: FREE_LEVEL_CAP, fill: 1, capped: true };
    return { level, fill, capped: false };
  }

  // ---------- your climber ----------
  const C = window.Climber;
  const defaultAvatar = () => ({ shape: 'average', skin: 1, hair: 'short', hairColor: 1, outfit: 'pink' });
  const wellToday = () => (S.well[today()] ||= { water: 0, ate: false });
  function vitality() { // last 7 days of water + healthy eating, 0..1
    let t = 0;
    for (let i = 0; i < 7; i++) { const w = S.well[ymd(addDays(new Date(), -i))];
      if (w) t += Math.min(w.water / S.waterGoal, 1) * 0.5 + (w.ate ? 0.5 : 0); }
    return t / 7;
  }
  function climberStage(st) { return C.stageOf(lvl(st.stamina).level + lvl(st.strength).level + st.cLvl); }

  // avatar creator, used in setup and from Settings
  function creatorHTML(a) {
    const sw = (key, list, render) => `<div class="pick" data-key="${key}">${list.map((v, i) => render(v, i)).join('')}</div>`;
    return `<div class="creator"><div class="creator-preview" id="cr-prev">${C.draw(a, { stage: 0, vitality: .4 }, 130)}</div>
      <div class="creator-opts">
        <div class="lbl">Body shape</div>${sw('shape', C.SHAPES, v => `<button data-val="${v.id}" class="${a.shape === v.id ? 'on' : ''}">${v.label}</button>`)}
        <div class="lbl">Skin</div>${sw('skin', C.SKINS, (v, i) => `<button data-val="${i}" class="dot ${a.skin === i ? 'on' : ''}" style="background:${v}" aria-label="Skin ${i + 1}"></button>`)}
        <div class="lbl">Hair</div>${sw('hair', C.HAIRS, v => `<button data-val="${v.id}" class="${a.hair === v.id ? 'on' : ''}">${v.label}</button>`)}
        ${sw('hairColor', C.HAIR_COLORS, (v, i) => `<button data-val="${i}" class="dot ${a.hairColor === i ? 'on' : ''}" style="background:${v}" aria-label="Hair color ${i + 1}"></button>`)}
        <div class="lbl">Outfit</div>${sw('outfit', C.OUTFITS, v => `<button data-val="${v.id}" data-lock="${v.pro && !S.pro ? 1 : ''}" class="dot ${a.outfit === v.id ? 'on' : ''}" style="background:linear-gradient(${v.top} 55%, ${v.bottom} 55%)" aria-label="Outfit ${v.id}">${v.pro && !S.pro ? '<span class="lock">PRO</span>' : ''}</button>`)}
      </div></div>`;
  }
  function wireCreator(root, a, onChange) {
    root.querySelectorAll('.pick button').forEach(b => b.onclick = () => {
      if (b.dataset.lock) { paywall('More outfits are part of Pro.'); return; }
      const key = b.parentElement.dataset.key, v = b.dataset.val;
      a[key] = key === 'skin' || key === 'hairColor' ? +v : v;
      b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      root.querySelector('#cr-prev').innerHTML = C.draw(a, { stage: 0, vitality: .4 }, 130);
      onChange && onChange(a);
    });
  }
  function openCreatorSheet() {
    const a = { ...(S.avatar || defaultAvatar()) };
    $('ob').hidden = false;
    $('ob-body').innerHTML = `<div class="q display">Your climber</div><p class="sub">Make it look like you. It gets stronger as you level up.</p>
      ${creatorHTML(a)}<div class="foot"><button class="btn" id="cr-cancel">Cancel</button><button class="btn primary" id="cr-save">Save</button></div>`;
    wireCreator($('ob-body'), a);
    $('cr-cancel').onclick = () => { $('ob').hidden = true; };
    $('cr-save').onclick = () => { S.avatar = a; save(); $('ob').hidden = true; render(); };
  }

  function renderClimber(st) {
    const box = $('climber');
    if (!S.avatar) {
      box.innerHTML = `<div class="climber-empty"><div>${C.draw(defaultAvatar(), { stage: 0, vitality: 0 }, 70)}</div>
        <div><b>Meet your climber</b><div class="note">A mini you that gets stronger as you level up.</div>
        <button class="btn primary" id="cl-make" style="margin-top:8px">Make my climber</button></div></div>`;
      $('cl-make').onclick = openCreatorSheet; return;
    }
    const stage = climberStage(st), info = C.STAGES[stage], w = wellToday(), vit = vitality();
    const total = lvl(st.stamina).level + lvl(st.strength).level + st.cLvl;
    const nextAt = C.STAGE_AT[stage + 1];
    box.innerHTML = `<div class="climber-row">
      <div class="climber-fig">${C.draw(S.avatar, { stage, vitality: vit }, 120)}</div>
      <div class="climber-side">
        <div class="label">Your climber</div><div class="val">${info.name}</div>
        <div class="note">${nextAt ? `Next: ${info.next} at ${nextAt - total} more level${nextAt - total === 1 ? '' : 's'}` : 'Fully evolved. Keep the streak alive!'}</div>
        <div class="well">
          <button class="wbtn" id="w-water"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" fill="var(--cyan)"/></svg>
            <span><b>${w.water}</b>/${S.waterGoal} water</span></button>
          <button class="wbtn ${w.ate ? 'on' : ''}" id="w-ate"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 7c2-3 7-3 7 2 0 6-5 11-7 11S5 15 5 9c0-5 5-5 7-2z" fill="${w.ate ? 'var(--orange)' : '#3a3a52'}"/><path d="M12 7c0-2 1-3 3-4" stroke="#6ee06e" stroke-width="2" fill="none"/></svg>
            <span>${w.ate ? 'Ate well today' : 'Ate well?'}</span></button>
        </div>
      </div></div>`;
    $('w-water').onclick = () => { const w = wellToday(); w.water = w.water >= S.waterGoal + 4 ? 0 : w.water + 1; save(); renderHome(); if (navigator.vibrate) navigator.vibrate(10); };
    $('w-ate').onclick = () => { const w = wellToday(); w.ate = !w.ate; save(); renderHome(); };
  }

  // ---------- render ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let justGained = new Set(); // stats that grew on the last Workout Complete, for the segment flash
  function bar(name, color, l, sub) {
    const on = Math.round(l.fill * 10);
    const fresh = justGained.has(name) && !l.capped;
    const cells = Array.from({ length: 10 }, (_, i) =>
      `<i class="${i < on ? 'on' : ''} ${fresh && (on ? i === on - 1 : true) ? 'new' : ''}" style="${i < on ? `background:${color};color:${color}` : ''}"></i>`).join('');
    const tail = l.capped ? ' · <span style="color:var(--orange)">Free max · Pro to climb</span>' : (sub ? ' · ' + sub : '');
    return `<div class="stat" ${l.capped ? 'data-pro' : ''}><div class="stat-top"><span class="stat-name" style="color:${color}">${name}</span>
      <span class="stat-lvl">Level ${l.level}${tail}</span></div><div class="bar">${cells}</div></div>`;
  }

  let workAnyway = false;
  function renderToday(st) {
    const wd = new Date().getDay();
    const restDay = !isWorkoutDay(wd) && !workAnyway && !st.doneToday;
    const btn = $('complete-btn');
    if (restDay) {
      const nextWd = [1, 2, 3, 4, 5, 6, 7].map(i => (wd + i) % 7).find(isWorkoutDay);
      $('routine-title').textContent = 'Today';
      $('today').innerHTML = `<div class="rest"><div class="big">Rest day</div>
        <div class="note">Recovery is part of the climb.${nextWd !== undefined ? ` Next up: <b>${esc(routineFor(nextWd).name)}</b> on ${DAY_NAMES[nextWd]}.` : ''}</div>
        <button class="linkbtn" id="anyway" style="margin-top:10px">Work out anyway</button></div>`;
      $('anyway').onclick = () => { workAnyway = true; renderHome(); };
      btn.style.display = 'none'; $('hint').textContent = '';
      return;
    }
    btn.style.display = '';
    const r = routineFor(isWorkoutDay(wd) ? wd : [1, 2, 3, 4, 5, 6, 7].map(i => (wd + i) % 7).find(isWorkoutDay) ?? wd);
    const ds = dayState();
    const active = r.exercises.filter(e => !e.paused);
    const paused = r.exercises.filter(e => e.paused);
    $('routine-title').textContent = `Today: ${r.name}`;
    const rows = active.map(e => {
      const skipped = ds.skipped.includes(e.id), on = ds.checked.includes(e.id);
      if (skipped) return `<div class="ex" data-id="${e.id}"><span class="nm" style="color:var(--muted)">${esc(e.name)} · skipped today</span>
        <button class="linkbtn" data-act="unskip">Undo</button></div>`;
      return `<div class="ex chk ${on ? 'on' : ''}" data-id="${e.id}"><span class="box"></span><span class="nm">${esc(e.name)}</span>
        <span class="d">${esc(e.detail)}</span><button class="linkbtn" data-act="more" aria-label="Skip options" style="text-decoration:none;font-size:20px;margin-left:6px">⋯</button></div>`;
    }).join('');
    const doneN = active.filter(e => ds.checked.includes(e.id)).length;
    const left = active.filter(e => !ds.skipped.includes(e.id)).length;
    $('today').innerHTML = rows +
      `<div class="progress-line">${doneN ? `${doneN} of ${left} checked off` : 'Tap exercises to check them off, or skip it and just press Workout Complete.'}
       ${paused.length ? `<br>${paused.length} paused: ${paused.map(e => esc(e.name)).join(', ')} · <button class="linkbtn" data-act="settings">Manage</button>` : ''}</div>`;
    btn.classList.toggle('done', st.doneToday);
    btn.textContent = st.doneToday ? 'Done for today ✓' : 'Workout Complete';
    $('hint').innerHTML = st.doneToday ? 'Great work. See you next time.' : '';
  }

  function renderHome() {
    const st = stats(), d = new Date();
    $('today-label').textContent = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    const h = d.getHours(), greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    $('hello').textContent = S.name ? `${greet}, ${S.name}` : greet;
    renderClimber(stats());
    $('ring-arc').style.strokeDashoffset = 351.86 * (1 - Math.min(st.thisWeek / S.goal, 1));
    $('ring-num').textContent = `${st.thisWeek}/${S.goal}`;
    $('ring-arc2').style.strokeDashoffset = 251.33 * (1 - Math.min(st.cardioWeek / S.cardioGoal, 1));
    $('side-workouts').textContent = `${st.thisWeek} / ${S.goal}`;
    $('side-cardio').textContent = `${st.cardioWeek} / ${S.cardioGoal}`;
    $('side-weeks').textContent = st.streak;
    $('bars').innerHTML = bar('Stamina', 'var(--cyan)', lvl(st.stamina)) + bar('Strength', 'var(--pink)', lvl(st.strength)) +
      bar('Consistency', 'var(--orange)', { level: st.cLvl, fill: st.cFill, capped: false }, `${st.streak} wk run`);
    renderToday(st);
  }

  function renderStats() {
    const st = stats();
    $('t-total').textContent = st.total; $('t-month').textContent = st.month;
    $('t-weeks').textContent = st.streak; $('t-best').textContent = st.best;
    const names = [...new Set([...S.routines.flatMap(r => r.exercises.map(e => e.name)), ...Object.keys(st.counts)])];
    $('counts').innerHTML = names.map(n => `<div class="count"><span>${esc(n)}</span><b>${st.counts[n] || 0}</b></div>`).join('');
    const nWeeks = S.pro ? 12 : 4, ws = weekStart(new Date());
    $('weeks-title').textContent = `Last ${nWeeks} weeks`;
    $('stats-teaser').style.display = S.pro ? 'none' : '';
    const vals = Array.from({ length: nWeeks }, (_, i) => st.perWeek[ymd(addDays(ws, -7 * (nWeeks - 1 - i)))] || 0);
    const max = Math.max(S.goal, ...vals);
    $('weeks').innerHTML = vals.map((n, i) => {
      const k = addDays(ws, -7 * (nWeeks - 1 - i));
      return `<div class="col"><em>${n}</em><span class="${n >= S.goal ? 'hit' : ''}" style="height:${(n / max) * 80}%"></span><small>${k.getMonth() + 1}/${k.getDate()}</small></div>`;
    }).join('');
    const start = addDays(ws, -21);
    let cal = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<div class="hd">${x}</div>`).join('');
    for (let i = 0; i < 28; i++) { const d = addDays(start, i), k = ymd(d);
      cal += `<div class="${st.doneDates.has(k) ? 'on' : ''} ${k === today() ? 'today' : ''}">${d.getDate()}</div>`; }
    $('cal').innerHTML = cal;
  }

  function renderSettings() {
    $('s-name').value = S.name;
    $('s-goal').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n == S.goal ? 'selected' : ''}>${n}</option>`).join('');
    $('s-time').value = S.time; $('s-cardio').value = S.cardioGoal; $('s-flex').value = S.flexMode || 'auto';
    $('s-days').innerHTML = WEEK_ORDER.map(wd => `<button data-wd="${wd}" class="${isWorkoutDay(wd) ? 'on' : ''}">${DAY_LETTERS[wd]}</button>`).join('');
    // per-day routine (Pro)
    const multi = S.routines.length > 1;
    $('s-sched').innerHTML = !multi ? `<p class="note" style="margin:0">Every workout day uses <b>${esc(S.routines[0].name)}</b>.${S.pro ? ' Add a second routine to vary your days.' : ''}</p>` :
      WEEK_ORDER.filter(isWorkoutDay).map(wd => `<label class="row">${DAY_NAMES[wd]}
        <select data-sched="${wd}" ${S.pro ? '' : 'disabled'}>${S.routines.map(r => `<option value="${r.id}" ${routineFor(wd).id === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>`).join('') +
      (S.pro ? '' : `<p class="note" data-pro>Different routines on different days is a <span class="pro-tag">PRO</span> feature.</p>`);
    $('s-routines').innerHTML = S.routines.map((r, ri) => `
      <div class="panel" style="margin-bottom:10px" data-ri="${ri}">
        <div class="routine-head"><input data-rf="name" value="${esc(r.name)}">${S.routines.length > 1 ? `<button class="btn" data-rmr="${ri}" style="color:var(--pink)">Delete</button>` : ''}</div>
        ${r.exercises.map((e, i) => `
          <div class="edit-ex" data-i="${i}" style="${e.paused ? 'opacity:.6' : ''}">
            <input data-f="name" value="${esc(e.name)}" placeholder="Exercise">
            <input data-f="detail" value="${esc(e.detail)}" placeholder="3 x 10">
            <button class="rm" data-rm="${i}" aria-label="Remove">&times;</button>
            <select data-f="type"><option value="strength" ${e.type === 'strength' ? 'selected' : ''}>Strength</option><option value="cardio" ${e.type === 'cardio' ? 'selected' : ''}>Cardio</option></select>
            <button class="btn" data-pause="${i}" style="grid-column:1/3;padding:8px">${e.paused ? 'Paused · tap to bring back' : 'Pause (injury or no machine)'}</button>
          </div>`).join('')}
        <button class="btn" data-addex="${ri}" style="margin-top:6px">+ Add exercise</button>
      </div>`).join('');
    $('plan-name').innerHTML = S.pro ? 'Pro <span class="pro-tag">PRO</span>' : 'Free';
    $('plan-note').textContent = S.pro ? 'Thanks for supporting Stat Climber.' : '$19.99/yr or $2.99/mo · 7-day free trial';
    $('plan-btn').style.display = S.pro ? 'none' : '';
    $('dev-pro').checked = S.pro;
    renderReminder();
  }

  function render() { renderHome(); renderStats(); }

  // ---------- Pro / paywall ----------
  // Billing is not connected yet: in the Android build this will call Google Play Billing (via RevenueCat).
  let pwPlan = 'yearly';
  function paywall(reason) {
    $('pw-reason').textContent = reason || 'Unlock the full Stat Climber.';
    $('pw-msg').textContent = '';
    $('pw').classList.add('show');
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-pro]');
    if (t && !S.pro) { e.preventDefault(); paywall(); }
  });
  document.querySelectorAll('.plan').forEach(b => b.onclick = () => {
    pwPlan = b.dataset.plan;
    document.querySelectorAll('.plan').forEach(x => x.classList.toggle('sel', x === b));
    $('pw-buy').textContent = pwPlan === 'yearly' ? 'Start free trial' : 'Subscribe';
  });
  $('pw-buy').onclick = () => { $('pw-msg').textContent = 'Purchases open when the app launches on Google Play.'; };
  $('pw-close').onclick = () => $('pw').classList.remove('show');
  $('dev-pro').onchange = e => { S.pro = e.target.checked; save(); renderSettings(); render(); };

  // ---------- onboarding ----------
  const OB = { step: 0, a: {} };
  const recommend = a => {
    const free = PRESETS.filter(p => !p.pro);
    if (a.where !== 'gym') return 'home-bodyweight';
    if (a.days.length === 3 && a.goalType === 'strength') return 'full-body-3';
    return a.experience === 'regular' && a.days.length === 3 ? 'full-body-3' : free[0].id;
  };
  const steps = [
    { q: "Let's build your plan", sub: 'Takes about a minute. You can change everything later in Settings.', render: a => `
        <label class="row" style="border:0;padding:0"><span>What should we call you?</span></label>
        <input id="ob-name" value="${esc(a.name || '')}" placeholder="Name (optional)" style="width:100%;margin-top:8px">`,
      read: a => { a.name = $('ob-name').value.trim(); return true; } },
    { q: 'Make your climber', sub: 'A mini you that gets stronger, fitter and more energetic as you level up.', render: a => creatorHTML(a.avatar),
      after: a => wireCreator($('ob-body'), a.avatar) },
    { q: "What's your main goal?", pick: 'goalType', options: [
        ['habit', 'Build a workout habit', 'Show up consistently and watch it add up'],
        ['weight', 'Lose weight', 'Mix of strength and cardio'],
        ['strength', 'Get stronger', 'More weight-training days'],
        ['cardio', 'Improve cardio', 'Stamina first, with some core work']] },
    { q: 'How familiar are you with the gym?', pick: 'experience', options: [
        ['new', 'New to it', "We'll keep it simple"], ['back', 'Getting back into it', ''], ['regular', 'I go regularly', '']] },
    { q: 'Where will you work out?', pick: 'where', options: [
        ['gym', 'At a gym', 'Machines and cardio equipment'], ['home', 'At home with dumbbells', ''], ['none', 'At home, no equipment', '']] },
    { q: 'Which days will you work out?', sub: 'Pick at least one. Reminders only go out on these days.', render: a => `
        <div class="daypick" id="ob-days">${WEEK_ORDER.map(wd => `<button data-wd="${wd}" class="${a.days.includes(wd) ? 'on' : ''}">${DAY_LETTERS[wd]}</button>`).join('')}</div>`,
      after: a => { $('ob-days').onclick = e => { const b = e.target.closest('[data-wd]'); if (!b) return; const wd = +b.dataset.wd;
        a.days = a.days.includes(wd) ? a.days.filter(x => x !== wd) : [...a.days, wd]; b.classList.toggle('on'); nextBtn().disabled = !a.days.length; }; },
      valid: a => a.days.length > 0 },
    { q: 'Pick a starter plan', sub: 'Recommended from your answers. Edit any exercise later.', render: a => {
        const rec = recommend(a);
        if (!a.presetId) a.presetId = rec;
        const order = [...PRESETS].sort((x, y) => (y.id === rec) - (x.id === rec) || (x.pro - y.pro) ||
          (y.where.includes(a.where === 'none' ? 'none' : a.where) - x.where.includes(a.where === 'none' ? 'none' : a.where)));
        return order.map(p => `<button class="choice ${a.presetId === p.id ? 'sel' : ''} ${p.pro && !S.pro ? 'locked' : ''}" data-preset="${p.id}">
          ${p.id === rec ? '<span class="rec">Recommended for you</span>' : ''}${esc(p.name)}${p.pro ? '<span class="pro-tag">PRO</span>' : ''}
          <small>${esc(p.blurb)}${p.routines.length > 1 ? ` · ${p.routines.map(r => r.name).join(' / ')}` : ''}</small></button>`).join('') +
          `<button class="choice" data-preset="custom">Build my own<small>Start with an empty routine</small></button>`;
      },
      after: a => { document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => {
        const p = PRESETS.find(x => x.id === b.dataset.preset);
        if (p && p.pro && !S.pro) { paywall(`${p.name} is part of Pro.`); return; }
        a.presetId = b.dataset.preset; document.querySelectorAll('[data-preset]').forEach(x => x.classList.toggle('sel', x === b)); }); } },
    { q: 'When should we remind you?', sub: 'A "workout window open" nudge on your workout days.', render: a => `
        <input type="time" id="ob-time" value="${a.time}" style="width:100%;font-size:22px">`,
      read: a => { a.time = $('ob-time').value || '07:00'; return true; } },
    { q: 'Set your weekly goals', sub: 'Pre-filled from your answers. These fill the rings on Home.', render: a => {
        a.goal = a.goal || a.days.length;
        a.cardioGoal = a.cardioGoal || (a.goalType === 'cardio' ? 150 : a.goalType === 'strength' ? 60 : 120);
        return `<div class="panel"><label class="row">Workouts per week<span class="stepper"><button data-g="-1">−</button><b id="ob-g">${a.goal}</b><button data-g="1">+</button></span></label>
          <label class="row">Cardio minutes<span class="stepper"><button data-c="-10">−</button><b id="ob-c">${a.cardioGoal}</b><button data-c="10">+</button></span></label></div>`; },
      after: a => { document.querySelectorAll('[data-g],[data-c]').forEach(b => b.onclick = () => {
        if (b.dataset.g) { a.goal = Math.min(7, Math.max(1, a.goal + +b.dataset.g)); $('ob-g').textContent = a.goal; }
        else { a.cardioGoal = Math.max(0, a.cardioGoal + +b.dataset.c); $('ob-c').textContent = a.cardioGoal; } }); } },
  ];
  const nextBtn = () => $('ob-next');

  function startOnboarding() {
    OB.step = 0;
    OB.a = { name: S.name, goalType: S.goalType, experience: S.experience, where: S.where, days: [...S.days], time: S.time, presetId: null, goal: 0, cardioGoal: 0, avatar: { ...(S.avatar || defaultAvatar()) } };
    $('ob').hidden = false; drawStep();
  }
  function drawStep() {
    const st = steps[OB.step], a = OB.a;
    const body = st.pick ? st.options.map(([v, t, s]) => `<button class="choice ${a[st.pick] === v ? 'sel' : ''}" data-v="${v}">${t}${s ? `<small>${s}</small>` : ''}</button>`).join('') : st.render(a);
    $('ob-body').innerHTML = `<div class="dots">${steps.map((_, i) => `<i class="${i <= OB.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="q display">${st.q}</div>${st.sub ? `<p class="sub">${st.sub}</p>` : '<div style="height:14px"></div>'}${body}
      <div class="foot">${OB.step ? '<button class="btn" id="ob-back">Back</button>' : ''}<button class="btn primary" id="ob-next">${OB.step === steps.length - 1 ? "Let's go" : 'Next'}</button></div>`;
    if (st.pick) document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      a[st.pick] = b.dataset.v; if (st.pick === 'where' || st.pick === 'goalType' || st.pick === 'experience') a.presetId = null;
      document.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('sel', x === b)); });
    if (st.after) st.after(a);
    if (st.valid) nextBtn().disabled = !st.valid(a);
    if ($('ob-back')) $('ob-back').onclick = () => { OB.step--; drawStep(); };
    nextBtn().onclick = () => {
      if (st.read && !st.read(a)) return;
      if (OB.step < steps.length - 1) { OB.step++; drawStep(); $('ob').scrollTop = 0; } else finishOnboarding();
    };
  }
  function finishOnboarding() {
    const a = OB.a;
    Object.assign(S, { name: a.name, goalType: a.goalType, experience: a.experience, where: a.where, days: a.days, time: a.time, goal: a.goal, cardioGoal: a.cardioGoal, avatar: a.avatar });
    const p = PRESETS.find(x => x.id === a.presetId);
    if (p) applyPreset(p);
    else { S.presetId = 'custom'; S.routines = [{ id: uid(), name: 'My routine', exercises: [{ id: uid(), name: '', detail: '3 x 10', type: 'strength', paused: false }] }]; assignDays(); }
    S.onboarded = true; save();
    $('ob').hidden = true;
    render(); applyPosture();
    if (S.presetId === 'custom') document.querySelector('nav button[data-page=settings]').click();
    if (LN) LN.requestPermissions().then(p => { S.reminders = p.display === 'granted'; save(); syncReminders(); }).catch(() => {});
  }

  // ---------- actions ----------
  function complete() {
    const before = stats();
    if (before.doneToday) {
      $('hint').innerHTML = 'Already logged today. <button class="linkbtn" id="undo-today">Undo</button>';
      $('undo-today').onclick = () => { S.log = S.log.filter(l => l.date !== today()); save(); render(); };
      return;
    }
    const wd = new Date().getDay();
    const r = routineFor(isWorkoutDay(wd) ? wd : [1, 2, 3, 4, 5, 6, 7].map(i => (wd + i) % 7).find(isWorkoutDay) ?? wd);
    const ds = dayState();
    const active = r.exercises.filter(e => !e.paused && !ds.skipped.includes(e.id) && e.name.trim());
    const checked = active.filter(e => ds.checked.includes(e.id));
    const done = checked.length ? checked : active;
    S.log.push({ date: today(), routine: r.name, ex: done.map(({ id, name, type, detail }) => ({ id, name, type, min: type === 'cardio' ? minutesOf(detail) : 0 })) });
    save();
    const after = stats();
    const gains = [];
    if (after.stamina > before.stamina) gains.push(`+${after.stamina - before.stamina} Stamina`);
    if (after.strength > before.strength) gains.push(`+${after.strength - before.strength} Strength`);
    if (after.cardioWeek > before.cardioWeek) gains.push(`+${after.cardioWeek - before.cardioWeek} cardio min`);
    if (after.streak > before.streak) gains.push('+1 week run');
    const ups = [];
    const [ls0, ls1, lt0, lt1] = [lvl(before.stamina), lvl(after.stamina), lvl(before.strength), lvl(after.strength)];
    if (ls1.level > ls0.level) ups.push(`Stamina level ${ls1.level}`);
    if (lt1.level > lt0.level) ups.push(`Strength level ${lt1.level}`);
    if (after.cLvl > before.cLvl) ups.push(`Consistency level ${after.cLvl}`);
    $('cel-sub').textContent = after.thisWeek >= S.goal
      ? (after.thisWeek === S.goal ? 'Weekly goal hit!' : `${after.thisWeek} this week. Above and beyond.`)
      : `${after.thisWeek} of ${S.goal} this week`;
    const s0 = climberStage(before), s1 = climberStage(after);
    if (S.avatar && s1 > s0) ups.unshift(`Your climber evolved: ${C.STAGES[s1].name}!`);
    $('cel-lvl').textContent = ups.length ? 'LEVEL UP · ' + ups.join(' · ') : '';
    $('cel-fig').innerHTML = S.avatar ? C.draw(S.avatar, { stage: s1, vitality: vitality() }, 110) : '';
    $('cel-gains').innerHTML = gains.map(g => `<span>${g}</span>`).join('');
    justGained = new Set([after.stamina > before.stamina && 'Stamina', after.strength > before.strength && 'Strength',
      after.cLvl > before.cLvl && 'Consistency'].filter(Boolean));
    $('celebrate').classList.add('show');
    if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
    render();
  }
  $('complete-btn').onclick = complete;
  $('cel-close').onclick = () => { $('celebrate').classList.remove('show'); renderHome(); justGained = new Set(); };

  // checklist, skip and pause on Home
  $('today').addEventListener('click', e => {
    const row = e.target.closest('[data-id]'), act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'settings') { document.querySelector('nav button[data-page=settings]').click(); return; }
    if (!row) return;
    const id = row.dataset.id, ds = dayState();
    if (act === 'unskip') { ds.skipped = ds.skipped.filter(x => x !== id); save(); renderHome(); return; }
    if (act === 'more') {
      const ex = S.routines.flatMap(r => r.exercises).find(x => x.id === id);
      row.outerHTML = `<div class="ex" data-id="${id}" style="flex-wrap:wrap;gap:8px"><span class="nm" style="width:100%">${esc(ex.name)}: can't do it?</span>
        <button class="btn" data-act="skip">Skip today</button><button class="btn" data-act="pause">Pause (injury)</button><button class="linkbtn" data-act="cancel">Cancel</button></div>`;
      return;
    }
    if (act === 'skip') { ds.skipped.push(id); ds.checked = ds.checked.filter(x => x !== id); save(); renderHome(); return; }
    if (act === 'pause') { S.routines.forEach(r => r.exercises.forEach(x => { if (x.id === id) x.paused = true; })); save(); renderHome(); return; }
    if (act === 'cancel') { renderHome(); return; }
    if (!row.classList.contains('chk') || stats().doneToday) return;
    ds.checked = ds.checked.includes(id) ? ds.checked.filter(x => x !== id) : [...ds.checked, id];
    save(); renderHome();
    if (navigator.vibrate) navigator.vibrate(15);
  });

  document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + b.dataset.page));
    if (b.dataset.page === 'settings') renderSettings(); else render();
    window.scrollTo(0, 0);
  });

  // ---------- settings handlers ----------
  $('s-name').oninput = e => { S.name = e.target.value.trim(); save(); };
  $('s-cardio').onchange = e => { S.cardioGoal = Math.max(10, Number(e.target.value) || 120); save(); };
  $('s-goal').onchange = e => { S.goal = Number(e.target.value); save(); };
  $('s-time').onchange = e => { S.time = e.target.value || '07:00'; save(); syncReminders(); };
  $('s-days').onclick = e => {
    const b = e.target.closest('[data-wd]'); if (!b) return; const wd = +b.dataset.wd;
    if (isWorkoutDay(wd) && S.days.length === 1) return;
    S.days = isWorkoutDay(wd) ? S.days.filter(x => x !== wd) : [...S.days, wd];
    if (!S.dayRoutine[wd]) S.dayRoutine[wd] = S.routines[0].id;
    save(); renderSettings(); syncReminders();
  };
  $('s-sched').onchange = e => { const wd = e.target.dataset.sched; if (wd === undefined) return; S.dayRoutine[wd] = e.target.value; save(); };
  $('s-routines').addEventListener('input', e => {
    const box = e.target.closest('[data-ri]'); if (!box) return; const r = S.routines[box.dataset.ri];
    if (e.target.dataset.rf) { r.name = e.target.value; save(); return; }
    const row = e.target.closest('.edit-ex'); if (!row || !e.target.dataset.f) return;
    r.exercises[row.dataset.i][e.target.dataset.f] = e.target.value; save();
  });
  $('s-routines').addEventListener('click', e => {
    const box = e.target.closest('[data-ri]'); if (!box) return; const ri = +box.dataset.ri, r = S.routines[ri], d = e.target.dataset;
    if (d.rm !== undefined) { if (r.exercises.length > 1) { r.exercises.splice(+d.rm, 1); save(); renderSettings(); } }
    else if (d.pause !== undefined) { const x = r.exercises[+d.pause]; x.paused = !x.paused; save(); renderSettings(); }
    else if (d.addex !== undefined) {
      if (!S.pro && r.exercises.length >= FREE_MAX_EXERCISES) { paywall(`Free routines hold up to ${FREE_MAX_EXERCISES} exercises.`); return; }
      r.exercises.push({ id: uid(), name: '', detail: '3 x 10', type: 'strength', paused: false }); save(); renderSettings();
      const ins = box.parentElement.querySelectorAll(`[data-ri="${ri}"] input[data-f=name]`); ins[ins.length - 1].focus();
    } else if (d.rmr !== undefined) {
      if (!e.target.dataset.armed) { e.target.dataset.armed = 1; e.target.textContent = 'Tap to confirm'; return; }
      const gone = S.routines.splice(ri, 1)[0];
      for (const wd in S.dayRoutine) if (S.dayRoutine[wd] === gone.id) S.dayRoutine[wd] = S.routines[0].id;
      save(); renderSettings();
    }
  });
  $('add-routine').onclick = () => {
    if (!S.pro && S.routines.length >= FREE_MAX_ROUTINES) { paywall('More than one routine is part of Pro.'); return; }
    S.routines.push({ id: uid(), name: `Routine ${S.routines.length + 1}`, exercises: [{ id: uid(), name: '', detail: '3 x 10', type: 'strength', paused: false }] });
    save(); renderSettings();
  };
  $('redo-setup').onclick = startOnboarding;
  $('edit-climber').onclick = openCreatorSheet;
  $('export-csv').onclick = () => {
    const rows = [['date', 'routine', 'exercise', 'type', 'cardio_minutes']];
    for (const l of S.log) for (const x of l.ex) rows.push([l.date, l.routine || '', x.name, x.type, x.min || 0]);
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `stat-climber-${today()}.csv`; a.click();
  };
  function confirmInline(btn, label, msg, fn) {
    if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; fn(); return; }
    btn.dataset.armed = 1; btn.textContent = msg;
    setTimeout(() => { delete btn.dataset.armed; btn.textContent = label; }, 4000);
  }
  $('undo-last').onclick = e => { if (!S.log.length) return; const last = S.log[S.log.length - 1];
    confirmInline(e.target, 'Remove last logged workout', `Remove ${parse(last.date).toLocaleDateString()}? Tap again`, () => { S.log.pop(); save(); render(); }); };
  $('erase').onclick = e => confirmInline(e.target, 'Erase all my data', 'This cannot be undone. Tap again', () => {
    localStorage.removeItem(KEY); S = defaults(); cancelReminders(); startOnboarding(); });

  // ---------- reminders ----------
  // Android app: native local notifications (Capacitor). Web preview: not available.
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  const fmtTime = t => { const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  async function cancelReminders() {
    if (!LN) return;
    const { notifications } = await LN.getPending();
    if (notifications.length) await LN.cancel({ notifications: notifications.map(n => ({ id: n.id })) });
  }
  async function syncReminders() {
    if (!LN) return renderReminder();
    await cancelReminders();
    if (S.reminders) {
      const [hour, minute] = S.time.split(':').map(Number);
      await LN.schedule({ notifications: S.days.map(wd => ({
        id: 100 + wd, title: 'Workout window open', body: `${routineFor(wd).name} is ready when you are.`,
        schedule: { on: { weekday: wd + 1, hour, minute }, allowWhileIdle: true },
      })) });
    }
    renderReminder();
  }
  function renderReminder() {
    const btn = $('notif-btn'), st = $('notif-status');
    if (!LN) { st.textContent = 'Available in the Android app.'; btn.style.display = 'none'; return; }
    btn.style.display = '';
    st.textContent = S.reminders ? `On · ${fmtTime(S.time)} on workout days` : 'Off';
    btn.textContent = S.reminders ? 'Turn off' : 'Turn on';
    btn.classList.toggle('primary', !S.reminders);
  }
  $('notif-btn').onclick = async () => {
    if (!LN) return;
    if (!S.reminders) { const p = await LN.requestPermissions(); if (p.display !== 'granted') { $('notif-status').textContent = 'Notifications are blocked in phone settings.'; return; } }
    S.reminders = !S.reminders; save(); syncReminders();
  };

  // ---------- half-folded (Galaxy Flip Flex mode) ----------
  // Stats on the top half, checklist and Workout Complete on the bottom half.
  // Detection: the Android app reports the hinge natively (MainActivity -> window.__fold);
  // browsers use the Viewport Segments API. "Always" splits the screen in half as a fallback.
  let flexPaused = false, lastFolded = null, nativeHingeY = null;
  window.__fold = y => { nativeHingeY = typeof y === 'number' ? y : null; applyPosture(); };
  function applyPosture() {
    const segs = window.viewport && window.viewport.segments;
    const webFolded = !!(segs && segs.length === 2 && segs[1].y > segs[0].y);
    const folded = nativeHingeY !== null || webFolded;
    if (folded !== lastFolded) { flexPaused = false; lastFolded = folded; }
    const on = S.onboarded && !flexPaused && (S.flexMode === 'on' || (S.flexMode !== 'off' && folded));
    document.body.classList.toggle('flex', on);
    if (!on) return;
    const mid = Math.round(innerHeight / 2);
    const topH = nativeHingeY !== null ? nativeHingeY - 12 : webFolded ? segs[0].height : mid - 12;
    const botY = nativeHingeY !== null ? nativeHingeY + 12 : webFolded ? segs[1].y : mid + 12;
    document.documentElement.style.setProperty('--top-h', topH + 'px');
    document.documentElement.style.setProperty('--bot-y', botY + 'px');
    if (!$('page-home').classList.contains('active')) document.querySelector('nav button[data-page=home]').click();
  }
  addEventListener('resize', applyPosture);
  if (navigator.devicePosture) navigator.devicePosture.addEventListener('change', applyPosture);
  try { matchMedia('(vertical-viewport-segments: 2)').addEventListener('change', applyPosture); } catch {}
  $('flex-exit').onclick = () => { flexPaused = true; applyPosture(); };
  $('s-flex').onchange = e => { S.flexMode = e.target.value; save(); applyPosture(); };

  // ---------- start ----------
  if (!S.onboarded || !S.routines.length) startOnboarding(); else { render(); applyPosture(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.onboarded) render(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) navigator.serviceWorker.register('sw.js');
})();
