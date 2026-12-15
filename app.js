/* ============================================================
   FORJA · lógica de la app (todo se guarda en este dispositivo)
   ============================================================ */
(() => {
  'use strict';

  const KEY = 'forja_v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- estado ---------------- */
  let S = load();
  function load() {
    try { return Object.assign(base(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return base(); }
  }
  function base() { return { profile: null, logs: {}, weights: [], machinePrefs: {}, mealPrefs: {}, runPrefs: {}, weekPlan: null, overrides: {}, ai: { key: '', model: 'claude-haiku-5-5' } }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar en este navegador'); } }

  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const todayKey = () => keyOf(new Date());
  const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fmtDate = (d) => `${DAY_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

  function log(k = todayKey()) {
    if (!S.logs[k]) S.logs[k] = { workouts: {}, food: { meals: {}, extras: [], water: 0, habits: {} } };
    const L = S.logs[k];
    L.workouts ||= {}; L.food ||= { meals: {}, extras: [], water: 0, habits: {} };
    L.food.meals ||= {}; L.food.extras ||= []; L.food.habits ||= {}; L.food.log ||= [];
    return L;
  }

  /* ---------------- cálculos ---------------- */
  function targets() {
    const p = S.profile; const g = GOALS[p.goal] || GOALS.recomp;
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + 5; // Mifflin-St Jeor (hombre)
    const tdee = bmr * 1.55; // 6 días de actividad
    const kcal = Math.round((tdee + g.delta) / 10) * 10;
    const prot = Math.round(p.weight * g.prot);
    const fat = Math.round(p.weight * 0.9);
    const carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
    const water = Math.min(14, Math.max(8, Math.round((p.weight * 35) / 250)));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, prot, fat, carbs, water };
  }
  const hrMax = () => Math.round(208 - 0.7 * S.profile.age); // Tanaka

  function macrosOf(items) {
    return items.reduce((a, [id, g]) => {
      const f = FOODS[id]; const r = g / 100;
      a.k += f.k * r; a.p += f.p * r; a.c += f.c * r; a.f += f.f * r; return a;
    }, { k: 0, p: 0, c: 0, f: 0 });
  }
  const BASE_KCAL = MEALS.reduce((s, m) => s + m.options.reduce((t, o) => t + macrosOf(o.items).k, 0) / m.options.length, 0);
  function scaledItems(opt) {
    const sc = targets().kcal / BASE_KCAL;
    return opt.items.map(([id, g]) => {
      const f = FOODS[id]; let q = g * sc;
      if (f.unit) q = Math.max(1, Math.round(q / f.unit)) * f.unit;
      else if (id === 'aceite') q = Math.max(5, Math.round(q / 5) * 5);
      else q = Math.max(5, Math.round(q / 5) * 5);
      return [id, q];
    });
  }
  const qtyLabel = (id, q) => { const f = FOODS[id]; if (f.unit) return `${Math.round(q / f.unit)} ${f.uname}`; return `${Math.round(q)} ${f.u || 'g'}`; };

  function dayFood(k) {
    const L = log(k); const t = { k: 0, p: 0, c: 0, f: 0 };
    MEALS.forEach((m) => {
      const st = L.food.meals[m.id];
      if (st && st.done) { const mm = macrosOf(scaledItems(m.options[st.opt ?? 0])); t.k += mm.k; t.p += mm.p; t.c += mm.c; t.f += mm.f; }
    });
    L.food.extras.forEach((e) => { t.k += +e.k || 0; t.p += +e.p || 0; });
    L.food.log.forEach((e) => { t.k += +e.k || 0; t.p += +e.p || 0; t.c += +e.c || 0; t.f += +e.f || 0; });
    return t;
  }

  /* ---------- plan semanal (se puede mover) ---------- */
  const plan = () => S.weekPlan || WEEK;
  function sessionFor(date) { return SESSIONS[S.overrides[keyOf(date)] || plan()[date.getDay()]]; }
  const dateForDay = (dow) => weekRange().find((d) => d.getDay() === dow);
  function moveSession(date, sid, always) {
    const cur = sessionFor(date).id;
    if (cur === sid) return;
    if (always) {
      const p = Object.assign({}, plan()); const dow = date.getDay();
      const other = Object.keys(p).find((k) => +k !== dow && p[k] === sid);
      p[dow] = sid; if (other !== undefined) p[other] = cur;
      S.weekPlan = p;
      weekRange().forEach((d) => delete S.overrides[keyOf(d)]);
    } else {
      const other = weekRange().find((d) => keyOf(d) !== keyOf(date) && sessionFor(d).id === sid);
      S.overrides[keyOf(date)] = sid;
      if (other) S.overrides[keyOf(other)] = cur;
    }
    save();
  }
  function moveSheet(date) {
    const cur = sessionFor(date).id;
    let always = false;
    const opts = ['A', 'B', 'C', 'D', 'R1', 'R2', 'REST'];
    const draw = () => {
      openSheet(`<div class="grab"></div><div class="eyebrow">Mover entreno</div>
        <h2 class="h-lg">¿Qué haces el <mark>${DAY_LONG[date.getDay()].toLowerCase()}</mark>?</h2>
        <p class="sub" style="font-size:13px">Elige la sesión para ese día. La que había se pasa al día que queda libre.</p>
        <div class="goal-chips" style="grid-template-columns:1fr 1fr;margin-top:16px" id="mvScope">
          <button type="button" data-s="0" class="${always ? '' : 'on'}">Solo esta semana</button>
          <button type="button" data-s="1" class="${always ? 'on' : ''}">Todas las semanas</button>
        </div>
        <div class="mv-list">${opts.map((id) => {
          const s = SESSIONS[id]; const from = weekRange().find((d) => sessionFor(d).id === id);
          return `<button class="mv-opt ${id === cur ? 'on' : ''}" data-mv="${id}">${tileFor(s, 'mv-tile')}
            <span><b>${s.type === 'rest' ? 'Descanso' : s.code + ' · ' + s.title}</b><small>${id === cur ? 'Ahora en este día' : from ? 'Ahora el ' + DAY_LONG[from.getDay()].toLowerCase() : ''}</small></span></button>`;
        }).join('')}</div>
        <button class="btn block ghost sm" id="mvReset" style="margin-top:14px">Volver al plan original</button>`);
      $$('#mvScope button').forEach((b) => b.onclick = () => { always = b.dataset.s === '1'; draw(); });
      $$('[data-mv]').forEach((b) => b.onclick = () => {
        const sid = b.dataset.mv; moveSession(date, sid, always); closeSheet(); rerender();
        toast(sid === cur ? 'Sin cambios' : `Movido: ${SESSIONS[sid].type === 'rest' ? 'descanso' : SESSIONS[sid].title} el ${DAY_LONG[date.getDay()].toLowerCase()}`);
      });
      $('#mvReset').onclick = () => { S.weekPlan = null; S.overrides = {}; save(); closeSheet(); rerender(); toast('Plan original restaurado'); };
    };
    draw();
  }

  function workoutStats(sid, W) {
    const s = SESSIONS[sid];
    if (s.type === 'gym') {
      let done = 0, total = 0, vol = 0;
      s.exercises.forEach((ex) => {
        const rows = (W && W.sets && W.sets[ex.id]) || [];
        total += Math.max(ex.sets, rows.length);
        rows.forEach((r) => { if (r.done) { done++; vol += (+r.kg || 0) * (+r.reps || 0); } });
      });
      return { done, total, vol: Math.round(vol) };
    }
    return { done: W && W.done ? 1 : 0, total: 1, km: W ? +W.km || 0 : 0 };
  }

  function isDayActive(L) {
    if (!L || !L.workouts) return false;
    return Object.entries(L.workouts).some(([sid, W]) => W.finished || W.done || workoutStats(sid, W).done > 0);
  }
  function streak() {
    let n = 0; const d = new Date();
    if (!isDayActive(S.logs[keyOf(d)])) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 400; i++) {
      const L = S.logs[keyOf(d)];
      if (isDayActive(L)) n++;
      else if (d.getDay() !== 0) break; // el domingo de descanso no rompe la racha
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function weekRange(d = new Date()) {
    const m = new Date(d); const off = (d.getDay() + 6) % 7; m.setDate(d.getDate() - off);
    return [...Array(7)].map((_, i) => { const x = new Date(m); x.setDate(m.getDate() + i); return x; });
  }
  function weekSummary() {
    let sessions = 0, km = 0;
    weekRange().forEach((d) => {
      const L = S.logs[keyOf(d)]; if (!L) return;
      Object.entries(L.workouts || {}).forEach(([sid, W]) => {
        if (W.finished || W.done) sessions++;
        if (SESSIONS[sid].type === 'run' && W.done) km += +W.km || 0;
      });
    });
    return { sessions, km: Math.round(km * 10) / 10 };
  }

  function lastPerf(sid, exId, beforeKey) {
    const keys = Object.keys(S.logs).filter((k) => k < beforeKey).sort().reverse();
    for (const k of keys) {
      const rows = S.logs[k].workouts?.[sid]?.sets?.[exId];
      if (rows && rows.some((r) => r.done)) {
        const best = rows.filter((r) => r.done).sort((a, b) => (+b.kg || 0) - (+a.kg || 0))[0];
        return { k, kg: best.kg, reps: best.reps, rows };
      }
    }
    return null;
  }

  /* ---------------- UI helpers ---------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2400);
  }
  const ICON = {
    run: '<svg viewBox="0 0 24 24"><circle cx="14.5" cy="4.5" r="2"/><path d="m7 21 3-6 3 2v5"/><path d="M6 12.5 8.5 9l4 .5 2.5 3.5 3 1"/><path d="m10 15 2.5-5.5"/></svg>',
    rest: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  };
  const tileFor = (s, cls = 'tile') => s.type === 'gym' ? `<div class="${cls}">${s.id}</div>`
    : s.type === 'run' ? `<div class="${cls} run">${ICON.run}</div>` : `<div class="${cls} rest">${ICON.rest}</div>`;
  const dayGlyph = (s) => s.type === 'gym' ? s.id : s.type === 'run' ? ICON.run : ICON.rest;

  function ring(val, max, size = 116, label = '', sub = '') {
    const r = 48, c = 2 * Math.PI * r, pct = Math.min(1, max ? val / max : 0);
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 116 116">
      <circle class="bgc" cx="58" cy="58" r="${r}"/>
      <circle class="fgc" cx="58" cy="58" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/></svg>
      <div class="center"><div><strong>${label}</strong><small>${sub}</small></div></div></div>`;
  }
  function macroBar(cls, name, v, t, unit = 'g') {
    return `<div class="macro ${cls}"><div class="top"><span>${name}</span><span>${Math.round(v)} / ${t} ${unit}</span></div>
      <div class="progress"><i style="width:${Math.min(100, (v / t) * 100)}%"></i></div></div>`;
  }

  /* ============================================================
     ONBOARDING / PERFIL
     ============================================================ */
  function renderOnboarding() {
    const p = S.profile || {};
    const ob = $('#onboarding');
    ob.innerHTML = `
      <div class="ob-brand"><div class="logo"><i>F</i>FORJA</div><span class="eyebrow muted">Entreno · Nutrición</span></div>
      <div class="ob-hero">
        <div class="eyebrow">Paso 1 · Tu perfil</div>
        <h1 class="h-xl">Tu plan.<br>Tu <mark>progreso</mark>.</h1>
        <p class="sub">4 días de fuerza con las máquinas de tu Fitness Park, 2 de running al aire libre y una dieta ajustada a ti.</p>
      </div>
      <form class="ob-form" id="obForm" autocomplete="off">
        <label class="field"><span>Nombre</span><input class="input" name="name" required placeholder="¿Cómo te llamas?" value="${esc(p.name || '')}"></label>
        <div class="grid2">
          <label class="field"><span>Peso</span><div class="input-wrap"><input class="input" name="weight" type="number" inputmode="decimal" step="0.1" min="35" max="250" required placeholder="75" value="${p.weight || ''}"><em>kg</em></div></label>
          <label class="field"><span>Edad</span><div class="input-wrap"><input class="input" name="age" type="number" inputmode="numeric" min="14" max="90" required placeholder="26" value="${p.age || ''}"><em>años</em></div></label>
        </div>
        <label class="field"><span>Altura</span><div class="input-wrap"><input class="input" name="height" type="number" inputmode="numeric" min="130" max="230" required placeholder="178" value="${p.height || ''}"><em>cm</em></div></label>
        <div class="field"><span>Objetivo</span><div class="goal-chips" id="goalChips">
          ${Object.entries(GOALS).map(([k, g]) => `<button type="button" data-g="${k}" class="${(p.goal || 'volumen') === k ? 'on' : ''}">${g.name}</button>`).join('')}
        </div></div>
        <button class="btn block" style="margin-top:10px">${S.profile ? 'Guardar cambios' : 'Empezar mi plan →'}</button>
        ${S.profile ? '<button type="button" class="btn block ghost" id="obCancel">Cancelar</button>' : ''}
      </form>
      <p class="ob-note">Tus datos se guardan solo en este dispositivo.</p>`;
    let goal = p.goal || 'volumen';
    $$('#goalChips button').forEach((b) => b.onclick = () => { goal = b.dataset.g; $$('#goalChips button').forEach((x) => x.classList.toggle('on', x === b)); });
    $('#obCancel') && ($('#obCancel').onclick = showApp);
    $('#obForm').onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const np = { name: fd.get('name').trim(), weight: +fd.get('weight'), age: +fd.get('age'), height: +fd.get('height'), goal };
      const first = !S.profile;
      if (!S.profile || S.profile.weight !== np.weight) S.weights.push({ d: todayKey(), w: np.weight });
      S.profile = Object.assign({}, S.profile, np, first ? { since: todayKey() } : {});
      save(); showApp(); toast(first ? `¡Vamos, ${np.name}! Tu plan está listo 💪` : 'Perfil actualizado');
    };
  }

  function profileSheet() {
    const p = S.profile; const t = targets();
    openSheet(`<div class="grab"></div>
      <div class="eyebrow">Perfil</div>
      <h2 class="h-lg">${esc(p.name)}</h2>
      <div class="grid3" style="margin-top:18px">
        <div class="card stat"><div class="lbl">Peso</div><div class="num">${p.weight}<small>kg</small></div></div>
        <div class="card stat"><div class="lbl">Edad</div><div class="num">${p.age}<small>años</small></div></div>
        <div class="card stat"><div class="lbl">Altura</div><div class="num">${p.height}<small>cm</small></div></div>
      </div>
      <div class="card tight" style="margin-top:12px">
        <div class="hd-line"><span>Objetivo</span><span>${GOALS[p.goal].name}</span></div>
        <div class="hd-line"><span>Metabolismo basal</span><span>${t.bmr} kcal</span></div>
        <div class="hd-line"><span>Gasto diario estimado</span><span>${t.tdee} kcal</span></div>
        <div class="hd-line"><span>FC máxima estimada</span><span>${hrMax()} ppm</span></div>
        <div class="hd-line" style="border:0"><span>IMC</span><span>${(p.weight / ((p.height / 100) ** 2)).toFixed(1)}</span></div>
      </div>
      <div style="display:grid;gap:10px;margin-top:16px">
        <button class="btn block" id="pfEdit">Editar perfil</button>
        <button class="btn block ghost" id="pfAI">✦ IA de nutrición ${S.ai && S.ai.key ? '· activa' : '· desactivada'}</button>
        <div class="grid2"><button class="btn ghost sm" id="pfBackup">Copia de seguridad</button><button class="btn ghost sm" id="pfImport">Restaurar copia</button></div>
        <button class="btn ghost sm" id="pfReset" style="color:var(--coral-2)">Borrar todos los datos</button>
      </div>`);
    $('#pfEdit').onclick = () => { closeSheet(); $('#main').hidden = true; $('#tabbar').hidden = true; $('#onboarding').hidden = false; renderOnboarding(); window.scrollTo(0, 0); };
    $('#pfAI').onclick = () => { closeSheet(); aiSheet(); };
    $('#pfBackup').onclick = () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      download(URL.createObjectURL(blob), `forja-copia-${todayKey()}.json`); toast('Copia descargada');
    };
    $('#pfImport').onclick = () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json';
      inp.onchange = async () => {
        try { const d = JSON.parse(await inp.files[0].text()); if (!d.profile) throw 0; S = Object.assign(base(), d); save(); closeSheet(); showApp(); toast('Copia restaurada'); }
        catch (e) { toast('Ese archivo no es una copia válida'); }
      };
      inp.click();
    };
    $('#pfReset').onclick = () => {
      if (confirm('¿Seguro? Se borrará tu perfil y todo el historial de este dispositivo.')) {
        localStorage.removeItem(KEY); S = base(); closeSheet(); boot();
      }
    };
  }
  function openSheet(html) {
    $('#sheetBody').innerHTML = html; $('#sheet').hidden = false;
    $('#sheet').onclick = (e) => { if (e.target.id === 'sheet') closeSheet(); };
  }
  function closeSheet() { $('#sheet').hidden = true; }

  /* ============================================================
     ROUTER
     ============================================================ */
  let entrenoDay = null; // día seleccionado en Entreno (0-6)
  function route() {
    const tab = (location.hash || '#hoy').slice(1).split('/')[0];
    const views = { hoy: viewHoy, entreno: viewEntreno, nutricion: viewNutricion, historial: viewHistorial };
    const fn = views[tab] || viewHoy;
    $$('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.tab === (views[tab] ? tab : 'hoy')));
    $('#view').innerHTML = fn();
    bind[tab in views ? tab : 'hoy']?.();
  }
  const bind = {};
  function rerender(keepScroll = true) { const y = window.scrollY; route(); if (keepScroll) window.scrollTo(0, y); }

  function header() {
    const d = new Date(); const h = d.getHours();
    const saludo = h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
    $('#topDate').textContent = fmtDate(d);
    $('#topHello').textContent = `${saludo}, ${S.profile.name.split(' ')[0]}`;
    $('#avatarBtn').textContent = S.profile.name.trim()[0].toUpperCase();
  }

  /* ============================================================
     HOY
     ============================================================ */
  function weekStrip(selIdx, clickable) {
    const today = new Date();
    return `<div class="week">${weekRange().map((d) => {
      const s = sessionFor(d); const k = keyOf(d); const L = S.logs[k];
      const done = L && L.workouts && Object.values(L.workouts).some((W) => W.finished || W.done);
      const isT = k === keyOf(today); const sel = selIdx !== undefined && selIdx === d.getDay();
      return `<button class="day ${s.type} ${isT ? 'today' : ''} ${sel ? 'sel' : ''} ${done ? 'done' : ''} ${S.overrides[k] ? 'moved' : ''}" ${clickable ? `data-day="${d.getDay()}"` : ''}>
        <b>${DAY_SHORT[d.getDay()]}</b><span>${dayGlyph(s)}</span></button>`;
    }).join('')}</div>`;
  }

  function viewHoy() {
    const d = new Date(); const s = sessionFor(d); const L = log(); const t = targets(); const fd = dayFood(todayKey());
    const W = L.workouts[s.id]; const st = s.type !== 'rest' ? workoutStats(s.id, W) : null;
    const ws = weekSummary(); const str = streak();
    let hero;
    if (s.type === 'gym') {
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      hero = `<div class="eyebrow">${s.code} · ${s.duration} min</div>
        <h2 class="h-xl">Hoy toca <mark>${s.title}</mark></h2>
        <p class="sub">${s.subtitle} · ${s.exercises.length} ejercicios</p>
        <div class="chips">${s.focus.map((f) => `<span class="chip">${f}</span>`).join('')}</div>
        <div style="margin-top:20px;position:relative;z-index:1">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:7px"><span>${W && W.finished ? '¡Completado!' : 'Progreso'}</span><span style="color:var(--muted)">${st.done}/${st.total} series</span></div>
          <div class="progress"><i style="width:${pct}%"></i></div>
          <a href="#entreno" class="btn block" style="margin-top:16px">${st.done ? (W.finished ? 'Ver entreno' : 'Continuar entreno →') : 'Empezar entreno →'}</a>
        </div>`;
    } else if (s.type === 'run') {
      const opt = s.options[S.runPrefs[s.id] ?? 0];
      hero = `<div class="eyebrow">${s.code} · al aire libre</div>
        <h2 class="h-xl">Hoy toca <mark>correr</mark></h2>
        <p class="sub">${s.title} · ${opt.name} · ${opt.km}</p>
        <div class="chips">${s.focus.map((f) => `<span class="chip">${f}</span>`).join('')}</div>
        ${timeline(opt)}
        <a href="#entreno" class="btn block cream" style="margin-top:16px;position:relative;z-index:1">${W && W.done ? 'Ver carrera ✓' : 'Ver sesión y registrar →'}</a>`;
    } else {
      hero = `<div class="eyebrow">${DAY_LONG[d.getDay()]} · descanso activo</div>
        <h2 class="h-xl">Hoy toca <mark>recargar</mark></h2>
        <p class="sub">El músculo crece cuando descansas. Paseo de 30-45′, movilidad y a dormir pronto.</p>
        <div class="chips">${s.focus.map((f) => `<span class="chip">${f}</span>`).join('')}</div>`;
    }
    hero += `<button class="hero-move" data-move-today>${s.type === 'rest' ? '⇄ ¿Quieres entrenar hoy? Mueve un entreno' : '⇄ ¿Hoy no puedes? Mueve el entreno'}</button>`;
    return `
      <div class="card hero"><span class="spark" style="right:118px;top:30px">✦</span><span class="spark" style="right:10px;top:118px;font-size:11px">✦</span>${tileFor(s)}${hero}</div>

      <div class="section-title"><h2>Tu semana</h2><a href="#entreno">Ver plan</a></div>
      ${weekStrip(d.getDay())}

      <div class="grid3" style="margin-top:12px">
        <div class="card stat"><div class="lbl">Racha</div><div class="num">${str}<small>días</small></div></div>
        <div class="card stat"><div class="lbl">Semana</div><div class="num">${ws.sessions}<small>/6</small></div></div>
        <div class="card stat"><div class="lbl">Km sem.</div><div class="num">${ws.km}<small>km</small></div></div>
      </div>

      <div class="section-title"><h2>Nutrición de hoy</h2><a href="#nutricion">Ver menú</a></div>
      <div class="card"><div class="ring-row">
        ${ring(fd.k, t.kcal, 116, Math.round(fd.k), `de ${t.kcal} kcal`)}
        <div class="macros">${macroBar('p', 'Proteína', fd.p, t.prot)}${macroBar('c', 'Carbohidratos', fd.c, t.carbs)}${macroBar('f', 'Grasas', fd.f, t.fat)}</div>
      </div>
      ${nextMeal()}
      </div>

      <div class="card" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><h3 class="h-md">Agua</h3><span class="eyebrow muted">${(L.food.water * 0.25).toFixed(2).replace(/\.?0+$/, '')} / ${(t.water * 0.25).toFixed(1).replace('.0', '')} L</span></div>
        <div class="water" id="water">${[...Array(t.water)].map((_, i) => `<button class="glass ${i < L.food.water ? 'full' : ''}" data-i="${i}" aria-label="Vaso ${i + 1}"></button>`).join('')}</div>
      </div>

      <div class="section-title"><h2>Hábitos</h2><span class="eyebrow muted">${Object.values(L.food.habits).filter(Boolean).length}/${HABITS.length}</span></div>
      <div class="habits">${HABITS.map((h) => `<button class="habit ${L.food.habits[h.id] ? 'on' : ''}" data-h="${h.id}"><i>${L.food.habits[h.id] ? '✓' : h.icon}</i>${h.name}</button>`).join('')}</div>`;
  }
  function nextMeal() {
    const L = log(); const m = MEALS.find((x) => !(L.food.meals[x.id] && L.food.meals[x.id].done));
    if (!m) return `<p class="sub" style="margin-top:16px">✓ Todas las comidas del día registradas. ¡Bien hecho!</p>`;
    const opt = m.options[S.mealPrefs[m.id] ?? 0];
    return `<div style="display:flex;align-items:center;gap:12px;margin-top:16px;padding-top:16px;border-top:1px solid var(--line)">
      <div class="meal-ic">${m.icon}</div><div style="flex:1;min-width:0"><div class="eyebrow muted" style="font-size:10px">Siguiente · ${m.time}</div><b style="font-size:14.5px">${m.name}: ${opt.name}</b></div>
      <button class="btn sm" data-quickeat="${m.id}">Hecho</button></div>`;
  }
  bind.hoy = () => {
    $$('#water .glass').forEach((g) => g.onclick = () => { const L = log(); const i = +g.dataset.i; L.food.water = L.food.water === i + 1 ? i : i + 1; save(); rerender(); });
    $$('.habit').forEach((b) => b.onclick = () => { const L = log(); L.food.habits[b.dataset.h] = !L.food.habits[b.dataset.h]; save(); rerender(); });
    $$('[data-move-today]').forEach((b) => b.onclick = () => moveSheet(new Date()));
    $$('[data-quickeat]').forEach((b) => b.onclick = () => { const id = b.dataset.quickeat; log().food.meals[id] = { opt: S.mealPrefs[id] ?? 0, done: true }; save(); rerender(); toast('Comida registrada'); });
  };

  /* ============================================================
     ENTRENAMIENTO
     ============================================================ */
  function timeline(opt) {
    const tot = opt.blocks.reduce((s, b) => s + b.m, 0);
    return `<div class="timeline" style="position:relative;z-index:1">${opt.blocks.map((b) => `<div style="flex:${b.m};background:${ZONE_COLORS[b.z]}">${b.m}′</div>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-weight:700;margin-top:6px;position:relative;z-index:1"><span>0′</span><span>${tot}′</span></div>`;
  }

  function viewEntreno() {
    const today = new Date();
    if (entrenoDay === null) entrenoDay = today.getDay();
    const s = sessionFor(dateForDay(entrenoDay));
    const isToday = entrenoDay === today.getDay();
    const intro = `<div class="eyebrow" style="margin-top:4px">Plan semanal</div>
      <h2 class="h-lg" style="margin-bottom:14px">4 fuerza <span style="color:var(--muted)">+</span> 2 running</h2>
      ${weekStrip(entrenoDay, true)}
      <div class="legend"><span><i style="background:var(--coral)"></i>Fuerza</span><span><i style="background:var(--cream)"></i>Running</span><span><i style="background:#3A3D44"></i>Descanso</span><span><i class="mv-dot"></i>Movido</span></div>
      <button class="move-btn" data-move>⇄ Mover el entreno del ${DAY_LONG[entrenoDay].toLowerCase()}</button>`;
    const note = !isToday && s.type !== 'rest' ? `<p class="sub" style="font-size:12.5px;margin:10px 2px 0">Estás viendo el ${DAY_LONG[entrenoDay].toLowerCase()}. Si lo haces hoy, se guarda con la fecha de hoy.</p>` : '';
    if (s.type === 'gym') return intro + note + gymView(s);
    if (s.type === 'run') return intro + note + runView(s);
    return intro + `<div class="card hero" style="margin-top:18px;min-height:0">${tileFor(s)}
      <div class="eyebrow">${DAY_LONG[entrenoDay]}</div><h2 class="h-xl">Día de <mark>descanso</mark></h2>
      <p class="sub">Recuperar también es entrenar.</p></div>
      <div class="card" style="margin-top:12px">
        ${['Paseo suave de 30-45 minutos', 'Movilidad: cadera, tobillo y columna torácica (10′)', 'Dormir 8 h y beber 2,5-3 L de agua', 'Prepara las comidas de la semana (batch cooking)', 'Revisa en Historial cuánto has progresado'].map((x, i) => `<div class="warmup" style="margin-top:${i ? 14 : 0}px"><div class="ic">${i + 1}</div><div style="padding-top:6px"><b>${x}</b></div></div>`).join('')}
      </div>`;
  }

  function gymView(s) {
    const L = log(); const W = L.workouts[s.id] || {};
    const st = workoutStats(s.id, W);
    const totalSets = s.exercises.reduce((a, e) => a + e.sets, 0);
    return `
      <div class="card session-head" style="margin-top:18px">${tileFor(s)}
        <div class="eyebrow">${s.code} · ${DAY_LONG[entrenoDay]}</div>
        <h2 class="h-xl" style="font-size:40px;max-width:70%">${s.title}</h2>
        <p class="sub">${s.subtitle}</p>
        <div class="meta-row">
          <div><strong>${s.duration}′</strong>duración</div>
          <div><strong>${s.exercises.length}</strong>ejercicios</div>
          <div><strong>${totalSets}</strong>series</div>
          <div><strong>${st.vol.toLocaleString('es-ES')}</strong>kg volumen</div>
        </div>
        <div class="progress" style="margin-top:16px"><i style="width:${st.total ? (st.done / st.total) * 100 : 0}%"></i></div>
      </div>
      <div class="card tight" style="margin-top:12px"><div class="warmup"><div class="ic">↻</div><div><b>Calentamiento.</b> ${s.warmup}</div></div></div>
      <div class="card tight" style="margin-top:12px"><div class="warmup"><div class="ic">↑</div><div><b>Cómo progresar.</b> Cuando hagas todas las series en el máximo de repeticiones, sube 2,5-5 kg la siguiente sesión. <b>RIR</b> = repeticiones que te dejas en recámara.</div></div></div>
      <div class="section-title"><h2>Ejercicios</h2><span class="eyebrow muted">${st.done}/${st.total} series</span></div>
      ${s.exercises.map((ex, i) => exCard(s, ex, i, W)).join('')}
      <button class="btn block" id="finishBtn" style="margin-top:18px">${W.finished ? '✓ Entreno completado · ver resumen' : 'Terminar entreno'}</button>`;
  }

  function exCard(s, ex, i, W) {
    const optIdx = S.machinePrefs[ex.id] ?? 0;
    const rows = (W.sets && W.sets[ex.id]) || [];
    const n = Math.max(ex.sets, rows.length);
    const prev = lastPerf(s.id, ex.id, todayKey());
    const doneCount = rows.filter((r) => r.done).length;
    const complete = doneCount >= ex.sets;
    return `<div class="card ex ${complete ? 'complete' : ''}" data-ex="${ex.id}">
      <div class="ex-head"><div class="ex-num">${complete ? '✓' : pad(i + 1)}</div>
        <div class="ex-title"><div class="muscle">${ex.muscle}</div><h3>${ex.name}</h3>
          <div class="ex-pres"><span class="pill">${ex.sets} × ${ex.reps}</span><span class="pill"><em>Desc.</em> ${ex.rest >= 60 ? (ex.rest / 60).toString().replace('.5', ':30') + '′' : ex.rest + '″'}</span><span class="pill"><em>RIR</em> ${ex.rir}</span></div>
        </div></div>
      <div class="ex-ill"><button class="ill-photo" data-photo aria-label="Ver la máquina en grande"><img src="${machineImg(ex.options[optIdx])}" alt="${ex.options[optIdx].name}" loading="lazy" onerror="this.parentNode.remove()"></button>
        <div class="ill-anim">${window.exerciseSVG ? exerciseSVG(ex.id) : ''}<span class="ill-tag"><i></i>${ex.muscle}</span></div></div>
      <div class="machines">${ex.options.map((o, j) => `<button class="mach ${j === optIdx ? 'on' : ''}" data-mach="${j}"><span class="opt">OPCIÓN ${j + 1}</span><small>${BRANDS[o.brand].short}</small><strong>${o.name}</strong></button>`).join('')}</div>
      <div class="tip">${ex.tip}</div>
      ${prev ? `<div class="prev">Última vez: <b>${prev.kg || '–'} kg × ${prev.reps || '–'}</b> · ${parseKey(prev.k).getDate()} ${MONTHS[parseKey(prev.k).getMonth()]}</div>` : ''}
      <div class="sets">
        <div class="set-row headrow"><span>Serie</span><span>Kg</span><span>Reps</span><span>✓</span></div>
        ${[...Array(n)].map((_, j) => {
          const r = rows[j] || {}; const pr = prev && prev.rows[j];
          return `<div class="set-row ${r.done ? 'done' : ''}" data-set="${j}">
            <div class="set-n">${j + 1}</div>
            <input type="number" inputmode="decimal" step="0.5" min="0" data-f="kg" value="${r.kg ?? ''}" placeholder="${(rows[j - 1] && rows[j - 1].kg) || (pr && pr.kg) || 'kg'}">
            <input type="number" inputmode="numeric" min="0" data-f="reps" value="${r.reps ?? ''}" placeholder="${pr && pr.reps ? pr.reps : ex.reps.split('-').pop()}">
            <button class="check" aria-label="Serie hecha">${ICON.check}</button></div>`;
        }).join('')}
        <button class="add-set" data-addset>+ Añadir serie</button>
      </div></div>`;
  }

  const machineImg = (o) => `${o.brand.toLowerCase()}-${o.name.split(' (')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.jpg?v=5`;
  function photoSheet(ex) {
    const o = ex.options[S.machinePrefs[ex.id] ?? 0];
    openSheet(`<div class="grab"></div><div class="eyebrow">${BRANDS[o.brand].name}</div>
      <h2 class="h-lg">${o.name}</h2><p class="sub">${ex.name} · ${ex.muscle}</p>
      <div class="photo-big"><img src="${machineImg(o)}" alt="${o.name}"></div>
      <button class="btn block ghost sm" id="phClose" style="margin-top:14px">Cerrar</button>`);
    $('#phClose').onclick = closeSheet;
  }

  function runView(s) {
    const L = log(); const W = L.workouts[s.id] || {};
    const oi = W.opt ?? S.runPrefs[s.id] ?? 0; const opt = s.options[oi];
    const hm = hrMax();
    const zones = [[1, .5, .6, 'Muy suave'], [2, .6, .7, 'Suave'], [3, .7, .8, 'Medio'], [4, .8, .9, 'Umbral'], [5, .9, 1, 'Máximo']];
    const pace = W.km > 0 && W.min > 0 ? W.min / W.km : 0;
    const paceTxt = pace ? `${Math.floor(pace)}:${pad(Math.round((pace % 1) * 60) % 60)}` : '–:––';
    return `
      <div class="card session-head" style="margin-top:18px">${tileFor(s)}
        <div class="eyebrow">${s.code} · ${DAY_LONG[entrenoDay]}</div>
        <h2 class="h-xl" style="font-size:40px;max-width:68%">${s.title}</h2>
        <p class="sub">${s.subtitle}</p>
        <div class="meta-row"><div><strong>${opt.blocks.reduce((a, b) => a + b.m, 0)}′</strong>duración</div><div><strong>${opt.km}</strong>distancia</div><div><strong>Exterior</strong>lugar</div></div>
      </div>
      <div class="section-title"><h2>Elige tu sesión</h2><span class="eyebrow muted">3 opciones</span></div>
      <div class="run-opts">${s.options.map((o, j) => `<button class="run-opt ${j === oi ? 'on' : ''}" data-ropt="${j}"><div class="radio"></div><div><div class="k">OPCIÓN ${j + 1} · ${o.km}</div><h4>${o.name}</h4><p>${o.desc}</p></div></button>`).join('')}</div>
      <div class="card" style="margin-top:12px"><h3 class="h-md">Estructura</h3>${timeline(opt)}
        <div class="tl-legend">${opt.blocks.map((b) => `<div><i style="background:${ZONE_COLORS[b.z]}"></i><span>${b.l}</span><em>Z${b.z} · ${b.m}′</em></div>`).join('')}</div></div>
      <div class="card" style="margin-top:12px"><h3 class="h-md">Tus zonas de pulso</h3><p class="sub" style="font-size:12.5px;margin-top:4px">FC máx. estimada para ${S.profile.age} años: <b style="color:var(--cream)">${hm} ppm</b></p>
        <div class="zones">${zones.map(([z, a, b, n]) => `<div class="zone" style="background:${ZONE_COLORS[z] === '#3A3D44' ? '#8C909A' : ZONE_COLORS[z] === '#6E7380' ? '#B4B8C0' : ZONE_COLORS[z]}"><b>Z${z}</b><small>${Math.round(hm * a)}-${Math.round(hm * b)}</small></div>`).join('')}</div>
        <p class="sub" style="font-size:12px">Sin pulsómetro: Z2 = puedes hablar en frases completas · Z4 = solo frases cortas · Z5 = no puedes hablar.</p></div>
      <div class="section-title"><h2>Registrar carrera</h2>${W.done ? '<span class="chip coral">✓ Guardada</span>' : ''}</div>
      <div class="card">
        <div class="grid2">
          <label class="field"><span>Distancia</span><div class="input-wrap"><input class="input" id="rKm" type="number" inputmode="decimal" step="0.01" min="0" value="${W.km ?? ''}" placeholder="7.0"><em>km</em></div></label>
          <label class="field"><span>Tiempo</span><div class="input-wrap"><input class="input" id="rMin" type="number" inputmode="decimal" step="0.1" min="0" value="${W.min ?? ''}" placeholder="40"><em>min</em></div></label>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px">
          <div><div class="eyebrow muted">Ritmo medio</div><div class="pace"><strong id="rPace">${paceTxt}</strong><span style="color:var(--muted);font-weight:700">/km</span></div></div>
          <div style="text-align:right"><div class="eyebrow muted">Esfuerzo (RPE)</div><div class="pace" style="justify-content:flex-end"><strong id="rRpeV">${W.rpe ?? 6}</strong><span style="color:var(--muted);font-weight:700">/10</span></div></div>
        </div>
        <input type="range" id="rRpe" min="1" max="10" value="${W.rpe ?? 6}" style="margin-top:10px">
        <button class="btn block cream" id="rSave" style="margin-top:16px">${W.done ? 'Actualizar carrera' : 'Guardar carrera ✓'}</button>
      </div>`;
  }

  bind.entreno = () => {
    $$('[data-day]').forEach((b) => b.onclick = () => { entrenoDay = +b.dataset.day; rerender(false); window.scrollTo(0, 0); });
    $$('[data-move]').forEach((b) => b.onclick = () => moveSheet(dateForDay(entrenoDay)));
    const s = sessionFor(dateForDay(entrenoDay));
    if (s.type === 'gym') bindGym(s);
    if (s.type === 'run') bindRun(s);
  };

  function bindGym(s) {
    const getW = () => { const L = log(); L.workouts[s.id] ||= { sets: {}, startedAt: Date.now() }; L.workouts[s.id].sets ||= {}; return L.workouts[s.id]; };
    $$('.ex').forEach((card) => {
      const exId = card.dataset.ex; const ex = s.exercises.find((e) => e.id === exId);
      $$('[data-mach]', card).forEach((b) => b.onclick = () => {
        S.machinePrefs[exId] = +b.dataset.mach; save();
        const img = $('[data-photo] img', card); if (img) { const o = ex.options[+b.dataset.mach]; img.src = machineImg(o); img.alt = o.name; }
        $$('[data-mach]', card).forEach((x) => x.classList.toggle('on', x === b));
        toast(`Cambiado a ${ex.options[+b.dataset.mach].name}`);
      });
      $('[data-photo]', card) && ($('[data-photo]', card).onclick = () => photoSheet(ex));
      $$('.set-row[data-set]', card).forEach((row) => {
        const j = +row.dataset.set;
        const rowObj = () => { const W = getW(); W.sets[exId] ||= []; while (W.sets[exId].length <= j) W.sets[exId].push({}); return W.sets[exId][j]; };
        $$('input', row).forEach((inp) => inp.oninput = () => { rowObj()[inp.dataset.f] = inp.value === '' ? '' : +inp.value; save(); });
        $('.check', row).onclick = () => {
          const r = rowObj();
          // si está vacío, usa el valor sugerido (placeholder)
          $$('input', row).forEach((inp) => { if (inp.value === '' && !isNaN(+inp.placeholder)) { inp.value = inp.placeholder; r[inp.dataset.f] = +inp.placeholder; } });
          r.done = !r.done; save();
          if (r.done) {
            startRest(ex.rest);
            // copia el peso a la siguiente serie vacía
            const nxt = row.nextElementSibling;
            if (nxt && nxt.dataset.set) { const ki = $('input[data-f=kg]', nxt); if (ki.value === '' && r.kg) ki.placeholder = r.kg; }
          }
          rerender();
        };
      });
      $('[data-addset]', card).onclick = () => { const W = getW(); W.sets[exId] ||= []; const n = Math.max(ex.sets, W.sets[exId].length); while (W.sets[exId].length <= n) W.sets[exId].push({}); save(); rerender(); };
    });
    $('#finishBtn').onclick = () => {
      const W = getW(); const st = workoutStats(s.id, W);
      if (!W.finished && st.done === 0) { toast('Marca al menos una serie antes de terminar'); return; }
      if (!W.finished) { W.finished = true; W.finishedAt = Date.now(); save(); stopRest(); }
      summarySheet(todayKey(), s.id);
      rerender();
    };
  }

  function bindRun(s) {
    $$('[data-ropt]').forEach((b) => b.onclick = () => {
      S.runPrefs[s.id] = +b.dataset.ropt; const W = log().workouts[s.id]; if (W) W.opt = +b.dataset.ropt; save(); rerender();
    });
    const upd = () => {
      const km = +$('#rKm').value, mn = +$('#rMin').value;
      const p = km > 0 && mn > 0 ? mn / km : 0;
      $('#rPace').textContent = p ? `${Math.floor(p)}:${pad(Math.round((p % 1) * 60) % 60)}` : '–:––';
    };
    $('#rKm').oninput = upd; $('#rMin').oninput = upd;
    $('#rRpe').oninput = (e) => ($('#rRpeV').textContent = e.target.value);
    $('#rSave').onclick = () => {
      const km = +$('#rKm').value, mn = +$('#rMin').value;
      if (!(km > 0 && mn > 0)) { toast('Introduce distancia y tiempo'); return; }
      const L = log(); L.workouts[s.id] = Object.assign(L.workouts[s.id] || {}, { km, min: mn, rpe: +$('#rRpe').value, opt: S.runPrefs[s.id] ?? 0, done: true, finishedAt: Date.now() });
      save(); summarySheet(todayKey(), s.id); rerender();
    };
  }

  function summarySheet(k, sid) {
    const s = SESSIONS[sid]; const W = log(k).workouts[sid]; const st = workoutStats(sid, W);
    const body = s.type === 'gym'
      ? `<div class="grid3" style="margin-top:18px">
          <div class="card stat"><div class="lbl">Series</div><div class="num">${st.done}</div></div>
          <div class="card stat"><div class="lbl">Volumen</div><div class="num">${(st.vol / 1000).toFixed(1)}<small>t</small></div></div>
          <div class="card stat"><div class="lbl">Tiempo</div><div class="num">${W.startedAt && W.finishedAt ? Math.max(1, Math.round((W.finishedAt - W.startedAt) / 60000)) : '–'}<small>min</small></div></div></div>`
      : `<div class="grid3" style="margin-top:18px">
          <div class="card stat"><div class="lbl">Distancia</div><div class="num">${W.km}<small>km</small></div></div>
          <div class="card stat"><div class="lbl">Tiempo</div><div class="num">${W.min}<small>min</small></div></div>
          <div class="card stat"><div class="lbl">Ritmo</div><div class="num">${paceStr(W.min / W.km)}</div></div></div>`;
    openSheet(`<div class="grab"></div><div class="eyebrow">¡Sesión completada!</div>
      <h2 class="h-lg">Buen trabajo, <mark>${esc(S.profile.name.split(' ')[0])}</mark> 🔥</h2>
      <p class="sub">${s.code} · ${s.title}</p>${body}
      <p class="sub" style="font-size:13px;margin-top:16px">Descarga el resumen del día para compartirlo o guardarlo:</p>
      <div class="hd-actions"><button class="btn" data-exp="png">Descargar PNG</button><button class="btn ghost" data-exp="pdf">Descargar PDF</button></div>
      <button class="btn block ghost sm" style="margin-top:10px" id="sumClose">Cerrar</button>`);
    $('#sumClose').onclick = closeSheet;
    $$('[data-exp]', $('#sheet')).forEach((b) => b.onclick = () => exportDay(k, b.dataset.exp, b));
  }
  const paceStr = (p) => (p && isFinite(p) ? `${Math.floor(p)}:${pad(Math.round((p % 1) * 60) % 60)}` : '–');

  /* ---------- temporizador de descanso ---------- */
  let restEnd = 0, restTotal = 0, restInt = null;
  function startRest(sec) {
    restTotal = sec; restEnd = Date.now() + sec * 1000;
    $('#restTimer').hidden = false; $('#restTimer').classList.remove('end'); document.body.classList.add('timing');
    clearInterval(restInt); tickRest(); restInt = setInterval(tickRest, 250);
  }
  function tickRest() {
    const left = Math.max(0, Math.round((restEnd - Date.now()) / 1000));
    $('#rtTime').textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`;
    $('#rtArc').style.strokeDashoffset = 106.8 * (1 - left / Math.max(1, restTotal));
    if (left === 0) {
      clearInterval(restInt); $('#restTimer').classList.add('end'); $('#rtTime').textContent = '¡A por la serie!';
      try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
      beep(); setTimeout(stopRest, 4000);
    }
  }
  function stopRest() { clearInterval(restInt); $('#restTimer').hidden = true; document.body.classList.remove('timing'); }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.2, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .5); o.start(); o.stop(ctx.currentTime + .5);
    } catch (e) {}
  }

  /* ============================================================
     NUTRICIÓN
     ============================================================ */
  function viewNutricion() {
    const t = targets(); const L = log(); const fd = dayFood(todayKey()); const g = GOALS[S.profile.goal];
    return `
      <div class="eyebrow" style="margin-top:4px">Objetivo · ${g.name}</div>
      <h2 class="h-lg">Come para <mark>rendir</mark></h2>
      <p class="sub">Menú de 5 comidas con 3 opciones cada una. Las cantidades ya están ajustadas a tus ${t.kcal} kcal.</p>

      <div class="card" style="margin-top:18px"><div class="ring-row">
        ${ring(fd.k, t.kcal, 124, Math.round(t.kcal - fd.k) > 0 ? Math.round(t.kcal - fd.k) : '✓', Math.round(t.kcal - fd.k) > 0 ? 'kcal restantes' : 'objetivo')}
        <div class="macros">${macroBar('p', 'Proteína', fd.p, t.prot)}${macroBar('c', 'Carbohidratos', fd.c, t.carbs)}${macroBar('f', 'Grasas', fd.f, t.fat)}</div></div>
        <div class="grid3" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
          <div><div class="lbl eyebrow muted" style="font-size:9.5px">Calorías</div><b style="font-size:18px">${t.kcal}</b></div>
          <div><div class="lbl eyebrow muted" style="font-size:9.5px">Proteína</div><b style="font-size:18px">${t.prot} g</b></div>
          <div><div class="lbl eyebrow muted" style="font-size:9.5px">Agua</div><b style="font-size:18px">${(t.water * .25).toFixed(1).replace('.0', '')} L</b></div>
        </div>
      </div>

      ${aiSection(L)}

      <div class="section-title"><h2>Menú de hoy</h2><span class="eyebrow muted">${MEALS.filter((m) => L.food.meals[m.id]?.done).length}/${MEALS.length}</span></div>
      ${MEALS.map((m) => mealCard(m, L)).join('')}

      <div class="section-title"><h2>Extras</h2><span class="eyebrow muted">Fuera del menú</span></div>
      <div class="card tight">
        <form class="extra-form" id="extraForm"><input name="n" placeholder="Ej. café con leche" required><input name="k" type="number" inputmode="numeric" placeholder="kcal" required><input name="p" type="number" inputmode="numeric" placeholder="prot g"><button class="btn sm" style="height:46px">+</button></form>
        ${L.food.extras.length ? `<ul class="extra-list">${L.food.extras.map((e, i) => `<li><span>${esc(e.n)}</span><em>${e.k} kcal · ${e.p || 0} g prot</em><button class="x" data-rmx="${i}">×</button></li>`).join('')}</ul>` : ''}
      </div>

      <div class="card" style="margin-top:12px"><h3 class="h-md">Consejos clave</h3>
        ${['Reparte la proteína en las 5 comidas (25-40 g cada una).', 'Los días de fuerza, coloca los hidratos antes y después de entrenar.', 'Los días de running, desayuna 2-3 h antes o sal con algo ligero (plátano).', 'Aceite: mídelo con cuchara (1 cda ≈ 10 ml). Es lo que más se descontrola.', 'Si en 3 semanas el peso no se mueve como quieres, ajusta ±150 kcal.'].map((x, i) => `<div class="warmup" style="margin-top:${i ? 12 : 14}px"><div class="ic" style="width:26px;height:26px;font-size:12px">${i + 1}</div><div style="padding-top:2px">${x}</div></div>`).join('')}
      </div>`;
  }
  /* ---------- registrar lo que comes (IA o estimación local) ---------- */
  const AI = { text: '', img: null, res: null, busy: false, meal: null, err: '' };
  const SLOTS = [['desayuno', 'Desayuno'], ['media', 'Media mañana'], ['comida', 'Comida'], ['merienda', 'Pre/post entreno'], ['cena', 'Cena'], ['snack', 'Picoteo']];
  const slotName = (id) => (SLOTS.find((x) => x[0] === id) || SLOTS[5])[1];
  function guessSlot() { const h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 13 ? 'media' : h < 17 ? 'comida' : h < 20 ? 'merienda' : 'cena'; }
  const hasAI = () => !!(S.ai && S.ai.key);
  const sumItems = (items) => items.reduce((a, x) => { a.k += +x.kcal || 0; a.p += +x.proteina || 0; a.c += +x.carbohidratos || 0; a.f += +x.grasas || 0; return a; }, { k: 0, p: 0, c: 0, f: 0 });

  function aiSection(L) {
    const entries = L.food.log;
    const r = AI.res; const tot = r ? sumItems(r.items) : null;
    AI.meal ||= guessSlot();
    return `
      <div class="section-title"><h2>Lo que has comido</h2><span class="eyebrow muted">${hasAI() ? '✦ IA activa' : 'Modo básico'}</span></div>
      <div class="card ai-card">
        <p class="sub" style="margin:0 0 12px;font-size:13px">Escríbelo como se lo dirías a un amigo${hasAI() ? ' o haz una foto del plato' : ''}. ${hasAI() ? 'La IA calcula calorías y macros.' : 'Lo estimo con mi base de alimentos.'}</p>
        <textarea id="aiText" class="ai-text" rows="3" placeholder="Ej: 2 huevos revueltos, una tostada con aceite y un café con leche">${esc(AI.text)}</textarea>
        ${AI.img ? `<div class="ai-thumb"><img src="${AI.img}" alt="Foto de la comida"><button class="x" id="aiImgX" aria-label="Quitar foto">×</button></div>` : ''}
        <div class="ai-row">
          ${hasAI() ? `<label class="btn ghost sm ai-photo">📷 Foto<input type="file" accept="image/*" id="aiFile" hidden></label>` : ''}
          <button class="btn sm" id="aiGo" ${AI.busy ? 'disabled' : ''} style="flex:1">${AI.busy ? 'Calculando…' : hasAI() ? '✦ Calcular con IA' : 'Calcular'}</button>
        </div>
        ${AI.err ? `<p class="ai-err">${esc(AI.err)}</p>` : ''}
        ${!hasAI() ? `<button class="link ai-setup" id="aiSetup">✦ Activar IA (más precisa y con fotos) →</button>` : ''}
        ${r ? `<div class="ai-result">
          <div class="ai-res-head"><b>${Math.round(tot.k)} kcal</b><span>P ${Math.round(tot.p)} · C ${Math.round(tot.c)} · G ${Math.round(tot.f)}</span></div>
          <ul class="extra-list">${r.items.map((x, i) => `<li><span>${esc(x.nombre)}<small class="ai-q">${esc(x.cantidad || '')}${x.gramos ? ` · ${Math.round(x.gramos)} g` : ''}${x.unknown ? ' · no reconocido' : ''}</small></span><em>${Math.round(x.kcal)} kcal</em><button class="x" data-airm="${i}">×</button></li>`).join('')}</ul>
          ${r.nota ? `<p class="sub" style="font-size:12px;margin-top:8px">${esc(r.nota)}</p>` : ''}
          <div class="seg ai-slots">${SLOTS.map(([id, n]) => `<button class="${AI.meal === id ? 'on' : ''}" data-slot="${id}">${n}</button>`).join('')}</div>
          <div class="grid2"><button class="btn ghost sm" id="aiCancel">Descartar</button><button class="btn sm" id="aiAdd">Añadir al día ✓</button></div>
        </div>` : ''}
      </div>
      ${entries.length ? `<div class="card tight" style="margin-top:12px">${entries.map((e, i) => `<div class="log-row">
        <div class="log-ic">${e.src === 'ia' ? '✦' : '≈'}</div>
        <div class="log-info"><small>${slotName(e.meal)}</small><b>${esc(e.text || e.items.map((x) => x.nombre).join(', '))}</b><span>P ${Math.round(e.p)} · C ${Math.round(e.c)} · G ${Math.round(e.f)}</span></div>
        <div class="log-k">${Math.round(e.k)}<small>kcal</small></div><button class="x" data-rmlog="${i}">×</button></div>`).join('')}</div>` : ''}`;
  }

  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const NUMW = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, medio: 0.5, media: 0.5 };
  function parseQty(pre, entry) {
    const [, , portion] = entry;
    const m = pre.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|grs|gramos|ml|cl|l)\b/);
    if (m) { const v = parseFloat(m[1].replace(',', '.')); const u = m[2]; return u === 'kg' || u === 'l' ? v * 1000 : u === 'cl' ? v * 10 : v; }
    let n = 1; const nm = pre.match(/(\d+(?:[.,]\d+)?)/); if (nm) n = parseFloat(nm[1].replace(',', '.'));
    else { const w = pre.split(/\s+/).find((x) => NUMW[x] !== undefined); if (w) n = NUMW[w]; }
    if (/cucharadita/.test(pre)) return n * 5;
    if (/cucharada/.test(pre)) return n * 10;
    if (/vaso|taza/.test(pre)) return n * 250;
    if (/punado/.test(pre)) return n * 30;
    return n * portion;
  }
  function localEstimate(text) {
    const parts = norm(text).split(/,|;|\+|\n|\sy\s|\stambien\s/).map((x) => x.trim()).filter(Boolean);
    const items = [];
    parts.forEach((part) => {
      let rest = part; const found = [];
      FOOD_DB.forEach((e) => {
        for (const kw of e[0]) {
          const i = rest.indexOf(kw);
          if (i >= 0) { found.push({ e, i, kw }); rest = rest.slice(0, i) + ' '.repeat(kw.length) + rest.slice(i + kw.length); break; }
        }
      });
      if (!found.length) { items.push({ nombre: part, cantidad: '', gramos: 0, kcal: 0, proteina: 0, carbohidratos: 0, grasas: 0, unknown: true }); return; }
      found.sort((a, b) => a.i - b.i);
      found.forEach((f, j) => {
        const pre = part.slice(j ? found[j - 1].i + found[j - 1].kw.length : 0, f.i);
        const g = parseQty(pre, f.e); const r = g / 100; const [, name, portion, unit, k, p, c, fa] = f.e;
        const nUnits = Math.round((g / portion) * 10) / 10;
        items.push({ nombre: name, cantidad: nUnits === 1 ? `1 ${unit}` : `${nUnits} × ${unit}`, gramos: g, kcal: k * r, proteina: p * r, carbohidratos: c * r, grasas: fa * r });
      });
    });
    const unk = items.filter((x) => x.unknown).length;
    return { items, nota: unk ? 'Hay alimentos que no reconozco: quítalos o actívame la IA para calcularlos bien.' : 'Estimación con raciones típicas. Indica gramos (p. ej. "150 g de arroz") para afinar.' };
  }

  const AI_SYSTEM = 'Eres un nutricionista deportivo. El usuario te dice (o muestra en foto) lo que ha comido, normalmente comida española. Identifica cada alimento, estima la cantidad en gramos (usa raciones típicas en España si no la indica, y en fotos estima por el tamaño del plato) y calcula kcal, proteína, carbohidratos y grasas de cada uno. Cuenta el aceite de cocinar si es probable. Responde siempre con la herramienta registrar_comida, con nombres en español.';
  const AI_TOOL = {
    name: 'registrar_comida', description: 'Registra los alimentos con su estimación nutricional.',
    input_schema: { type: 'object', properties: {
      items: { type: 'array', items: { type: 'object', properties: {
        nombre: { type: 'string' }, cantidad: { type: 'string', description: 'Ración en lenguaje natural, p. ej. "2 unidades" o "1 plato"' },
        gramos: { type: 'number' }, kcal: { type: 'number' }, proteina: { type: 'number' }, carbohidratos: { type: 'number' }, grasas: { type: 'number' },
      }, required: ['nombre', 'cantidad', 'gramos', 'kcal', 'proteina', 'carbohidratos', 'grasas'] } },
      nota: { type: 'string', description: 'Comentario breve y útil (máx. 20 palabras), p. ej. supuestos hechos.' },
    }, required: ['items'] },
  };
  async function aiEstimate(text, img) {
    const content = [];
    if (img) { const [meta, data] = img.split(','); content.push({ type: 'image', source: { type: 'base64', media_type: meta.slice(5, meta.indexOf(';')), data } }); }
    content.push({ type: 'text', text: text || 'Esto es lo que he comido (mira la foto).' });
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': S.ai.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: S.ai.model || 'claude-haiku-5-5', max_tokens: 1500, system: AI_SYSTEM, tools: [AI_TOOL], tool_choice: { type: 'tool', name: 'registrar_comida' }, messages: [{ role: 'user', content }] }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) throw new Error('La clave de la IA no es válida. Revísala en el perfil.');
      if (res.status === 429) throw new Error('Demasiadas peticiones seguidas. Espera un momento.');
      throw new Error(data.error?.message || `Error ${res.status} de la IA`);
    }
    const tu = (data.content || []).find((c) => c.type === 'tool_use');
    if (!tu || !tu.input?.items?.length) throw new Error('La IA no ha reconocido ningún alimento. Prueba a describirlo con más detalle.');
    return tu.input;
  }
  function resizeImage(file) {
    return new Promise((ok, ko) => {
      const fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => {
        const sc = Math.min(1, 1024 / Math.max(im.width, im.height)); const c = document.createElement('canvas');
        c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.82));
      }; im.onerror = ko; im.src = fr.result; };
      fr.onerror = ko; fr.readAsDataURL(file);
    });
  }
  function bindAI() {
    const ta = $('#aiText'); if (!ta) return;
    ta.oninput = () => { AI.text = ta.value; };
    $('#aiSetup') && ($('#aiSetup').onclick = aiSheet);
    $('#aiFile') && ($('#aiFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { AI.img = await resizeImage(f); AI.err = ''; } catch (er) { AI.err = 'No he podido leer esa foto.'; } rerender(); });
    $('#aiImgX') && ($('#aiImgX').onclick = () => { AI.img = null; rerender(); });
    $('#aiGo').onclick = async () => {
      AI.text = ta.value.trim(); AI.err = '';
      if (!AI.text && !AI.img) { AI.err = 'Escribe lo que has comido' + (hasAI() ? ' o añade una foto.' : '.'); rerender(); return; }
      if (!hasAI()) { AI.res = localEstimate(AI.text); AI.res.src = 'local'; rerender(); return; }
      AI.busy = true; rerender();
      try { AI.res = await aiEstimate(AI.text, AI.img); AI.res.src = 'ia'; }
      catch (er) { AI.err = er.message === 'Failed to fetch' ? 'No hay conexión con la IA. Revisa tu internet.' : er.message; }
      AI.busy = false; rerender();
    };
    $$('[data-airm]').forEach((b) => b.onclick = () => { AI.res.items.splice(+b.dataset.airm, 1); if (!AI.res.items.length) AI.res = null; rerender(); });
    $$('[data-slot]').forEach((b) => b.onclick = () => { AI.meal = b.dataset.slot; rerender(); });
    $('#aiCancel') && ($('#aiCancel').onclick = () => { AI.res = null; rerender(); });
    $('#aiAdd') && ($('#aiAdd').onclick = () => {
      const t = sumItems(AI.res.items.filter((x) => !x.unknown));
      log().food.log.push({ meal: AI.meal, text: AI.text, items: AI.res.items.filter((x) => !x.unknown), k: t.k, p: t.p, c: t.c, f: t.f, src: AI.res.src, at: Date.now() });
      save(); Object.assign(AI, { text: '', img: null, res: null, err: '' }); rerender(); toast(`Añadido: ${Math.round(t.k)} kcal`);
    });
    $$('[data-rmlog]').forEach((b) => b.onclick = () => { log().food.log.splice(+b.dataset.rmlog, 1); save(); rerender(); });
  }
  function aiSheet() {
    const a = S.ai || {};
    openSheet(`<div class="grab"></div><div class="eyebrow">✦ IA de nutrición</div>
      <h2 class="h-lg">Calorías con <mark>IA</mark></h2>
      <p class="sub" style="font-size:13.5px">Usa Claude, la IA de Anthropic. Necesitas una clave de API propia: créala en <b style="color:var(--cream)">console.anthropic.com</b> → API Keys. Cada cálculo cuesta menos de un céntimo.</p>
      <label class="field" style="margin-top:16px"><span>Clave de API</span><input class="input" id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-…" value="${esc(a.key || '')}"></label>
      <div class="field" style="margin-top:14px"><span>Modelo</span><div class="goal-chips" style="grid-template-columns:1fr 1fr" id="aiModel">
        <button type="button" data-m="claude-haiku-5-5" class="${(a.model || 'claude-haiku-5-5') === 'claude-haiku-5-5' ? 'on' : ''}">Haiku · rápido</button>
        <button type="button" data-m="claude-sonnet-5-5" class="${a.model === 'claude-sonnet-5-5' ? 'on' : ''}">Sonnet · más preciso</button></div></div>
      <p class="sub" style="font-size:12px;margin-top:12px">🔒 La clave se guarda solo en este dispositivo y solo se envía a Anthropic. No la compartas y no dejes que otros usen la app con tu clave puesta.</p>
      <p class="ai-err" id="aiMsg" hidden></p>
      <div class="grid2" style="margin-top:16px"><button class="btn ghost sm" id="aiTest">Probar</button><button class="btn sm" id="aiSave">Guardar</button></div>
      ${a.key ? '<button class="btn block ghost sm" id="aiDel" style="margin-top:10px;color:var(--coral-2)">Quitar clave</button>' : ''}`);
    let model = a.model || 'claude-haiku-5-5';
    $$('#aiModel button').forEach((b) => b.onclick = () => { model = b.dataset.m; $$('#aiModel button').forEach((x) => x.classList.toggle('on', x === b)); });
    const msg = (t, ok) => { const m = $('#aiMsg'); m.hidden = false; m.textContent = t; m.style.color = ok ? 'var(--ok)' : ''; };
    $('#aiSave').onclick = () => { S.ai = { key: $('#aiKey').value.trim(), model }; save(); closeSheet(); rerender(); toast(S.ai.key ? 'IA activada ✦' : 'IA desactivada'); };
    $('#aiTest').onclick = async () => {
      const prev = S.ai; S.ai = { key: $('#aiKey').value.trim(), model };
      if (!S.ai.key) { S.ai = prev; return msg('Pega primero tu clave.'); }
      msg('Probando…', true);
      try { const r = await aiEstimate('1 plátano'); msg(`✓ Funciona: 1 plátano ≈ ${Math.round(r.items[0].kcal)} kcal`, true); }
      catch (er) { msg(er.message === 'Failed to fetch' ? 'No hay conexión con la IA.' : er.message); }
      S.ai = prev;
    };
    $('#aiDel') && ($('#aiDel').onclick = () => { S.ai = { key: '', model }; save(); closeSheet(); rerender(); toast('Clave eliminada'); });
  }

  function mealCard(m, L) {
    const st = L.food.meals[m.id] || {}; const oi = st.opt ?? S.mealPrefs[m.id] ?? 0;
    const items = scaledItems(m.options[oi]); const mm = macrosOf(items);
    return `<div class="card meal ${st.done ? 'eaten' : ''}" data-meal="${m.id}">
      <div class="meal-head"><div class="meal-ic">${st.done ? '✓' : m.icon}</div><div><div class="t">${m.time}</div><h3>${m.name}</h3></div>
        <div class="kc">${Math.round(mm.k)}<small>KCAL</small></div></div>
      <div class="seg">${m.options.map((o, j) => `<button class="${j === oi ? 'on' : ''}" data-mopt="${j}">${o.name}</button>`).join('')}</div>
      <ul class="ingr">${items.map(([id, q]) => `<li><span>${FOODS[id].n}</span><b>${qtyLabel(id, q)}</b></li>`).join('')}</ul>
      <div class="meal-foot"><div class="mac-mini"><span>P <b>${Math.round(mm.p)}</b></span><span>C <b>${Math.round(mm.c)}</b></span><span>G <b>${Math.round(mm.f)}</b></span></div>
        <button class="eat-btn" data-eat>${st.done ? '✓ Comido' : 'Marcar comido'}</button></div></div>`;
  }
  bind.nutricion = () => {
    bindAI();
    $$('.meal').forEach((c) => {
      const id = c.dataset.meal;
      $$('[data-mopt]', c).forEach((b) => b.onclick = () => {
        const L = log(); const st = L.food.meals[id] || (L.food.meals[id] = {}); st.opt = +b.dataset.mopt; S.mealPrefs[id] = +b.dataset.mopt; save(); rerender();
      });
      $('[data-eat]', c).onclick = () => {
        const L = log(); const st = L.food.meals[id] || (L.food.meals[id] = { opt: S.mealPrefs[id] ?? 0 }); st.opt ??= S.mealPrefs[id] ?? 0; st.done = !st.done; save(); rerender();
      };
    });
    $('#extraForm').onsubmit = (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      log().food.extras.push({ n: fd.get('n'), k: +fd.get('k') || 0, p: +fd.get('p') || 0 }); save(); rerender();
    };
    $$('[data-rmx]').forEach((b) => b.onclick = () => { log().food.extras.splice(+b.dataset.rmx, 1); save(); rerender(); });
  };

  /* ============================================================
     HISTORIAL
     ============================================================ */
  let openDay = null;
  function viewHistorial() {
    const keys = Object.keys(S.logs).filter((k) => hasContent(S.logs[k])).sort().reverse();
    let totalS = 0, totalKm = 0, totalVol = 0;
    Object.values(S.logs).forEach((L) => Object.entries(L.workouts || {}).forEach(([sid, W]) => {
      const st = workoutStats(sid, W);
      if (W.finished || W.done) totalS++;
      if (SESSIONS[sid].type === 'run' && W.done) totalKm += +W.km || 0; else totalVol += st.vol || 0;
    }));
    const w0 = S.weights[0]?.w, w1 = S.profile.weight; const dw = w0 ? Math.round((w1 - w0) * 10) / 10 : 0;
    if (openDay === null) openDay = keys[0] || null;
    return `
      <div class="eyebrow" style="margin-top:4px">Historial</div>
      <h2 class="h-lg">Mira lo que <mark>llevas</mark></h2>
      <div class="grid2" style="margin-top:18px">
        <div class="card stat"><div class="lbl">Sesiones</div><div class="num">${totalS}</div></div>
        <div class="card stat"><div class="lbl">Km corridos</div><div class="num">${Math.round(totalKm * 10) / 10}<small>km</small></div></div>
        <div class="card stat"><div class="lbl">Volumen total</div><div class="num">${(totalVol / 1000).toFixed(1)}<small>t</small></div></div>
        <div class="card stat"><div class="lbl">Peso</div><div class="num">${w1}<small>kg ${dw ? `(${dw > 0 ? '+' : ''}${dw})` : ''}</small></div></div>
      </div>

      <div class="card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3 class="h-md">Últimas 5 semanas</h3><span class="eyebrow muted">Racha ${streak()}</span></div>
        <div class="heat-head">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="heat">${heatmap()}</div>
        <div class="legend"><span><i style="background:var(--coral)"></i>Fuerza</span><span><i style="background:var(--cream)"></i>Running</span><span><i style="background:rgba(234,71,92,.25)"></i>Solo nutrición</span></div>
      </div>

      <div class="card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3 class="h-md">Evolución del peso</h3><span class="eyebrow muted">${S.weights.length} registros</span></div>
        ${weightChart()}
        <form class="weight-form" id="wForm"><div class="input-wrap"><input class="input" name="w" type="number" step="0.1" inputmode="decimal" placeholder="Peso de hoy" required><em>kg</em></div><button class="btn sm" style="height:46px">Guardar</button></form>
      </div>

      <div class="section-title"><h2>Días registrados</h2><span class="eyebrow muted">${keys.length}</span></div>
      ${keys.length ? keys.map((k) => dayCard(k)).join('') : `<div class="card empty"><b>Aún no hay nada aquí</b>Completa tu primer entreno o marca una comida y aparecerá en tu historial.</div>`}`;
  }
  function hasContent(L) {
    if (!L) return false;
    return isDayActive(L) || Object.values(L.food?.meals || {}).some((m) => m.done) || (L.food?.log || []).length > 0 || (L.food?.extras || []).length > 0 || (L.food?.water || 0) > 0;
  }
  function heatmap() {
    const mon = weekRange()[0]; const start = new Date(mon); start.setDate(mon.getDate() - 28);
    const tk = todayKey(); let h = '';
    for (let i = 0; i < 35; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i); const k = keyOf(d); const L = S.logs[k];
      let g = false, r = false;
      Object.entries(L?.workouts || {}).forEach(([sid, W]) => { if (W.finished || W.done || workoutStats(sid, W).done) { if (SESSIONS[sid].type === 'run') r = true; else g = true; } });
      const cls = g && r ? 'gr' : g ? 'g' : r ? 'r' : hasContent(L) ? 'n' : '';
      h += `<div class="${cls} ${k === tk ? 't' : ''}" title="${k}">${d.getDate()}</div>`;
    }
    return h;
  }
  function weightChart() {
    const pts = S.weights.slice(-20);
    if (pts.length < 2) return `<p class="sub" style="font-size:13px">Registra tu peso cada semana (mismo día, en ayunas) para ver la gráfica.</p>`;
    const W = 320, H = 120, p = 14; const ws = pts.map((x) => x.w); const mn = Math.min(...ws) - .5, mx = Math.max(...ws) + .5;
    const X = (i) => p + (i * (W - 2 * p)) / (pts.length - 1); const Y = (v) => H - p - ((v - mn) / (mx - mn)) * (H - 2 * p);
    const d = pts.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(x.w).toFixed(1)}`).join(' ');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#EA475C" stop-opacity=".35"/><stop offset="1" stop-color="#EA475C" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L${X(pts.length - 1)},${H} L${X(0)},${H} Z" fill="url(#wg)"/>
      <path d="${d}" fill="none" stroke="#EA475C" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${pts.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.w)}" r="3.5" fill="#F3EEE6"/>`).join('')}
    </svg><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-weight:700"><span>${pts[0].w} kg</span><span>${pts[pts.length - 1].w} kg</span></div>`;
  }
  function dayCard(k) {
    const L = S.logs[k]; const d = parseKey(k); const fd = dayFood(k); const t = targets();
    const ws = Object.entries(L.workouts || {}).filter(([sid, W]) => W.finished || W.done || workoutStats(sid, W).done);
    const title = ws.length ? ws.map(([sid]) => `${SESSIONS[sid].type === 'run' ? 'Running' : 'Fuerza'} · ${SESSIONS[sid].title}`).join(' + ') : 'Solo nutrición';
    const open = openDay === k;
    let lines = '';
    ws.forEach(([sid, W]) => {
      const s = SESSIONS[sid];
      if (s.type === 'gym') {
        s.exercises.forEach((ex) => {
          const rows = (W.sets?.[ex.id] || []).filter((r) => r.done);
          if (rows.length) lines += `<div class="hd-line"><span>${ex.name}</span><span>${rows.map((r) => `${r.kg || 0}×${r.reps || 0}`).join(' · ')}</span></div>`;
        });
      } else lines += `<div class="hd-line"><span>${s.options[W.opt ?? 0].name}</span><span>${W.km} km · ${W.min} min · ${paceStr(W.min / W.km)}/km · RPE ${W.rpe}</span></div>`;
    });
    (L.food?.log || []).forEach((e) => { lines += `<div class="hd-line"><span>${e.src === 'ia' ? '✦ ' : ''}${esc(e.text || e.items.map((x) => x.nombre).join(', '))}</span><span>${Math.round(e.k)} kcal</span></div>`; });
    lines += `<div class="hd-line"><span>Calorías</span><span>${Math.round(fd.k)} / ${t.kcal} kcal</span></div>
      <div class="hd-line"><span>Proteína</span><span>${Math.round(fd.p)} / ${t.prot} g</span></div>
      <div class="hd-line" style="border:0"><span>Agua</span><span>${((L.food?.water || 0) * .25).toFixed(2).replace(/\.?0+$/, '')} L</span></div>`;
    return `<div class="card hist-day" data-day="${k}">
      <button class="hd-head" data-toggle><div class="hd-date"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].toUpperCase()}</small></div>
        <div class="hd-info"><h4>${title}</h4><p>${DAY_LONG[d.getDay()]} · ${Math.round(fd.k)} kcal · ${Math.round(fd.p)} g prot</p></div>
        <span style="color:var(--muted);font-size:20px;transform:rotate(${open ? 90 : 0}deg);transition:.2s">›</span></button>
      ${open ? `<div class="hd-body">${lines}<div class="hd-actions"><button class="btn sm" data-exp="png">⬇ PNG</button><button class="btn sm ghost" data-exp="pdf">⬇ PDF</button></div></div>` : ''}
    </div>`;
  }
  bind.historial = () => {
    $$('.hist-day').forEach((c) => {
      $('[data-toggle]', c).onclick = () => { openDay = openDay === c.dataset.day ? '' : c.dataset.day; rerender(); };
      $$('[data-exp]', c).forEach((b) => b.onclick = () => exportDay(c.dataset.day, b.dataset.exp, b));
    });
    $('#wForm').onsubmit = (e) => {
      e.preventDefault(); const w = +new FormData(e.target).get('w'); if (!(w > 30 && w < 300)) return toast('Peso no válido');
      const k = todayKey(); const ex = S.weights.find((x) => x.d === k);
      if (ex) ex.w = w; else S.weights.push({ d: k, w });
      S.profile.weight = w; save(); rerender(); toast('Peso guardado · calorías recalculadas');
    };
  };

  /* ============================================================
     EXPORTAR PNG / PDF
     ============================================================ */
  function buildExportCard(k) {
    const L = S.logs[k] || log(k); const d = parseKey(k); const fd = dayFood(k); const t = targets();
    const ws = Object.entries(L.workouts || {}).filter(([sid, W]) => W.finished || W.done || workoutStats(sid, W).done);
    const main = ws.find(([sid]) => SESSIONS[sid].type === 'gym') || ws[0];
    const s = main ? SESSIONS[main[0]] : SESSIONS.REST;
    const W = main ? main[1] : null;
    let title, stats = [], rows = '';
    if (s.type === 'gym') {
      const st = workoutStats(s.id, W);
      title = `Fuerza <span>${s.title}</span>`;
      stats = [[st.done, 'Series'], [`${(st.vol / 1000).toFixed(1)} t`, 'Volumen'], [Math.round(fd.k), 'Kcal']];
      s.exercises.forEach((ex) => {
        const r = (W.sets?.[ex.id] || []).filter((x) => x.done); if (!r.length) return;
        const best = r.slice().sort((a, b) => (+b.kg || 0) - (+a.kg || 0))[0];
        rows += `<div class="xrow"><span>${ex.name}</span><span>${r.length} × ${best.kg || 0} kg · ${best.reps || 0} reps</span></div>`;
      });
    } else if (s.type === 'run') {
      title = `Running <span>${s.title}</span>`;
      stats = [[`${W.km} km`, 'Distancia'], [`${paceStr(W.min / W.km)}`, 'Ritmo /km'], [`${W.min}′`, 'Tiempo']];
      rows += `<div class="xrow"><span>Sesión</span><span>${s.options[W.opt ?? 0].name}</span></div><div class="xrow"><span>Esfuerzo percibido</span><span>RPE ${W.rpe}/10</span></div>`;
    } else {
      title = `Día de <span>nutrición</span>`;
      stats = [[Math.round(fd.k), 'Kcal'], [`${Math.round(fd.p)} g`, 'Proteína'], [`${((L.food?.water || 0) * .25).toFixed(1)} L`, 'Agua']];
    }
    ws.filter(([sid]) => sid !== s.id).forEach(([sid, W2]) => {
      const s2 = SESSIONS[sid]; if (s2.type === 'run') rows += `<div class="xrow"><span>+ Running · ${s2.title}</span><span>${W2.km} km · ${paceStr(W2.min / W2.km)}/km</span></div>`;
      else rows += `<div class="xrow"><span>+ Fuerza · ${s2.title}</span><span>${workoutStats(sid, W2).done} series</span></div>`;
    });
    rows += `<div class="xrow"><span>Nutrición</span><span>${Math.round(fd.k)} / ${t.kcal} kcal · ${Math.round(fd.p)} g prot</span></div>`;
    rows += `<div class="xrow" style="border:0"><span>Comidas</span><span>${MEALS.filter((m) => L.food?.meals?.[m.id]?.done).length}/${MEALS.length} · agua ${((L.food?.water || 0) * .25).toFixed(1)} L</span></div>`;
    const tile = s.type === 'gym' ? s.id : s.type === 'run' ? '➚' : '☾';
    const nDone = ws.length;
    return `<div class="xcard"><div class="glow"></div>
      <div class="xeyebrow">Resumen · ${DAY_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}</div>
      <div class="xtile" style="${s.type === 'run' ? 'background:#F3EEE6;color:#0B0A0E' : ''}">${tile}</div>
      <h1>${title}</h1>
      <div class="xsub">${esc(S.profile.name)} · ${S.profile.weight} kg · ${GOALS[S.profile.goal].name}</div>
      <div class="xstats">${stats.map(([v, l]) => `<div class="xstat"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      <div class="xlist">${rows}</div>
      <div class="xfoot"><div class="xbrand"><i>F</i>FORJA</div><div class="xbar">${[...Array(6)].map((_, i) => `<i class="${i < Math.max(1, nDone) ? 'on' : ''}"></i>`).join('')}</div></div>
    </div>`;
  }
  async function exportDay(k, type, btn) {
    if (!window.html2canvas || (type === 'pdf' && !window.jspdf)) { toast('Cargando herramientas de exportación… inténtalo en un segundo'); return; }
    const old = btn ? btn.textContent : ''; if (btn) { btn.textContent = 'Generando…'; btn.disabled = true; }
    try {
      const stage = $('#exportStage'); stage.innerHTML = buildExportCard(k);
      await document.fonts.ready;
      const canvas = await html2canvas(stage.firstElementChild, { backgroundColor: '#0B0A0E', scale: 1, useCORS: true, logging: false });
      const name = `forja-${k}`;
      if (type === 'png') {
        download(canvas.toDataURL('image/png'), `${name}.png`);
      } else {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [1080, 1350], hotfixes: ['px_scaling'] });
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 1080, 1350);
        pdf.save(`${name}.pdf`);
      }
      stage.innerHTML = ''; toast(type === 'png' ? 'Imagen descargada' : 'PDF descargado');
    } catch (e) { console.error(e); toast('No se pudo exportar'); }
    if (btn) { btn.textContent = old; btn.disabled = false; }
  }
  function download(href, name) { const a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }

  /* ============================================================
     ARRANQUE
     ============================================================ */
  function showApp() {
    $('#onboarding').hidden = true; $('#main').hidden = false; $('#tabbar').hidden = false;
    header(); route(); window.scrollTo(0, 0);
  }
  let booted = false;
  function boot() {
    if (booted) { if (!S.profile) { $('#main').hidden = true; $('#tabbar').hidden = true; $('#onboarding').hidden = false; renderOnboarding(); } return; }
    booted = true;
    $('#rtPlus').onclick = () => { restEnd += 15000; restTotal += 15; };
    $('#rtSkip').onclick = stopRest;
    $('#avatarBtn').onclick = profileSheet;
    window.addEventListener('hashchange', () => { if (S.profile) { route(); window.scrollTo(0, 0); } });
    if (!S.profile) { $('#main').hidden = true; $('#tabbar').hidden = true; $('#onboarding').hidden = false; renderOnboarding(); }
    else showApp();
  }
  boot();
})();
