(function () {
  'use strict';
  var E = Cube, DEMOS = Demos.DEMOS;
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var cubeG = $('#cubeG'), netG = $('#netG'), cap = $('#capText'), badge = $('#badge'), count = $('#count');
  var S = { loadTok: 0, scramble: '', cube: E.solved(), ref: E.solved(), yaw: -0.62, pitch: 0.5, gap: 0, anim: null, focus: null,
    demoId: null, steps: [], i: 0, playing: false, busy: false, speed: 1, mode: '3d', hist: [], loopLabel: '' };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- drawing
  function draw() {
    if (S.mode === '3d') {
      cubeG.innerHTML = E.renderCube(S.cube, { yaw: S.yaw, pitch: S.pitch, gap: S.gap, focal: 600 / (1 + 0.85 * S.gap), anim: S.anim, focus: S.focus });
    } else {
      netG.innerHTML = E.renderNet(S.cube, S.focus, S.anim ? S.anim.ids : null);
    }
  }
  var pend = false;
  function req() { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; draw(); }); } }

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function dur(tok) { var base = reduce ? 40 : 560 / S.speed; return tok.q === 2 || tok.q === -2 ? base * 1.45 : base; }

  function animateTok(tok, hint) {
    return new Promise(function (res) {
      var ids = S.cube.cubies.filter(function (c) { return E.inLayer(c, tok); }).map(function (c) { return c.id; });
      var t0 = performance.now(), d = dur(tok);
      S.anim = { a: tok.a, q: tok.q, l: tok.l, t: 0, hint: !!hint, ids: ids };
      (function frame(now) {
        var t = Math.min(1, (now - t0) / d);
        S.anim.t = ease(t); draw();
        if (t < 1) requestAnimationFrame(frame);
        else { E.applyTok(S.cube, tok); S.anim = null; draw(); res(); }
      })(t0);
    });
  }
  function tweenGap(to) {
    return new Promise(function (res) {
      var from = S.gap, t0 = performance.now(), d = reduce ? 10 : 600;
      if (from === to) return res();
      (function f(now) { var t = Math.min(1, (now - t0) / d); S.gap = from + (to - from) * ease(t); draw(); if (t < 1) requestAnimationFrame(f); else res(); })(t0);
    });
  }

  // ---------- focus
  function resolveFocus(f) {
    if (!f) return null;
    if (f.ids) return f.ids.slice();
    if (f.kind) return S.cube.cubies.filter(function (c) { return c.kind === f.kind; }).map(function (c) { return c.id; });
    if (f.home) return f.home.map(function (h) { return E.idAtHome(h); });
    if (f.homeWithCenters) { var h = f.homeWithCenters; return [E.idAtHome(h), E.idAtHome([h[0], 0, 0]), E.idAtHome([0, h[1], 0]), E.idAtHome([0, 0, h[2]])]; }
    if (f.affected) { var t = E.clone(S.ref); E.apply(t, f.affected); return E.diffIds(t, S.ref); }
    return null;
  }

  // ---------- demo player
  function beatState(demo, b) {
    var focus = demo.focus || null, gap = 0;
    for (var k = 0; k <= b; k++) {
      if ('focus' in demo.beats[k]) focus = demo.beats[k].focus;
      if ('gap' in demo.beats[k]) gap = demo.beats[k].gap;
    }
    return { focus: focus, gap: gap };
  }
  function buildSteps(demo) {
    var steps = [];
    demo.beats.forEach(function (b, bi) {
      var reps = b.repeat || 1, toks = b.alg ? E.parse(b.alg) : [];
      if (!toks.length) { steps.push({ beat: bi, tok: null, first: true, rep: 0, reps: 1 }); return; }
      for (var r = 0; r < reps; r++) toks.forEach(function (t, ti) { steps.push({ beat: bi, tok: t, first: r === 0 && ti === 0, rep: r + 1, reps: reps }); });
    });
    return steps;
  }
  function setCaption(html, tok, step) {
    cap.innerHTML = html;
    badge.textContent = tok ? tok.name : '';
    badge.style.display = tok ? 'inline-flex' : 'none';
    var d = DEMOS[S.demoId];
    count.textContent = d ? (S.i + '/' + S.steps.length) : '';
    var lab = $('#loopLabel');
    lab.textContent = step && d && d.beats[step.beat].label && step.reps > 1 ? 'Repeat ' + step.rep + ' of ' + step.reps : '';
  }
  function applyBeatState(demo, b) {
    var st = beatState(demo, b);
    S.focus = resolveFocus(st.focus);
    return st.gap;
  }
  function reset() {
    var demo = DEMOS[S.demoId];
    if (!demo) { S.cube = E.solved(); S.ref = E.solved(); S.focus = null; S.gap = 0; S.hist = []; draw(); return; }
    var st = demo.start ? { state: E.clone(demo.start), ref: E.clone(demo.start) } : E.makeStart(demo.setup);
    S.cube = st.state; S.ref = st.ref; S.i = 0; S.gap = 0;
    S.focus = resolveFocus(demo.focus || null);
    setCaption('<b>' + demo.title + '.</b> Press play, or step through one move at a time.', null, null);
    draw(); syncButtons(); renderStages();
  }
  async function loadDemo(id, autoplay) {
    S.playing = false;
    while (S.busy) await sleep(30);
    var tok = ++S.loadTok;
    S.demoId = id; var demo = DEMOS[id];
    S.steps = buildSteps(demo); S.hist = [];
    reset();
    $$('.demo').forEach(function (b) { b.classList.toggle('on', b.dataset.demo === id); });
    if (autoplay) { await sleep(350); if (tok === S.loadTok) play(); }
  }
  async function forward(manual) {
    if (S.busy || !S.demoId || S.i >= S.steps.length) return;
    S.busy = true;
    var demo = DEMOS[S.demoId], step = S.steps[S.i], beat = demo.beats[step.beat];
    if (step.first) {
      var g = applyBeatState(demo, step.beat);
      setCaption(beat.text, step.tok, step);
      await tweenGap(g);
      if (!manual && S.playing) await sleep(reduce ? 50 : Math.min(4200, 700 + beat.text.replace(/<[^>]+>/g, '').length * 22) / S.speed);
    }
    if (step.tok) { badge.textContent = step.tok.name; badge.style.display = 'inline-flex'; await animateTok(step.tok, beat.hint); }
    S.i++;
    if (S.i >= S.steps.length) renderStages();
    count.textContent = S.i + '/' + S.steps.length;
    if (!step.first) setCaption(beat.text, step.tok, step);
    S.busy = false; syncButtons();
  }
  async function back() {
    if (S.busy || !S.demoId || S.i <= 0) return;
    S.playing = false; S.busy = true;
    var demo = DEMOS[S.demoId], step = S.steps[S.i - 1];
    if (step.tok) { var inv = E.parse(E.invert(step.tok.name))[0]; await animateTok(inv, false); }
    S.i--;
    if (S.i === 0) { var d0 = applyBeatState(demo, 0); await tweenGap(0); S.focus = resolveFocus(demo.focus || null); setCaption('<b>' + demo.title + '.</b> Back at the start.', null, null); draw(); }
    else {
      var prev = S.steps[S.i - 1], g = applyBeatState(demo, prev.beat);
      setCaption(demo.beats[prev.beat].text, prev.tok, prev); await tweenGap(g);
    }
    S.busy = false; syncButtons(); renderStages();
  }
  async function play() {
    if (!S.demoId || S.playing) return;
    if (S.i >= S.steps.length) { reset(); await sleep(300); }
    S.playing = true; syncButtons();
    while (S.playing && S.i < S.steps.length) { await forward(false); if (S.playing) await sleep(reduce ? 20 : 120 / S.speed); }
    S.playing = false; syncButtons();
  }
  function pause() { S.playing = false; syncButtons(); }
  function syncButtons() {
    $('#bPlay').textContent = S.playing ? 'Pause' : (S.demoId && S.i >= S.steps.length ? 'Replay' : 'Play');
    $('#bPlay').setAttribute('aria-pressed', S.playing ? 'true' : 'false');
    $('#bPlay').disabled = !S.demoId;
    $('#bNext').disabled = !S.demoId || S.i >= S.steps.length;
    $('#bPrev').disabled = !S.demoId || S.i <= 0;
    $('#bRestart').disabled = !S.demoId;
  }

  // ---------- free play
  async function perform(alg) {
    S.playing = false;
    while (S.busy) await sleep(30);
    if (S.demoId) { S.demoId = null; S.steps = []; S.i = 0; $$('.demo').forEach(function (b) { b.classList.remove('on'); }); S.focus = null; tweenGap(0); }
    S.busy = true;
    var toks = E.parse(alg);
    for (var k = 0; k < toks.length; k++) { await animateTok(toks[k], false); S.hist.push(toks[k].name); }
    setCaption('<b>Free play.</b> Moves so far: ' + (S.hist.length ? S.hist.slice(-14).join(' ') : 'none') + '.', toks[toks.length - 1], null);
    count.textContent = '';
    S.busy = false; syncButtons(); renderStages();
  }
  function scramble(custom) {
    S.playing = false; S.demoId = null; S.steps = []; S.i = 0; S.focus = null; S.gap = 0; S.hist = [];
    $$('.demo').forEach(function (b) { b.classList.remove('on'); });
    S.cube = E.solved(); var faces = 'UDLRFB', last = '', seq = [];
    if (custom) seq = custom.trim().split(/\s+/); else for (var i = 0; i < 22; i++) { var f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last); last = f; seq.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)]); }
    S.scramble = seq.join(' ');
    E.apply(S.cube, S.scramble);
    $('#scrambleText').textContent = S.scramble; $('#scrambleBox').classList.remove('hidden'); $('#scrambleBox').classList.add('flex');
    setCaption('<b>Scrambled.</b> Press <b>Show next step</b> and the coach will solve it one step at a time.', null, null);
    count.textContent = ''; badge.style.display = 'none'; draw(); syncButtons(); renderStages();
  }
  async function undoOne() {
    if (S.busy || !S.hist.length || S.demoId) return;
    var m = S.hist.pop(); S.busy = true;
    await animateTok(E.parse(E.invert(m))[0], false);
    setCaption('<b>Free play.</b> Moves so far: ' + (S.hist.length ? S.hist.slice(-14).join(' ') : 'none') + '.', null, null);
    S.busy = false; renderStages();
  }

  // ---------- coach
  var NAMES = null;
  function renderStages() {
    if (!window.Coach) return;
    var cur = Coach.currentStage(S.cube), ul = $('#stageList');
    ul.innerHTML = Coach.STAGES.map(function (st, k) {
      var cls = k < cur ? 'bg-primary text-primary-foreground' : k === cur ? 'bg-background ring-2 ring-primary text-foreground' : 'bg-muted text-muted-foreground';
      return '<li class="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium ' + cls + '"><span class="font-mono text-xs">' + (k < cur ? '\u2713' : (k + 1)) + '</span>' + st.name + '</li>';
    }).join('');
    var info = $('#stageInfo'), btn = $('#bCoach');
    if (cur >= 8) { info.innerHTML = '<div class="alert-title">Solved</div>Every piece is home. Scramble again to practice.'; btn.disabled = true; btn.textContent = 'Solved'; }
    else { var st = Coach.STAGES[cur]; info.innerHTML = '<div class="alert-title">Next: ' + (cur + 1) + '. ' + st.name + '</div>' + st.goal + ' <span class="text-muted-foreground">' + st.why + '</span>'; btn.disabled = false; btn.textContent = 'Show step ' + (cur + 1) + ': ' + st.name; }
  }
  async function coachNext() {
    S.playing = false;
    while (S.busy) await sleep(30);
    var plan;
    try { plan = Coach.planNext(S.cube); } catch (e) { setCaption('<b>The coach got stuck.</b> Press Reset and try another scramble.', null, null); return; }
    if (!plan) return;
    var beats = [{ alg: '', text: '<b>Step ' + (plan.stage + 1) + ': ' + plan.title + '.</b> ' + plan.goal + ' ' + plan.why }].concat(plan.beats);
    DEMOS.__coach = { title: 'Step ' + (plan.stage + 1) + ': ' + plan.title, beats: beats, start: E.clone(S.cube) };
    loadDemo('__coach', true);
  }
  function useOwn() {
    var v = $('#ownScramble').value.trim(), err = $('#ownErr');
    if (!/^([UDLRFB][2']?\s*)+$/.test(v)) { err.textContent = "Use only U D L R F B, with ' or 2 after a letter. Example: R U R' F2"; return; }
    err.textContent = ''; scramble(v);
  }
  function copyScramble() {
    var t = S.scramble, b = $('#bCopy');
    function ok() { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); }
    try { navigator.clipboard.writeText(t).then(ok, function () { b.textContent = 'Select and copy'; }); } catch (e) { b.textContent = 'Select and copy'; }
  }

  // ---------- wiring
  $$('.demo').forEach(function (b) { b.addEventListener('click', function () { loadDemo(b.dataset.demo, true); }); });
  $$('[data-mv]').forEach(function (b) { b.addEventListener('click', function () { perform(b.dataset.mv); }); });
  $('#bPlay').addEventListener('click', function () { S.loadTok++; S.playing ? pause() : play(); });
  $('#bNext').addEventListener('click', function () { S.loadTok++; pause(); forward(true); });
  $('#bPrev').addEventListener('click', function () { S.loadTok++; pause(); back(); });
  $('#bRestart').addEventListener('click', async function () { S.playing = false; while (S.busy) await sleep(30); reset(); });
  $('#speed').addEventListener('input', function (e) { S.speed = +e.target.value; });
  $('#bScramble').addEventListener('click', function () { scramble(); });
  $('#bCoach').addEventListener('click', coachNext);
  $('#bOwn').addEventListener('click', useOwn);
  $('#bCopy').addEventListener('click', copyScramble);
  $('#bUndo').addEventListener('click', undoOne);
  $('#bSolved').addEventListener('click', function () {
    S.playing = false; S.demoId = null; S.steps = []; S.hist = []; S.focus = null; S.gap = 0; S.cube = E.solved();
    $$('.demo').forEach(function (b) { b.classList.remove('on'); });
    setCaption('<b>Solved cube.</b> Press Scramble to practice, or pick a lesson.', null, null); badge.style.display = 'none'; $('#scrambleBox').classList.add('hidden'); draw(); syncButtons(); renderStages();
  });

  function setMode(m) {
    S.mode = m;
    $('#cube').style.display = m === '3d' ? 'block' : 'none';
    $('#net').style.display = m === '2d' ? 'block' : 'none';
    $$('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
    $('#viewBtns').style.visibility = m === '3d' ? 'visible' : 'hidden';
    try { localStorage.setItem('cubeMode', m); } catch (e) {}
    draw();
  }
  $$('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  $('#vReset').addEventListener('click', function () { S.yaw = -0.62; S.pitch = 0.5; draw(); });
  $('#vUnder').addEventListener('click', function () { S.pitch = -0.5; draw(); });
  $('#vBack').addEventListener('click', function () { S.yaw = 2.5; S.pitch = 0.5; draw(); });

  // drag to rotate
  var drag = null, svg = $('#cube');
  svg.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', function (e) {
    if (!drag) return;
    S.yaw += (e.clientX - drag.x) * 0.012; S.pitch = Math.max(-1.35, Math.min(1.35, S.pitch + (e.clientY - drag.y) * 0.012));
    drag = { x: e.clientX, y: e.clientY }; req();
  });
  function endDrag() { drag = null; }
  svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

  var saved = 'ontouchstart' in window ? '3d' : '3d';
  try { saved = localStorage.getItem('cubeMode') || saved; } catch (e) {}
  setMode(saved === '2d' ? '2d' : '3d');
  loadDemo('pieces', false).then(function () {
    setCaption('<b>Start here.</b> Press <b>Scramble</b> in the Coach card, then <b>Show next step</b>. Or press Play to see how the pieces work.', null, null);
    $('#count').textContent = '';
  });
  renderStages();

  // install button + service worker (service workers are refused in some sandboxes, so this is best effort)
  var deferred = null, ib = $('#installBtn');
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; ib.classList.remove('hidden'); });
  ib.addEventListener('click', function () { if (deferred) { deferred.prompt(); deferred = null; ib.classList.add('hidden'); } });
  window.addEventListener('appinstalled', function () { ib.classList.add('hidden'); });
  try { if ('serviceWorker' in navigator && /^https:|^http:\/\/localhost/.test(location.href)) navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
  window.__cube = { S: S, loadDemo: loadDemo, perform: perform, setMode: setMode, scramble: scramble };
})();

// Theme toggle: Auto (follow system) -> Light -> Dark
(function(){
  const btn=document.getElementById('themeBtn'); if(!btn) return;
  const root=document.documentElement, meta=document.querySelector('meta[name="theme-color"]');
  const order=['auto','light','dark'], label={auto:'Theme: Auto',light:'Theme: Light',dark:'Theme: Dark'};
  let mode='auto'; try{ const t=localStorage.getItem('cube-theme'); if(t==='light'||t==='dark') mode=t; }catch(e){}
  function apply(){
    if(mode==='auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme',mode);
    btn.textContent=label[mode];
    const dark = mode==='dark' || (mode==='auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    if(meta) meta.setAttribute('content', dark?'#0b1220':'#2563eb');
  }
  btn.addEventListener('click',()=>{ mode=order[(order.indexOf(mode)+1)%3]; try{ mode==='auto'?localStorage.removeItem('cube-theme'):localStorage.setItem('cube-theme',mode);}catch(e){} apply(); });
  apply();
})();
