/* Cube engine: state, moves, and SVG rendering. Works in the browser and in Node. */
(function (root) {
  'use strict';

  var COLORS = { W: '#f4f4ef', Y: '#ffd400', G: '#1fa24f', B: '#1a5fd0', R: '#d9302c', O: '#ff7f1e' };

  // ---------- vector helpers (axis 0=x, 1=y, 2=z; +y up, +z toward viewer, +x right)
  function rot90(v, a) {
    var x = v[0], y = v[1], z = v[2];
    var r = a === 0 ? [x, -z, y] : a === 1 ? [z, y, -x] : [-y, x, z];
    return [r[0] + 0, r[1] + 0, r[2] + 0];
  }
  function rotN(v, a, n) {
    n = ((n % 4) + 4) % 4;
    var r = v;
    for (var i = 0; i < n; i++) r = rot90(r, a);
    return r;
  }
  function rotAxis(v, a, t) {
    var c = Math.cos(t), s = Math.sin(t), x = v[0], y = v[1], z = v[2];
    if (a === 0) return [x, y * c - z * s, y * s + z * c];
    if (a === 1) return [x * c + z * s, y, -x * s + z * c];
    return [x * c - y * s, x * s + y * c, z];
  }

  // ---------- state
  function solved() {
    var cubies = [], id = 0;
    for (var x = -1; x <= 1; x++) for (var y = -1; y <= 1; y++) for (var z = -1; z <= 1; z++) {
      if (!x && !y && !z) continue;
      var st = [];
      if (x) st.push({ n: [x, 0, 0], n0: [x, 0, 0], c: x > 0 ? 'R' : 'O' });
      if (y) st.push({ n: [0, y, 0], n0: [0, y, 0], c: y > 0 ? 'W' : 'Y' });
      if (z) st.push({ n: [0, 0, z], n0: [0, 0, z], c: z > 0 ? 'G' : 'B' });
      cubies.push({ id: id++, home: [x, y, z], pos: [x, y, z], st: st, kind: st.length === 3 ? 'corner' : st.length === 2 ? 'edge' : 'center' });
    }
    return { cubies: cubies };
  }
  function clone(s) {
    return { cubies: s.cubies.map(function (c) {
      return { id: c.id, home: c.home, kind: c.kind, pos: c.pos.slice(), st: c.st.map(function (t) { return { n: t.n.slice(), n0: t.n0, c: t.c }; }) };
    }) };
  }

  // ---------- moves
  var MOVES = {
    U: { a: 1, l: [1], d: -1 }, D: { a: 1, l: [-1], d: 1 },
    R: { a: 0, l: [1], d: -1 }, L: { a: 0, l: [-1], d: 1 },
    F: { a: 2, l: [1], d: -1 }, B: { a: 2, l: [-1], d: 1 },
    M: { a: 0, l: [0], d: 1 }, E: { a: 1, l: [0], d: 1 }, S: { a: 2, l: [0], d: -1 },
    x: { a: 0, l: [-1, 0, 1], d: -1 }, y: { a: 1, l: [-1, 0, 1], d: -1 }, z: { a: 2, l: [-1, 0, 1], d: -1 }
  };
  function parse(str) {
    if (!str) return [];
    return str.trim().split(/\s+/).filter(Boolean).map(function (t) {
      var m = /^([UDLRFBMESxyz])(2'?|')?$/.exec(t);
      if (!m) throw new Error('bad move ' + t);
      var mv = MOVES[m[1]];
      var q = m[2] ? (m[2][0] === '2' ? 2 : -mv.d) : mv.d;
      return { name: t, a: mv.a, l: mv.l, q: q };
    });
  }
  function inLayer(c, tok) { return tok.l.indexOf(c.pos[tok.a]) >= 0; }
  function applyTok(s, tok) {
    s.cubies.forEach(function (c) {
      if (!inLayer(c, tok)) return;
      c.pos = rotN(c.pos, tok.a, tok.q);
      c.st.forEach(function (t) { t.n = rotN(t.n, tok.a, tok.q); });
    });
  }
  function apply(s, alg) { parse(alg).forEach(function (t) { applyTok(s, t); }); return s; }
  function invertName(n) { return n.slice(-1) === '2' ? n : n.slice(-1) === "'" ? n.slice(0, -1) : n + "'"; }
  function invert(alg) {
    return alg.trim().split(/\s+/).filter(Boolean).reverse().map(invertName).join(' ');
  }
  function repeat(alg, n) { var a = []; for (var i = 0; i < n; i++) a.push(alg); return a.join(' '); }

  function atHome(c) {
    if (c.pos[0] !== c.home[0] || c.pos[1] !== c.home[1] || c.pos[2] !== c.home[2]) return false;
    return c.st.every(function (t) { return t.n[0] === t.n0[0] && t.n[1] === t.n0[1] && t.n[2] === t.n0[2]; });
  }
  function displaced(s) { return s.cubies.filter(function (c) { return !atHome(c); }).map(function (c) { return c.id; }); }
  function idAtHome(home) {
    var s = solved();
    for (var i = 0; i < s.cubies.length; i++) { var h = s.cubies[i].home; if (h[0] === home[0] && h[1] === home[1] && h[2] === home[2]) return s.cubies[i].id; }
    return -1;
  }
  function isSolvedAny(s) {
    // solved as a whole cube, even if rotated: every face shows one color
    var seen = {};
    for (var i = 0; i < s.cubies.length; i++) for (var j = 0; j < s.cubies[i].st.length; j++) {
      var t = s.cubies[i].st[j], k = t.n.join(',');
      if (seen[k] && seen[k] !== t.c) return false;
      seen[k] = t.c;
    }
    return true;
  }

  // ---------- rendering
  var AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function tangents(n) {
    if (n[0]) return [[0, 1, 0], [0, 0, 1]];
    if (n[1]) return [[1, 0, 0], [0, 0, 1]];
    return [[1, 0, 0], [0, 1, 0]];
  }
  function viewFn(yaw, pitch) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return function (v) {
      var x = cy * v[0] + sy * v[2], y = v[1], z = -sy * v[0] + cy * v[2];
      return [x, cp * y - sp * z, sp * y + cp * z];
    };
  }
  function shade(hex, f) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    r = Math.round(r * f); g = Math.round(g * f); b = Math.round(b * f);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function fx(n) { return Math.round(n * 10) / 10; }

  // opts: yaw, pitch, gap, anim {a, q, t, layers:[...]}, focus (array of ids or null), hotLayer (bool)
  function renderCube(s, o) {
    o = o || {};
    var view = viewFn(o.yaw, o.pitch), D = 11, F = o.focal || 520;
    var gap = o.gap || 0, sp = 1 + gap;
    var anim = o.anim || null, focus = o.focus ? o.focus.reduce(function (m, i) { m[i] = 1; return m; }, {}) : null;
    var faces = [];
    s.cubies.forEach(function (c) {
      var moving = anim && anim.l.indexOf(c.pos[anim.a]) >= 0;
      var ang = moving ? anim.q * Math.PI / 2 * anim.t : 0;
      var dim = false, lit = false;
      if (focus) { lit = !!focus[c.id]; dim = !lit; }
      if (anim && anim.hint && !moving) dim = true;
      var C0 = [c.pos[0] * sp, c.pos[1] * sp, c.pos[2] * sp];
      AXES.forEach(function (n) {
        var sticker = null;
        for (var k = 0; k < c.st.length; k++) if (c.st[k].n[0] === n[0] && c.st[k].n[1] === n[1] && c.st[k].n[2] === n[2]) sticker = c.st[k];
        var tg = tangents(n);
        function pt(u, v, h) {
          var P = [C0[0] + n[0] * h + tg[0][0] * u + tg[1][0] * v,
                   C0[1] + n[1] * h + tg[0][1] * u + tg[1][1] * v,
                   C0[2] + n[2] * h + tg[0][2] * u + tg[1][2] * v];
          if (moving) P = rotAxis(P, anim.a, ang);
          return view(P);
        }
        var nn = moving ? rotAxis(n, anim.a, ang) : n;
        var vn = view(nn), ctr = pt(0, 0, 0.5);
        // back-face cull: normal must face the camera at (0,0,D)
        if (vn[0] * (0 - ctr[0]) + vn[1] * (0 - ctr[1]) + vn[2] * (D - ctr[2]) <= 0) return;
        function poly(h, e) {
          var pts = [pt(-e, -e, h), pt(e, -e, h), pt(e, e, h), pt(-e, e, h)];
          return pts.map(function (p) { var k = F / (D - p[2]); return fx(p[0] * k) + ',' + fx(-p[1] * k); }).join(' ');
        }
        var depth = Math.pow(ctr[0], 2) + Math.pow(ctr[1], 2) + Math.pow(D - ctr[2], 2);
        var light = Math.max(0, vn[0] * 0.25 + vn[1] * 0.7 + vn[2] * 0.65);
        var f = 0.62 + 0.38 * Math.min(1, light);
        var op = dim ? 0.22 : 1;
        var body = '<polygon points="' + poly(0.5, 0.5) + '" fill="' + shade('#1b1d23', 0.6 + 0.4 * f) + '" stroke="#0a0b0e" stroke-width="1.2" stroke-linejoin="round"' + (dim ? ' opacity="' + op + '"' : '') + '/>';
        var out = body;
        if (sticker) {
          var col = shade(COLORS[sticker.c], f);
          if (lit) out += '<polygon points="' + poly(0.5, 0.45) + '" fill="' + col + '" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round"/>';
          else out += '<polygon points="' + poly(0.5, 0.41) + '" fill="' + col + '" stroke="' + col + '" stroke-width="5" stroke-linejoin="round"' + (dim ? ' opacity="' + op + '"' : '') + '/>';
        }
        faces.push({ d: depth, s: out });
      });
    });
    faces.sort(function (a, b) { return b.d - a.d; });
    return faces.map(function (f) { return f.s; }).join('');
  }

  // flat map: 4x3 net. Returns inner SVG for viewBox 0 0 W H
  var NET = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
  var NET_CELL = 13, NET_GAP = 4, NET_W = 4 * 3 * 13 + 3 * 4, NET_H = 3 * 3 * 13 + 2 * 4;
  function faceCell(n, p) {
    var x = p[0], y = p[1], z = p[2];
    if (n[1] === 1) return ['U', x + 1, z + 1];
    if (n[1] === -1) return ['D', x + 1, 1 - z];
    if (n[2] === 1) return ['F', x + 1, 1 - y];
    if (n[2] === -1) return ['B', 1 - x, 1 - y];
    if (n[0] === 1) return ['R', 1 - z, 1 - y];
    return ['L', z + 1, 1 - y];
  }
  var LETTER = { '1,0,0': 'R', '-1,0,0': 'L', '0,1,0': 'U', '0,-1,0': 'D', '0,0,1': 'F', '0,0,-1': 'B' };
  function renderNet(s, focus, hint) {
    var fo = focus ? focus.reduce(function (m, i) { m[i] = 1; return m; }, {}) : null;
    var ho = hint ? hint.reduce(function (m, i) { m[i] = 1; return m; }, {}) : null, out = '', txt = '';
    s.cubies.forEach(function (c) {
      c.st.forEach(function (t) {
        var fc = faceCell(t.n, c.pos), o = NET[fc[0]];
        var x = o[0] * (3 * NET_CELL + NET_GAP) + fc[1] * NET_CELL, y = o[1] * (3 * NET_CELL + NET_GAP) + fc[2] * NET_CELL;
        var lit = fo && fo[c.id], hot = ho && ho[c.id];
        out += '<rect x="' + (x + 0.7) + '" y="' + (y + 0.7) + '" width="' + (NET_CELL - 1.4) + '" height="' + (NET_CELL - 1.4) + '" rx="2" fill="' + COLORS[t.c] + '"' +
          (fo && !lit ? ' opacity=".22"' : '') + (lit ? ' stroke="#111" stroke-width="2"' : hot ? ' stroke="#111" stroke-width="1.4"' : '') + '/>';
        if (lit) out += '<rect x="' + (x + 2.6) + '" y="' + (y + 2.6) + '" width="' + (NET_CELL - 5.2) + '" height="' + (NET_CELL - 5.2) + '" rx="1" fill="none" stroke="#fff" stroke-width="1.3"/>';
        if (hot) out += '<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (NET_CELL - 6) + '" height="' + (NET_CELL - 6) + '" rx="1" fill="none" stroke="#111" stroke-opacity=".55" stroke-width="1"/>';
        if (c.kind === 'center') txt += '<text x="' + (x + NET_CELL / 2) + '" y="' + (y + NET_CELL / 2 + 3.2) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#111" fill-opacity=".6" font-family="IBM Plex Mono,monospace">' + LETTER[t.n.join()] + '</text>';
      });
    });
    return out + txt;
  }

  // ---------- setups
  function twist(s, pos, k) {
    var c = s.cubies.filter(function (c) { return c.pos.join() === pos.join(); })[0];
    var sx = pos[0], sy = pos[1], sz = pos[2], p = sx * sy * sz > 0;
    for (var i = 0; i < k; i++) c.st.forEach(function (t) {
      var n = t.n;
      if (n[0]) t.n = p ? [0, sy, 0] : [0, 0, sz]; else if (n[1]) t.n = p ? [0, 0, sz] : [sx, 0, 0]; else t.n = p ? [sx, 0, 0] : [0, sy, 0];
    });
  }
  function sameState(a, b) {
    return a.cubies.every(function (c, i) { var d = b.cubies[i];
      return c.pos.join() === d.pos.join() && c.st.every(function (t, j) { return t.n.join() === d.st[j].n.join(); }); });
  }
  // setup: {base, twist:[[x,y,z,k]], undo, then}. Returns {state, ref}
  function makeStart(setup) {
    setup = setup || {};
    var s = solved(); if (setup.base) apply(s, setup.base);
    var ref = clone(s);
    (setup.twist || []).forEach(function (t) { twist(s, [t[0], t[1], t[2]], t[3]); });
    if (setup.undo) apply(s, invert(setup.undo));
    if (setup.then) apply(s, setup.then);
    return { state: s, ref: ref };
  }
  function diffIds(s, ref) {
    return s.cubies.filter(function (c, i) { var d = ref.cubies[i];
      return c.pos.join() !== d.pos.join() || c.st.some(function (t, j) { return t.n.join() !== d.st[j].n.join(); }); })
      .map(function (c) { return c.id; });
  }

  var API = {
    rotN: rotN,
    COLORS: COLORS, solved: solved, clone: clone, parse: parse, apply: apply, applyTok: applyTok, invert: invert, repeat: repeat,
    atHome: atHome, displaced: displaced, idAtHome: idAtHome, isSolvedAny: isSolvedAny, inLayer: inLayer,
    twist: twist, sameState: sameState, makeStart: makeStart, diffIds: diffIds, renderCube: renderCube, renderNet: renderNet, NET_W: NET_W, NET_H: NET_H
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Cube = API;
})(typeof self !== 'undefined' ? self : this);
