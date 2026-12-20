/* Coach: a beginner-method solver that explains itself. Works on any cube state, relative to the centers. */
(function (root) {
  'use strict';
  var E = typeof require !== 'undefined' ? require('./engine.js') : root.Cube;
  var NAME = { W: 'white', Y: 'yellow', R: 'red', O: 'orange', G: 'green', B: 'blue' };
  var TD = "R' D' R D", SR = "U R U' R' U' F' U F", SL = "U' L' U L U F U' F'";
  var YC = "F R U R' U' F'", C3 = "U R U' L' U R' U' L", E3 = "R U' R U R U R U' R' U' R2";

  var STAGES = [
    { name: 'White cross', goal: 'Four white edges on top, each matching its side center.', why: 'Edges have two colors. Home is the slot between those two centers.' },
    { name: 'White corners', goal: 'Finish the whole white layer.', why: 'The loop R\' D\' R D only moves the slot corner in the top layer, so finished pieces stay put.' },
    { name: 'Flip', goal: 'Put the finished white layer on the bottom.', why: 'Turning the whole cube changes nothing inside the puzzle.' },
    { name: 'Middle layer', goal: 'Four middle edges without yellow.', why: 'Two mirrored triggers open the slot, drop the edge in, and close it.' },
    { name: 'Yellow cross', goal: 'Yellow edges all facing up.', why: 'The trigger wrapped in F ... F\' flips top edges and leaves the layers below alone.' },
    { name: 'Corner places', goal: 'Each top corner in the right slot, twist ignored.', why: 'A 3-cycle moves three corners and leaves one alone.' },
    { name: 'Corner twist', goal: 'All yellow stickers facing up.', why: 'The step 2 loop twists a corner in place; repeat it, then turn U for the next.' },
    { name: 'Last edges', goal: 'Cycle the last three edges.', why: 'A 3-cycle of edges leaves everything else alone.' }
  ];

  // ---------- center-relative helpers
  function fmap(s) { var m = {}; s.cubies.forEach(function (c) { if (c.kind === 'center') m[c.st[0].c] = c.st[0].n.slice(); }); return m; }
  function homePos(c, fm) { var p = [0, 0, 0]; c.st.forEach(function (t) { var n = fm[t.c]; p[0] += n[0]; p[1] += n[1]; p[2] += n[2]; }); return p; }
  function isHome(c, fm) { return c.pos.join() === homePos(c, fm).join() && c.st.every(function (t) { return t.n.join() === fm[t.c].join(); }); }
  function inPlace(c, fm) { return c.pos.join() === homePos(c, fm).join(); }
  function has(c, col) { return c.st.some(function (t) { return t.c === col; }); }
  function sel(s, kind, f) { return s.cubies.filter(function (c) { return c.kind === kind && f(c); }); }
  function wEdges(s) { return sel(s, 'edge', function (c) { return has(c, 'W'); }); }
  function wCorners(s) { return sel(s, 'corner', function (c) { return has(c, 'W'); }); }
  function mEdges(s) { return sel(s, 'edge', function (c) { return !has(c, 'W') && !has(c, 'Y'); }); }
  function yEdges(s) { return sel(s, 'edge', function (c) { return has(c, 'Y'); }); }
  function yCorners(s) { return sel(s, 'corner', function (c) { return has(c, 'Y'); }); }
  function pname(c) {
    var cs = c.st.map(function (t) { return t.c; });
    cs.sort(function (a, b) { return (a === 'W' || a === 'Y' ? 0 : 1) - (b === 'W' || b === 'Y' ? 0 : 1); });
    return cs.map(function (x) { return NAME[x]; }).join('-');
  }
  function eq(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }
  function allHome(arr, fm) { return arr.every(function (c) { return isHome(c, fm); }); }

  function done(s, k) {
    var fm = fmap(s);
    switch (k) {
      case 0: return allHome(wEdges(s), fm);
      case 1: return done(s, 0) && allHome(wCorners(s), fm);
      case 2: return done(s, 1) && eq(fm.W, [0, -1, 0]);
      case 3: return done(s, 2) && allHome(mEdges(s), fm);
      case 4: return done(s, 3) && yEdges(s).every(function (c) { return c.st.filter(function (t) { return t.c === 'Y'; })[0].n.join() === '0,1,0'; });
      case 5: return done(s, 4) && yCorners(s).every(function (c) { return inPlace(c, fm); });
      case 6: return done(s, 5) && allHome(yCorners(s), fm);
      case 7: return done(s, 6) && allHome(yEdges(s), fm);
    }
  }
  function currentStage(s) { if (E.isSolvedAny(s)) return 8; for (var k = 0; k < 8; k++) if (!done(s, k)) return k; return 8; }

  // ---------- subset search (bidirectional BFS on the tracked pieces only)
  var FACE_TOKS = (function () { var a = []; 'UDLRFB'.split('').forEach(function (f) { ['', "'", '2'].forEach(function (m) { a.push(E.parse(f + m)[0]); }); }); return a; })();
  function mvTracked(st, tok) {
    return st.map(function (p) {
      if (tok.l.indexOf(p.pos[tok.a]) < 0) return p;
      return { pos: E.rotN(p.pos, tok.a, tok.q), n: p.n.map(function (v) { return E.rotN(v, tok.a, tok.q); }) };
    });
  }
  function key(st) { return st.map(function (p) { return p.pos.join('') + '|' + p.n.map(function (v) { return v.join(''); }).join(','); }).join(';'); }
  function searchSubset(w, pieces, depthEach) {
    var fm = fmap(w);
    var start = pieces.map(function (c) { return { pos: c.pos.slice(), n: c.st.map(function (t) { return t.n.slice(); }) }; });
    var goal = pieces.map(function (c) { return { pos: homePos(c, fm), n: c.st.map(function (t) { return fm[t.c].slice(); }) }; });
    var ks = key(start), kg = key(goal);
    if (ks === kg) return [];
    var F = {}, B = {}; F[ks] = null; B[kg] = null;
    var fr = [start], br = [goal], fk = [ks], bk = [kg];
    function expand(front, keys, seen, other) {
      var nf = [], nk = [];
      for (var i = 0; i < front.length; i++) for (var j = 0; j < FACE_TOKS.length; j++) {
        var t = FACE_TOKS[j], ns = mvTracked(front[i], t), k = key(ns);
        if (k in seen) continue;
        seen[k] = { prev: keys[i], mv: t.name };
        if (k in other) return { meet: k };
        nf.push(ns); nk.push(k);
      }
      return { front: nf, keys: nk };
    }
    for (var d = 0; d < depthEach * 2; d++) {
      var r;
      if (fr.length <= br.length) { r = expand(fr, fk, F, B); if (r.meet) return path(r.meet, F, B); fr = r.front; fk = r.keys; }
      else { r = expand(br, bk, B, F); if (r.meet) return path(r.meet, F, B); br = r.front; bk = r.keys; }
      if (!fr.length && !br.length) break;
    }
    return null;
  }
  function path(meet, F, B) {
    var fwd = [], k = meet;
    while (F[k]) { fwd.unshift(F[k].mv); k = F[k].prev; }
    var bwd = []; k = meet;
    while (B[k]) { bwd.push(E.invert(B[k].mv)); k = B[k].prev; }
    return fwd.concat(bwd);
  }

  // ---------- plan builder
  function Planner(state) {
    this.w = E.clone(state); this.beats = [];
  }
  Planner.prototype.go = function (alg, text, ids, rep) {
    if (rep && rep > 1) alg = E.repeat(alg, rep);
    var b = { alg: alg || '', text: text };
    if (ids) b.focus = { ids: ids };
    this.beats.push(b);
    if (alg) E.apply(this.w, alg);
  };
  function turnSeq(k) { return k === 0 ? '' : k === 1 ? 'U' : k === 2 ? 'U2' : "U'"; }
  function ySeq(k) { return k === 0 ? '' : k === 1 ? 'y' : k === 2 ? 'y2' : "y'"; }

  function whiteTo(P, where) {
    var fm = fmap(P.w), want = where === 'top' ? [0, 1, 0] : [0, -1, 0];
    if (eq(fm.W, want)) return;
    var opts = ['x', "x'", 'x2', 'z', "z'", 'z2'];
    for (var i = 0; i < opts.length; i++) { var t = E.clone(P.w); E.apply(t, opts[i]); if (eq(fmap(t).W, want)) { P.go(opts[i], 'Turn the whole cube so the <b>white</b> center is ' + (where === 'top' ? 'on top' : 'on the bottom') + '.'); return; } }
  }
  // rotate with y until pred(w) holds; returns true if found
  function yUntil(P, pred, text) {
    for (var k = 0; k < 4; k++) { var t = E.clone(P.w); E.apply(t, ySeq(k)); if (pred(t)) { if (k) P.go(ySeq(k), text); return true; } }
    return false;
  }
  function byId(w, id) { return w.cubies[id]; }

  // Stage 0: cross
  function planCross(P) {
    whiteTo(P, 'top');
    for (var guard = 0; guard < 8; guard++) {
      var fm = fmap(P.w), edges = wEdges(P.w);
      var bad = edges.filter(function (c) { return !isHome(c, fm); });
      if (!bad.length) return;
      var e = bad[0], good = edges.filter(function (c) { return isHome(c, fm); });
      var seq = searchSubset(P.w, good.concat([e]), 5);
      if (!seq) throw new Error('cross search failed');
      var other = e.st.filter(function (t) { return t.c !== 'W'; })[0].c;
      if (seq.length) P.go(seq.join(' '), 'Bring the <b>white-' + NAME[other] + '</b> edge home. These moves leave the finished cross edges alone.', [e.id].concat(good.map(function (c) { return c.id; })));
    }
  }
  // Stage 1: corners with the loop
  function planCorners(P) {
    whiteTo(P, 'top');
    for (var guard = 0; guard < 12; guard++) {
      var fm = fmap(P.w), bad = wCorners(P.w).filter(function (c) { return !isHome(c, fm); });
      if (!bad.length) return;
      var c = bad[0], id = c.id, nm = pname(c);
      var slotAtFront = function (t) { var cc = byId(t, id); return eq(homePos(cc, fmap(t)), [1, 1, 1]); };
      var posFront = function (t) { return eq(byId(t, id).pos, [1, 1, 1]); };
      if (c.pos[1] === 1 && !inPlace(c, fm) || (c.pos[1] === 1 && inPlace(c, fm))) {
        if (inPlace(c, fm)) {
          // in its slot but twisted: rotate so the slot is front-right, then loop
          yUntil(P, slotAtFront, 'Turn the cube so the <b>' + nm + '</b> corner’s home slot is at the front-right.');
        } else {
          yUntil(P, posFront, 'Turn the cube so the <b>' + nm + '</b> corner (stuck in the top layer) is at the front-right.');
          P.go(TD, 'Run the loop once to drop it into the bottom layer.', [id]);
        }
      }
      // now the corner is in the bottom layer or twisted in its slot
      if (byId(P.w, id).pos[1] === -1) {
        yUntil(P, slotAtFront, 'Turn the cube so the <b>' + nm + '</b> corner’s home slot is at the front-right.');
        var under = function (t) { return eq(byId(t, id).pos, [1, -1, 1]); };
        for (var k = 0; k < 4; k++) { var t = E.clone(P.w); E.apply(t, ['', 'D', 'D2', "D'"][k]); if (under(t)) { if (k) P.go(['', 'D', 'D2', "D'"][k], 'Turn the bottom until the corner is directly <b>under its slot</b>.', [id]); break; } }
      }
      var n = 0, tmp = E.clone(P.w);
      while (!isHome(byId(tmp, id), fmap(tmp)) && n < 6) { E.apply(tmp, TD); n++; }
      if (n) P.go(TD, 'Repeat <b>R\' D\' R D</b> until white is on top (<b>' + n + ' time' + (n > 1 ? 's' : '') + '</b> here). The loop always finishes.', [id], n);
    }
  }
  function planFlip(P) { whiteTo(P, 'bottom'); if (!eq(fmap(P.w).W, [0, -1, 0])) throw new Error('flip failed'); }

  // Stage 3: middle layer
  function planMiddle(P) {
    for (var guard = 0; guard < 24; guard++) {
      var fm = fmap(P.w), bad = mEdges(P.w).filter(function (c) { return !isHome(c, fm); });
      if (!bad.length) return;
      var top = bad.filter(function (c) { return c.pos[1] === 1; });
      if (top.length) {
        var e = top[0], id = e.id, nm = pname(e);
        var topSt = e.st.filter(function (t) { return t.n.join() === '0,1,0'; })[0];
        var sideSt = e.st.filter(function (t) { return t.n.join() !== '0,1,0'; })[0];
        // turn U until the edge sits above the center matching its side color
        var f = fm[sideSt.c], ok = false;
        for (var k = 0; k < 4; k++) { var t = E.clone(P.w); E.apply(t, turnSeq(k)); var ee = byId(t, id); if (eq(ee.pos, [f[0], 1, f[2]])) { if (k) P.go(turnSeq(k), 'Turn the top until the <b>' + nm + '</b> edge’s side color sits above its matching center.', [id]); ok = true; break; } }
        if (!ok) throw new Error('mid align');
        // rotate the cube so that center is in front
        yUntil(P, function (t) { return eq(fmap(t)[sideSt.c], [0, 0, 1]); }, 'Turn the cube so that center faces you.');
        var fm2 = fmap(P.w), right = eq(fm2[topSt.c], [1, 0, 0]);
        P.go(right ? SR : SL, right ? 'Its top color matches the <b>right</b> center, so it goes right: two triggers.' : 'Its top color matches the <b>left</b> center, so it goes left: the mirror image.', [id]);
      } else {
        var s0 = bad[0];
        yUntil(P, function (t) { return eq(byId(t, s0.id).pos, [1, 0, 1]); }, 'Turn the cube so the stuck edge is at the front-right.');
        P.go(SR, 'This edge is in the middle layer but wrong. Run the right recipe once to push it up to the top.', [s0.id]);
      }
    }
    throw new Error('middle layer did not finish');
  }
  // Stage 4: yellow cross
  function ups(w) {
    var r = [];
    [[0, 1, 1, 'F'], [1, 1, 0, 'R'], [0, 1, -1, 'B'], [-1, 1, 0, 'L']].forEach(function (p) {
      var c = w.cubies.filter(function (c) { return c.pos[0] === p[0] && c.pos[1] === 1 && c.pos[2] === p[2] && c.kind === 'edge'; })[0];
      if (c.st.some(function (t) { return t.c === 'Y' && t.n.join() === '0,1,0'; })) r.push(p[3]);
    });
    return r.join('');
  }
  function planYCross(P) {
    for (var guard = 0; guard < 5; guard++) {
      var u = ups(P.w);
      if (u.length === 4) return;
      var shape = u.length === 0 ? 'dot' : (u === 'RL' || u === 'FB') ? 'line' : 'L';
      var need = shape === 'line' ? 'RL' : 'BL';
      var kk = 0;
      if (shape !== 'dot') for (var k = 0; k < 4; k++) { var t = E.clone(P.w); E.apply(t, turnSeq(k)); var uu = ups(t); if (uu.split('').sort().join('') === need.split('').sort().join('')) { kk = k; break; } }
      var txt = shape === 'dot' ? 'Yellow <b>dot</b>: run the recipe from anywhere.' : shape === 'L' ? 'Yellow <b>L</b>: turn the top so the L covers the back and left, then run the recipe.' : 'Yellow <b>line</b>: turn the top so it runs left to right, then run the recipe.';
      P.go((kk ? turnSeq(kk) + ' ' : '') + YC, txt);
    }
    throw new Error('ycross');
  }
  // Stage 5: corner places
  function planCornerPlaces(P) {
    for (var guard = 0; guard < 8; guard++) {
      var fm = fmap(P.w), yc = yCorners(P.w);
      if (yc.every(function (c) { return inPlace(c, fm); })) return;
      var best = null;
      for (var k = 0; k < 4; k++) {
        var t = E.clone(P.w); E.apply(t, turnSeq(k)); var f2 = fmap(t), n = yCorners(t).filter(function (c) { return inPlace(c, f2); }).length;
        var score = n === 4 ? 100 : n === 1 ? 50 : n === 0 ? 10 : 1;
        if (!best || score > best.score) best = { k: k, n: n, score: score };
      }
      if (best.k) P.go(turnSeq(best.k), 'Turn the top layer to line up as many corners as possible.');
      fm = fmap(P.w);
      var okc = yCorners(P.w).filter(function (c) { return inPlace(c, fm); });
      if (okc.length === 4) return;
      if (okc.length === 1) {
        var id = okc[0].id;
        yUntil(P, function (t) { return eq(byId(t, id).pos, [1, 1, 1]); }, 'Turn the cube so the one correct corner is at the front-right-top.');
        P.go(C3, 'Run the corner 3-cycle: it rotates the other three corners and leaves this one alone.', [id]);
      } else P.go(C3, 'No corner is placed yet. Run the 3-cycle once, then look again.');
    }
    throw new Error('corner places');
  }
  // Stage 6: twist corners
  function planTwist(P) {
    P.go('', 'Aim a twisted corner at the <b>front-right-top</b>, repeat the loop in pairs until yellow is up, then turn <b>only U</b> for the next one.');
    for (var i = 0; i < 4; i++) {
      var c = P.w.cubies.filter(function (c) { return c.pos.join() === '1,1,1'; })[0];
      var yup = function (cc) { return cc.st.filter(function (t) { return t.c === 'Y'; })[0].n.join() === '0,1,0'; };
      var n = 0, tmp = E.clone(P.w);
      var cur = function () { return tmp.cubies.filter(function (c) { return c.pos.join() === '1,1,1'; })[0]; };
      while (!yup(cur()) && n < 3) { E.apply(tmp, TD + ' ' + TD); n++; }
      if (n) P.go(TD + ' ' + TD, 'Yellow is not up here. Repeat the loop in pairs (<b>' + (2 * n) + ' times</b>). The layers below look wrecked; that is normal.', [c.id], n);
      else P.go('', 'This corner already has yellow on top. Skip it.', [c.id]);
      P.go('U', 'Turn <b>only the top layer</b> to bring the next corner to the front-right.');
    }
    var fm = fmap(P.w);
    for (var k = 0; k < 4; k++) { var t = E.clone(P.w); E.apply(t, turnSeq(k)); var f2 = fmap(t); if (allHome(yCorners(t), f2)) { if (k) P.go(turnSeq(k), 'Last, turn the top to line the corners up with the sides.'); return; } }
    throw new Error('twist align');
  }
  // Stage 7: edges
  function planEdges(P) {
    for (var guard = 0; guard < 6; guard++) {
      var fm = fmap(P.w), ye = yEdges(P.w);
      if (allHome(ye, fm)) return;
      var okc = ye.filter(function (c) { return inPlace(c, fm); });
      if (okc.length === 1) {
        var id = okc[0].id;
        yUntil(P, function (t) { return eq(byId(t, id).pos, [0, 1, -1]); }, 'Turn the cube so the one correct edge is at the back.');
        P.go(E3, 'Run the edge 3-cycle: it rotates the other three edges and leaves the back one alone.', [id]);
      } else P.go(E3, 'No edge is placed yet. Run the 3-cycle once, then look again.');
    }
    throw new Error('edges');
  }

  var RUN = [planCross, planCorners, planFlip, planMiddle, planYCross, planCornerPlaces, planTwist, planEdges];

  // Plan the current stage from the given state. Returns {stage, title, beats, end}
  function planNext(state) {
    var k = currentStage(state);
    if (k >= 8) return null;
    var P = new Planner(state);
    RUN[k](P);
    if (!done(P.w, k)) throw new Error('stage ' + k + ' incomplete');
    return { stage: k, title: STAGES[k].name, goal: STAGES[k].goal, why: STAGES[k].why, beats: P.beats, end: P.w };
  }
  function solveAll(state) { var s = E.clone(state), out = []; for (var g = 0; g < 12; g++) { var p = planNext(s); if (!p) return out; out.push(p); s = p.end; } throw new Error('no progress'); }

  var API = { STAGES: STAGES, currentStage: currentStage, done: done, planNext: planNext, solveAll: solveAll };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Coach = API;
})(typeof self !== 'undefined' ? self : this);
