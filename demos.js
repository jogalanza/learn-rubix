/* Demo scripts. Each demo: setup (see makeStart), beats [{alg, text, repeat, gap, focus, hint, label}]. */
(function (root) {
  'use strict';
  var Cube = typeof require !== 'undefined' ? require('./engine.js') : root.Cube;
  var T = "R U R' U'", TD = "R' D' R D";
  var SR = "U R U' R' U' F' U F", SL = "U' L' U L U F U' F'";
  var YC = "F R U R' U' F'", C3 = "U R U' L' U R' U' L", E3 = "R U' R U R U R U' R' U' R2";

  function corner(alg, k) { return Cube.repeat(alg, k); }
  var D = {};

  D.pieces = { title: 'The 26 pieces', setup: {}, beats: [
    { gap: 0.55, text: 'A 3×3 is <b>26 visible pieces</b> around a hidden core. They come in exactly three kinds.' },
    { focus: { kind: 'center' }, text: '<b>6 centers</b>, one color each. They only spin in place and never trade spots. Each one names its face.' },
    { focus: { kind: 'edge' }, text: '<b>12 edges</b>, two colors each.' },
    { focus: { kind: 'corner' }, text: '<b>8 corners</b>, three colors each.' },
    { gap: 0, focus: { kind: 'center' }, alg: "R U F'", text: 'Turn anything you like. The centers keep their relative positions: white stays opposite yellow, green opposite blue, red opposite orange.' }
  ] };

  D.notation = { title: 'Face letters', setup: {}, beats: [
    { alg: 'U', hint: true, text: '<b>U</b> (Up): turn the top layer clockwise, as if you look down at it. The front row moves left.' },
    { alg: "U'", hint: true, text: "<b>U'</b> (U prime): the same face, counter-clockwise. The apostrophe means reverse." },
    { alg: 'R', hint: true, text: '<b>R</b> (Right): clockwise as you look at the right face. The front column moves up.' },
    { alg: "R'", hint: true, text: "<b>R'</b>: undo of R." },
    { alg: 'F', hint: true, text: '<b>F</b> (Front): clockwise as you look straight at the front.' },
    { alg: 'L', hint: true, text: '<b>L</b> (Left): clockwise as you look at the left face, so the front column moves down.' },
    { alg: 'D', hint: true, text: '<b>D</b> (Down): clockwise as you look at the bottom from below.' },
    { alg: 'B', hint: true, text: '<b>B</b> (Back): clockwise as you look at the back.' },
    { alg: 'R2', hint: true, text: '<b>R2</b>: a half turn. Direction does not matter.' }
  ] };

  D.rotations = { title: 'Turning the whole cube', setup: {}, beats: [
    { alg: 'y', text: '<b>y</b>: the whole cube turns like U. Nothing is scrambled; you just look from another side.' },
    { alg: 'x', text: '<b>x</b>: the whole cube turns like R.' },
    { alg: 'z', text: '<b>z</b>: the whole cube turns like F.' },
    { alg: "z' x' y'", text: 'Primes undo them. This is why you never need a left-handed copy of a recipe: turn the cube instead.' }
  ] };

  D.home = { title: 'Pieces have homes', setup: { then: TD }, focus: { home: [[1, 1, 1]] }, beats: [
    { focus: { home: [[1, 1, 1]] }, text: 'Find the <b>white-red-green</b> corner. It is out of place, at the bottom-front-right.' },
    { focus: { homeWithCenters: [1, 1, 1] }, text: 'Its home is where the <b>white, red and green centers</b> meet: top-front-right. Every piece has a home like this.' },
    { alg: Cube.repeat(TD, 5), focus: { home: [[1, 1, 1]] }, text: 'Five repeats of one short loop send it home. Step 7 explains why that always works.' }
  ] };

  D.undo = { title: 'Undo = reverse order, flip each turn', setup: {}, beats: [
    { alg: "R U F", text: 'Three moves: R, U, F.' },
    { alg: "F' U' R'", text: "To undo, go <b>backwards</b> and flip each one: F' U' R'. Solved again." }
  ] };

  D.loop = { title: 'Every sequence is a loop', setup: {}, focus: { affected: T }, beats: [
    { alg: T, repeat: 6, label: true, text: "Repeat <b>R U R' U'</b>. Only the 7 glowing pieces ever move; the other 19 never budge." }
  ] };

  D.conj = { title: 'Setup, trigger, undo', setup: {}, beats: [
    { focus: { affected: T }, text: "The trigger <b>R U R' U'</b> disturbs only these 7 pieces." },
    { alg: 'F', text: '<b>Setup:</b> a plain turn that moves a different group of pieces into the trigger’s zone.' },
    { alg: T, focus: { affected: T }, text: '<b>Trigger:</b> the same four moves, now acting on other pieces.' },
    { alg: "F'", focus: { affected: "F " + T + " F'" }, text: '<b>Undo the setup.</b> Same trick, aimed somewhere else. Still only 7 pieces differ.' }
  ] };

  D.crossA = { title: 'Cross edge from the bottom', setup: { then: 'F2 D' }, focus: { home: [[0, 1, 1]] }, beats: [
    { alg: "D'", hint: true, focus: { home: [[0, 1, 1]] }, text: 'White-green edge sits on the bottom, white facing down. Turn the bottom until its <b>green matches the green center</b>.' },
    { alg: 'F2', focus: { home: [[0, 1, 1]] }, text: 'Now a half turn of that face flies it up, white on top. Home.' }
  ] };
  D.crossB = { title: 'Cross edge from the middle', setup: { then: 'F' }, focus: { home: [[0, 1, 1]] }, beats: [
    { alg: "F'", hint: true, focus: { home: [[0, 1, 1]] }, text: 'White-green edge in the middle layer with white on the side. One turn of the face that lifts white up puts it home.' }
  ] };

  function cornerDemo(k, title, side) {
    return { title: title, setup: { then: Cube.repeat(TD, k) }, focus: { home: [[1, 1, 1]] }, beats: [
      { focus: { home: [[1, 1, 1]] }, text: 'The corner sits right under its slot with white facing <b>' + side + '</b>.' },
      { alg: TD, repeat: 6 - k, label: true, focus: { home: [[1, 1, 1]] }, text: "Repeat <b>R' D' R D</b> until white is on top. Ignore the mess below; it is part of the loop." }
    ] };
  }
  D.corner1 = cornerDemo(5, 'White faces right: 1 repeat', 'right');
  D.corner3 = cornerDemo(3, 'White faces down: 3 repeats', 'down');
  D.corner5 = cornerDemo(1, 'White faces front: 5 repeats', 'front');

  D.flip = { title: 'Flip the cube', setup: {}, beats: [
    { alg: 'x2', text: 'The solved white layer goes to the bottom. Nothing changed inside the puzzle, only your point of view. Now work on top of it.' }
  ] };
  D.midR = { title: 'Edge goes right', setup: { base: 'x2', undo: SR }, beats: [
    { focus: { affected: SR }, text: 'Top edge in front: its <b>front color matches the front center</b>, and its top color matches the <b>right</b> center. So its home is the front-right slot.' },
    { alg: "U R U' R'", text: 'First trigger: open the slot and tuck the edge beside it.' },
    { alg: "U' F' U F", text: 'Second trigger: mirror image on the front face closes the slot with the edge inside.' }
  ] };
  D.midL = { title: 'Edge goes left', setup: { base: 'x2', undo: SL }, beats: [
    { focus: { affected: SL }, text: 'Same idea mirrored: top color matches the <b>left</b> center. Swap R for L and flip every prime.' },
    { alg: "U' L' U L", text: 'Mirror of the first trigger.' },
    { alg: "U F U' F'", text: 'Mirror of the second trigger. The edge is home.' }
  ] };

  // yellow cross chain: dot -> L -> line -> cross
  var ycChain = YC + ' U2 ' + YC + ' ' + YC;
  D.ycross = { title: 'Yellow cross', setup: { base: 'x2', undo: ycChain }, beats: [
    { text: 'Yellow dot: no yellow edges on top. Run the same recipe each time.' },
    { alg: YC, text: "<b>F (R U R' U') F'</b>: the trigger wrapped in F … F'. Now an L shape." },
    { alg: 'U2', text: 'Turn the top so the L covers the <b>back and left</b>.' },
    { alg: YC, text: 'Same recipe again: now a horizontal line.' },
    { alg: YC, text: 'A line, left to right: once more and the cross is complete.' }
  ] };
  D.corners3 = { title: 'Cycle three corners', setup: { base: 'x2', undo: C3 }, beats: [
    { focus: { affected: C3 }, text: 'Three top corners are in the wrong slots. The front-right-top corner is already right: keep it there.' },
    { alg: C3, focus: { affected: C3 }, text: 'This recipe is a <b>3-cycle</b>: three corners rotate and everything else stays. Repeat it for the other direction.' }
  ] };
  D.edges3 = { title: 'Cycle three edges', setup: { base: 'x2', undo: E3 }, beats: [
    { focus: { affected: E3 }, text: 'Three top edges are misplaced; the back edge is right. Keep it at the back.' },
    { alg: E3, focus: { affected: E3 }, text: 'A <b>3-cycle of edges</b>. Do it twice to go the other way round.' }
  ] };

  // corner twist demo: built by simulation so the beats are guaranteed to work
  (function () {
    var twists = [[1, 1, 1, 1], [-1, 1, 1, 2], [-1, 1, -1, 1], [1, 1, -1, 2]];
    var st = Cube.makeStart({ base: 'x2', twist: twists });
    var s = st.state, beats = [];
    function yellowUp(pos) {
      var c = s.cubies.filter(function (c) { return c.pos.join() === pos.join(); })[0];
      return c.st.filter(function (t) { return t.c === 'Y'; })[0].n.join() === '0,1,0';
    }
    beats.push({ text: 'Corners are in the right slots but twisted. Aim one at the <b>front-right-top</b> and use the loop from step 7.' });
    for (var i = 0; i < 4; i++) {
      var n = 0;
      while (!yellowUp([1, 1, 1]) && n < 3) { n++; Cube.apply(s, TD + ' ' + TD); }
      if (n) beats.push({ alg: Cube.repeat(TD + ' ' + TD, n), text: 'Repeat the loop in pairs until yellow faces up (' + (2 * n) + ' times here). The layers below look wrecked; that is normal.' });
      else beats.push({ text: 'This corner is already yellow on top. Skip it.' });
      beats.push({ alg: 'U', text: 'Turn <b>only the top layer</b> to bring the next corner to the front-right.' });
      Cube.apply(s, 'U');
    }
    var k = 0; while (!Cube.sameState(s, st.ref) && k < 4) { Cube.apply(s, 'U'); k++; }
    if (k) beats.push({ alg: Cube.repeat('U', k), text: 'Final top turns line the top layer up with the sides. Solved.' });
    D.twist = { title: 'Twist the corners', setup: { base: 'x2', twist: twists }, beats: beats, _ok: Cube.sameState(s, st.ref) };
  })();

  var API = { DEMOS: D, T: T, TD: TD };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Demos = API;
})(typeof self !== 'undefined' ? self : this);
