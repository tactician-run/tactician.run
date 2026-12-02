// scroll-tour.js: the Trajectory scroll and the System deck.
// Plain JS, no dependency. Both sections pin with position: sticky (landing.css) and read
// scroll position here. Under prefers-reduced-motion nothing pins and every figure renders
// in its final state.
//
// One sample athlete, the same one the hero and the carousel use: half marathon, week 9 of
// 12, T-22D, ACR 0.66 after a short week, so UNDERTRAINING proposes a 12.5 mi long run.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Height a pinned stage can fill. Phone Safari's svh assumes its toolbars at their largest,
  // which leaves a band of empty screen under each stage once they shrink or float; lvh assumes
  // them gone. Halfway between matches what iOS 26 Safari shows above its floating bar. On
  // desktop the two are equal and this is the stage height. window.__visH overrides it in tests.
  const probe = u => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;top:0;left:0;width:0;height:100${u};visibility:hidden;pointer-events:none`;
    document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h;
  };
  const availH = stage => {
    if (window.__visH) return Math.min(stage.clientHeight, window.__visH);
    const sv = probe('svh'), lv = probe('lvh');
    return Math.min(stage.clientHeight, sv && lv > sv ? (sv + lv) / 2 : window.innerHeight);
  };

  // ── Rules: the app's thresholds (DecisionEngineService, RampEnforcementService) ──
  const T = { ceiling: 1.50, restCeiling: 1.80, stack: 3, recovery: 6, under: 0.70, underHard: 2, ramp: 0.15 };
  const COL = { REDUCE: 'v-warn', MODIFY: 'v-warn', REST: 'v-mono', PUSH: 'v-go', PROCEED: 'v-go' };
  const CSSCOL = { 'v-warn': 'var(--status-at-risk)', 'v-mono': 'var(--text-primary)', 'v-go': 'var(--status-on-track)' };
  const f1 = n => n.toFixed(1), f2 = n => n.toFixed(2);
  const half = n => Math.round(n * 2) / 2;

  // First match wins for the four daily rules; ramp is judged on its own.
  function evaluate(s) {
    const ceil = s.wk.ran * (1 + T.ramp);
    const checks = [
      { label: 'Overload', fired: s.acr > T.ceiling, c: 'v-warn' },
      { label: 'Intensity stack', fired: s.hard >= T.stack && s.today.hard, c: 'v-warn' },
      { label: 'Recovery', fired: s.rest >= T.recovery, c: 'v-mono' },
      { label: 'Undertraining', fired: s.acr < T.under && s.hard < T.underHard, c: 'v-go' },
      { label: 'Ramp', fired: s.wk.ran < s.wk.plan && s.wk.ahead > ceil, c: 'v-warn' },
    ];
    const daily = checks.slice(0, 4).find(c => c.fired);
    const t = s.today, type = t.type.toLowerCase();
    let verb = 'PROCEED', rat = `No daily rule fired. Execute the ${type} as planned.`;
    if (daily === checks[0]) {
      if (s.acr > T.restCeiling) { verb = 'REST'; rat = `ACR ${f2(s.acr)} is above 1.80. Today is a rest day.`; }
      else { verb = 'REDUCE'; rat = `ACR ${f2(s.acr)} is above the 1.50 ceiling. ${t.type} cut 40% to ${f1(t.mi * 0.6)} mi, intensity capped at easy.`; }
    } else if (daily === checks[1]) {
      verb = 'MODIFY'; rat = `${s.hard} hard sessions in 7 days, and today is ${type}. Run it easy at the same ${f1(t.mi)} mi.`;
    } else if (daily === checks[2]) {
      verb = 'REST'; rat = `${s.rest} consecutive days with activity. Today is a rest day.`;
    } else if (daily === checks[3]) {
      const mi = half(t.mi * 1.15);
      verb = 'PUSH'; rat = `ACR ${f2(s.acr)} is under 0.70 with ${s.hard} hard session in 7 days. ${t.type} extended ${f1(mi - t.mi)} mi.`;
    }
    const ramp = checks[4].fired;
    if (ramp) rat += ' Next week re-anchored on executed volume.';
    return { verb, rat, rule: daily || (ramp ? checks[4] : null), proposal: verb !== 'PROCEED' || ramp };
  }

  // ════════════════════ Trajectory scroll ════════════════════
  const tjSeq = $('tj-seq');
  if (tjSeq) {
    const IMP = [21.3, 23.3, 25.3, 22.7, 27.3, 30.0, 32.7, 29.3, 34.7, 36.7, 30.7, 24.0]; // plan as built
    const EXE = [21.3, 23.3, 25.3, 22.0, 26.7, 28.7, 24.7, 26.7, 28.0];                // executed, W1–W9
    const CUR = { 8: 28.4, 9: 30.0, 10: 32.0, 11: 28.0, 12: 23.3 };                       // plan after the W7 re-anchor
    const OK = { plan: 21.3, ran: 21.3, ahead: 23.3 };
    const RAMPED = { plan: 32.7, ran: 24.7, ahead: 28.4 };
    // Inputs only. Each step is one synced run and the next session it decides.
    const STEPS = [
      { run: { d: 'SUN', t: 'Long run · 8.0 mi', c: 99 }, dd: 'TUE', acr: 1.02, hard: 1, rest: 2, today: { type: 'Tempo', mi: 5.0, hard: true }, wk: OK },
      { run: { d: 'TUE', t: 'Tempo · 6.0 mi', c: 98 }, dd: 'THU', acr: 1.05, hard: 2, rest: 6, today: { type: 'Intervals', mi: 6.0, hard: true }, wk: OK },
      { run: { d: 'THU', t: 'Intervals 6×800 · 6.0 mi', c: 102 }, dd: 'SAT', acr: 1.04, hard: 3, rest: 4, today: { type: 'Tempo', mi: 6.0, hard: true }, wk: OK },
      { run: { d: 'TUE', t: 'Tempo · missed', c: 0 }, dd: 'THU', acr: 0.86, hard: 1, rest: 1, today: { type: 'Easy run', mi: 5.0, hard: false }, wk: OK },
      { run: { d: 'SUN', t: 'Long run · 10.0 mi', c: 101 }, dd: 'TUE', acr: 1.10, hard: 2, rest: 3, today: { type: 'Steady run', mi: 7.0, hard: false }, wk: OK },
      { run: { d: 'THU', t: 'Threshold · 7.0 mi', c: 108 }, dd: 'FRI', acr: 1.54, hard: 2, rest: 4, today: { type: 'Steady run', mi: 8.0, hard: false }, wk: OK },
      { run: { d: 'SAT', t: 'Easy · missed', c: 0 }, dd: 'SUN', acr: 0.88, hard: 1, rest: 1, today: { type: 'Long run', mi: 10.0, hard: false }, wk: { plan: 32.7, ran: 24.7, ahead: 29.3 } },
      { run: { d: 'TUE', t: 'Intervals 6×1K · 6.0 mi', c: 97 }, dd: 'THU', acr: 0.97, hard: 1, rest: 2, today: { type: 'Tempo', mi: 6.0, hard: true }, wk: RAMPED },
      { run: { d: 'THU', t: 'Work reps · 6.0 mi', c: 100 }, dd: 'SUN', acr: 0.66, hard: 1, rest: 2, today: { type: 'Long run', mi: 11.0, hard: false }, wk: RAMPED },
    ];
    const EV = STEPS.map(evaluate);
    const N = STEPS.length;
    const PH = [['BASE', 0, 4], ['BUILD', 4, 5], ['PEAK', 9, 2], ['TAPER', 11, 1]];
    const tx = w => 34 + (w - 1) * (318 / 11);
    const ty = mi => 186 - (mi - 16) * 6.2;
    const lerp = (a, t) => { const i = clamp(Math.floor(t) - 1, 0, a.length - 1), j = Math.min(a.length - 1, i + 1); return a[i] + (a[j] - a[i]) * (j > i ? t - Math.floor(t) : 0); };
    const P = pts => pts.map(([w, m]) => `${tx(w).toFixed(1)} ${ty(m).toFixed(1)}`).join(' L');

    const svg = $('tj-svg'), inset = $('tj-inset'), box = $('tj-box'), stage = $('tj-stage');
    $('tj-ph').innerHTML = PH.map(p => `<div style="flex:${p[2]}"><i><u></u></i>${p[0]}</div>`).join('');
    const phaseFills = Array.from(document.querySelectorAll('#tj-ph u'));

    function draw(t) {
      const imp = IMP.map((m, i) => [i + 1, m]);
      const exe = EXE.slice(0, Math.floor(t)).map((m, i) => [i + 1, m]);
      if (t > Math.floor(t)) exe.push([t, lerp(EXE, t)]);
      let s = '';
      [20, 30, 40].forEach(m => { s += `<line x1="30" x2="356" y1="${ty(m)}" y2="${ty(m)}" style="stroke:var(--border-soft)"/><text x="6" y="${ty(m) + 3}">${m}</text>`; });
      [1, 4, 8, 12].forEach(w => { s += `<text x="${tx(w) - 8}" y="210">W${w}</text>`; });
      s += `<line x1="${tx(12)}" x2="${tx(12)}" y1="10" y2="196" style="stroke:var(--text-dim)" stroke-dasharray="2 3"/><text x="${tx(12) - 34}" y="10">RACE</text>`;
      if (t >= 7) {
        const cur = [[t, lerp(EXE, t)], ...Object.keys(CUR).map(Number).filter(w => w > t).map(w => [w, CUR[w]])];
        const impF = [[t, lerp(IMP, t)], ...imp.filter(([w]) => w > t)];
        s += `<path d="M${P(impF)} L${P(cur.slice().reverse())} Z" style="fill:var(--status-at-risk);fill-opacity:.12"/>`;
        s += `<path d="M${P(cur)}" fill="none" style="stroke:var(--status-at-risk)" stroke-width="1.4"/>`;
        s += `<rect x="${tx(7) - 1}" y="198" width="2" height="8" style="fill:var(--status-at-risk)"/>`;
      }
      s += `<path d="M${P(imp)}" fill="none" style="stroke:var(--text-dim)" stroke-width="1" stroke-dasharray="3 3"/>`;
      if (exe.length > 1) {
        s += `<path d="M${P(exe)} L${tx(t).toFixed(1)} 196 L${tx(1)} 196 Z" style="fill:var(--text-primary);fill-opacity:.07"/>`;
        s += `<path d="M${P(exe)}" fill="none" style="stroke:var(--text-primary)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      exe.forEach(([w, m]) => { if (Number.isInteger(w)) s += `<circle cx="${tx(w)}" cy="${ty(m)}" r="2.2" style="fill:var(--text-primary)"/>`; });
      const nx = tx(t), ny = ty(lerp(EXE, t));
      s += `<line x1="${nx}" x2="${nx}" y1="14" y2="196" style="stroke:var(--text-primary)"/><circle cx="${nx}" cy="${ny}" r="7" style="fill:var(--text-primary);fill-opacity:.18"/><circle cx="${nx}" cy="${ny}" r="3.6" style="fill:var(--text-primary)"/>`;
      svg.innerHTML = s;
      phaseFills.forEach((u, i) => { const [, st, len] = PH[i]; u.style.width = clamp((t - st) / len, 0, 1) * 100 + '%'; });
    }

    let week = 0;
    function setWeek(i, animate) {
      if (i === week) return;
      const fwd = i > week; week = i;
      const s = STEPS[i - 1], e = EV[i - 1];
      $('tj-day').textContent = `Next · W${i} ${s.dd} · ${e.proposal ? 'Proposed' : 'No change'}`;
      $('tj-wk').textContent = `Wk ${i}/12 · T-${22 + (N - i) * 7}D`;
      const v = $('tj-verb');
      if (v.textContent !== e.verb && animate && !RM) { v.classList.remove('swap'); void v.offsetWidth; v.classList.add('swap'); }
      v.textContent = e.verb; v.className = v.className.replace(/\bv-\w+/g, '').trim() + ' ' + COL[e.verb];
      const rc = $('tj-rule');
      rc.classList.toggle('fired', !!e.rule);
      rc.style.setProperty('--c', e.rule ? CSSCOL[e.rule.c] : 'var(--text-dim)');
      rc.querySelector('span').textContent = e.rule ? e.rule.label + ' · fired' : 'All checks pass';
      $('tj-rat').textContent = e.rat;
      const a = $('tj-acr'); a.textContent = f2(s.acr); a.classList.toggle('hot', s.acr > T.ceiling);
      $('tj-hard').textContent = s.hard; $('tj-rest').textContent = s.rest;
      const vw = $('tj-vw'); vw.textContent = i < 7 ? 'Intact' : 'Diverged · W7'; vw.style.color = i < 7 ? 'var(--text-primary)' : 'var(--status-at-risk)';
      const feed = $('tj-feed'); feed.textContent = '';
      for (let k = i - 1; k >= Math.max(0, i - 3); k--) {
        const r = STEPS[k].run, row = document.createElement('div');
        row.className = 'tj-run' + (k === i - 1 && fwd && animate ? ' new' : '');
        const d = document.createElement('span'); d.className = 'd'; d.textContent = `W${k + 1} ${r.d}`;
        const tt = document.createElement('span'); tt.textContent = r.t; if (r.c === 0) tt.style.color = 'var(--status-deviating)';
        const c = document.createElement('span'); c.className = 'c';
        c.textContent = r.c === 0 ? 'MISSED' : r.c + '%';
        c.style.color = r.c === 0 ? 'var(--status-deviating)' : (r.c > 105 || r.c < 90) ? 'var(--status-at-risk)' : 'var(--text-primary)';
        row.append(d, tt, c); feed.appendChild(row);
      }
    }

    function update() {
      let t = N;
      if (!RM) {
        const r = tjSeq.getBoundingClientRect(), span = tjSeq.offsetHeight - stage.offsetHeight;
        t = Math.min(N, 1 + clamp(-r.top / span, 0, 1) * 1.075 * (N - 1));
        stage.classList.toggle('compact', -r.top > 24);
      }
      draw(t);
      setWeek(Math.floor(t + 1e-6), true);
    }

    // Scale the inset to the stage once, from its tallest state, so nothing shifts while scrolling.
    function layout() {
      inset.style.setProperty('--fit', 1);
      const keep = week || N; let maxH = 0;
      for (let i = 1; i <= N; i++) { week = 0; setWeek(i, false); maxH = Math.max(maxH, inset.offsetHeight); }
      week = 0; setWeek(keep, false);
      // Phones stack the header above the inset, pinned with it: the inset gets what is left
      // under the compact header (measured with transitions off).
      let headH = 0;
      const copy = stage.querySelector('.tj-copy'), grid = stage.querySelector('.tj-grid');
      if (!RM && copy && grid && getComputedStyle(grid).flexDirection === 'column') {
        const was = stage.classList.contains('compact');
        stage.classList.add('nt', 'compact');
        headH = copy.offsetHeight + parseFloat(getComputedStyle(grid).rowGap || 0);
        if (!was) stage.classList.remove('compact');
        void stage.offsetHeight; stage.classList.remove('nt');
      }
      const fit = RM ? 1 : clamp((availH(stage) - parseFloat(getComputedStyle(stage).paddingTop) - 24 - headH) / maxH, 0.6, 1);
      inset.style.setProperty('--fit', fit);
      box.style.height = RM ? '' : maxH * fit + 'px';
      update();
    }
    window.__tour = window.__tour || [];
    window.__tour.push({ update, layout });
  }

  // ════════════════════ System deck ════════════════════
  const sysSeq = $('sys-seq');
  if (sysSeq) {
    const stage = $('sys-stage'), deck = $('sys-deck');
    const cards = Array.from(deck.querySelectorAll('.feature'));
    const tabs = Array.from(document.querySelectorAll('#sys-index button'));
    const pills = Array.from(deck.querySelectorAll('.frag-pill'));
    const acr = $('sys-acr'), acrBar = $('sys-acr-bar');
    const exeLine = deck.querySelector('.actual-line'), fwdLine = deck.querySelector('.fwd-line');
    const band = deck.querySelector('.frag-sparkline path[style*="fill-opacity: 0.10"]');
    const rows = Array.from(deck.querySelectorAll('.tt-row'));
    const caret = document.createElement('span'); caret.className = 'tt-caret';
    let litDone = false;

    // Card-local figures, each driven by its own k in 0..1.
    // 01: the five directives light one after another, each in its own colour.
    function pillsAt(k) {
      pills.forEach((p, i) => { const on = k >= (i + 1) / 6; p.classList.toggle('lit', on); p.classList.toggle(p.dataset.c, on); });
    }
    // 02: ACR falls from 1.42 to 0.66; the colour follows the thresholds.
    function gaugeAt(k) {
      const v = 1.42 - (1.42 - 0.66) * clamp(k / 0.8, 0, 1);
      acr.textContent = f2(v);
      const c = v > T.ceiling ? 'var(--status-deviating)' : v < T.under ? 'var(--status-at-risk)' : 'var(--text-primary)';
      acr.style.color = c; acrBar.style.background = c; acrBar.style.width = clamp(v / 1.5, 0, 1) * 100 + '%';
    }
    // 03: executed draws in to NOW first; only once it lands does the current plan extend
    // forward from that point, with the divergence band. The two never draw at once.
    function spark(k) {
      const d = clamp(k / 0.45, 0, 1), fwd = clamp((k - 0.45) / 0.35, 0, 1);
      exeLine.style.strokeDasharray = fwdLine.style.strokeDasharray = '1 1';
      exeLine.style.strokeDashoffset = String(1 - d); fwdLine.style.strokeDashoffset = String(1 - fwd);
      if (band) band.style.opacity = fwd;
    }
    // 04: the other checks stay put. Only the rule that changes animates: its passing line
    // deletes back, the fired line types in, and the proposal appears once it lands.
    const tRow = rows.find(r => r.dataset.t.indexOf('Undertraining') === 0);
    const pRow = rows.find(r => r.classList.contains('prop'));
    const OLD_S = '○ ···', OLD_T = 'Undertraining · evaluating';
    function teletype(k) {
      caret.remove();
      const sEl = tRow.querySelector('.s'), tEl = tRow.querySelector('.t');
      const NEW_S = tRow.dataset.s, NEW_T = tRow.dataset.t;
      const del = clamp(k / 0.3, 0, 1), typ = clamp((k - 0.38) / 0.42, 0, 1);
      let fired = false;
      if (typ === 0) {
        const n = Math.round((1 - del) * (OLD_S.length + OLD_T.length));
        const nt = Math.max(0, n - OLD_S.length), ns = Math.min(n, OLD_S.length);
        tEl.textContent = OLD_T.slice(0, nt); sEl.textContent = OLD_S.slice(0, nt > 0 ? OLD_S.length : ns);
        if (del > 0) (nt > 0 ? tEl : sEl).appendChild(caret);
      } else {
        const n = Math.round(typ * (NEW_S.length + NEW_T.length));
        sEl.textContent = NEW_S.slice(0, Math.min(n, NEW_S.length));
        tEl.textContent = NEW_T.slice(0, Math.max(0, n - NEW_S.length));
        fired = n >= NEW_S.length;
        if (typ < 1) (n < NEW_S.length ? sEl : tEl).appendChild(caret);
      }
      tRow.classList.toggle('fired', fired);
      const done = typ >= 1;
      pRow.style.visibility = done ? 'visible' : 'hidden';
      if (done && !litDone && !RM) { tRow.classList.add('lit'); litDone = true; }
      if (!done) { tRow.classList.remove('lit'); litDone = false; }
    }

    function update() {
      let seg = 4;
      if (!RM) { const r = sysSeq.getBoundingClientRect(), span = sysSeq.offsetHeight - stage.offsetHeight; seg = clamp(-r.top / span, 0, 1) * 4; }
      const active = Math.min(3, Math.floor(seg));
      if (!RM) stage.classList.toggle('compact', seg > 0.06);
      cards.forEach((c, i) => {
        if (RM) return;
        const enter = i === 0 ? 1 : clamp((seg - (i - 0.3)) / 0.3, 0, 1);
        const next = i < 3 ? clamp((seg - (i + 1 - 0.3)) / 0.3, 0, 1) : 0;
        c.style.transform = `translateY(${(1 - enter) * 104}%) scale(${1 - 0.05 * next})`;
        c.style.opacity = enter === 0 ? 0 : String(1 - 0.65 * next);
        c.style.zIndex = String(i + 1);
        c.setAttribute('aria-hidden', i === active ? 'false' : 'true');
      });
      const ks = [0, 1, 2, 3].map(i => RM ? 1 : clamp((seg - i) / 0.7, 0, 1));
      pillsAt(ks[0]); gaugeAt(ks[1]); spark(ks[2]); teletype(ks[3]);
      tabs.forEach((b, i) => { b.classList.toggle('on', i === active); b.style.setProperty('--p', clamp(seg - i, 0, 1) * 100 + '%'); });
    }

    function layout() {
      if (RM) { deck.style.removeProperty('--deck-h'); update(); return; }
      cards.forEach(c => { c.style.height = 'auto'; });
      const h = Math.max(...cards.map(c => c.offsetHeight));
      cards.forEach(c => { c.style.height = ''; });
      // The deck gets what is left under the compact header (measured with transitions off).
      const head = stage.querySelector('.sys-head');
      const was = stage.classList.contains('compact');
      stage.classList.add('nt', 'compact');
      const headH = head ? head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom) : 0;
      if (!was) stage.classList.remove('compact');
      void stage.offsetHeight; stage.classList.remove('nt');
      const avail = availH(stage) - parseFloat(getComputedStyle(stage).paddingTop) - 16 - headH - (window.innerWidth < 900 ? $('sys-index').offsetHeight + 16 : 0);
      // Phones: every card keeps its natural height; if the tallest does not fit, the deck shrinks
      // to fit rather than clip a card's last rows.
      if (window.innerWidth < 900) {
        deck.style.setProperty('--deck-h', h + 'px');
        deck.style.setProperty('--deck-s', Math.min(1, avail / h).toFixed(3));
      } else {
        deck.style.removeProperty('--deck-s');
        deck.style.setProperty('--deck-h', Math.min(h, Math.max(320, avail)) + 'px');
      }
      update();
    }
    // Tapping an index entry scrolls to that card.
    tabs.forEach((b, i) => b.addEventListener('click', () => {
      const top = sysSeq.getBoundingClientRect().top + window.scrollY + (sysSeq.offsetHeight - stage.offsetHeight) * (i + 0.35) / 4;
      window.scrollTo({ top, behavior: RM ? 'auto' : 'smooth' });
    }));
    window.__tour = window.__tour || [];
    window.__tour.push({ update, layout });
  }

  // ── Flow steps: pinned like System, played in order ──
  // The steps sit in a sticky stage with three screens of scroll behind it. Progress P runs
  // 0..1 across that scroll and the steps take it in thirds, each finishing with a short
  // hold before the next turns on: side by side, later steps sit dim until their turn;
  // stacked (phone), one step shows at a time. The grid scales to fit the pinned screen.
  // Scrolling back reverses. Final values stay in the markup, so without JS or with reduced
  // motion each reads complete. Step 3's slide (index.html) reads window.__howK too.
  (function () {
    if (RM) return;
    const seq = $('how-seq'), stage = $('how-stage');
    const grid = stage && stage.querySelector('.how-grid');
    if (!seq || !grid) return;
    const steps = Array.from(grid.querySelectorAll('.how-step'));
    const P = () => {
      const span = seq.offsetHeight - stage.offsetHeight;
      return span > 0 ? clamp(-seq.getBoundingClientRect().top / span, 0, 1) : 1;
    };
    const prog = (i) => clamp((P() * 3 - i) / 0.75, 0, 1);
    window.__howK = prog;
    // Side by side, the grid scales to fit. Stacked (phone), the step text stays at full size
    // in every step, and only a step's visual block shrinks if that step would not fit.
    const blocks = steps.map(s => s.querySelector('.step-block, .tc-console'));
    const fit = () => {
      grid.style.setProperty('--how-s', 1);
      blocks.forEach(b => { if (b) { b.style.transform = ''; b.style.marginBottom = ''; } });
      const avail = availH(stage) - parseFloat(getComputedStyle(stage).paddingTop) - 16;
      if (!window.matchMedia('(max-width: 760px)').matches) {
        grid.style.setProperty('--how-s', Math.min(1, avail / grid.offsetHeight).toFixed(3));
        return;
      }
      steps.forEach((s, i) => {
        const b = blocks[i], over = s.offsetHeight - avail;
        if (!b || over <= 0) return;
        const bh = b.offsetHeight, k = Math.max(0.6, (bh - over) / bh);
        b.style.transformOrigin = 'top center';
        b.style.transform = `scale(${k.toFixed(3)})`;
        b.style.marginBottom = -(bh * (1 - k)).toFixed(1) + 'px';
      });
    };
    const stepsAt = () => {
      const cur = Math.min(2, Math.floor(P() * 3));
      steps.forEach((s, i) => { s.classList.toggle('off', i > cur); s.classList.toggle('done', i < cur); });
    };
    const items = [];

    // Step 1: the build form fills itself in. Labels stay; the values type in field by field.
    const form = $('sb-input');
    if (form) {
      const vals = Array.from(form.querySelectorAll('.sb-row .v'));
      const text = vals.map(v => v.textContent);
      const total = text.reduce((n, s) => n + s.length, 0);
      const caret = document.createElement('span'); caret.className = 'tt-caret';
      let last = -1;
      items.push(() => {
        const k = prog(0), typed = Math.round(k * total);
        if (typed === last) return; last = typed;
        let left = typed, active = -1;
        vals.forEach((v, i) => {
          const n = clamp(left, 0, text[i].length); left -= n;
          v.textContent = n ? text[i].slice(0, n) : ' ';
          if (active < 0 && n < text[i].length) active = i;
        });
        if (active >= 0 && typed > 0) { if (vals[active].textContent === ' ') vals[active].textContent = ''; vals[active].appendChild(caret); }
      });
    }

    // Step 2: executed load draws in left to right against the dashed references; the
    // end marker lands with it.
    const exe = document.querySelector('#sb-load .sb-exe'), dot = document.querySelector('#sb-load .sb-dot');
    if (exe) {
      const box = $('sb-load');
      exe.style.strokeDasharray = '1 1';
      items.push(() => {
        const k = prog(1);
        exe.style.strokeDashoffset = String(1 - k);
        if (dot) dot.style.opacity = k >= 0.98 ? 1 : 0;
      });
    }

    const update = () => { stepsAt(); items.forEach(f => f()); };
    window.__tour = window.__tour || [];
    window.__tour.push({ update, layout: () => { fit(); update(); } });
  })();

  // ── Wiring: one rAF-throttled scroll listener, one resize observer ──
  const parts = window.__tour || [];
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking || RM) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; parts.forEach(p => p.update()); });
  }, { passive: true });
  let lastW = 0, lastH = 0;
  const relayout = () => {
    // Phone toolbars resize the viewport while scrolling; only re-layout on a real change.
    if (Math.abs(window.innerWidth - lastW) < 1 && Math.abs(window.innerHeight - lastH) < 80) return;
    lastW = window.innerWidth; lastH = window.innerHeight;
    parts.forEach(p => p.layout());
  };
  window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { lastW = 0; relayout(); });
  relayout();
})();
