/* ============================================================
   ILUSTRACIONES ANIMADAS DE LOS EJERCICIOS (SVG propio)
   Cada ejercicio: figura en posición inicial (a) y final (b);
   se anima en bucle. Coral = músculo que trabaja.
   ============================================================ */
(() => {
  const W = 160;
  const mir = (s) => s.split(' ').map((p) => { const [x, y] = p.split(',').map(Number); return `${W - x},${y}`; }).join(' ');
  const mirP = ([x, y]) => [W - x, y];

  // c: '' extremidad · 't' tronco · 'h' extremidad trabajando · 'm' pieza de máquina que se mueve · 'bk' extremidad del fondo
  const ILL = {
    chestpress: {
      mach: '<rect x="42" y="28" width="9" height="46" rx="4"/><rect x="42" y="70" width="36" height="7" rx="3"/><path d="M47 77V100M30 100H132"/>',
      head: { a: [60, 28] },
      chains: [
        { c: 't', a: '58,68 58,38' },
        { c: '', a: '58,70 82,72 84,98' },
        { c: 'h', a: '59,43 47,53 70,45', b: '59,43 79,44 99,43' },
      ],
      grip: [{ a: [70, 45], b: [99, 43] }],
      mus: [{ a: [65, 47], rx: 6, ry: 5 }],
      arrow: 'M108 24h22M124 19l6 5-6 5',
    },
    incline: {
      mach: '<path d="M56 76 L38 30" stroke-width="9"/><rect x="44" y="70" width="34" height="7" rx="3"/><path d="M47 77V100M30 100H132"/>',
      head: { a: [45, 30] },
      chains: [
        { c: 't', a: '60,69 49,40' },
        { c: '', a: '60,71 84,72 86,98' },
        { c: 'h', a: '51,44 42,56 67,44', b: '51,44 72,30 90,16' },
      ],
      grip: [{ a: [67, 44], b: [90, 16] }],
      mus: [{ a: [57, 45], rx: 6, ry: 5 }],
      arrow: 'M104 34l18-16M114 17l8 1-1 8',
    },
    fly: {
      front: true,
      mach: '<rect x="68" y="30" width="24" height="46" rx="5"/><path d="M80 76V100M50 100H110"/>',
      head: { a: [80, 29] },
      chains: [
        { c: 't', a: '80,70 80,40' },
        { c: '', a: '75,72 72,98' },
        { c: 'h', a: '72,44 50,46 38,40', b: '72,44 64,52 76,50' },
      ],
      grip: [{ a: [38, 40], b: [76, 50] }],
      mus: [{ a: [75, 48], rx: 5, ry: 4 }],
      arrow: 'M36 18h18M48 13l6 5-6 5M124 18h-18M112 13l-6 5 6 5',
    },
    shoulderpress: {
      front: true,
      mach: '<rect x="68" y="34" width="24" height="42" rx="5"/><rect x="62" y="72" width="36" height="6" rx="3"/><path d="M80 78V100M50 100H110"/>',
      head: { a: [80, 30] },
      chains: [
        { c: 't', a: '80,70 80,41' },
        { c: '', a: '75,73 70,98' },
        { c: 'h', a: '71,45 57,56 57,38', b: '71,45 62,30 66,12' },
      ],
      grip: [{ a: [57, 38], b: [66, 12] }],
      mus: [{ a: [71, 45], rx: 5, ry: 5 }],
      arrow: 'M30 52V26M25 32l5-6 5 6',
    },
    lateral: {
      front: true,
      mach: '<rect x="68" y="34" width="24" height="42" rx="5"/><rect x="62" y="72" width="36" height="6" rx="3"/><path d="M80 78V100M50 100H110"/>',
      head: { a: [80, 30] },
      chains: [
        { c: 't', a: '80,70 80,41' },
        { c: '', a: '75,73 70,98' },
        { c: 'h', a: '71,45 67,62 71,74', b: '71,45 50,43 43,51' },
      ],
      grip: [{ a: [67, 62], b: [50, 43], r: 5 }],
      mus: [{ a: [71, 45], rx: 5, ry: 5 }],
      arrow: 'M28 66 Q22 48 34 34M29 37l5-3 1 6',
    },
    triceps: {
      mach: '<rect x="42" y="28" width="9" height="46" rx="4"/><rect x="42" y="70" width="36" height="7" rx="3"/><path d="M47 77V100M30 100H132"/>',
      head: { a: [60, 28] },
      chains: [
        { c: 't', a: '58,68 58,38' },
        { c: '', a: '58,70 82,72 84,98' },
        { c: 'h', a: '59,43 46,55 57,66', b: '59,43 57,62 60,82' },
      ],
      grip: [{ a: [57, 66], b: [60, 82] }],
      mus: [{ a: [52, 50], b: [58, 53], rx: 3.5, ry: 6 }],
      arrow: 'M100 40v24M95 58l5 6 5-6',
    },
    squat: {
      mach: '<path d="M54 100 L44 6" stroke-width="5"/><path d="M60 100 L118 95" stroke-width="5"/><path d="M30 100H132"/>',
      head: { a: [63, 11], b: [56, 36] },
      chains: [
        { c: 't', a: '70,52 65,20', b: '70,75 59,45' },
        { c: 'h', a: '70,52 75,75', b: '70,75 96,78' },
        { c: '', a: '75,75 79,97', b: '96,78 80,97' },
        { c: '', a: '65,23 75,30 70,20', b: '59,48 70,52 64,43' },
      ],
      mus: [{ a: [72, 63], b: [83, 76], rx: 5, ry: 7 }],
      arrow: 'M118 30v26M113 50l5 6 5-6',
    },
    legpress: {
      mach: '<path d="M60 80 L28 52" stroke-width="9"/><rect x="40" y="74" width="30" height="7" rx="3"/><path d="M52 81V100M24 100H136M116 22 L132 94" stroke-width="3"/>',
      head: { a: [30, 44] },
      chains: [
        { c: 't', a: '54,72 37,53' },
        { c: '', a: '39,56 47,66 55,68' },
        { c: 'h', a: '54,72 66,46', b: '54,72 82,54' },
        { c: '', a: '66,46 83,50', b: '82,54 108,40' },
        { c: 'm', a: '79,42 87,58', b: '104,32 112,48' },
      ],
      mus: [{ a: [60, 58], b: [68, 63], rx: 5, ry: 7 }],
      arrow: 'M86 78l20-12M99 64l7 2-2 7',
    },
    hipthrust: {
      mach: '<rect x="14" y="56" width="32" height="10" rx="3"/><path d="M20 66V100M40 66V100M10 100H140"/>',
      head: { a: [34, 52] },
      chains: [
        { c: 't', a: '44,60 68,80', b: '44,60 70,58' },
        { c: 'h', a: '68,80 90,62', b: '70,58 93,60' },
        { c: '', a: '90,62 93,98', b: '93,60 93,98' },
        { c: 'm', a: '60,74 76,74', b: '62,51 78,51' },
      ],
      mus: [{ a: [67, 84], b: [69, 63], rx: 6, ry: 5 }],
      arrow: 'M116 82V56M111 62l5-6 5 6',
    },
    legext: {
      mach: '<rect x="42" y="28" width="9" height="46" rx="4"/><rect x="42" y="70" width="40" height="7" rx="3"/><path d="M47 77V100M30 100H132"/>',
      head: { a: [60, 28] },
      chains: [
        { c: 't', a: '58,68 58,38' },
        { c: '', a: '59,43 66,56 72,66' },
        { c: 'h', a: '58,70 82,71' },
        { c: '', a: '82,71 84,96', b: '82,71 106,68' },
      ],
      grip: [{ a: [84, 92], b: [102, 68], r: 5 }],
      mus: [{ a: [70, 69], rx: 8, ry: 4 }],
      arrow: 'M112 94 Q124 82 118 66M114 70l4-4 3 6',
    },
    legcurl: {
      mach: '<rect x="18" y="66" width="96" height="8" rx="3"/><path d="M30 74V100M100 74V100M10 100H140"/>',
      head: { a: [24, 56] },
      chains: [
        { c: 't', a: '32,61 74,61' },
        { c: 'h', a: '74,62 100,63' },
        { c: '', a: '100,63 124,62', b: '100,63 110,40' },
        { c: '', a: '35,62 27,72 18,70' },
      ],
      grip: [{ a: [122, 58], b: [113, 41], r: 5 }],
      mus: [{ a: [87, 59], rx: 8, ry: 3.5 }],
      arrow: 'M136 54 Q134 32 116 26M120 23l-5 3 5 4',
    },
    abductor: {
      front: true,
      mach: '<rect x="68" y="32" width="24" height="42" rx="5"/><rect x="60" y="70" width="40" height="6" rx="3"/><path d="M80 76V100M44 100H116"/>',
      head: { a: [80, 29] },
      chains: [
        { c: 't', a: '80,70 80,40' },
        { c: '', a: '72,44 65,58 71,68' },
        { c: 'h', a: '75,73 68,86', b: '75,73 54,83' },
        { c: '', a: '68,86 68,100', b: '54,83 50,99' },
      ],
      grip: [{ a: [64, 84], b: [50, 82], r: 5 }],
      mus: [{ a: [71, 76], rx: 4, ry: 5 }],
      arrow: 'M42 60H24M30 55l-6 5 6 5M118 60h18M130 55l6 5-6 5',
    },
    calf: {
      mach: '<rect x="82" y="96" width="18" height="4" rx="1.5"/><path d="M30 100H132M58 8V100" stroke-width="4"/>',
      head: { a: [73, 13], b: [73, 8] },
      chains: [
        { c: 't', a: '76,52 74,22', b: '76,47 74,17' },
        { c: '', a: '76,52 78,73', b: '76,47 78,68' },
        { c: 'h', a: '78,73 79,94', b: '78,68 81,89' },
        { c: '', a: '79,94 92,95', b: '81,89 92,95' },
        { c: '', a: '74,25 66,35 68,24', b: '74,20 66,30 68,19' },
        { c: 'm', a: '62,22 84,22', b: '62,17 84,17' },
      ],
      mus: [{ a: [77, 83], b: [78, 78], rx: 3.5, ry: 7 }],
      arrow: 'M116 76V54M111 60l5-6 5 6',
    },
    pulldown: {
      front: true,
      mach: '<rect x="68" y="72" width="24" height="6" rx="3"/><rect x="62" y="64" width="36" height="5" rx="2.5"/><path d="M80 78V100M44 100H116"/>',
      head: { a: [80, 33] },
      chains: [
        { c: 't', a: '80,74 80,44' },
        { c: '', a: '75,74 68,98' },
        { c: 'h', a: '72,48 60,30 54,14', b: '72,48 62,62 60,46' },
      ],
      bar: { a: 14, b: 46, x1: 44 },
      mus: [{ a: [74, 58], rx: 4, ry: 8 }],
      arrow: 'M24 22v26M19 42l5 6 5-6',
    },
    row: {
      mach: '<rect x="68" y="34" width="7" height="30" rx="3"/><rect x="40" y="70" width="34" height="7" rx="3"/><path d="M57 77V100M30 100H132"/>',
      head: { a: [60, 30] },
      chains: [
        { c: 't', a: '58,70 59,40' },
        { c: '', a: '58,72 82,74 84,98' },
        { c: 'h', a: '59,45 77,47 95,48', b: '59,45 43,50 63,51' },
      ],
      grip: [{ a: [95, 48], b: [63, 51] }],
      mus: [{ a: [54, 52], rx: 4, ry: 9 }],
      arrow: 'M126 26h-22M110 21l-6 5 6 5',
    },
    pullover: {
      mach: '<rect x="42" y="28" width="9" height="46" rx="4"/><rect x="42" y="70" width="36" height="7" rx="3"/><path d="M47 77V100M30 100H132"/>',
      head: { a: [60, 28] },
      chains: [
        { c: 't', a: '58,68 58,38' },
        { c: '', a: '58,70 82,72 84,98' },
        { c: 'h', a: '59,43 51,26 46,10', b: '59,43 74,52 88,60' },
      ],
      grip: [{ a: [46, 10], b: [88, 60] }],
      mus: [{ a: [54, 54], rx: 4, ry: 9 }],
      arrow: 'M96 12 Q118 18 116 46M111 41l5 6 4-7',
    },
    curl: {
      mach: '<path d="M64 52 L90 66" stroke-width="8"/><path d="M82 66V100M42 70H74M30 100H132" stroke-width="5"/>',
      head: { a: [58, 28] },
      chains: [
        { c: 't', a: '56,68 57,38' },
        { c: '', a: '56,70 80,72 82,98' },
        { c: 'h', a: '58,43 78,56' },
        { c: '', a: '78,56 97,66', b: '78,56 82,36' },
      ],
      grip: [{ a: [97, 66], b: [82, 36] }],
      mus: [{ a: [68, 47], rx: 7, ry: 4 }],
      arrow: 'M118 70 Q122 44 100 30M104 26l-5 4 6 3',
    },
    reversefly: {
      front: true,
      mach: '<rect x="68" y="30" width="24" height="46" rx="5"/><path d="M80 76V100M50 100H110"/>',
      head: { a: [80, 29] },
      chains: [
        { c: 't', a: '80,70 80,40' },
        { c: '', a: '75,72 72,98' },
        { c: 'h', a: '72,44 64,52 76,50', b: '72,44 50,46 38,40' },
      ],
      grip: [{ a: [76, 50], b: [38, 40] }],
      mus: [{ a: [71, 44], rx: 5, ry: 4 }],
      arrow: 'M66 18H48M54 13l-6 5 6 5M94 18h18M106 13l6 5-6 5',
    },
  };

  const MAP = {
    a1: 'chestpress', a2: 'incline', a3: 'fly', a4: 'shoulderpress', a5: 'lateral', a6: 'triceps',
    b1: 'squat', b2: 'legpress', b3: 'hipthrust', b4: 'legext', b5: 'legcurl', b6: 'abductor', b7: 'calf',
    c1: 'pulldown', c2: 'row', c3: 'pulldown', c4: 'row', c5: 'pullover', c6: 'curl', c7: 'reversefly',
    d1: 'chestpress', d2: 'pulldown', d3: 'incline', d4: 'row', d5: 'lateral', d6: 'curl', d7: 'triceps',
  };

  const DUR = '2.8s';
  const SPL = 'calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"';
  const anim = (attr, a, b) => (b === undefined || a === b ? '' : `<animate attributeName="${attr}" dur="${DUR}" repeatCount="indefinite" values="${a};${b};${a}" ${SPL}/>`);
  const STYLE = { t: 'stroke="#F3EEE6" stroke-width="11"', '': 'stroke="#F3EEE6" stroke-width="7.5"', h: 'stroke="#F3EEE6" stroke-width="7.5"', m: 'stroke="#8F8796" stroke-width="5"', bk: 'stroke="#6E6875" stroke-width="7"' };

  function chainSvg(ch, back) {
    const b = ch.b || ch.a;
    const st = back ? STYLE.bk : STYLE[ch.c];
    return `<polyline points="${ch.a}" fill="none" ${st} stroke-linecap="round" stroke-linejoin="round">${anim('points', ch.a, b)}</polyline>`;
  }
  function dot(p, tag) {
    const a = p.a, b = p.b || p.a;
    const [ax, ay] = a, [bx, by] = b;
    if (tag === 'ellipse') return `<ellipse cx="${ax}" cy="${ay}" rx="${p.rx}" ry="${p.ry}" fill="#EA475C">${anim('cx', ax, bx)}${anim('cy', ay, by)}</ellipse>`;
    return `<circle cx="${ax}" cy="${ay}" r="${p.r || 4}" fill="#2A252E" stroke="#8F8796" stroke-width="3">${anim('cx', ax, bx)}${anim('cy', ay, by)}</circle>`;
  }
  function mirrorChain(ch) { return { c: ch.c, a: mir(ch.a), b: ch.b ? mir(ch.b) : undefined }; }
  function mirrorPt(p) { return Object.assign({}, p, { a: mirP(p.a), b: p.b ? mirP(p.b) : undefined }); }

  function exerciseSVG(exId) {
    const d = ILL[MAP[exId]]; if (!d) return '';
    let body = '';
    const chains = d.chains.slice(); const grips = (d.grip || []).slice(); const mus = (d.mus || []).slice();
    // en vista frontal se dibuja el lado derecho como espejo
    if (d.front) {
      chains.filter((c) => c.c !== 't').forEach((c) => chains.push(mirrorChain(c)));
      grips.slice().forEach((g) => grips.push(mirrorPt(g)));
      mus.slice().forEach((m) => mus.push(mirrorPt(m)));
    }
    const ha = d.head.a, hb = d.head.b || d.head.a;
    let bar = '';
    if (d.bar) {
      const x1 = d.bar.x1, x2 = W - x1;
      bar = `<line x1="${x1}" x2="${x2}" y1="${d.bar.a}" y2="${d.bar.a}" stroke="#8F8796" stroke-width="4.5" stroke-linecap="round">${anim('y1', d.bar.a, d.bar.b)}${anim('y2', d.bar.a, d.bar.b)}</line>
        <line x1="80" x2="80" y1="0" y2="${d.bar.a}" stroke="#5A5360" stroke-width="2">${anim('y2', d.bar.a, d.bar.b)}</line>`;
    }
    body += chains.filter((c) => c.c === 'm').map((c) => chainSvg(c)).join('');
    body += chains.filter((c) => c.c === 't').map((c) => chainSvg(c)).join('');
    body += `<circle cx="${ha[0]}" cy="${ha[1]}" r="7.5" fill="#F3EEE6">${anim('cx', ha[0], hb[0])}${anim('cy', ha[1], hb[1])}</circle>`;
    body += chains.filter((c) => c.c === '' || c.c === 'h').map((c) => chainSvg(c)).join('');
    body += mus.map((m) => dot(m, 'ellipse')).join('');
    body += bar + grips.map((g) => dot(g)).join('');
    return `<svg viewBox="0 0 ${W} 106" class="ill-svg" role="img" aria-label="Ilustración del ejercicio">
      <g fill="#3A3540" stroke="#4A4450" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d.mach}</g>
      ${body}
      <path d="${d.arrow}" fill="none" stroke="#EA475C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
    </svg>`;
  }

  window.exerciseSVG = exerciseSVG;
})();
