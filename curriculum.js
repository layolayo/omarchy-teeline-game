// =============================================================================
// TEELINE PRESS — STANDALONE UK TEELINE CURRICULUM DATA & ENGINE
// Zero-dependency ES module (importable by index.html and Node.js audit scripts)
// =============================================================================

function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

function resamplePolyline(pts, n = 40) {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
  const total = polylineLength(pts);
  if (total < 1e-5) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
  const step = total / (n - 1);
  const out = [[pts[0][0], pts[0][1]]];
  let acc = 0, prev = pts[0];
  for (let i = 1; i < pts.length; i++) {
    let curr = pts[i];
    let d = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    while (acc + d >= step && out.length < n) {
      const t = (step - acc) / d;
      const nx = prev[0] + (curr[0] - prev[0]) * t;
      const ny = prev[1] + (curr[1] - prev[1]) * t;
      out.push([nx, ny]);
      prev = [nx, ny];
      d = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
      acc = 0;
    }
    acc += d;
    prev = curr;
  }
  while (out.length < n) out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
  return out;
}

function catmullRom(t, p0, p1, p2, p3) {
  const v0 = (p2 - p0) * 0.5;
  const v1 = (p3 - p1) * 0.5;
  const t2 = t * t;
  const t3 = t * t2;
  return (2 * p1 - 2 * p2 + v0 + v1) * t3 + (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t2 + v0 * t + p1;
}

function smoothPath(ctrlPts, samples = 36) {
  if (ctrlPts.length <= 2) {
    const out = [];
    const [a, b] = ctrlPts;
    for (let i = 0; i < samples; i++) {
      const t = i / (samples - 1);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
  }
  const n = ctrlPts.length;
  const out = [];
  for (let i = 0; i < samples; i++) {
    const u = i / (samples - 1);
    const p = (n - 1) * u;
    const intPoint = Math.floor(p);
    let weight = p - intPoint;
    const idx = intPoint >= n - 1 ? n - 2 : intPoint;
    if (intPoint >= n - 1) weight = 1;
    const p0 = ctrlPts[idx === 0 ? 0 : idx - 1];
    const p1 = ctrlPts[idx];
    const p2 = ctrlPts[idx > n - 2 ? n - 1 : idx + 1];
    const p3 = ctrlPts[idx > n - 3 ? n - 1 : idx + 2];
    out.push([
      catmullRom(weight, p0[0], p1[0], p2[0], p3[0]),
      catmullRom(weight, p0[1], p1[1], p2[1], p3[1]),
    ]);
  }
  return out;
}

function circlePath(cx, cy, rx, ry, startAngle = Math.PI, sweeps = Math.PI * 2, samples = 36) {
  const out = [];
  for (let i = 0; i < samples; i++) {
    const a = startAngle - (i / (samples - 1)) * sweeps;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

function polyPath(verts, samples = 36) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < verts.length - 1; i++) {
    const len = Math.hypot(verts[i + 1][0] - verts[i][0], verts[i + 1][1] - verts[i][1]);
    segs.push({ a: verts[i], b: verts[i + 1], len, acc: total });
    total += len;
  }
  if (total < 1e-5) return [verts[0]];
  const out = [];
  for (let i = 0; i < samples; i++) {
    const d = (i / (samples - 1)) * total;
    let s = segs[segs.length - 1];
    for (const seg of segs) { if (d <= seg.acc + seg.len) { s = seg; break; } }
    const t = s.len > 1e-5 ? (d - s.acc) / s.len : 0;
    out.push([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]);
  }
  return out;
}

function joinPaths(...parts) {
  const merged = [];
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      if (merged.length > 0 && i === 0) {
        const last = merged[merged.length - 1];
        if (Math.hypot(last[0] - part[0][0], last[1] - part[0][1]) < 0.04) continue;
      }
      merged.push(part[i]);
    }
  }
  return resamplePolyline(merged, 48);
}

// =============================================================================
// UNIFIED TEELINE CURRICULUM SCHEMA (Single Source of Truth)
// Every entry (base sign or word) defines:
//   id, word, tokens, pos, tier, frequencyRank, familyRoot, skeletonHint, verified, source
// =============================================================================
const BASE_SIGN_SPECS = [
  // --- Beat 1 Core (Tier 1: T D H P R TH) ---
  {
    id: 'T', word: 'T', tokens: ['T'], pos: 'above', tier: 1, briefPrompt: 'TO',
    skeletonHint: 'Horizontal dash ABOVE the line', brief: 'Special form: "to"',
    dirHint: 'Left → right above the line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.65, 1.25], [0.65, 1.25]])],
  },
  {
    id: 'D', word: 'D', tokens: ['D'], pos: 'on', tier: 1, briefPrompt: 'DO / DAY',
    skeletonHint: 'Horizontal dash ON the baseline', brief: 'Special form: "do / day"',
    dirHint: 'Left → right along the baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.65, 0.02], [0.65, 0.02]])],
  },
  {
    id: 'H', word: 'H', tokens: ['H'], pos: 'on', tier: 1, briefPrompt: 'HE',
    skeletonHint: 'Tall vertical downstroke ON the line', brief: 'Special form: "he"',
    dirHint: 'Straight down, stopping on the baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[0, 1.65], [0, 0.0]])],
  },
  {
    id: 'P', word: 'P', tokens: ['P'], pos: 'through', tier: 1, briefPrompt: 'PEOPLE',
    skeletonHint: 'Tall vertical stroke CUTTING THROUGH the line', brief: 'Brief: "people / police"',
    dirHint: 'Straight down through the baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[0, 1.0], [0, -1.0]])],
  },
  {
    id: 'R', word: 'R', tokens: ['R'], pos: 'on', tier: 1, briefPrompt: 'ARE',
    skeletonHint: 'Long diagonal drawn UPWARDS from the line', brief: 'Always upwards! ("are / our")',
    mustRise: true, dirHint: 'Sweep upwards left → top-right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.68, 0.0], [0.68, 1.55]])],
  },
  {
    id: 'TH', word: 'TH', tokens: ['TH'], pos: 'on', tier: 1, briefPrompt: 'THE',
    skeletonHint: 'T above the line joined straight down into H', brief: 'Special form: "the"',
    dirHint: 'Flat right on the T-line, then straight down to baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.52, 1.28], [0.22, 1.28], [0.22, 0.0]], 40)],
  },
  // --- Beat 2 Curves & Arches (Tier 2: C S M N W SH L) ---
  {
    id: 'C', word: 'C', tokens: ['C'], pos: 'on', tier: 2, briefPrompt: 'CAN',
    skeletonHint: 'Open right-facing crescent on the line (also CK)', brief: 'Brief: "can / could"',
    dirHint: 'Start top-right, curve left & down-right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[0.36, 0.78], [-0.08, 0.72], [-0.36, 0.40], [-0.14, 0.06], [0.36, 0.08]])],
  },
  {
    id: 'S', word: 'S', tokens: ['S'], pos: 'on', tier: 2, briefPrompt: 'IS / SO',
    skeletonHint: 'Small closed circle on the line', brief: 'Brief: "is / his / so"',
    anyDir: true, dirHint: 'Small tidy circle sitting on the line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [circlePath(0, 0.28, 0.28, 0.28, Math.PI, Math.PI * 2)],
  },
  {
    id: 'M', word: 'M', tokens: ['M'], pos: 'on', tier: 2, briefPrompt: 'ME',
    skeletonHint: 'Wide single arch resting on the line', brief: 'Special form: "me / may"',
    dirHint: 'Arch smoothly left → right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.85, 0.02], [-0.42, 0.42], [0.0, 0.54], [0.42, 0.42], [0.85, 0.02]])],
  },
  {
    id: 'N', word: 'N', tokens: ['N'], pos: 'on', tier: 2, briefPrompt: 'IN',
    skeletonHint: 'Narrow rounded hook dropping to the line', brief: 'Special form: "in / not"',
    dirHint: 'Narrow arch up-right then drop straight to baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.30, 0.68], [-0.02, 0.94], [0.22, 0.70], [0.24, 0.34], [0.24, 0.0]])],
  },
  {
    id: 'W', word: 'W', tokens: ['W'], pos: 'on', tier: 2, briefPrompt: 'WE',
    skeletonHint: 'Wide shallow bowl on the line (reverse of M)', brief: 'Special form: "we"',
    dirHint: 'Wide gentle dip left → right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.88, 0.52], [-0.44, 0.14], [0.0, 0.02], [0.44, 0.14], [0.88, 0.52]])],
  },
  {
    id: 'SH', word: 'SH', tokens: ['SH'], pos: 'on', tier: 2, briefPrompt: null,
    skeletonHint: 'Longhand S-wave sitting on the line (H-digraph)', brief: 'Used for "sh" (since circle = S)',
    dirHint: 'Classic curved S shape resting on the baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[0.34, 0.92], [0.02, 0.98], [-0.28, 0.74], [0.04, 0.46], [0.32, 0.24], [0.02, 0.02], [-0.36, 0.08]])],
  },
  {
    id: 'L', word: 'L', tokens: ['L'], pos: 'on', tier: 2, briefPrompt: 'LETTER',
    skeletonHint: 'Tall boldly curved downward stroke on the line', brief: 'Brief: "letter / local"',
    dirHint: 'Start high right, sweep down-left & curl right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[0.32, 1.72], [-0.12, 1.15], [-0.38, 0.46], [-0.08, 0.03], [0.46, 0.22]])],
  },
  // --- Beat 3 Loops, Descenders & H-Blends (Tier 3: B F G J Q Z CH WH) ---
  {
    id: 'B', word: 'B', tokens: ['B'], pos: 'on', tier: 3, briefPrompt: 'BE',
    skeletonHint: 'Tall cursive b-loop resting on the line', brief: 'Brief: "be / been"',
    dirHint: 'Sweep down-left, loop round bottom-right & close', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[0.34, 1.76], [-0.04, 1.15], [-0.36, 0.46], [-0.10, 0.02], [0.42, 0.22], [0.36, 0.62], [-0.28, 0.50]])],
  },
  {
    id: 'F', word: 'F', tokens: ['F'], pos: 'on', tier: 3, briefPrompt: 'FOR',
    skeletonHint: 'Tall loop resting on the line (also PH / GH)', brief: 'Brief: "from / for"',
    dirHint: 'Rise right into a tall loop, drop back to baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.36, 0.02], [0.05, 0.72], [0.42, 1.44], [0.16, 1.62], [-0.18, 1.05], [-0.32, 0.45], [-0.36, 0.02]])],
  },
  {
    id: 'G', word: 'G', tokens: ['G'], pos: 'through', tier: 3, briefPrompt: 'GO',
    skeletonHint: 'Curved bowl cutting THROUGH the line', brief: 'Special form: "go"',
    dirHint: 'Arch up-right, then sweep down-left through the line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.34, 0.46], [0.16, 0.78], [0.46, 0.44], [0.12, -0.22], [-0.38, -0.98]])],
  },
  {
    id: 'J', word: 'J', tokens: ['J'], pos: 'through', tier: 3, briefPrompt: 'JUST',
    skeletonHint: 'Single downstroke THROUGH the line, curving left', brief: 'No loop or dot ("just / judge")',
    dirHint: 'Drop through the baseline and curve left at bottom', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[0.42, 0.98], [0.38, 0.10], [0.22, -0.68], [-0.14, -1.04], [-0.56, -1.10]])],
  },
  {
    id: 'Q', word: 'Q', tokens: ['Q'], pos: 'through', tier: 3, briefPrompt: 'QUITE',
    skeletonHint: 'Deep U-loop THROUGH the line (QU)', brief: 'Used for QU ("quite / question")',
    dirHint: 'Drop down through the line, loop right & rise back up', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.22, 0.68], [-0.36, -0.15], [-0.22, -0.92], [0.16, -0.82], [0.42, -0.05], [0.46, 0.68]])],
  },
  {
    id: 'Z', word: 'Z', tokens: ['Z'], pos: 'through', tier: 3, briefPrompt: null,
    skeletonHint: 'Small top loop slashing down-left through the line', brief: 'Start of words ("zero")',
    dirHint: 'Small loop on the right, then slash down-left below line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.26, 0.56], [0.16, 0.68], [0.36, 0.36], [0.08, -0.12], [-0.36, -0.68]])],
  },
  {
    id: 'CH', word: 'CH', tokens: ['CH'], pos: 'on', tier: 3, briefPrompt: null,
    skeletonHint: 'C-curve at top joined straight down into H', brief: 'H-digraph ("check / church")',
    dirHint: 'Curve C at top, then drop straight down to baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[0.05, 1.56], [-0.44, 1.38], [-0.12, 1.06], [0.24, 1.08]], 22),
      polyPath([[0.24, 1.08], [0.24, 0.0]], 20),
    )],
  },
  {
    id: 'WH', word: 'WH', tokens: ['WH'], pos: 'on', tier: 3, briefPrompt: null,
    skeletonHint: 'Shallow W-bowl at top joined straight down into H', brief: 'H-digraph ("what / when")',
    dirHint: 'Dip shallow W at top, then drop straight down to baseline', verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.76, 1.48], [-0.26, 1.12], [0.28, 1.36]], 22),
      polyPath([[0.28, 1.36], [0.28, 0.0]], 20),
    )],
  },
  // --- Beat 4 Vowels & Late Consonants (Tier 4: A E I O U K V Y X) ---
  {
    id: 'A', word: 'A', tokens: ['A'], pos: 'on', tier: 4, briefPrompt: null,
    skeletonHint: 'Small pointed peak of capital A on the line', brief: 'Full vowel A',
    dirHint: 'Up-right to a sharp peak, down-right to the line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.44, 0.02], [-0.02, 0.68], [0.44, 0.04]])],
  },
  {
    id: 'E', word: 'E', tokens: ['E'], pos: 'on', tier: 4, briefPrompt: null,
    skeletonHint: 'Small bottom-left L-corner of Roman E on the line', brief: 'Full vowel E',
    dirHint: 'Short vertical drop, then flat right on the line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.36, 0.66], [-0.34, 0.02], [0.42, 0.02]])],
  },
  {
    id: 'I', word: 'I', tokens: ['I'], pos: 'on', tier: 4, briefPrompt: 'I / EYE',
    skeletonHint: 'Sloped acute tick on the line (smaller than V)', brief: 'Special form: "I / eye"',
    dirHint: 'Short slash down-left to line, rebound up-right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[0.04, 0.56], [-0.30, 0.04], [0.40, 0.48]])],
  },
  {
    id: 'O', word: 'O', tokens: ['O'], pos: 'on', tier: 4, briefPrompt: 'OF (O)',
    skeletonHint: 'Short, shallow bottom curve of O on the line', brief: 'Smaller than W, wider than U',
    dirHint: 'Short gentle curve dipping down and up on the line', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.44, 0.30], [-0.20, 0.06], [0.0, 0.02], [0.20, 0.06], [0.44, 0.30]])],
  },
  {
    id: 'U', word: 'U', tokens: ['U'], pos: 'on', tier: 4, briefPrompt: 'YOU',
    skeletonHint: 'Small very narrow cup on the line (distinct from O)', brief: 'Special form: "you"',
    dirHint: 'Straight down, tight narrow base, straight back up', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.22, 0.56], [-0.20, 0.12], [0.0, 0.02], [0.20, 0.12], [0.22, 0.56]])],
  },
  {
    id: 'K', word: 'K', tokens: ['K'], pos: 'on', tier: 4, briefPrompt: 'LIKE',
    skeletonHint: 'Sharp right-hand angle < of capital K', brief: 'Brief: "kind / like"',
    dirHint: 'Slash down-left to vertex, then down-right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[0.34, 0.74], [-0.30, 0.36], [0.36, 0.02]])],
  },
  {
    id: 'V', word: 'V', tokens: ['V'], pos: 'on', tier: 4, briefPrompt: 'VERY',
    skeletonHint: 'Upright sharp V on the line (larger than I)', brief: 'Brief: "very / have"',
    dirHint: 'Steep down-right to sharp point, then straight up-right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.38, 0.82], [0.0, 0.02], [0.38, 0.82]])],
  },
  {
    id: 'Y', word: 'Y', tokens: ['Y'], pos: 'on', tier: 4, briefPrompt: null,
    skeletonHint: 'Longhand Y without the tail, resting on line', brief: 'Brief: "your / year"',
    dirHint: 'Dip down & up like U, then straight back down', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.34, 0.66], [-0.30, 0.14], [-0.04, 0.04], [0.24, 0.66], [0.28, 0.32], [0.32, 0.02]])],
  },
  {
    id: 'X', word: 'X', tokens: ['X'], pos: 'on', tier: 4, briefPrompt: null,
    skeletonHint: 'Two small crossing strokes on the line', brief: 'Only pen-lift letter (2 strokes)',
    dirHint: '1) Slash down-right  2) Lift pen, slash up-right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [
      polyPath([[-0.34, 0.64], [0.34, 0.04]], 24),
      polyPath([[-0.34, 0.04], [0.34, 0.64]], 24),
    ],
  },
];

// Hand-tuned verified signature outlines (Butler & Teeline Gold)
const HAND_WORD_SPECS = [
  // --- Beat 1 Continuous 1-Stroke Joins (taught FIRST before disjoined 2-stroke pairs) ---
  {
    id: 'HAT', word: 'HAT', tokens: ['H', 'T'], pos: 'on',
    skeletonHint: 'H + T joined (T & D share the same dash — keep flowing right off H!)',
    brief: 'Butler p. 12: context distinguishes hat/hit/hot/had',
    dirHint: 'Tall vertical H down to baseline, then slide flat right without lifting',
    verified: true, source: 'Butler p. 12',
    strokes: [polyPath([[-0.35, 1.56], [-0.35, 0.02], [0.68, 0.02]], 40)],
  },
  {
    id: 'TOP', word: 'TOP', tokens: ['T', 'P'], pos: 'through',
    skeletonHint: 'T + P (T above line → P straight through baseline)',
    brief: 'Butler Ex. 4: T-position + descender',
    dirHint: 'Draw T above the line, plunge straight down for P',
    verified: true, source: 'Butler Ex. 4',
    strokes: [joinPaths(
      polyPath([[-0.65, 1.15], [0.35, 1.15]], 20),
      polyPath([[0.35, 1.15], [0.35, -0.95]], 28),
    )],
  },
  {
    id: 'HER', word: 'HER', tokens: ['H', 'R'], pos: 'on',
    skeletonHint: 'H + R (H down to line, rebound sharply UP into R)',
    brief: 'Butler p. 8: also "here / hear"',
    dirHint: 'Drop H down to baseline, shoot sharply up-right for R',
    verified: true, source: 'Butler p. 8',
    strokes: [polyPath([[-0.54, 1.48], [-0.22, 0.02], [0.68, 1.44]], 40)],
  },
  {
    id: 'TO-THE', word: 'TO-THE', tokens: ['T', 'TH'], pos: 'on',
    skeletonHint: 'Word grouping: T above + TH drop',
    brief: 'Butler p. 19 & Teeline Gold Unit 5',
    dirHint: 'Flat T above line, dip slightly & drop straight down for THE',
    verified: true, source: 'Butler p. 19 & Teeline Gold Unit 5',
    strokes: [joinPaths(
      polyPath([[-0.74, 1.26], [-0.08, 1.26]], 16),
      smoothPath([[-0.08, 1.26], [0.10, 1.06], [0.32, 1.18]], 12),
      polyPath([[0.32, 1.18], [0.32, 0.0]], 20),
    )],
  },
  // --- Beat 1 Disjoined 2-Stroke Milestone Sequence (gated until continuous joining is established; introduced 1-by-1!) ---
  {
    id: 'TO-DO', word: 'TO-DO', tokens: ['T', '/', 'D'], equivTokens: ['SPECIAL:TD'], pos: 'above',
    orderedStrokes: true, tdPair: 'TD', disjoinOrder: 1,
    skeletonHint: 'TD: T on the T-line, then D tucked closely below & right (Butler p. 12 · 2 strokes)',
    brief: 'Butler p. 12: high start (T) + step closely DOWN (D) · also today/tide',
    dirHint: '1) Flat T on the T-line  2) Lift pen, tuck D closely just below & right',
    verified: true, source: 'Butler p. 12',
    strokes: [
      polyPath([[-0.76, 1.25], [0.10, 1.25]], 20),
      polyPath([[-0.08, 0.78], [0.78, 0.78]], 20),
    ],
  },
  {
    id: 'DATE', word: 'DATE', tokens: ['D', '/', 'T'], equivTokens: ['SPECIAL:DT'], pos: 'on',
    orderedStrokes: true, tdPair: 'DT', disjoinOrder: 2,
    skeletonHint: 'DT: D on the baseline, then T tucked closely above & right (Butler p. 12 · 2 strokes)',
    brief: 'Butler p. 12: baseline start (D) + step closely UP (T) · also debt/dot',
    dirHint: '1) Flat D on the baseline  2) Lift pen, tuck T closely just above & right',
    verified: true, source: 'Butler p. 12',
    strokes: [
      polyPath([[-0.76, 0.04], [0.10, 0.04]], 20),
      polyPath([[-0.08, 0.46], [0.78, 0.46]], 20),
    ],
  },
  {
    id: 'DID', word: 'DID', tokens: ['D', '/', 'D'], equivTokens: ['SPECIAL:DD'], pos: 'on',
    orderedStrokes: true, tdPair: 'DD', disjoinOrder: 3,
    skeletonHint: 'DD: D on the baseline, then second D tucked closely below the line (Butler p. 12 · 2 strokes)',
    brief: 'Butler p. 12: baseline start (D) + step closely DOWN below line (D) · also dead/dad',
    dirHint: '1) Flat D on the baseline  2) Lift pen, tuck second D closely just below the line',
    verified: true, source: 'Butler p. 12',
    strokes: [
      polyPath([[-0.76, 0.04], [0.10, 0.04]], 20),
      polyPath([[-0.08, -0.38], [0.78, -0.38]], 20),
    ],
  },
  {
    id: 'TIGHT', word: 'TIGHT', tokens: ['T', '/', 'T'], equivTokens: ['SPECIAL:TT'], pos: 'above',
    orderedStrokes: true, tdPair: 'TT', disjoinOrder: 4,
    skeletonHint: 'TT: T above the line, then second T tucked closely higher & right (Butler p. 12 · 2 strokes)',
    brief: 'Butler p. 12: high start (T) + step closely UP (T) · also taught/tot',
    dirHint: '1) Flat T above the line  2) Lift pen, tuck second T closely just above & right',
    verified: true, source: 'Butler p. 12',
    strokes: [
      polyPath([[-0.76, 0.92], [0.10, 0.92]], 20),
      polyPath([[-0.08, 1.38], [0.78, 1.38]], 20),
    ],
  },
  {
    id: 'RIGHT', word: 'RIGHT', tokens: ['R', '/', 'T'], pos: 'on',
    orderedStrokes: true, mustRiseFirst: true, disjoinHighT: true, disjoinOrder: 5,
    skeletonHint: 'R + DISJOINED T high (2 strokes!)',
    brief: 'Butler p. 12: disjoin T high after R',
    dirHint: '1) Upward R  2) Lift pen, dash T high',
    verified: true, source: 'Butler p. 12',
    strokes: [
      polyPath([[-0.76, 0.0], [0.06, 1.22]], 24),
      polyPath([[0.18, 1.24], [0.88, 1.24]], 20),
    ],
  },
  {
    id: 'RED', word: 'RED', tokens: ['R', '/', 'D'], pos: 'on',
    orderedStrokes: true, mustRiseFirst: true, disjoinLowD: true, disjoinOrder: 6,
    skeletonHint: 'R + DISJOINED D low (2 strokes!)',
    brief: 'Butler p. 12: disjoin D low after R',
    dirHint: '1) Upward R  2) Lift pen, dash D low',
    verified: true, source: 'Butler p. 12',
    strokes: [
      polyPath([[-0.76, 0.0], [0.06, 1.22]], 24),
      polyPath([[0.14, 0.36], [0.86, 0.36]], 20),
    ],
  },
  // --- Beat 2–4 Hand-Tuned Signature Words ---
  {
    id: 'SAME', word: 'SAME', tokens: ['S', 'M'], pos: 'on',
    skeletonHint: 'S + M (S circle written inside the M arch)',
    brief: 'Butler p. 11: also "some / seem"',
    dirHint: 'Small circle S on baseline, sweeping over into wide arch M',
    verified: true, source: 'Butler p. 11',
    strokes: [joinPaths(
      circlePath(-0.56, 0.24, 0.22, 0.22, Math.PI * 1.1, Math.PI * 2, 20),
      smoothPath([[-0.76, 0.16], [-0.32, 0.56], [0.24, 0.52], [0.76, 0.04]], 24),
    )],
  },
  {
    id: 'BAD', word: 'BAD', tokens: ['B', 'D'], pos: 'on',
    skeletonHint: 'B + D (tall B loop flowing straight right into D)',
    brief: 'Butler Ex. 3: also "bed / bid"',
    dirHint: 'Draw tall B loop on line, continue flat right for D',
    verified: true, source: 'Butler Ex. 3',
    strokes: [joinPaths(
      smoothPath([[0.04, 1.66], [-0.28, 1.06], [-0.56, 0.42], [-0.26, 0.02], [0.22, 0.24], [0.12, 0.56], [-0.38, 0.40], [-0.22, 0.04]], 28),
      polyPath([[-0.22, 0.04], [0.78, 0.04]], 18),
    )],
  },
  {
    id: 'FOR', word: 'FOR', tokens: ['F', 'R'], pos: 'on',
    skeletonHint: 'F + R (tall F loop rebounding straight UP into R)',
    brief: 'Also "far / fair / fire"',
    dirHint: 'Rise into F loop back to baseline, shoot up-right for R',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.56, 0.04], [-0.20, 0.78], [0.06, 1.44], [-0.20, 1.56], [-0.46, 0.96], [-0.56, 0.04]], 28),
      polyPath([[-0.56, 0.04], [0.68, 1.42]], 20),
    )],
  },
  {
    id: 'UP', word: 'UP', tokens: ['U', 'P'], pos: 'through',
    skeletonHint: 'U + P (narrow U plunging straight down through line)',
    brief: 'Butler p. 22: full U before P',
    dirHint: 'Draw narrow cup U on baseline, plunge down through line',
    verified: true, source: 'Butler p. 22',
    strokes: [joinPaths(
      smoothPath([[-0.30, 0.62], [-0.28, 0.14], [-0.04, 0.02], [0.20, 0.14], [0.22, 0.62]], 24),
      polyPath([[0.22, 0.62], [0.22, -1.0]], 24),
    )],
  },
  {
    id: 'ON', word: 'ON', tokens: ['O', 'N'], pos: 'on', briefPrompt: 'ON / ONE',
    skeletonHint: 'O + N (shallow O flowing straight down into N)',
    brief: 'Special form: "on / one"',
    dirHint: 'Short shallow O curve on line, then short vertical drop for N',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.46, 0.42], [-0.14, 0.16], [0.22, 0.36]], 20),
      polyPath([[0.22, 0.36], [0.22, -0.32]], 20),
    )],
  },
  {
    id: 'CAT', word: 'CAT', tokens: ['C', 'T'], pos: 'above',
    skeletonHint: 'C + T written ABOVE the line (T-position)',
    brief: 'Butler Ex. 4: raise C before T',
    dirHint: 'Draw C above the line, slide smoothly right into T',
    verified: true, source: 'Butler Ex. 4',
    strokes: [joinPaths(
      smoothPath([[-0.22, 1.54], [-0.66, 1.24], [-0.26, 0.88]], 22),
      polyPath([[-0.26, 0.88], [0.76, 0.88]], 22),
    )],
  },
  {
    id: 'CAR', word: 'CAR', tokens: ['C', 'R'], pos: 'on',
    skeletonHint: 'C + R (crescent C sweeping UPWARDS into R)',
    brief: 'Butler Ex. 9: drop middle A',
    dirHint: 'Draw C on baseline, shoot straight up-right for R',
    verified: true, source: 'Butler Ex. 9',
    strokes: [joinPaths(
      smoothPath([[-0.28, 0.74], [-0.72, 0.38], [-0.32, 0.04]], 22),
      polyPath([[-0.32, 0.04], [0.72, 1.38]], 26),
    )],
  },
  {
    id: 'DOG', word: 'DOG', tokens: ['D', 'G'], pos: 'through',
    skeletonHint: 'D + G (D on baseline → G cuts through line)',
    brief: 'Butler Ex. 8: "Look at the dog"',
    dirHint: 'Flat D on baseline, arch into G down-left through line',
    verified: true, source: 'Butler Ex. 8',
    strokes: [joinPaths(
      polyPath([[-0.82, 0.06], [0.10, 0.06]], 20),
      smoothPath([[0.10, 0.06], [0.56, 0.40], [0.68, 0.12], [0.28, -0.45], [-0.14, -1.02]], 28),
    )],
  },
  {
    id: 'TAKE', word: 'TAKE', tokens: ['T', 'K'], pos: 'above',
    skeletonHint: 'T + K (T above line → sharp K angle)',
    brief: 'Butler Ex. 8: "Take the book"',
    dirHint: 'Flat T above the line, slash down-left & down-right for K',
    verified: true, source: 'Butler Ex. 8',
    strokes: [joinPaths(
      polyPath([[-0.62, 1.24], [0.24, 1.24]], 20),
      polyPath([[0.24, 1.24], [-0.28, 0.78], [0.36, 0.42]], 28),
    )],
  },
  {
    id: 'BOOK', word: 'BOOK', tokens: ['B', 'K'], pos: 'on',
    skeletonHint: 'B + K (tall B-loop joined straight into K)',
    brief: 'Butler Ex. 8: continuous join',
    dirHint: 'Draw B loop, continue into sharp < angle K below',
    verified: true, source: 'Butler Ex. 8',
    strokes: [joinPaths(
      smoothPath([[0.18, 1.68], [-0.14, 1.10], [-0.42, 0.46], [-0.14, 0.04], [0.32, 0.24], [0.22, 0.56], [-0.26, 0.42]], 28),
      polyPath([[-0.26, 0.42], [0.34, 0.02]], 16),
    )],
  },
  {
    id: 'MAN', word: 'MAN', tokens: ['M', 'N'], pos: 'on',
    skeletonHint: 'M + N (wide M arch flowing into narrow N)',
    brief: 'Butler p. 15: man / men / main',
    dirHint: 'Draw wide arch M, then hook down for N',
    verified: true, source: 'Butler p. 15',
    strokes: [joinPaths(
      smoothPath([[-0.92, 0.04], [-0.42, 0.56], [0.12, 0.44], [0.38, 0.16]], 24),
      smoothPath([[0.38, 0.16], [0.68, 0.46], [0.82, 0.22], [0.82, -0.26]], 24),
    )],
  },
  {
    id: 'TEA', word: 'TEA', tokens: ['T', 'E'], pos: 'above',
    skeletonHint: 'T + short downward E-indicator (final vowel kept!)',
    brief: 'Butler p. 17: "te (tea or tee)"',
    dirHint: 'Flat T above the line, then tiny downward E-tick',
    verified: true, source: 'Butler p. 17',
    strokes: [polyPath([[-0.62, 1.24], [0.42, 1.24], [0.42, 0.84]], 40)],
  },
  {
    id: 'RAY', word: 'RAY', tokens: ['R', 'A'], pos: 'on', mustRiseFirst: true,
    skeletonHint: 'R + A-indicator (upward R + downward A tick)',
    brief: 'Butler p. 17: final vowel joined',
    dirHint: 'Sweep R upwards from baseline, short slash down-right',
    verified: true, source: 'Butler p. 17',
    strokes: [polyPath([[-0.68, 0.02], [0.34, 1.26], [0.76, 0.78]], 40)],
  },
  {
    id: 'NEWS', word: 'NEWS', tokens: ['N', 'W', 'S'], pos: 'on',
    skeletonHint: 'N + W + S (write W after vowel, S inside curve)',
    brief: 'Butler p. 25: "new / news"',
    dirHint: 'Hook & drop N, curve right into W, end with S circle inside',
    verified: true, source: 'Butler p. 25',
    strokes: [joinPaths(
      smoothPath([[-0.88, 0.68], [-0.62, 0.86], [-0.46, 0.56], [-0.46, 0.08]], 18),
      smoothPath([[-0.46, 0.08], [-0.08, 0.02], [0.34, 0.24], [0.58, 0.42]], 18),
      circlePath(0.46, 0.22, 0.20, 0.18, Math.PI * 0.25, Math.PI * 2, 18),
    )],
  },
  {
    id: 'PRESS', word: 'PRESS', tokens: ['P', 'R', 'S'], pos: 'through',
    skeletonHint: 'P + R + S (P through line → upward R → S circle)',
    brief: 'Butler p. 8 & 11: PR + S',
    dirHint: 'Plunge P through line, rebound UP-RIGHT for R, end with small S circle',
    verified: true, source: 'Butler p. 8 & 11',
    strokes: [joinPaths(
      polyPath([[-0.54, 0.88], [-0.54, -0.96]], 18),
      polyPath([[-0.54, -0.96], [0.42, 0.86]], 22),
      circlePath(0.62, 0.72, 0.20, 0.20, Math.PI * 0.85, Math.PI * 2, 18),
    )],
  },
  {
    id: 'POST', word: 'POST', tokens: ['P', 'S', 'T'], pos: 'through',
    skeletonHint: 'P + S + T (T & D share one dash after S · also posed/past)',
    brief: 'Butler p. 12: context tells T from D',
    dirHint: 'Plunge P through line, loop small S circle, slide right into T',
    verified: true, source: 'Butler p. 12',
    strokes: [joinPaths(
      polyPath([[-0.42, 0.94], [-0.42, -0.92]], 20),
      circlePath(-0.22, -0.78, 0.20, 0.20, Math.PI, Math.PI * 2, 18),
      polyPath([[-0.22, -0.58], [0.76, -0.58]], 18),
    )],
  },
  {
    id: 'PART', word: 'PART', tokens: ['P', 'R', '/', 'T'], pos: 'through',
    orderedStrokes: true, disjoinHighT: true,
    skeletonHint: 'P + R + DISJOINED T high (Butler p. 25 · 2 strokes!)',
    brief: 'Always disjoin T high after R',
    dirHint: '1) P through line rebounding UP into R  2) Lift pen, dash T high',
    verified: true, source: 'Butler p. 25',
    strokes: [
      joinPaths(
        polyPath([[-0.64, 0.88], [-0.64, -0.96]], 18),
        polyPath([[-0.64, -0.96], [0.22, 1.08]], 22),
      ),
      polyPath([[0.32, 1.18], [0.96, 1.18]], 18),
    ],
  },
  {
    id: 'STORY', word: 'STORY', tokens: ['S', 'T', 'R'], pos: 'on',
    skeletonHint: 'S + T + R (circle S → flat T → upward diagonal R)',
    brief: 'Also "star / stare / store"',
    dirHint: 'Small S circle, slide right for T, shoot UP-RIGHT for R',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      circlePath(-0.78, 0.28, 0.22, 0.22, Math.PI, Math.PI * 2, 18),
      polyPath([[-0.56, 0.28], [0.12, 0.28]], 14),
      polyPath([[0.12, 0.28], [0.88, 1.38]], 18),
    )],
  },
  {
    id: 'COURT', word: 'COURT', tokens: ['C', 'R', '/', 'T'], pos: 'on',
    orderedStrokes: true, disjoinHighT: true,
    skeletonHint: 'C + R + DISJOINED T high (Butler p. 25 "cart" · 2 strokes!)',
    brief: 'Also "cart / card (low D)"',
    dirHint: '1) Crescent C sweeping UP into R  2) Lift pen, dash T high',
    verified: true, source: 'Butler p. 25',
    strokes: [
      joinPaths(
        smoothPath([[-0.38, 0.68], [-0.82, 0.36], [-0.42, 0.04]], 20),
        polyPath([[-0.42, 0.04], [0.42, 1.24]], 22),
      ),
      polyPath([[0.48, 1.32], [1.06, 1.32]], 18),
    ],
  },
  {
    id: 'CLASS', word: 'CLASS', tokens: ['C', 'L', 'S'], pos: 'on',
    skeletonHint: 'C + L + S (Butler p. 21: raised C → sweeping L → S circle)',
    brief: 'Butler Ex. 8: "He is in the class"',
    dirHint: 'Curve C high, sweep tall L down to baseline, finish with small S circle',
    verified: true, source: 'Butler p. 21 & Ex. 8',
    strokes: [joinPaths(
      smoothPath([[-0.08, 1.66], [-0.52, 1.42], [-0.18, 1.08]], 18),
      smoothPath([[-0.18, 1.08], [-0.52, 0.48], [-0.18, 0.02], [0.34, 0.16]], 22),
      circlePath(0.46, 0.34, 0.20, 0.20, Math.PI * 1.3, Math.PI * 2, 18),
    )],
  },
  {
    id: 'LOCAL', word: 'LOCAL', tokens: ['L', 'C', 'L'], pos: 'on',
    skeletonHint: 'L + C + L (sweeping L → crescent C → curling L)',
    brief: 'Classic UK journalism outline',
    dirHint: 'Sweep tall L down, tuck into C, sweep out into second L',
    verified: true, source: 'Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.42, 1.62], [-0.82, 0.88], [-0.54, 0.22], [-0.12, 0.36]], 20),
      smoothPath([[-0.12, 0.36], [-0.34, 0.12], [0.06, -0.02]], 14),
      smoothPath([[0.06, -0.02], [0.44, 0.08], [0.84, 0.42]], 16),
    )],
  },
  {
    id: 'BLACK', word: 'BLACK', tokens: ['B', 'L', 'C'], pos: 'on',
    skeletonHint: 'B + L + C (Butler p. 6: C represents CK!)',
    brief: 'Also "block / bleak"',
    dirHint: 'Tall B loop → downward L curve → open crescent C',
    verified: true, source: 'Butler p. 6',
    strokes: [joinPaths(
      smoothPath([[-0.22, 1.68], [-0.62, 0.96], [-0.76, 0.42], [-0.42, 0.18], [-0.16, 0.48], [-0.58, 0.56]], 24),
      smoothPath([[-0.58, 0.56], [-0.26, 0.04], [0.22, 0.12]], 14),
      smoothPath([[0.58, 0.52], [0.20, 0.32], [0.58, 0.04]], 14),
    )],
  },
  {
    id: 'WORK', word: 'WORK', tokens: ['W', 'R', 'K'], pos: 'on',
    skeletonHint: 'W + R + K (shallow W → upward R → sharp K angle)',
    brief: 'Drop middle O · continuous 3-letter join',
    dirHint: 'Dip shallow W, shoot UP-RIGHT for R, slash < for K',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.98, 0.48], [-0.54, 0.04], [-0.14, 0.36]], 18),
      polyPath([[-0.14, 0.36], [0.54, 1.32]], 18),
      polyPath([[0.54, 1.32], [0.14, 0.84], [0.76, 0.52]], 18),
    )],
  },
  {
    id: 'CHECK', word: 'CHECK', tokens: ['CH', 'C'], pos: 'on',
    skeletonHint: 'CH + C (H-digraph CH + C for CK!)',
    brief: 'Also "cheek / chalk"',
    dirHint: 'Curve C at top, drop straight down H, finish with crescent C on line',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.12, 1.56], [-0.56, 1.36], [-0.22, 1.06], [0.06, 1.08]], 18),
      polyPath([[0.06, 1.08], [0.06, 0.14]], 16),
      smoothPath([[0.06, 0.14], [0.22, -0.02], [0.68, 0.06]], 16),
    )],
  },
  {
    id: 'WHAT', word: 'WHAT', tokens: ['WH', 'T'], pos: 'on',
    skeletonHint: 'WH + T (H-digraph WH sliding right into T)',
    brief: 'Also "white / wheat"',
    dirHint: 'Dip W at top, drop H to baseline, slide right for T',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.82, 1.48], [-0.36, 1.12], [0.08, 1.36]], 18),
      polyPath([[0.08, 1.36], [0.08, 0.02], [0.84, 0.02]], 28),
    )],
  },
  {
    id: 'QUITE', word: 'QUITE', tokens: ['Q', 'T'], pos: 'through',
    skeletonHint: 'Q + T (Butler p. 8: deep QU loop through line → flat T)',
    brief: 'Also "quiet / quote"',
    dirHint: 'Drop deep Q loop through baseline, rise back up & slide right into T',
    verified: true, source: 'Butler p. 8',
    strokes: [joinPaths(
      smoothPath([[-0.56, 0.66], [-0.66, -0.22], [-0.46, -0.92], [-0.08, -0.78], [0.12, 0.56]], 28),
      polyPath([[0.12, 0.56], [0.86, 0.56]], 18),
    )],
  },
  {
    id: 'JUDGE', word: 'JUDGE', tokens: ['J', 'G'], pos: 'through',
    skeletonHint: 'J + G (Butler p. 6: G represents DG!)',
    brief: 'Rare letters J & G — both cut the line!',
    dirHint: 'Drop J through line, arch right into G sweeping down-left',
    verified: true, source: 'Butler p. 6',
    strokes: [joinPaths(
      smoothPath([[-0.18, 0.96], [-0.22, 0.02], [-0.44, -0.78]], 22),
      smoothPath([[-0.44, -0.78], [0.22, -0.18], [0.56, -0.44], [0.12, -1.04]], 24),
    )],
  },
  {
    id: 'ZERO', word: 'ZERO', tokens: ['Z', 'R'], pos: 'through',
    skeletonHint: 'Z + R (rare Z slashing through line → upward R)',
    brief: 'Z at start of word + upward R',
    dirHint: 'Small Z loop slashing down-left through line, rebound UP-RIGHT for R',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [joinPaths(
      smoothPath([[-0.62, 0.58], [-0.22, 0.68], [-0.04, 0.36], [-0.56, -0.66]], 24),
      polyPath([[-0.56, -0.66], [0.68, 0.96]], 22),
    )],
  },
  {
    id: 'VERY', word: 'VERY', tokens: ['V', 'R'], pos: 'on',
    skeletonHint: 'V + R (steep upright V rebounding UP into R)',
    brief: 'Keep V upright & sharp before upward R',
    dirHint: 'Steep V on baseline, keep rising sharply up-right for R',
    verified: true, source: 'Butler / Teeline Gold',
    strokes: [polyPath([[-0.68, 0.84], [-0.26, 0.02], [0.74, 1.44]], 42)],
  },
  {
    id: 'BOX', word: 'BOX', tokens: ['B', '/', 'X'], pos: 'on', orderedStrokes: true,
    skeletonHint: 'B + X (Butler Ex. 9: tall B loop crossed by X slash · 2 strokes!)',
    brief: 'Draw B loop, lift pen, cross base with X',
    dirHint: '1) Tall cursive B loop  2) Lift pen, slash X across the base',
    verified: true, source: 'Butler Ex. 9',
    strokes: [
      smoothPath([[0.30, 1.72], [-0.06, 1.12], [-0.36, 0.44], [-0.08, 0.04], [0.42, 0.24], [0.34, 0.62], [-0.28, 0.48]], 32),
      polyPath([[-0.42, 0.32], [0.46, -0.16]], 18),
    ],
  },
  {
    id: 'EXTRA', word: 'EXTRA', tokens: ['X', 'T', 'R'], equivTokens: ['X', 'T'], pos: 'on', orderedStrokes: true,
    skeletonHint: 'X + T + R (Butler p. 14: initial "ex-" blends X · 2 strokes!)',
    brief: '1) Slash \\  2) Crossing / into flat T',
    dirHint: '1) Down-right slash  2) Up-right crossing slash, slide right into T',
    verified: true, source: 'Butler p. 14',
    strokes: [
      polyPath([[-0.66, 0.68], [-0.06, 0.04]], 18),
      joinPaths(
        polyPath([[-0.66, 0.04], [-0.02, 0.68]], 18),
        polyPath([[-0.02, 0.68], [0.78, 0.68]], 18),
      ),
    ],
  },
];

// =============================================================================
// AUTHENTIC UK TEELINE WORD COMPOSER (Joins base Teeline letters head-to-tail
// following Harry Butler's continuous-join, T-position, descender & disjoined R-T/R-D rules!)
// =============================================================================
function composeTeelineStrokes(tokens, pos = 'on', signById = null) {
  const groups = [[]];
  for (const tok of tokens) {
    if (tok === '/') groups.push([]);
    else groups[groups.length - 1].push(tok);
  }
  const rawStrokes = [];
  let prevEnd = [0, 0];
  let prevMaxY = 1.0, prevMinY = 0.0;

  for (let gi = 0; gi < groups.length; gi++) {
    const grp = groups[gi];
    if (grp.length === 0) continue;
    let cx = 0, cy = 0;
    if (gi > 0) {
      // Disjoined second stroke (e.g. Butler's T high or D low after R!)
      cx = prevEnd[0] + 0.16;
      cy = grp[0] === 'T' ? Math.max(prevEnd[1], prevMaxY * 0.92) : (prevMinY + (prevMaxY - prevMinY) * 0.30);
    }
    const pts = [];
    const letterScale = grp.length >= 4 ? 0.62 : grp.length === 3 ? 0.72 : 0.84;
    for (const tok of grp) {
      const base = (signById ? signById[tok] : OUTLINES[tok]).strokes[0];
      const sampled = resamplePolyline(base, 14);
      const sx0 = sampled[0][0] * letterScale, sy0 = sampled[0][1] * letterScale;
      for (let i = 0; i < sampled.length; i++) {
        if (pts.length > 0 && i === 0) continue;
        pts.push([cx + sampled[i][0] * letterScale - sx0, cy + sampled[i][1] * letterScale - sy0]);
      }
      const last = pts[pts.length - 1];
      cx = last[0]; cy = last[1];
    }
    rawStrokes.push(resamplePolyline(pts, Math.min(54, Math.max(20, grp.length * 14))));
    prevEnd = pts[pts.length - 1];
    for (const [, y] of pts) { if (y > prevMaxY) prevMaxY = y; if (y < prevMinY) prevMinY = y; }
  }

  // Fit smoothly inside pad drawing area & anchor authentically to T-line / Baseline / Through-line!
  const all = rawStrokes.flat();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of all) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const w = Math.max(0.2, maxX - minX), h = Math.max(0.2, maxY - minY);
  const scale = Math.min(1.0, 2.35 / w, 2.05 / h);
  const cxMid = (minX + maxX) / 2;
  const scaledH = h * scale;

  let yShift = 0;
  if (pos === 'above') {
    yShift = (0.72 + Math.max(0, 0.50 - scaledH * 0.5)) - minY * scale;
  } else if (pos === 'through') {
    const targetMid = -0.08;
    yShift = targetMid - ((minY + maxY) / 2) * scale;
    // Guarantee it cleanly crosses both above and below the baseline
    if (minY * scale + yShift > -0.38) yShift = -0.42 - minY * scale;
    if (maxY * scale + yShift < 0.24) yShift = 0.28 - maxY * scale;
  } else {
    yShift = 0.04 - minY * scale;
    if (maxY * scale + yShift > 1.78) yShift = 1.78 - maxY * scale;
  }

  return rawStrokes.map(st => st.map(([x, y]) => [(x - cxMid) * scale, y * scale + yShift]));
}

// Auto-composed vocabulary specifications fed into the unified curriculum engine.
// Format: [word, tokens ('/' = Butler disjoined T high / D low), pos, briefNote]
const COMPOSED_WORD_SPECS = [
  // --- Beat 1 Core (T D H P R TH) ---
  ['HAD', ['H', 'D'], 'on', 'Butler p. 12: H + baseline dash (also hat/hit/hot)'],
  ['HIT', ['H', 'T'], 'on', 'H down to baseline, slide right into T'],
  ['HOT', ['H', 'T'], 'on', 'H + T joined on baseline'],
  ['PET', ['P', 'T'], 'through', 'P through line, slide right into T (also put/pit)'],
  ['PUT', ['P', 'T'], 'through', 'P cutting through line + flat T'],
  ['PAT', ['P', 'T'], 'through', 'P through line + flat T (also pot/pit)'],
  ['TAP', ['T', 'P'], 'through', 'T above line dropping straight down through line for P'],
  ['TIP', ['T', 'P'], 'through', 'T above line + descender P (also top/type)'],
  ['DIP', ['D', 'P'], 'through', 'D on baseline + descender P (also deep)'],
  ['DEEP', ['D', 'P'], 'through', 'Drop double vowels: D + P through line'],
  ['PATH', ['P', 'TH'], 'through', 'P through line + TH digraph'],
  ['THAT', ['TH', 'T'], 'on', 'Butler Ch. 6: TH + T'],
  ['THERE', ['TH', 'R'], 'on', 'TH + upward diagonal R (also their)'],
  ['THEIR', ['TH', 'R'], 'on', 'TH + upward diagonal R (also there)'],
  ['THREE', ['TH', 'R'], 'on', 'TH + upward R (drop final silent vowels)'],
  ['THIRD', ['TH', 'R', '/', 'D'], 'on', 'TH + upward R + disjoined low D (2 strokes!)'],
  ['READ', ['R', '/', 'D'], 'on', 'Butler p. 12: upward R + disjoined low D (also road/red)'],
  ['ROAD', ['R', '/', 'D'], 'on', 'Butler p. 12: upward R + disjoined low D'],
  ['PORT', ['P', 'R', '/', 'T'], 'through', 'P through line → upward R + disjoined high T'],
  ['HARD', ['H', 'R', '/', 'D'], 'on', 'H down → upward R + disjoined low D (also heard)'],
  ['HEARD', ['H', 'R', '/', 'D'], 'on', 'H + upward R + disjoined low D'],
  ['RATE', ['R', '/', 'T'], 'on', 'Upward R + disjoined high T (also right/write)'],
  ['WRITE', ['R', '/', 'T'], 'on', 'Drop silent W & E: upward R + disjoined high T'],
  ['PAPER', ['P', 'P', 'R'], 'through', 'P through line → P → upward R'],
  ['TRIP', ['T', 'R', 'P'], 'through', 'T above → upward R → P through line'],
  ['DROP', ['D', 'R', 'P'], 'through', 'D on line → upward R → P through line'],
  ['DRIP', ['D', 'R', 'P'], 'through', 'D + upward R + P through line'],

  // --- Beat 2 Curves & Arches (+ C S M N W SH L) ---
  ['TIME', ['T', 'M'], 'above', 'T above line flowing into wide M arch'],
  ['TEAM', ['T', 'M'], 'above', 'T above line + M arch (also time)'],
  ['NAME', ['N', 'M'], 'on', 'Hook N flowing into wide M arch'],
  ['HOME', ['H', 'M'], 'on', 'Tall H down to baseline + wide M arch'],
  ['HOUSE', ['H', 'S'], 'on', 'Tall H + small circle S (also his/has)'],
  ['HAND', ['H', 'N', 'D'], 'on', 'H + N hook + flat D'],
  ['HEAD', ['H', 'D'], 'on', 'H down to baseline + flat D'],
  ['LAND', ['L', 'N', 'D'], 'on', 'Tall sweeping L + N + D'],
  ['LINE', ['L', 'N'], 'on', 'Tall L + narrow N hook'],
  ['LIST', ['L', 'S', 'T'], 'on', 'Tall L + circle S + flat T (also last/least)'],
  ['LAST', ['L', 'S', 'T'], 'on', 'L + S circle + T'],
  ['LATE', ['L', 'T'], 'on', 'Butler p. 12: L + T (also let/laid/lead)'],
  ['LETTER', ['L', 'T', 'R'], 'on', 'L + T + upward R (also later)'],
  ['LATER', ['L', 'T', 'R'], 'on', 'L + T + upward R'],
  ['MATTER', ['M', 'T', 'R'], 'on', 'Wide M + T + upward R'],
  ['MEMBER', ['M', 'M'], 'on', 'Butler Appendix 1 Special Form: double M arch!'],
  ['MEET', ['M', 'T'], 'above', 'M raised to T-position + T (also mat/met)'],
  ['MIND', ['M', 'N', 'D'], 'on', 'Wide M + N + D'],
  ['MONTH', ['M', 'N', 'TH'], 'on', 'M + N + TH'],
  ['MORE', ['M', 'R'], 'on', 'Wide M sweeping UP into R'],
  ['MOST', ['M', 'S', 'T'], 'on', 'Wide M + S circle + T'],
  ['MAIN', ['M', 'N'], 'on', 'M + N (also man/men/mean)'],
  ['MEAN', ['M', 'N'], 'on', 'M + N'],
  ['WEST', ['W', 'S', 'T'], 'on', 'Shallow W + S circle + T'],
  ['WORD', ['W', 'R', '/', 'D'], 'on', 'W + upward R + disjoined low D'],
  ['WORLD', ['W', 'R', 'L', 'D'], 'on', 'W + upward R + L + D'],
  ['WATER', ['W', 'T', 'R'], 'on', 'W + T + upward R'],
  ['WAIT', ['W', 'T'], 'above', 'W raised to T-position + T (also wet/weight)'],
  ['SHIP', ['SH', 'P'], 'through', 'SH wave + P cutting through line (also shop)'],
  ['SHOP', ['SH', 'P'], 'through', 'SH wave + P through line'],
  ['SHOT', ['SH', 'T'], 'on', 'SH wave + flat T (also shut/sheet)'],
  ['SHOW', ['SH', 'W'], 'on', 'SH wave + shallow W'],
  ['SHORT', ['SH', 'R', '/', 'T'], 'on', 'SH + upward R + disjoined high T'],
  ['SHALL', ['SH', 'L'], 'on', 'SH wave + sweeping L'],
  ['SHARE', ['SH', 'R'], 'on', 'SH wave sweeping UP into R'],
  ['START', ['S', 'T', 'R', '/', 'T'], 'on', 'S + T + upward R + disjoined high T'],
  ['STATE', ['S', 'T', 'T'], 'above', 'S circle + T + T above line'],
  ['STAND', ['S', 'T', 'N', 'D'], 'on', 'S + T + N + D'],
  ['STREET', ['S', 'T', 'R', '/', 'T'], 'on', 'S + T + upward R + disjoined high T'],
  ['STAGE', ['S', 'T', 'G'], 'through', 'S + T + G cutting through line'],
  ['COST', ['C', 'S', 'T'], 'on', 'C + S circle + T (also cast/coast)'],
  ['CASE', ['C', 'S'], 'on', 'Crescent C + small circle S (also cause)'],
  ['CALL', ['C', 'L'], 'on', 'Crescent C + sweeping L (also cool/coal)'],
  ['COLD', ['C', 'L', 'D'], 'on', 'C + L + D (also called)'],
  ['CARD', ['C', 'R', '/', 'D'], 'on', 'Butler p. 25: C + upward R + disjoined low D'],
  ['CARE', ['C', 'R'], 'on', 'C sweeping UP into R (also car/core)'],
  ['CASH', ['C', 'SH'], 'on', 'Crescent C + SH wave'],
  ['CITY', ['C', 'T'], 'above', 'C raised to T-position + T (also cat/cut)'],
  ['CLAIM', ['C', 'L', 'M'], 'on', 'C + L + wide M arch'],
  ['CLEAR', ['C', 'L', 'R'], 'on', 'C + L + upward R'],
  ['CLOSE', ['C', 'L', 'S'], 'on', 'C + L + S circle'],
  ['COAT', ['C', 'T'], 'above', 'C + T above line'],
  ['CODE', ['C', 'D'], 'on', 'C + D ON the baseline (contrast with CAT above!)'],
  ['COUNCIL', ['C', 'N'], 'on', 'Butler Appendix 1 Special Form: C + N'],
  ['NORTH', ['N', 'TH'], 'on', 'Butler Appendix 1 Special Form: N + TH'],
  ['NINE', ['N', 'N'], 'on', 'Butler Ch. 6 Special Form: double N'],
  ['NOTE', ['N', 'T'], 'on', 'N hook + flat T (also not/net/night)'],
  ['NEED', ['N', 'D'], 'on', 'N hook + flat D (also nod/end)'],
  ['NICE', ['N', 'S'], 'on', 'N hook + small S circle'],
  ['NIGHT', ['N', 'T'], 'on', 'Drop silent GH: N + T'],
  ['IN-THE', ['N', 'TH'], 'on', 'Butler Ch. 6 word group: in + the'],
  ['WITH-ME', ['W', 'M'], 'on', 'Butler Ch. 6 word group: with + me'],
  ['WITH-THE', ['W', 'TH'], 'on', 'Butler Ch. 6 word group: with + the'],
  ['WE-WILL', ['W', 'L'], 'on', 'Butler Ch. 6 word group: we + will'],
  ['REPORT', ['R', 'P', 'R', '/', 'T'], 'through', 'Upward R → P through line → upward R + high T'],
  ['POLICE', ['P', 'L', 'S'], 'through', 'P through line + L + S circle (also place/please)'],
  ['PLACE', ['P', 'L', 'S'], 'through', 'P through line + L + S'],
  ['PLAN', ['P', 'L', 'N'], 'through', 'P through line + L + N (also plain)'],
  ['PLANT', ['P', 'L', 'N', 'T'], 'through', 'P through line + L + N + T'],
  ['POINT', ['P', 'N', 'T'], 'through', 'P through line + N + T (also print/paint)'],
  ['POWER', ['P', 'W', 'R'], 'through', 'P through line + W + upward R'],
  ['PRICE', ['P', 'R', 'S'], 'through', 'P through line → upward R → S circle (also press)'],
  ['PRINT', ['P', 'R', 'N', 'T'], 'through', 'P through line → upward R → N + T'],
  ['SPORT', ['S', 'P', 'R', '/', 'T'], 'through', 'S + P through line → upward R + high T'],
  ['SPOT', ['S', 'P', 'T'], 'through', 'S + P through line + T'],
  ['STORE', ['S', 'T', 'R'], 'on', 'S + T + upward R (also story/star)'],
  ['STORM', ['S', 'T', 'R', 'M'], 'on', 'S + T + upward R + M'],
  ['TRAIN', ['T', 'R', 'N'], 'on', 'T + upward R + N (also turn)'],
  ['TRADE', ['T', 'R', '/', 'D'], 'on', 'T + upward R + disjoined low D'],
  ['TRIAL', ['T', 'R', 'L'], 'on', 'T + upward R + L (also trail)'],
  ['TRUST', ['T', 'R', 'S', 'T'], 'on', 'T + upward R + S + T'],
  ['TRUTH', ['T', 'R', 'TH'], 'on', 'T + upward R + TH'],
  ['SORT', ['S', 'R', '/', 'T'], 'on', 'S + upward R + disjoined high T'],

  // --- Beat 3 Loops, Descenders & H-Blends (+ B F G J Q Z CH WH) ---
  ['BACK', ['B', 'C'], 'on', 'Butler p. 6: C = CK! Tall B loop + C'],
  ['BASE', ['B', 'S'], 'on', 'B loop + small circle S (also bus/boss)'],
  ['BEAT', ['B', 'T'], 'on', 'B loop + flat T (also bit/boat/bet)'],
  ['BEST', ['B', 'S', 'T'], 'on', 'B loop + S circle + T'],
  ['BILL', ['B', 'L'], 'on', 'B loop + sweeping L (also ball/bell)'],
  ['BIRD', ['B', 'R', '/', 'D'], 'on', 'B + upward R + disjoined low D (also board)'],
  ['BOARD', ['B', 'R', '/', 'D'], 'on', 'B + upward R + disjoined low D'],
  ['BOAT', ['B', 'T'], 'on', 'B loop + flat T'],
  ['BOND', ['B', 'N', 'D'], 'on', 'B + N + D (also band/bend)'],
  ['BORN', ['B', 'R', 'N'], 'on', 'B + upward R + N (also burn)'],
  ['BOTH', ['B', 'TH'], 'on', 'B loop + TH'],
  ['BRIDGE', ['B', 'R', 'G'], 'through', 'Butler p. 6: G = DG! B + R + G through line'],
  ['BRIEF', ['B', 'R', 'F'], 'on', 'B + upward R + F loop'],
  ['BROAD', ['B', 'R', '/', 'D'], 'on', 'B + upward R + disjoined low D'],
  ['BUILD', ['B', 'L', 'D'], 'on', 'B + L + D (also bold)'],
  ['PUBLIC', ['P', 'B', 'L', 'C'], 'through', 'P through line + B + L + C'],
  ['CLUB', ['C', 'L', 'B'], 'on', 'C + L + B loop'],
  ['NUMBER', ['N', 'B'], 'on', 'Butler Appendix 1 Special Form: N + B'],
  ['FACT', ['F', 'C', 'T'], 'on', 'F loop + C + T'],
  ['FAIR', ['F', 'R'], 'on', 'F loop rebounding UP into R (also for/far/fire)'],
  ['FALL', ['F', 'L'], 'on', 'F loop + sweeping L (also feel/fill/full)'],
  ['FARM', ['F', 'R', 'M'], 'on', 'F + upward R + M (also firm/form)'],
  ['FAST', ['F', 'S', 'T'], 'on', 'F + S circle + T (also first)'],
  ['FEAR', ['F', 'R'], 'on', 'F loop + upward R'],
  ['FILE', ['F', 'L'], 'on', 'F loop + L'],
  ['FILM', ['F', 'L', 'M'], 'on', 'F + L + M'],
  ['FIND', ['F', 'N', 'D'], 'on', 'F + N + D (also fund/found)'],
  ['FINE', ['F', 'N'], 'on', 'F loop + N (also fun/phone)'],
  ['FINANCE', ['F', 'N', 'S'], 'on', 'Butler Appendix 1: F + N + S'],
  ['FIRM', ['F', 'R', 'M'], 'on', 'F + upward R + M'],
  ['FIRST', ['F', 'R', 'S', 'T'], 'on', 'F + upward R + S + T'],
  ['FLAG', ['F', 'L', 'G'], 'through', 'F + L + G cutting through line'],
  ['FLAT', ['F', 'L', 'T'], 'on', 'F + L + T (also flight/fleet)'],
  ['FLOOR', ['F', 'L', 'R'], 'on', 'F + L + upward R'],
  ['FOOD', ['F', 'D'], 'on', 'F loop + flat D (also fed/fade)'],
  ['FOOT', ['F', 'T'], 'on', 'F loop + flat T (also fat/fit)'],
  ['FORCE', ['F', 'R', 'S'], 'on', 'F + upward R + S circle'],
  ['FORM', ['F', 'R', 'M'], 'on', 'F + upward R + M'],
  ['FRESH', ['F', 'R', 'SH'], 'on', 'F + upward R + SH wave'],
  ['FRIEND', ['F', 'R', 'N', 'D'], 'on', 'F + upward R + N + D'],
  ['FRONT', ['F', 'R', 'N', 'T'], 'on', 'F + upward R + N + T'],
  ['INFORM', ['N', 'F', 'R', 'M'], 'on', 'N + F + upward R + M'],
  ['STAFF', ['S', 'T', 'F'], 'on', 'S + T + F loop'],
  ['GAME', ['G', 'M'], 'through', 'G through line + M arch'],
  ['GATE', ['G', 'T'], 'through', 'G through line + T (also get/got)'],
  ['GENERAL', ['G', 'N', 'R', 'L'], 'through', 'G through line + N + R + L'],
  ['GIRL', ['G', 'R', 'L'], 'through', 'G through line + upward R + L'],
  ['GLAD', ['G', 'L', 'D'], 'through', 'G through line + L + D (also gold)'],
  ['GOAL', ['G', 'L'], 'through', 'G through line + L'],
  ['GOLD', ['G', 'L', 'D'], 'through', 'G through line + L + D'],
  ['GOOD', ['G', 'D'], 'through', 'G through line + D (also guide)'],
  ['GRAND', ['G', 'R', 'N', 'D'], 'through', 'G through line + upward R + N + D (also ground)'],
  ['GRANT', ['G', 'R', 'N', 'T'], 'through', 'G through line + upward R + N + T'],
  ['GREAT', ['G', 'R', '/', 'T'], 'through', 'G through line + upward R + disjoined high T'],
  ['GREEN', ['G', 'R', 'N'], 'through', 'G through line + upward R + N'],
  ['GROUP', ['G', 'R', 'P'], 'through', 'G through line + upward R + P'],
  ['GUARD', ['G', 'R', '/', 'D'], 'through', 'G through line + upward R + disjoined low D'],
  ['GUEST', ['G', 'S', 'T'], 'through', 'G through line + S + T'],
  ['JOB', ['J', 'B'], 'through', 'J through line + B loop'],
  ['JOIN', ['J', 'N'], 'through', 'J through line + N hook'],
  ['JOINT', ['J', 'N', 'T'], 'through', 'J through line + N + T'],
  ['JUST', ['J', 'S', 'T'], 'through', 'J through line + S + T'],
  ['JURY', ['J', 'R'], 'through', 'J through line + upward R'],
  ['CHANGE', ['CH', 'N', 'G'], 'through', 'CH + N + G cutting through line'],
  ['CHARGE', ['CH', 'R', 'G'], 'through', 'CH + upward R + G through line'],
  ['CHART', ['CH', 'R', '/', 'T'], 'on', 'CH + upward R + disjoined high T'],
  ['CHEAP', ['CH', 'P'], 'through', 'CH + P cutting through line (also chip)'],
  ['CHIEF', ['CH', 'F'], 'on', 'CH + F loop'],
  ['CHILD', ['CH', 'L', 'D'], 'on', 'CH + L + D'],
  ['CHOICE', ['CH', 'S'], 'on', 'CH + S circle (also chase/cheese)'],
  ['CHURCH', ['CH', 'R', 'CH'], 'on', 'CH + upward R + CH'],
  ['CHAIRMAN', ['CH', 'M'], 'on', 'Butler Appendix 1 Special Form: CH + M'],
  ['MUCH', ['M', 'CH'], 'on', 'Butler Appendix 1: M + CH'],
  ['WATCH', ['W', 'CH'], 'on', 'W + CH (drop silent T)'],
  ['WHEN', ['WH', 'N'], 'on', 'WH digraph + N hook'],
  ['WHERE', ['WH', 'R'], 'on', 'WH digraph + upward R'],
  ['WHICH', ['WH', 'CH'], 'on', 'WH + CH'],
  ['WHILE', ['WH', 'L'], 'on', 'WH + sweeping L (also whole)'],
  ['WHITE', ['WH', 'T'], 'on', 'WH + T (also what/wheat)'],
  ['QUOTE', ['Q', 'T'], 'through', 'Deep Q loop through line + T (also quite/quiet)'],
  ['QUICK', ['Q', 'C'], 'through', 'Q through line + C (C = CK)'],
  ['QUEEN', ['Q', 'N'], 'through', 'Q through line + N'],
  ['QUARTER', ['Q', 'R', 'T', 'R'], 'through', 'Q through line + R + T + R'],
  ['ZONE', ['Z', 'N'], 'through', 'Z through line + N'],
  ['FROM-THE', ['F', 'TH'], 'on', 'Butler Ch. 6 word group: from + the'],
  ['TO-BE', ['T', 'B'], 'above', 'Butler Ch. 6 word group: to + be'],
  ['BY-THE', ['B', 'TH'], 'on', 'Butler Ch. 6 word group: by + the'],
  ['IF-THE', ['F', 'TH'], 'on', 'Butler Ch. 6 word group: if + the'],
  ['IF-WE', ['F', 'W'], 'on', 'Butler Ch. 6 word group: if + we'],

  // --- Beat 4 Vowels & Late Consonants (+ A E I O U K V Y X) ---
  ['DAY', ['D', 'A'], 'on', 'D on baseline + final vowel peak A'],
  ['MAY', ['M', 'A'], 'on', 'M arch + final A peak'],
  ['WAY', ['W', 'A'], 'on', 'W bowl + final A peak'],
  ['SAY', ['S', 'A'], 'on', 'S circle + final A peak'],
  ['PAY', ['P', 'A'], 'through', 'P through line + final A peak'],
  ['STAY', ['S', 'T', 'A'], 'on', 'S + T + final A peak'],
  ['PLAY', ['P', 'L', 'A'], 'through', 'P through line + L + final A'],
  ['SEE', ['S', 'E'], 'on', 'S circle + final E (also sea)'],
  ['FREE', ['F', 'R', 'E'], 'on', 'F + upward R + final E'],
  ['TREE', ['T', 'R', 'E'], 'on', 'T + upward R + final E'],
  ['AREA', ['A', 'R', 'A'], 'on', 'Initial & final vowels kept: A + R + A'],
  ['IDEA', ['I', 'D', 'A'], 'on', 'Initial & final vowels kept: I + D + A'],
  ['OPEN', ['O', 'P', 'N'], 'through', 'Initial O + P through line + N'],
  ['OVER', ['O', 'V', 'R'], 'on', 'Initial O + V + upward R'],
  ['ONLY', ['O', 'N', 'L'], 'on', 'Butler Appendix 1: O + N + L'],
  ['ORDER', ['O', 'R', 'D', 'R'], 'on', 'Initial O + upward R + D + upward R'],
  ['OFFER', ['O', 'F', 'R'], 'on', 'Initial O + F + upward R'],
  ['OFFICE', ['O', 'F', 'S'], 'on', 'Initial O + F + S circle'],
  ['UNDER', ['U', 'N', 'D', 'R'], 'on', 'Initial U + N + D + upward R'],
  ['UNIT', ['U', 'N', 'T'], 'on', 'Initial U + N + T'],
  ['UNION', ['U', 'N', 'N'], 'on', 'Initial U + N + N'],
  ['KEEP', ['K', 'P'], 'through', 'Sharp K + P through line (also cap/cup)'],
  ['KIND', ['K', 'N', 'D'], 'on', 'K + N + D'],
  ['KING', ['K', 'N', 'G'], 'through', 'K + N + G through line'],
  ['WEEK', ['W', 'K'], 'on', 'W bowl + sharp K (also wake/walk)'],
  ['WALK', ['W', 'L', 'K'], 'on', 'W + L + K'],
  ['TALK', ['T', 'L', 'K'], 'on', 'T + L + K'],
  ['MARK', ['M', 'R', 'K'], 'on', 'M + upward R + K'],
  ['MARKET', ['M', 'R', 'K', 'T'], 'on', 'M + upward R + K + T'],
  ['DARK', ['D', 'R', 'K'], 'on', 'D + upward R + K'],
  ['PARK', ['P', 'R', 'K'], 'through', 'P through line + upward R + K'],
  ['TASK', ['T', 'S', 'K'], 'on', 'T + S + K'],
  ['RISK', ['R', 'S', 'K'], 'on', 'Upward R + S + K'],
  ['DESK', ['D', 'S', 'K'], 'on', 'D + S + K'],
  ['LINK', ['L', 'N', 'K'], 'on', 'L + N + K'],
  ['LOOK', ['L', 'K'], 'on', 'Sweeping L + sharp K (also lock/luck/like)'],
  ['MAKE', ['M', 'K'], 'on', 'Wide M + sharp K'],
  ['SPEAK', ['S', 'P', 'K'], 'through', 'S + P through line + K'],
  ['BREAK', ['B', 'R', 'K'], 'on', 'B + upward R + K'],
  ['BANK', ['B', 'N', 'K'], 'on', 'B + N + K'],
  ['VALUE', ['V', 'L', 'U'], 'on', 'V + L + final U'],
  ['VIEW', ['V', 'W'], 'on', 'V + W'],
  ['VOTE', ['V', 'T'], 'on', 'V + T'],
  ['VOICE', ['V', 'S'], 'on', 'V + S circle'],
  ['VISIT', ['V', 'S', 'T'], 'on', 'V + S + T'],
  ['EVENT', ['E', 'V', 'N', 'T'], 'on', 'Initial E + V + N + T'],
  ['EVERY', ['E', 'V', 'R'], 'on', 'Initial E + V + upward R'],
  ['MOVE', ['M', 'V'], 'on', 'Wide M + steep V'],
  ['LOVE', ['L', 'V'], 'on', 'Sweeping L + V (also live/leave)'],
  ['LIVE', ['L', 'V'], 'on', 'L + V'],
  ['GIVE', ['G', 'V'], 'through', 'G through line + V (also gave)'],
  ['HAVE', ['H', 'V'], 'on', 'H + V (or V alone as brief)'],
  ['SAVE', ['S', 'V'], 'on', 'S circle + V'],
  ['SERVE', ['S', 'R', 'V'], 'on', 'S + upward R + V'],
  ['DRIVE', ['D', 'R', 'V'], 'on', 'D + upward R + V'],
  ['PROVE', ['P', 'R', 'V'], 'through', 'P through line + upward R + V'],
  ['SEVEN', ['S', 'V', 'N'], 'on', 'S + V + N'],
  ['GOVERNMENT', ['G', 'V'], 'through', 'Butler Appendix 1 Special Form: G through line + V!'],
  ['YEAR', ['Y', 'R'], 'on', 'Y cup + upward R'],
  ['YOUNG', ['Y', 'N', 'G'], 'through', 'Y + N + G through line'],
  ['YET', ['Y', 'T'], 'on', 'Y + flat T'],
  ['YES', ['Y', 'S'], 'on', 'Y + small circle S'],
  ['KEY', ['K', 'E'], 'on', 'K + final E'],
  ['TAX', ['T', 'X'], 'above', 'T above line + X'],
  ['TEXT', ['T', 'X', 'T'], 'on', 'T + X + T'],
  ['NEXT', ['N', 'X', 'T'], 'on', 'N + X + T'],
  ['FIX', ['F', 'X'], 'on', 'F loop + X'],
  ['SIX', ['S', 'X'], 'on', 'S circle + X'],
  ['EXAM', ['X', 'M'], 'on', 'Butler Appendix 1: X + M'],
  ['EXACT', ['X', 'C', 'T'], 'on', 'X + C + T'],
  ['EXPERT', ['X', 'P', 'R', '/', 'T'], 'through', 'X + P through line + upward R + high T'],
  ['WE-HAVE', ['W', 'V'], 'on', 'Butler Ch. 6 word group: we + have'],
  ['I-AM', ['I', 'M'], 'on', 'Butler Ch. 6 word group: I + am'],
  ['I-HAVE', ['I', 'V'], 'on', 'Butler Ch. 6 word group: I + have'],
  ['I-WILL', ['I', 'L'], 'on', 'Butler Ch. 6 word group: I + will'],
  ['HAVE-YOU', ['V', 'U'], 'on', 'Butler Ch. 6 word group: have + you'],
  ['DO-YOU', ['D', 'U'], 'on', 'Butler Ch. 6 word group: do + you'],
  ['ON-THE', ['O', 'N', 'TH'], 'on', 'Butler Ch. 6 word group: on + the'],
  ['OF-THE', ['O', 'TH'], 'above', 'Butler Ch. 6 word group: of (above line) + the'],
  ['AT-THE', ['A', 'TH'], 'on', 'Butler Ch. 6 word group: at + the'],
  ['IF-YOU', ['F', 'U'], 'on', 'Butler Ch. 6 word group: if + you'],
  // --- Expanded UK English Frequency Vocabulary (Scaling to 1,000+ Words) ---
  ['ABOUT', ['A', 'B', 'T'], 'on', 'A + B + T'],
  ['ABOVE', ['A', 'B', 'V'], 'on', 'A + B + V'],
  ['ACCESS', ['A', 'C', 'S'], 'on', 'A + C + S'],
  ['ACCOUNT', ['A', 'C', 'N', 'T'], 'on', 'A + C + N + T'],
  ['ACROSS', ['A', 'C', 'R', 'S'], 'on', 'A + C + R + S'],
  ['ACTION', ['A', 'C', 'T', 'N'], 'on', 'A + C + T + N'],
  ['ACTIVE', ['A', 'C', 'T', 'V'], 'on', 'A + C + T + V'],
  ['ACTOR', ['A', 'C', 'T', 'R'], 'on', 'A + C + T + R'],
  ['ACTUAL', ['A', 'C', 'T', 'L'], 'on', 'A + C + T + L'],
  ['ADDED', ['A', 'D'], 'on', 'A + D'],
  ['ADMIT', ['A', 'D', 'M', 'T'], 'on', 'A + D + M + T'],
  ['ADOPT', ['A', 'D', 'P', 'T'], 'on', 'A + D + P + T'],
  ['ADULT', ['A', 'D', 'L', 'T'], 'on', 'A + D + L + T'],
  ['ADVICE', ['A', 'D', 'V', 'C'], 'on', 'A + D + V + C'],
  ['ADVISE', ['A', 'D', 'V', 'S'], 'on', 'A + D + V + S'],
  ['AFFAIR', ['A', 'F', 'R'], 'on', 'A + F + R'],
  ['AFTER', ['A', 'F', 'T', 'R'], 'on', 'A + F + T + R'],
  ['AGAIN', ['A', 'G', 'N'], 'on', 'A + G + N'],
  ['AGENT', ['A', 'G', 'N', 'T'], 'on', 'A + G + N + T'],
  ['AGREE', ['A', 'G', 'R'], 'on', 'A + G + R'],
  ['AHEAD', ['A', 'H', 'D'], 'on', 'A + H + D'],
  ['AIMED', ['A', 'M', 'D'], 'on', 'A + M + D'],
  ['ALARM', ['A', 'L', 'R', 'M'], 'on', 'A + L + R + M'],
  ['ALBUM', ['A', 'L', 'B', 'M'], 'on', 'A + L + B + M'],
  ['ALERT', ['A', 'L', 'R', '/', 'T'], 'on', 'A + L + R / T'],
  ['ALIKE', ['A', 'L', 'K'], 'on', 'A + L + K'],
  ['ALIVE', ['A', 'L', 'V'], 'on', 'A + L + V'],
  ['ALLOW', ['A', 'L', 'W'], 'on', 'A + L + W'],
  ['ALONE', ['A', 'L', 'N'], 'on', 'A + L + N'],
  ['ALONG', ['A', 'L', 'N', 'G'], 'on', 'A + L + N + G'],
  ['ALTER', ['A', 'L', 'T', 'R'], 'on', 'A + L + T + R'],
  ['AMONG', ['A', 'M', 'N', 'G'], 'on', 'A + M + N + G'],
  ['AMOUNT', ['A', 'M', 'N', 'T'], 'on', 'A + M + N + T'],
  ['ANGLE', ['A', 'N', 'G', 'L'], 'on', 'A + N + G + L'],
  ['ANNUAL', ['A', 'N', 'L'], 'on', 'A + N + L'],
  ['ANSWER', ['A', 'N', 'S', 'W', 'R'], 'on', 'A + N + S + W + R'],
  ['ANYONE', ['A', 'N', 'Y', 'N'], 'on', 'A + N + Y + N'],
  ['APART', ['A', 'P', 'R', '/', 'T'], 'on', 'A + P + R / T'],
  ['APPEAL', ['A', 'P', 'L'], 'on', 'A + P + L'],
  ['APPEAR', ['A', 'P', 'R'], 'on', 'A + P + R'],
  ['APPLE', ['A', 'P', 'L'], 'on', 'A + P + L'],
  ['APPLY', ['A', 'P', 'L', 'Y'], 'on', 'A + P + L + Y'],
  ['APRIL', ['A', 'P', 'R', 'L'], 'on', 'A + P + R + L'],
  ['ARCHIVE', ['A', 'R', 'CH', 'V'], 'on', 'A + R + CH + V'],
  ['ARGUE', ['A', 'R', 'G'], 'on', 'A + R + G'],
  ['ARISE', ['A', 'R', 'S'], 'on', 'A + R + S'],
  ['ARMED', ['A', 'R', 'M', 'D'], 'on', 'A + R + M + D'],
  ['ARRANGE', ['A', 'R', 'N', 'G'], 'on', 'A + R + N + G'],
  ['ARRIVE', ['A', 'R', 'V'], 'on', 'A + R + V'],
  ['ARTICLE', ['A', 'R', '/', 'T', 'C', 'L'], 'on', 'A + R / T + C + L'],
  ['ARTIST', ['A', 'R', '/', 'T', 'S', 'T'], 'on', 'A + R / T + S + T'],
  ['ASIDE', ['A', 'S', 'D'], 'on', 'A + S + D'],
  ['ASKED', ['A', 'S', 'K', 'D'], 'on', 'A + S + K + D'],
  ['ASPECT', ['A', 'S', 'P', 'C', 'T'], 'on', 'A + S + P + C + T'],
  ['ASSET', ['A', 'S', 'T'], 'on', 'A + S + T'],
  ['ASSIGN', ['A', 'S', 'G', 'N'], 'on', 'A + S + G + N'],
  ['ASSIST', ['A', 'S', 'T'], 'on', 'A + S + T'],
  ['ASSUME', ['A', 'S', 'M'], 'on', 'A + S + M'],
  ['ATTACH', ['A', 'T', 'CH'], 'on', 'A + T + CH'],
  ['ATTAIN', ['A', 'T', 'N'], 'on', 'A + T + N'],
  ['ATTEND', ['A', 'T', 'N', 'D'], 'on', 'A + T + N + D'],
  ['AUGUST', ['A', 'G', 'S', 'T'], 'on', 'A + G + S + T'],
  ['AUTHOR', ['A', 'TH', 'R'], 'on', 'A + TH + R'],
  ['AUTUMN', ['A', 'T', 'M', 'N'], 'on', 'A + T + M + N'],
  ['AVENUE', ['A', 'V', 'N'], 'on', 'A + V + N'],
  ['AVOID', ['A', 'V', 'D'], 'on', 'A + V + D'],
  ['AWAKE', ['A', 'W', 'K'], 'on', 'A + W + K'],
  ['AWARD', ['A', 'W', 'R', '/', 'D'], 'on', 'A + W + R / D'],
  ['AWARE', ['A', 'W', 'R'], 'on', 'A + W + R'],
  ['BACKUP', ['B', 'C', 'P'], 'on', 'B + C + P'],
  ['BADGE', ['B', 'G'], 'on', 'B + G'],
  ['BAKERY', ['B', 'K', 'R', 'Y'], 'on', 'B + K + R + Y'],
  ['BALANCE', ['B', 'L', 'N', 'C'], 'on', 'B + L + N + C'],
  ['BALLOT', ['B', 'L', 'T'], 'on', 'B + L + T'],
  ['BANNER', ['B', 'N', 'R'], 'on', 'B + N + R'],
  ['BARGAIN', ['B', 'R', 'G', 'N'], 'on', 'B + R + G + N'],
  ['BARREL', ['B', 'R', 'L'], 'on', 'B + R + L'],
  ['BARRIER', ['B', 'R'], 'on', 'B + R'],
  ['BASED', ['B', 'S', 'D'], 'on', 'B + S + D'],
  ['BASIC', ['B', 'S', 'C'], 'on', 'B + S + C'],
  ['BASIN', ['B', 'S', 'N'], 'on', 'B + S + N'],
  ['BASIS', ['B', 'S'], 'on', 'B + S'],
  ['BASKET', ['B', 'S', 'K', 'T'], 'on', 'B + S + K + T'],
  ['BATCH', ['B', 'T', 'CH'], 'on', 'B + T + CH'],
  ['BEACH', ['B', 'CH'], 'on', 'B + CH'],
  ['BEACON', ['B', 'C', 'N'], 'on', 'B + C + N'],
  ['BEGAN', ['B', 'G', 'N'], 'on', 'B + G + N'],
  ['BEGIN', ['B', 'G', 'N'], 'on', 'B + G + N'],
  ['BEHALF', ['B', 'H', 'L', 'F'], 'on', 'B + H + L + F'],
  ['BEHAVE', ['B', 'H', 'V'], 'on', 'B + H + V'],
  ['BEHIND', ['B', 'H', 'N', 'D'], 'on', 'B + H + N + D'],
  ['BELIEF', ['B', 'L', 'F'], 'on', 'B + L + F'],
  ['BELONG', ['B', 'L', 'N', 'G'], 'on', 'B + L + N + G'],
  ['BELOW', ['B', 'L', 'W'], 'on', 'B + L + W'],
  ['BENCH', ['B', 'N', 'CH'], 'on', 'B + N + CH'],
  ['BENEFIT', ['B', 'N', 'F', 'T'], 'on', 'B + N + F + T'],
  ['BESIDE', ['B', 'S', 'D'], 'on', 'B + S + D'],
  ['BETTER', ['B', 'T', 'R'], 'on', 'B + T + R'],
  ['BEYOND', ['B', 'Y', 'N', 'D'], 'on', 'B + Y + N + D'],
  ['BICYCLE', ['B', 'C', 'Y', 'C', 'L'], 'on', 'B + C + Y + C + L'],
  ['BIGGER', ['B', 'G', 'R'], 'on', 'B + G + R'],
  ['BILLION', ['B', 'L', 'N'], 'on', 'B + L + N'],
  ['BINARY', ['B', 'N', 'R', 'Y'], 'on', 'B + N + R + Y'],
  ['BISHOP', ['B', 'SH', 'P'], 'on', 'B + SH + P'],
  ['BITTER', ['B', 'T', 'R'], 'on', 'B + T + R'],
  ['BLAME', ['B', 'L', 'M'], 'on', 'B + L + M'],
  ['BLANK', ['B', 'L', 'N', 'K'], 'on', 'B + L + N + K'],
  ['BLANKET', ['B', 'L', 'N', 'K', 'T'], 'on', 'B + L + N + K + T'],
  ['BLEND', ['B', 'L', 'N', 'D'], 'on', 'B + L + N + D'],
  ['BLESS', ['B', 'L', 'S'], 'on', 'B + L + S'],
  ['BLOCK', ['B', 'L', 'C'], 'on', 'B + L + C'],
  ['BLOOM', ['B', 'L', 'M'], 'on', 'B + L + M'],
  ['BOAST', ['B', 'S', 'T'], 'on', 'B + S + T'],
  ['BONUS', ['B', 'N', 'S'], 'on', 'B + N + S'],
  ['BOOST', ['B', 'S', 'T'], 'on', 'B + S + T'],
  ['BOOTH', ['B', 'TH'], 'on', 'B + TH'],
  ['BORDER', ['B', 'R', '/', 'D', 'R'], 'on', 'B + R / D + R'],
  ['BORROW', ['B', 'R', 'W'], 'on', 'B + R + W'],
  ['BOTHER', ['B', 'TH', 'R'], 'on', 'B + TH + R'],
  ['BOTTLE', ['B', 'T', 'L'], 'on', 'B + T + L'],
  ['BOTTOM', ['B', 'T', 'M'], 'on', 'B + T + M'],
  ['BOUGHT', ['B', 'T'], 'on', 'B + T'],
  ['BOUNCE', ['B', 'N', 'C'], 'on', 'B + N + C'],
  ['BOUND', ['B', 'N', 'D'], 'on', 'B + N + D'],
  ['BRANCH', ['B', 'R', 'N', 'CH'], 'on', 'B + R + N + CH'],
  ['BRAND', ['B', 'R', 'N', 'D'], 'on', 'B + R + N + D'],
  ['BRAVE', ['B', 'R', 'V'], 'on', 'B + R + V'],
  ['BREAD', ['B', 'R', '/', 'D'], 'on', 'B + R / D'],
  ['BREATH', ['B', 'R', 'TH'], 'on', 'B + R + TH'],
  ['BREEZE', ['B', 'R', 'Z'], 'on', 'B + R + Z'],
  ['BRICK', ['B', 'R', 'C'], 'on', 'B + R + C'],
  ['BRIGHT', ['B', 'R', '/', 'T'], 'on', 'B + R / T'],
  ['BRING', ['B', 'R', 'N', 'G'], 'on', 'B + R + N + G'],
  ['BROKEN', ['B', 'R', 'K', 'N'], 'on', 'B + R + K + N'],
  ['BROKER', ['B', 'R', 'K', 'R'], 'on', 'B + R + K + R'],
  ['BRONZE', ['B', 'R', 'N', 'Z'], 'on', 'B + R + N + Z'],
  ['BROOK', ['B', 'R', 'K'], 'on', 'B + R + K'],
  ['BROTHER', ['B', 'R', 'TH', 'R'], 'on', 'B + R + TH + R'],
  ['BROUGHT', ['B', 'R', '/', 'T'], 'on', 'B + R / T'],
  ['BROWN', ['B', 'R', 'W', 'N'], 'on', 'B + R + W + N'],
  ['BRUSH', ['B', 'R', 'SH'], 'on', 'B + R + SH'],
  ['BUBBLE', ['B', 'L'], 'on', 'B + L'],
  ['BUCKET', ['B', 'C', 'T'], 'on', 'B + C + T'],
  ['BUDGET', ['B', 'G', 'T'], 'on', 'B + G + T'],
  ['BUFFER', ['B', 'F', 'R'], 'on', 'B + F + R'],
  ['BUILT', ['B', 'L', 'T'], 'on', 'B + L + T'],
  ['BUNDLE', ['B', 'N', 'D', 'L'], 'on', 'B + N + D + L'],
  ['BURDEN', ['B', 'R', '/', 'D', 'N'], 'on', 'B + R / D + N'],
  ['BUREAU', ['B', 'R'], 'on', 'B + R'],
  ['BURST', ['B', 'R', 'S', 'T'], 'on', 'B + R + S + T'],
  ['BUTTER', ['B', 'T', 'R'], 'on', 'B + T + R'],
  ['BUTTON', ['B', 'T', 'N'], 'on', 'B + T + N'],
  ['BUYER', ['B', 'Y', 'R'], 'on', 'B + Y + R'],
  ['CABIN', ['C', 'B', 'N'], 'on', 'C + B + N'],
  ['CABLE', ['C', 'B', 'L'], 'on', 'C + B + L'],
  ['CACHE', ['C', 'CH'], 'on', 'C + CH'],
  ['CACTUS', ['C', 'T', 'S'], 'on', 'C + T + S'],
  ['CALLED', ['C', 'L', 'D'], 'on', 'C + L + D'],
  ['CALM', ['C', 'L', 'M'], 'on', 'C + L + M'],
  ['CAMERA', ['C', 'M', 'R'], 'on', 'C + M + R'],
  ['CAMPUS', ['C', 'M', 'P', 'S'], 'on', 'C + M + P + S'],
  ['CANAL', ['C', 'N', 'L'], 'on', 'C + N + L'],
  ['CANCEL', ['C', 'N', 'C', 'L'], 'on', 'C + N + C + L'],
  ['CANDID', ['C', 'N', 'D'], 'on', 'C + N + D'],
  ['CANDLE', ['C', 'N', 'D', 'L'], 'on', 'C + N + D + L'],
  ['CANVAS', ['C', 'N', 'V', 'S'], 'on', 'C + N + V + S'],
  ['CAPABLE', ['C', 'P', 'B', 'L'], 'on', 'C + P + B + L'],
  ['CAPITAL', ['C', 'P', 'T', 'L'], 'on', 'C + P + T + L'],
  ['CAPTAIN', ['C', 'P', 'T', 'N'], 'on', 'C + P + T + N'],
  ['CAPTURE', ['C', 'P', 'T', 'R'], 'on', 'C + P + T + R'],
  ['CARBON', ['C', 'R', 'B', 'N'], 'on', 'C + R + B + N'],
  ['CAREER', ['C', 'R'], 'on', 'C + R'],
  ['CAREFUL', ['C', 'R', 'F', 'L'], 'on', 'C + R + F + L'],
  ['CARGO', ['C', 'R', 'G'], 'on', 'C + R + G'],
  ['CARPET', ['C', 'R', 'P', 'T'], 'on', 'C + R + P + T'],
  ['CARROT', ['C', 'R', '/', 'T'], 'on', 'C + R / T'],
  ['CARRY', ['C', 'R', 'Y'], 'on', 'C + R + Y'],
  ['CARTON', ['C', 'R', '/', 'T', 'N'], 'on', 'C + R / T + N'],
  ['CARVE', ['C', 'R', 'V'], 'on', 'C + R + V'],
  ['CASTLE', ['C', 'S', 'T', 'L'], 'on', 'C + S + T + L'],
  ['CASUAL', ['C', 'S', 'L'], 'on', 'C + S + L'],
  ['CATALOGUE', ['C', 'T', 'L', 'G'], 'on', 'C + T + L + G'],
  ['CATCH', ['C', 'T', 'CH'], 'on', 'C + T + CH'],
  ['CAUSE', ['C', 'S'], 'on', 'C + S'],
  ['CAUTION', ['C', 'T', 'N'], 'on', 'C + T + N'],
  ['CEASE', ['C', 'S'], 'on', 'C + S'],
  ['CEILING', ['C', 'L', 'N', 'G'], 'on', 'C + L + N + G'],
  ['CELLAR', ['C', 'L', 'R'], 'on', 'C + L + R'],
  ['CEMENT', ['C', 'M', 'N', 'T'], 'on', 'C + M + N + T'],
  ['CENSUS', ['C', 'N', 'S'], 'on', 'C + N + S'],
  ['CENTRE', ['C', 'N', 'T', 'R'], 'on', 'C + N + T + R'],
  ['CENTURY', ['C', 'N', 'T', 'R', 'Y'], 'on', 'C + N + T + R + Y'],
  ['CERAMIC', ['C', 'R', 'M', 'C'], 'on', 'C + R + M + C'],
  ['CEREAL', ['C', 'R', 'L'], 'on', 'C + R + L'],
  ['CERTAIN', ['C', 'R', '/', 'T', 'N'], 'on', 'C + R / T + N'],
  ['CHAIN', ['CH', 'N'], 'on', 'CH + N'],
  ['CHAIR', ['CH', 'R'], 'on', 'CH + R'],
  ['CHALK', ['CH', 'L', 'K'], 'on', 'CH + L + K'],
  ['CHAMBER', ['CH', 'M', 'B', 'R'], 'on', 'CH + M + B + R'],
  ['CHANCE', ['CH', 'N', 'C'], 'on', 'CH + N + C'],
  ['CHANNEL', ['CH', 'N', 'L'], 'on', 'CH + N + L'],
  ['CHAOS', ['CH', 'S'], 'on', 'CH + S'],
  ['CHAPTER', ['CH', 'P', 'T', 'R'], 'on', 'CH + P + T + R'],
  ['CHARITY', ['CH', 'R', '/', 'T', 'Y'], 'on', 'CH + R / T + Y'],
  ['CHARM', ['CH', 'R', 'M'], 'on', 'CH + R + M'],
  ['CHARTER', ['CH', 'R', '/', 'T', 'R'], 'on', 'CH + R / T + R'],
  ['CHASE', ['CH', 'S'], 'on', 'CH + S'],
  ['CHEAT', ['CH', 'T'], 'on', 'CH + T'],
  ['CHEEK', ['CH', 'K'], 'on', 'CH + K'],
  ['CHEER', ['CH', 'R'], 'on', 'CH + R'],
  ['CHEESE', ['CH', 'S'], 'on', 'CH + S'],
  ['CHEF', ['CH', 'F'], 'on', 'CH + F'],
  ['CHERRY', ['CH', 'R', 'Y'], 'on', 'CH + R + Y'],
  ['CHEST', ['CH', 'S', 'T'], 'on', 'CH + S + T'],
  ['CHICKEN', ['CH', 'C', 'N'], 'on', 'CH + C + N'],
  ['CHILL', ['CH', 'L'], 'on', 'CH + L'],
  ['CHIMNEY', ['CH', 'M', 'N', 'Y'], 'on', 'CH + M + N + Y'],
  ['CHINA', ['CH', 'N'], 'on', 'CH + N'],
  ['CHOOSE', ['CH', 'S'], 'on', 'CH + S'],
  ['CHORD', ['CH', 'R', '/', 'D'], 'on', 'CH + R / D'],
  ['CHORUS', ['CH', 'R', 'S'], 'on', 'CH + R + S'],
  ['CHOSEN', ['CH', 'S', 'N'], 'on', 'CH + S + N'],
  ['CHRONIC', ['CH', 'R', 'N', 'C'], 'on', 'CH + R + N + C'],
  ['CIDER', ['C', 'D', 'R'], 'on', 'C + D + R'],
  ['CINEMA', ['C', 'N', 'M'], 'on', 'C + N + M'],
  ['CIRCLE', ['C', 'R', 'C', 'L'], 'on', 'C + R + C + L'],
  ['CIRCUIT', ['C', 'R', 'C', 'T'], 'on', 'C + R + C + T'],
  ['CITIZEN', ['C', 'T', 'Z', 'N'], 'on', 'C + T + Z + N'],
  ['CIVIC', ['C', 'V', 'C'], 'on', 'C + V + C'],
  ['CIVIL', ['C', 'V', 'L'], 'on', 'C + V + L'],
  ['CLAMP', ['C', 'L', 'M', 'P'], 'on', 'C + L + M + P'],
  ['CLASH', ['C', 'L', 'SH'], 'on', 'C + L + SH'],
  ['CLASP', ['C', 'L', 'S', 'P'], 'on', 'C + L + S + P'],
  ['CLASSIC', ['C', 'L', 'S', 'C'], 'on', 'C + L + S + C'],
  ['CLAUSE', ['C', 'L', 'S'], 'on', 'C + L + S'],
  ['CLEAN', ['C', 'L', 'N'], 'on', 'C + L + N'],
  ['CLERK', ['C', 'L', 'R', 'K'], 'on', 'C + L + R + K'],
  ['CLEVER', ['C', 'L', 'V', 'R'], 'on', 'C + L + V + R'],
  ['CLICK', ['C', 'L', 'C'], 'on', 'C + L + C'],
  ['CLIENT', ['C', 'L', 'N', 'T'], 'on', 'C + L + N + T'],
  ['CLIFF', ['C', 'L', 'F'], 'on', 'C + L + F'],
  ['CLIMATE', ['C', 'L', 'M', 'T'], 'on', 'C + L + M + T'],
  ['CLIMB', ['C', 'L', 'M'], 'on', 'C + L + M'],
  ['CLINIC', ['C', 'L', 'N', 'C'], 'on', 'C + L + N + C'],
  ['CLOCK', ['C', 'L', 'C'], 'on', 'C + L + C'],
  ['CLOSET', ['C', 'L', 'S', 'T'], 'on', 'C + L + S + T'],
  ['CLOTH', ['C', 'L', 'TH'], 'on', 'C + L + TH'],
  ['CLOUD', ['C', 'L', 'D'], 'on', 'C + L + D'],
  ['CLOVER', ['C', 'L', 'V', 'R'], 'on', 'C + L + V + R'],
  ['CLUSTER', ['C', 'L', 'S', 'T', 'R'], 'on', 'C + L + S + T + R'],
  ['COACH', ['C', 'CH'], 'on', 'C + CH'],
  ['COAST', ['C', 'S', 'T'], 'on', 'C + S + T'],
  ['COBRA', ['C', 'B', 'R'], 'on', 'C + B + R'],
  ['COFFEE', ['C', 'F'], 'on', 'C + F'],
  ['COHORT', ['C', 'H', 'R', '/', 'T'], 'on', 'C + H + R / T'],
  ['COLLAR', ['C', 'L', 'R'], 'on', 'C + L + R'],
  ['COLLECT', ['C', 'L', 'C', 'T'], 'on', 'C + L + C + T'],
  ['COLLEGE', ['C', 'L', 'G'], 'on', 'C + L + G'],
  ['COLOUR', ['C', 'L', 'R'], 'on', 'C + L + R'],
  ['COLUMN', ['C', 'L', 'M', 'N'], 'on', 'C + L + M + N'],
  ['COMBAT', ['C', 'M', 'B', 'T'], 'on', 'C + M + B + T'],
  ['COMBINE', ['C', 'M', 'B', 'N'], 'on', 'C + M + B + N'],
  ['COMEDY', ['C', 'M', 'D', 'Y'], 'on', 'C + M + D + Y'],
  ['COMFORT', ['C', 'M', 'F', 'R', '/', 'T'], 'on', 'C + M + F + R / T'],
  ['COMIC', ['C', 'M', 'C'], 'on', 'C + M + C'],
  ['COMMAND', ['C', 'M', 'N', 'D'], 'on', 'C + M + N + D'],
  ['COMMENT', ['C', 'M', 'N', 'T'], 'on', 'C + M + N + T'],
  ['COMMERCE', ['C', 'M', 'R', 'C'], 'on', 'C + M + R + C'],
  ['COMMIT', ['C', 'M', 'T'], 'on', 'C + M + T'],
  ['COMMON', ['C', 'M', 'N'], 'on', 'C + M + N'],
  ['COMPACT', ['C', 'M', 'P', 'C', 'T'], 'on', 'C + M + P + C + T'],
  ['COMPANY', ['C', 'M', 'P', 'N', 'Y'], 'on', 'C + M + P + N + Y'],
  ['COMPARE', ['C', 'M', 'P', 'R'], 'on', 'C + M + P + R'],
  ['COMPASS', ['C', 'M', 'P', 'S'], 'on', 'C + M + P + S'],
  ['COMPEL', ['C', 'M', 'P', 'L'], 'on', 'C + M + P + L'],
  ['COMPETE', ['C', 'M', 'P', 'T'], 'on', 'C + M + P + T'],
  ['COMPILE', ['C', 'M', 'P', 'L'], 'on', 'C + M + P + L'],
  ['COMPLEX', ['C', 'M', 'P', 'L', 'X'], 'on', 'C + M + P + L + X'],
  ['COMPLY', ['C', 'M', 'P', 'L', 'Y'], 'on', 'C + M + P + L + Y'],
  ['COMPOSE', ['C', 'M', 'P', 'S'], 'on', 'C + M + P + S'],
  ['COMPUTE', ['C', 'M', 'P', 'T'], 'on', 'C + M + P + T'],
  ['CONCEAL', ['C', 'N', 'C', 'L'], 'on', 'C + N + C + L'],
  ['CONCEDE', ['C', 'N', 'C', 'D'], 'on', 'C + N + C + D'],
  ['CONCEPT', ['C', 'N', 'C', 'P', 'T'], 'on', 'C + N + C + P + T'],
  ['CONCERN', ['C', 'N', 'C', 'R', 'N'], 'on', 'C + N + C + R + N'],
  ['CONCERT', ['C', 'N', 'C', 'R', '/', 'T'], 'on', 'C + N + C + R / T'],
  ['CONCISE', ['C', 'N', 'C', 'S'], 'on', 'C + N + C + S'],
  ['CONCLUDE', ['C', 'N', 'C', 'L', 'D'], 'on', 'C + N + C + L + D'],
  ['CONCORD', ['C', 'N', 'C', 'R', '/', 'D'], 'on', 'C + N + C + R / D'],
  ['CONCRETE', ['C', 'N', 'C', 'R', '/', 'T'], 'on', 'C + N + C + R / T'],
  ['CONDUCT', ['C', 'N', 'D', 'C', 'T'], 'on', 'C + N + D + C + T'],
  ['CONFER', ['C', 'N', 'F', 'R'], 'on', 'C + N + F + R'],
  ['CONFESS', ['C', 'N', 'F', 'S'], 'on', 'C + N + F + S'],
  ['CONFIDE', ['C', 'N', 'F', 'D'], 'on', 'C + N + F + D'],
  ['CONFIRM', ['C', 'N', 'F', 'R', 'M'], 'on', 'C + N + F + R + M'],
  ['CONFORM', ['C', 'N', 'F', 'R', 'M'], 'on', 'C + N + F + R + M'],
  ['CONFUSE', ['C', 'N', 'F', 'S'], 'on', 'C + N + F + S'],
  ['CONNECT', ['C', 'N', 'C', 'T'], 'on', 'C + N + C + T'],
  ['CONSENT', ['C', 'N', 'S', 'N', 'T'], 'on', 'C + N + S + N + T'],
  ['CONSIST', ['C', 'N', 'S', 'T'], 'on', 'C + N + S + T'],
  ['CONSOLE', ['C', 'N', 'S', 'L'], 'on', 'C + N + S + L'],
  ['CONSULT', ['C', 'N', 'S', 'L', 'T'], 'on', 'C + N + S + L + T'],
  ['CONSUME', ['C', 'N', 'S', 'M'], 'on', 'C + N + S + M'],
  ['CONTACT', ['C', 'N', 'T', 'C', 'T'], 'on', 'C + N + T + C + T'],
  ['CONTAIN', ['C', 'N', 'T', 'N'], 'on', 'C + N + T + N'],
  ['CONTENT', ['C', 'N', 'T', 'N', 'T'], 'on', 'C + N + T + N + T'],
  ['CONTEST', ['C', 'N', 'T', 'S', 'T'], 'on', 'C + N + T + S + T'],
  ['CONTEXT', ['C', 'N', 'T', 'X', 'T'], 'on', 'C + N + T + X + T'],
  ['CONTROL', ['C', 'N', 'T', 'R', 'L'], 'on', 'C + N + T + R + L'],
  ['CONVERT', ['C', 'N', 'V', 'R', '/', 'T'], 'on', 'C + N + V + R / T'],
  ['CONVEY', ['C', 'N', 'V', 'Y'], 'on', 'C + N + V + Y'],
  ['COOKIE', ['C', 'K'], 'on', 'C + K'],
  ['COOLER', ['C', 'L', 'R'], 'on', 'C + L + R'],
  ['COOPER', ['C', 'P', 'R'], 'on', 'C + P + R'],
  ['COPPER', ['C', 'P', 'R'], 'on', 'C + P + R'],
  ['CORAL', ['C', 'R', 'L'], 'on', 'C + R + L'],
  ['CORNER', ['C', 'R', 'N', 'R'], 'on', 'C + R + N + R'],
  ['CORRECT', ['C', 'R', 'C', 'T'], 'on', 'C + R + C + T'],
  ['CORRIDOR', ['C', 'R', '/', 'D', 'R'], 'on', 'C + R / D + R'],
  ['COSTUME', ['C', 'S', 'T', 'M'], 'on', 'C + S + T + M'],
  ['COTTAGE', ['C', 'T', 'G'], 'on', 'C + T + G'],
  ['COTTON', ['C', 'T', 'N'], 'on', 'C + T + N'],
  ['COUCH', ['C', 'CH'], 'on', 'C + CH'],
  ['COUNSEL', ['C', 'N', 'S', 'L'], 'on', 'C + N + S + L'],
  ['COUNT', ['C', 'N', 'T'], 'on', 'C + N + T'],
  ['COUNTER', ['C', 'N', 'T', 'R'], 'on', 'C + N + T + R'],
  ['COUNTRY', ['C', 'N', 'T', 'R', 'Y'], 'on', 'C + N + T + R + Y'],
  ['COUNTY', ['C', 'N', 'T', 'Y'], 'on', 'C + N + T + Y'],
  ['COUPLE', ['C', 'P', 'L'], 'on', 'C + P + L'],
  ['COUPON', ['C', 'P', 'N'], 'on', 'C + P + N'],
  ['COURAGE', ['C', 'R', 'G'], 'on', 'C + R + G'],
  ['COURSE', ['C', 'R', 'S'], 'on', 'C + R + S'],
  ['COUSIN', ['C', 'S', 'N'], 'on', 'C + S + N'],
  ['COVER', ['C', 'V', 'R'], 'on', 'C + V + R'],
  ['COVERT', ['C', 'V', 'R', '/', 'T'], 'on', 'C + V + R / T'],
  ['CRAFT', ['C', 'R', 'F', 'T'], 'on', 'C + R + F + T'],
  ['CRANE', ['C', 'R', 'N'], 'on', 'C + R + N'],
  ['CRATE', ['C', 'R', '/', 'T'], 'on', 'C + R / T'],
  ['CRAVE', ['C', 'R', 'V'], 'on', 'C + R + V'],
  ['CRAWL', ['C', 'R', 'W', 'L'], 'on', 'C + R + W + L'],
  ['CRAZY', ['C', 'R', 'Z', 'Y'], 'on', 'C + R + Z + Y'],
  ['CREAM', ['C', 'R', 'M'], 'on', 'C + R + M'],
  ['CREATE', ['C', 'R', '/', 'T'], 'on', 'C + R / T'],
  ['CREDIT', ['C', 'R', '/', 'D', 'T'], 'on', 'C + R / D + T'],
  ['CREEK', ['C', 'R', 'K'], 'on', 'C + R + K'],
  ['CREST', ['C', 'R', 'S', 'T'], 'on', 'C + R + S + T'],
  ['CRICKET', ['C', 'R', 'C', 'T'], 'on', 'C + R + C + T'],
  ['CRISP', ['C', 'R', 'S', 'P'], 'on', 'C + R + S + P'],
  ['CRITIC', ['C', 'R', '/', 'T', 'C'], 'on', 'C + R / T + C'],
  ['CROFT', ['C', 'R', 'F', 'T'], 'on', 'C + R + F + T'],
  ['CROSS', ['C', 'R', 'S'], 'on', 'C + R + S'],
  ['CROWD', ['C', 'R', 'W', 'D'], 'on', 'C + R + W + D'],
  ['CROWN', ['C', 'R', 'W', 'N'], 'on', 'C + R + W + N'],
  ['CRUDE', ['C', 'R', '/', 'D'], 'on', 'C + R / D'],
  ['CRUCIAL', ['C', 'R', 'C', 'L'], 'on', 'C + R + C + L'],
  ['CRUISE', ['C', 'R', 'S'], 'on', 'C + R + S'],
  ['CRUMB', ['C', 'R', 'M'], 'on', 'C + R + M'],
  ['CRUSH', ['C', 'R', 'SH'], 'on', 'C + R + SH'],
  ['CRUST', ['C', 'R', 'S', 'T'], 'on', 'C + R + S + T'],
  ['CULTURE', ['C', 'L', 'T', 'R'], 'on', 'C + L + T + R'],
  ['CUPBOARD', ['C', 'P', 'B', 'R', '/', 'D'], 'on', 'C + P + B + R / D'],
  ['CURATOR', ['C', 'R', '/', 'T', 'R'], 'on', 'C + R / T + R'],
  ['CURFEW', ['C', 'R', 'F', 'W'], 'on', 'C + R + F + W'],
  ['CURIOUS', ['C', 'R', 'S'], 'on', 'C + R + S'],
  ['CURRENT', ['C', 'R', 'N', 'T'], 'on', 'C + R + N + T'],
  ['CURRY', ['C', 'R', 'Y'], 'on', 'C + R + Y'],
  ['CURTAIN', ['C', 'R', '/', 'T', 'N'], 'on', 'C + R / T + N'],
  ['CURVE', ['C', 'R', 'V'], 'on', 'C + R + V'],
  ['CUSHION', ['C', 'SH', 'N'], 'on', 'C + SH + N'],
  ['CUSTARD', ['C', 'S', 'T', 'R', '/', 'D'], 'on', 'C + S + T + R / D'],
  ['CUSTODY', ['C', 'S', 'T', 'D', 'Y'], 'on', 'C + S + T + D + Y'],
  ['CUSTOM', ['C', 'S', 'T', 'M'], 'on', 'C + S + T + M'],
  ['CUTTER', ['C', 'T', 'R'], 'on', 'C + T + R'],
  ['CYCLE', ['C', 'Y', 'C', 'L'], 'on', 'C + Y + C + L'],
  ['DAILY', ['D', 'L', 'Y'], 'on', 'D + L + Y'],
  ['DAIRY', ['D', 'R', 'Y'], 'on', 'D + R + Y'],
  ['DAISY', ['D', 'S', 'Y'], 'on', 'D + S + Y'],
  ['DAMAGE', ['D', 'M', 'G'], 'on', 'D + M + G'],
  ['DANCE', ['D', 'N', 'C'], 'on', 'D + N + C'],
  ['DANGER', ['D', 'N', 'G', 'R'], 'on', 'D + N + G + R'],
  ['DARING', ['D', 'R', 'N', 'G'], 'on', 'D + R + N + G'],
  ['DARKER', ['D', 'R', 'K', 'R'], 'on', 'D + R + K + R'],
  ['DASHED', ['D', 'SH', 'D'], 'on', 'D + SH + D'],
  ['DATABASE', ['D', 'T', 'B', 'S'], 'on', 'D + T + B + S'],
  ['DAUGHTER', ['D', 'T', 'R'], 'on', 'D + T + R'],
  ['DAWN', ['D', 'W', 'N'], 'on', 'D + W + N'],
  ['DAYLIGHT', ['D', 'Y', 'L', 'T'], 'on', 'D + Y + L + T'],
  ['DEALER', ['D', 'L', 'R'], 'on', 'D + L + R'],
  ['DEARLY', ['D', 'R', 'L', 'Y'], 'on', 'D + R + L + Y'],
  ['DEBATE', ['D', 'B', 'T'], 'on', 'D + B + T'],
  ['DEBRIS', ['D', 'B', 'R', 'S'], 'on', 'D + B + R + S'],
  ['DEBTOR', ['D', 'B', 'T', 'R'], 'on', 'D + B + T + R'],
  ['DECADE', ['D', 'C', 'D'], 'on', 'D + C + D'],
  ['DECAY', ['D', 'C', 'Y'], 'on', 'D + C + Y'],
  ['DECEIVE', ['D', 'C', 'V'], 'on', 'D + C + V'],
  ['DECENT', ['D', 'C', 'N', 'T'], 'on', 'D + C + N + T'],
  ['DECIDE', ['D', 'C', 'D'], 'on', 'D + C + D'],
  ['DECLARE', ['D', 'C', 'L', 'R'], 'on', 'D + C + L + R'],
  ['DECLINE', ['D', 'C', 'L', 'N'], 'on', 'D + C + L + N'],
  ['DECODE', ['D', 'C', 'D'], 'on', 'D + C + D'],
  ['DECOR', ['D', 'C', 'R'], 'on', 'D + C + R'],
  ['DECREE', ['D', 'C', 'R'], 'on', 'D + C + R'],
  ['DEDUCT', ['D', 'C', 'T'], 'on', 'D + C + T'],
  ['DEFEAT', ['D', 'F', 'T'], 'on', 'D + F + T'],
  ['DEFECT', ['D', 'F', 'C', 'T'], 'on', 'D + F + C + T'],
  ['DEFENCE', ['D', 'F', 'N', 'C'], 'on', 'D + F + N + C'],
  ['DEFEND', ['D', 'F', 'N', 'D'], 'on', 'D + F + N + D'],
  ['DEFER', ['D', 'F', 'R'], 'on', 'D + F + R'],
  ['DEFINE', ['D', 'F', 'N'], 'on', 'D + F + N'],
  ['DEGREE', ['D', 'G', 'R'], 'on', 'D + G + R'],
  ['DELAY', ['D', 'L', 'Y'], 'on', 'D + L + Y'],
  ['DELETE', ['D', 'L', 'T'], 'on', 'D + L + T'],
  ['DELIGHT', ['D', 'L', 'T'], 'on', 'D + L + T'],
  ['DELIVER', ['D', 'L', 'V', 'R'], 'on', 'D + L + V + R'],
  ['DELTA', ['D', 'L', 'T'], 'on', 'D + L + T'],
  ['DEMAND', ['D', 'M', 'N', 'D'], 'on', 'D + M + N + D'],
  ['DENIAL', ['D', 'N', 'L'], 'on', 'D + N + L'],
  ['DENIM', ['D', 'N', 'M'], 'on', 'D + N + M'],
  ['DENSE', ['D', 'N', 'S'], 'on', 'D + N + S'],
  ['DENTAL', ['D', 'N', 'T', 'L'], 'on', 'D + N + T + L'],
  ['DEPART', ['D', 'P', 'R', '/', 'T'], 'on', 'D + P + R / T'],
  ['DEPEND', ['D', 'P', 'N', 'D'], 'on', 'D + P + N + D'],
  ['DEPICT', ['D', 'P', 'C', 'T'], 'on', 'D + P + C + T'],
  ['DEPLOY', ['D', 'P', 'L', 'Y'], 'on', 'D + P + L + Y'],
  ['DEPOSIT', ['D', 'P', 'S', 'T'], 'on', 'D + P + S + T'],
  ['DEPOT', ['D', 'P', 'T'], 'on', 'D + P + T'],
  ['DEPTH', ['D', 'P', 'TH'], 'on', 'D + P + TH'],
  ['DEPUTY', ['D', 'P', 'T', 'Y'], 'on', 'D + P + T + Y'],
  ['DERBY', ['D', 'R', 'B', 'Y'], 'on', 'D + R + B + Y'],
  ['DERIVE', ['D', 'R', 'V'], 'on', 'D + R + V'],
  ['DESERT', ['D', 'S', 'R', '/', 'T'], 'on', 'D + S + R / T'],
  ['DESERVE', ['D', 'S', 'R', 'V'], 'on', 'D + S + R + V'],
  ['DESIGN', ['D', 'S', 'G', 'N'], 'on', 'D + S + G + N'],
  ['DESIRE', ['D', 'S', 'R'], 'on', 'D + S + R'],
  ['DESKTOP', ['D', 'S', 'K', 'T', 'P'], 'on', 'D + S + K + T + P'],
  ['DESPAIR', ['D', 'S', 'P', 'R'], 'on', 'D + S + P + R'],
  ['DESPITE', ['D', 'S', 'P', 'T'], 'on', 'D + S + P + T'],
  ['DESSERT', ['D', 'S', 'R', '/', 'T'], 'on', 'D + S + R / T'],
  ['DESTINY', ['D', 'S', 'T', 'N', 'Y'], 'on', 'D + S + T + N + Y'],
  ['DETAIL', ['D', 'T', 'L'], 'on', 'D + T + L'],
  ['DETAIN', ['D', 'T', 'N'], 'on', 'D + T + N'],
  ['DETECT', ['D', 'T', 'C', 'T'], 'on', 'D + T + C + T'],
  ['DETOUR', ['D', 'T', 'R'], 'on', 'D + T + R'],
  ['DEVELOP', ['D', 'V', 'L', 'P'], 'on', 'D + V + L + P'],
  ['DEVICE', ['D', 'V', 'C'], 'on', 'D + V + C'],
  ['DEVISE', ['D', 'V', 'S'], 'on', 'D + V + S'],
  ['DEVOTE', ['D', 'V', 'T'], 'on', 'D + V + T'],
  ['DIAGRAM', ['D', 'G', 'R', 'M'], 'on', 'D + G + R + M'],
  ['DIALECT', ['D', 'L', 'C', 'T'], 'on', 'D + L + C + T'],
  ['DIALOGUE', ['D', 'L', 'G'], 'on', 'D + L + G'],
  ['DIAMOND', ['D', 'M', 'N', 'D'], 'on', 'D + M + N + D'],
  ['DIARY', ['D', 'R', 'Y'], 'on', 'D + R + Y'],
  ['DIESEL', ['D', 'S', 'L'], 'on', 'D + S + L'],
  ['DIFFER', ['D', 'F', 'R'], 'on', 'D + F + R'],
  ['DIGEST', ['D', 'G', 'S', 'T'], 'on', 'D + G + S + T'],
  ['DIGITAL', ['D', 'G', 'T', 'L'], 'on', 'D + G + T + L'],
  ['DIGNITY', ['D', 'G', 'N', 'T', 'Y'], 'on', 'D + G + N + T + Y'],
  ['DILEMMA', ['D', 'L', 'M'], 'on', 'D + L + M'],
  ['DILUTE', ['D', 'L', 'T'], 'on', 'D + L + T'],
  ['DIMLY', ['D', 'M', 'L', 'Y'], 'on', 'D + M + L + Y'],
  ['DINER', ['D', 'N', 'R'], 'on', 'D + N + R'],
  ['DINING', ['D', 'N', 'G'], 'on', 'D + N + G'],
  ['DINNER', ['D', 'N', 'R'], 'on', 'D + N + R'],
  ['DIPLOMA', ['D', 'P', 'L', 'M'], 'on', 'D + P + L + M'],
  ['DIRECT', ['D', 'R', 'C', 'T'], 'on', 'D + R + C + T'],
  ['DIRTY', ['D', 'R', '/', 'T', 'Y'], 'on', 'D + R / T + Y'],
  ['DISABLE', ['D', 'S', 'B', 'L'], 'on', 'D + S + B + L'],
  ['DISCARD', ['D', 'S', 'C', 'R', '/', 'D'], 'on', 'D + S + C + R / D'],
  ['DISCERN', ['D', 'S', 'C', 'R', 'N'], 'on', 'D + S + C + R + N'],
  ['DISCLOSE', ['D', 'S', 'C', 'L', 'S'], 'on', 'D + S + C + L + S'],
  ['DISCO', ['D', 'S', 'C'], 'on', 'D + S + C'],
  ['DISCOUNT', ['D', 'S', 'C', 'N', 'T'], 'on', 'D + S + C + N + T'],
  ['DISCOVER', ['D', 'S', 'C', 'V', 'R'], 'on', 'D + S + C + V + R'],
  ['DISCUSS', ['D', 'S', 'C', 'S'], 'on', 'D + S + C + S'],
  ['DISGUISE', ['D', 'S', 'G', 'S'], 'on', 'D + S + G + S'],
  ['DISMAY', ['D', 'S', 'M', 'Y'], 'on', 'D + S + M + Y'],
  ['DISMISS', ['D', 'S', 'M', 'S'], 'on', 'D + S + M + S'],
  ['DISPLAY', ['D', 'S', 'P', 'L', 'Y'], 'on', 'D + S + P + L + Y'],
  ['DISPOSE', ['D', 'S', 'P', 'S'], 'on', 'D + S + P + S'],
  ['DISPUTE', ['D', 'S', 'P', 'T'], 'on', 'D + S + P + T'],
  ['DISRUPT', ['D', 'S', 'R', 'P', 'T'], 'on', 'D + S + R + P + T'],
  ['DISTANT', ['D', 'S', 'T', 'N', 'T'], 'on', 'D + S + T + N + T'],
  ['DISTIL', ['D', 'S', 'T', 'L'], 'on', 'D + S + T + L'],
  ['DISTORT', ['D', 'S', 'T', 'R', '/', 'T'], 'on', 'D + S + T + R / T'],
  ['DISTURB', ['D', 'S', 'T', 'R', 'B'], 'on', 'D + S + T + R + B'],
  ['DITCH', ['D', 'T', 'CH'], 'on', 'D + T + CH'],
  ['DIVERSE', ['D', 'V', 'R', 'S'], 'on', 'D + V + R + S'],
  ['DIVERT', ['D', 'V', 'R', '/', 'T'], 'on', 'D + V + R / T'],
  ['DIVIDE', ['D', 'V', 'D'], 'on', 'D + V + D'],
  ['DIVINE', ['D', 'V', 'N'], 'on', 'D + V + N'],
  ['DIVING', ['D', 'V', 'N', 'G'], 'on', 'D + V + N + G'],
  ['DIZZY', ['D', 'Z', 'Y'], 'on', 'D + Z + Y'],
  ['DOCKET', ['D', 'C', 'T'], 'on', 'D + C + T'],
  ['DOCTOR', ['D', 'C', 'T', 'R'], 'on', 'D + C + T + R'],
  ['DOCTRINE', ['D', 'C', 'T', 'R', 'N'], 'on', 'D + C + T + R + N'],
  ['DOCUMENT', ['D', 'C', 'M', 'N', 'T'], 'on', 'D + C + M + N + T'],
  ['DOLLAR', ['D', 'L', 'R'], 'on', 'D + L + R'],
  ['DOLPHIN', ['D', 'L', 'F', 'N'], 'on', 'D + L + F + N'],
  ['DOMAIN', ['D', 'M', 'N'], 'on', 'D + M + N'],
  ['DOMESTIC', ['D', 'M', 'S', 'T', 'C'], 'on', 'D + M + S + T + C'],
  ['DONATE', ['D', 'N', 'T'], 'on', 'D + N + T'],
  ['DONKEY', ['D', 'N', 'K', 'Y'], 'on', 'D + N + K + Y'],
  ['DONOR', ['D', 'N', 'R'], 'on', 'D + N + R'],
  ['DOORWAY', ['D', 'R', 'W', 'Y'], 'on', 'D + R + W + Y'],
  ['DOSAGE', ['D', 'S', 'G'], 'on', 'D + S + G'],
  ['DOUBLE', ['D', 'B', 'L'], 'on', 'D + B + L'],
  ['DOUBT', ['D', 'B', 'T'], 'on', 'D + B + T'],
  ['DOZEN', ['D', 'Z', 'N'], 'on', 'D + Z + N'],
  ['DRAFT', ['D', 'R', 'F', 'T'], 'on', 'D + R + F + T'],
  ['DRAGON', ['D', 'R', 'G', 'N'], 'on', 'D + R + G + N'],
  ['DRAIN', ['D', 'R', 'N'], 'on', 'D + R + N'],
  ['DRAMA', ['D', 'R', 'M'], 'on', 'D + R + M'],
  ['DRAPE', ['D', 'R', 'P'], 'on', 'D + R + P'],
  ['DRASTIC', ['D', 'R', 'S', 'T', 'C'], 'on', 'D + R + S + T + C'],
  ['DRAWER', ['D', 'R', 'W', 'R'], 'on', 'D + R + W + R'],
  ['DREAM', ['D', 'R', 'M'], 'on', 'D + R + M'],
  ['DRESS', ['D', 'R', 'S'], 'on', 'D + R + S'],
  ['DRIED', ['D', 'R', '/', 'D'], 'on', 'D + R / D'],
  ['DRIFT', ['D', 'R', 'F', 'T'], 'on', 'D + R + F + T'],
  ['DRILL', ['D', 'R', 'L'], 'on', 'D + R + L'],
  ['DRINK', ['D', 'R', 'N', 'K'], 'on', 'D + R + N + K'],
  ['DRIVER', ['D', 'R', 'V', 'R'], 'on', 'D + R + V + R'],
  ['DRIZZLE', ['D', 'R', 'Z', 'L'], 'on', 'D + R + Z + L'],
  ['DRONE', ['D', 'R', 'N'], 'on', 'D + R + N'],
  ['DROVE', ['D', 'R', 'V'], 'on', 'D + R + V'],
  ['DROWN', ['D', 'R', 'W', 'N'], 'on', 'D + R + W + N'],
  ['DRUMMER', ['D', 'R', 'M', 'R'], 'on', 'D + R + M + R'],
  ['DRYER', ['D', 'R', 'Y', 'R'], 'on', 'D + R + Y + R'],
  ['DUAL', ['D', 'L'], 'on', 'D + L'],
  ['DUCHESS', ['D', 'CH', 'S'], 'on', 'D + CH + S'],
  ['DULY', ['D', 'L', 'Y'], 'on', 'D + L + Y'],
  ['DUMMY', ['D', 'M', 'Y'], 'on', 'D + M + Y'],
  ['DURING', ['D', 'R', 'N', 'G'], 'on', 'D + R + N + G'],
  ['DUSTER', ['D', 'S', 'T', 'R'], 'on', 'D + S + T + R'],
  ['DUSTY', ['D', 'S', 'T', 'Y'], 'on', 'D + S + T + Y'],
  ['DUTCH', ['D', 'T', 'CH'], 'on', 'D + T + CH'],
  ['DUTY', ['D', 'T', 'Y'], 'on', 'D + T + Y'],
  ['DWARF', ['D', 'W', 'R', 'F'], 'on', 'D + W + R + F'],
  ['DWELL', ['D', 'W', 'L'], 'on', 'D + W + L'],
  ['DYNAMIC', ['D', 'Y', 'N', 'M', 'C'], 'on', 'D + Y + N + M + C'],
  ['EAGER', ['E', 'G', 'R'], 'on', 'E + G + R'],
  ['EAGLE', ['E', 'G', 'L'], 'on', 'E + G + L'],
  ['EARLY', ['E', 'R', 'L', 'Y'], 'on', 'E + R + L + Y'],
  ['EARNEST', ['E', 'R', 'N', 'S', 'T'], 'on', 'E + R + N + S + T'],
  ['EARTH', ['E', 'R', 'TH'], 'on', 'E + R + TH'],
  ['EASEL', ['E', 'S', 'L'], 'on', 'E + S + L'],
  ['EASILY', ['E', 'S', 'L', 'Y'], 'on', 'E + S + L + Y'],
  ['EASTERN', ['E', 'S', 'T', 'R', 'N'], 'on', 'E + S + T + R + N'],
  ['EATERY', ['E', 'T', 'R', 'Y'], 'on', 'E + T + R + Y'],
  ['ECLIPSE', ['E', 'C', 'L', 'P', 'S'], 'on', 'E + C + L + P + S'],
  ['ECOLOGY', ['E', 'C', 'L', 'G', 'Y'], 'on', 'E + C + L + G + Y'],
  ['ECONOMY', ['E', 'C', 'N', 'M', 'Y'], 'on', 'E + C + N + M + Y'],
  ['EDIBLE', ['E', 'D', 'B', 'L'], 'on', 'E + D + B + L'],
  ['EDICT', ['E', 'D', 'C', 'T'], 'on', 'E + D + C + T'],
  ['EDIFICE', ['E', 'D', 'F', 'C'], 'on', 'E + D + F + C'],
  ['EDITION', ['E', 'D', 'T', 'N'], 'on', 'E + D + T + N'],
  ['EDITOR', ['E', 'D', 'T', 'R'], 'on', 'E + D + T + R'],
  ['EDUCATE', ['E', 'D', 'C', 'T'], 'on', 'E + D + C + T'],
  ['EFFECT', ['E', 'F', 'C', 'T'], 'on', 'E + F + C + T'],
  ['EFFORT', ['E', 'F', 'R', '/', 'T'], 'on', 'E + F + R / T'],
  ['EIGHT', ['E', 'T'], 'on', 'E + T'],
  ['EIGHTH', ['E', 'TH'], 'on', 'E + TH'],
  ['EIGHTY', ['E', 'T', 'Y'], 'on', 'E + T + Y'],
  ['EITHER', ['E', 'TH', 'R'], 'on', 'E + TH + R'],
  ['ELAPSE', ['E', 'L', 'P', 'S'], 'on', 'E + L + P + S'],
  ['ELASTIC', ['E', 'L', 'S', 'T', 'C'], 'on', 'E + L + S + T + C'],
  ['ELBOW', ['E', 'L', 'B', 'W'], 'on', 'E + L + B + W'],
  ['ELDER', ['E', 'L', 'D', 'R'], 'on', 'E + L + D + R'],
  ['ELECT', ['E', 'L', 'C', 'T'], 'on', 'E + L + C + T'],
  ['ELEGANT', ['E', 'L', 'G', 'N', 'T'], 'on', 'E + L + G + N + T'],
  ['ELEMENT', ['E', 'L', 'M', 'N', 'T'], 'on', 'E + L + M + N + T'],
  ['ELEVATE', ['E', 'L', 'V', 'T'], 'on', 'E + L + V + T'],
  ['ELEVEN', ['E', 'L', 'V', 'N'], 'on', 'E + L + V + N'],
  ['ELICIT', ['E', 'L', 'C', 'T'], 'on', 'E + L + C + T'],
  ['ELIGIBLE', ['E', 'L', 'G', 'B', 'L'], 'on', 'E + L + G + B + L'],
  ['ELITE', ['E', 'L', 'T'], 'on', 'E + L + T'],
  ['ELM', ['E', 'L', 'M'], 'on', 'E + L + M'],
  ['ELOQUENT', ['E', 'L', 'Q', 'N', 'T'], 'on', 'E + L + Q + N + T'],
  ['EMBARK', ['E', 'M', 'B', 'R', 'K'], 'on', 'E + M + B + R + K'],
  ['EMBASSY', ['E', 'M', 'B', 'S', 'Y'], 'on', 'E + M + B + S + Y'],
  ['EMBED', ['E', 'M', 'B', 'D'], 'on', 'E + M + B + D'],
  ['EMBER', ['E', 'M', 'B', 'R'], 'on', 'E + M + B + R'],
  ['EMBLEM', ['E', 'M', 'B', 'L', 'M'], 'on', 'E + M + B + L + M'],
  ['EMBODY', ['E', 'M', 'B', 'D', 'Y'], 'on', 'E + M + B + D + Y'],
  ['EMBRACE', ['E', 'M', 'B', 'R', 'C'], 'on', 'E + M + B + R + C'],
  ['EMERALD', ['E', 'M', 'R', 'L', 'D'], 'on', 'E + M + R + L + D'],
  ['EMERGE', ['E', 'M', 'R', 'G'], 'on', 'E + M + R + G'],
  ['EMINENT', ['E', 'M', 'N', 'T'], 'on', 'E + M + N + T'],
  ['EMIT', ['E', 'M', 'T'], 'on', 'E + M + T'],
  ['EMOTION', ['E', 'M', 'T', 'N'], 'on', 'E + M + T + N'],
  ['EMPATHY', ['E', 'M', 'P', 'TH', 'Y'], 'on', 'E + M + P + TH + Y'],
  ['EMPEROR', ['E', 'M', 'P', 'R'], 'on', 'E + M + P + R'],
  ['EMPIRE', ['E', 'M', 'P', 'R'], 'on', 'E + M + P + R'],
  ['EMPLOY', ['E', 'M', 'P', 'L', 'Y'], 'on', 'E + M + P + L + Y'],
  ['EMPOWER', ['E', 'M', 'P', 'W', 'R'], 'on', 'E + M + P + W + R'],
  ['EMPTY', ['E', 'M', 'P', 'T', 'Y'], 'on', 'E + M + P + T + Y'],
  ['ENABLE', ['E', 'N', 'B', 'L'], 'on', 'E + N + B + L'],
  ['ENACT', ['E', 'N', 'C', 'T'], 'on', 'E + N + C + T'],
  ['ENAMEL', ['E', 'N', 'M', 'L'], 'on', 'E + N + M + L'],
  ['ENCHANT', ['E', 'N', 'CH', 'N', 'T'], 'on', 'E + N + CH + N + T'],
  ['ENCLOSE', ['E', 'N', 'C', 'L', 'S'], 'on', 'E + N + C + L + S'],
  ['ENCODE', ['E', 'N', 'C', 'D'], 'on', 'E + N + C + D'],
  ['ENCORE', ['E', 'N', 'C', 'R'], 'on', 'E + N + C + R'],
  ['ENDLESS', ['E', 'N', 'D', 'L', 'S'], 'on', 'E + N + D + L + S'],
  ['ENDORSE', ['E', 'N', 'D', 'R', 'S'], 'on', 'E + N + D + R + S'],
  ['ENDOW', ['E', 'N', 'D', 'W'], 'on', 'E + N + D + W'],
  ['ENDURE', ['E', 'N', 'D', 'R'], 'on', 'E + N + D + R'],
  ['ENERGY', ['E', 'N', 'R', 'G', 'Y'], 'on', 'E + N + R + G + Y'],
  ['ENFORCE', ['E', 'N', 'F', 'R', 'C'], 'on', 'E + N + F + R + C'],
  ['ENGAGE', ['E', 'N', 'G'], 'on', 'E + N + G'],
  ['ENGINE', ['E', 'N', 'G', 'N'], 'on', 'E + N + G + N'],
  ['ENHANCE', ['E', 'N', 'H', 'N', 'C'], 'on', 'E + N + H + N + C'],
  ['ENIGMA', ['E', 'N', 'G', 'M'], 'on', 'E + N + G + M'],
  ['ENJOY', ['E', 'N', 'J', 'Y'], 'on', 'E + N + J + Y'],
  ['ENLARGE', ['E', 'N', 'L', 'R', 'G'], 'on', 'E + N + L + R + G'],
  ['ENLIST', ['E', 'N', 'L', 'S', 'T'], 'on', 'E + N + L + S + T'],
  ['ENOUGH', ['E', 'N'], 'on', 'E + N'],
  ['ENQUIRE', ['E', 'N', 'Q', 'R'], 'on', 'E + N + Q + R'],
  ['ENRICH', ['E', 'N', 'R', 'CH'], 'on', 'E + N + R + CH'],
  ['ENROL', ['E', 'N', 'R', 'L'], 'on', 'E + N + R + L'],
  ['ENSIGN', ['E', 'N', 'S', 'G', 'N'], 'on', 'E + N + S + G + N'],
  ['ENSUE', ['E', 'N', 'S'], 'on', 'E + N + S'],
  ['ENSURE', ['E', 'N', 'S', 'R'], 'on', 'E + N + S + R'],
  ['ENTAIL', ['E', 'N', 'T', 'L'], 'on', 'E + N + T + L'],
  ['ENTER', ['E', 'N', 'T', 'R'], 'on', 'E + N + T + R'],
  ['ENTICE', ['E', 'N', 'T', 'C'], 'on', 'E + N + T + C'],
  ['ENTIRE', ['E', 'N', 'T', 'R'], 'on', 'E + N + T + R'],
  ['ENTITY', ['E', 'N', 'T', 'Y'], 'on', 'E + N + T + Y'],
  ['ENTREE', ['E', 'N', 'T', 'R'], 'on', 'E + N + T + R'],
  ['ENTRY', ['E', 'N', 'T', 'R', 'Y'], 'on', 'E + N + T + R + Y'],
  ['ENVELOPE', ['E', 'N', 'V', 'L', 'P'], 'on', 'E + N + V + L + P'],
  ['ENVOY', ['E', 'N', 'V', 'Y'], 'on', 'E + N + V + Y'],
  ['ENZYME', ['E', 'N', 'Z', 'Y', 'M'], 'on', 'E + N + Z + Y + M'],
  ['EPISODE', ['E', 'P', 'S', 'D'], 'on', 'E + P + S + D'],
  ['EPOCH', ['E', 'P', 'CH'], 'on', 'E + P + CH'],
  ['EQUAL', ['E', 'Q', 'L'], 'on', 'E + Q + L'],
  ['EQUATE', ['E', 'Q', 'T'], 'on', 'E + Q + T'],
  ['EQUATOR', ['E', 'Q', 'T', 'R'], 'on', 'E + Q + T + R'],
  ['EQUIP', ['E', 'Q', 'P'], 'on', 'E + Q + P'],
  ['EQUITY', ['E', 'Q', 'T', 'Y'], 'on', 'E + Q + T + Y'],
  ['ERASE', ['E', 'R', 'S'], 'on', 'E + R + S'],
  ['ERECT', ['E', 'R', 'C', 'T'], 'on', 'E + R + C + T'],
  ['ERODE', ['E', 'R', '/', 'D'], 'on', 'E + R / D'],
  ['ERRAND', ['E', 'R', 'N', 'D'], 'on', 'E + R + N + D'],
  ['ERRATIC', ['E', 'R', '/', 'T', 'C'], 'on', 'E + R / T + C'],
  ['ERROR', ['E', 'R'], 'on', 'E + R'],
  ['ESCAPE', ['E', 'S', 'C', 'P'], 'on', 'E + S + C + P'],
  ['ESCORT', ['E', 'S', 'C', 'R', '/', 'T'], 'on', 'E + S + C + R / T'],
  ['ESPECIAL', ['E', 'S', 'P', 'C', 'L'], 'on', 'E + S + P + C + L'],
  ['ESSAY', ['E', 'S', 'Y'], 'on', 'E + S + Y'],
  ['ESSENCE', ['E', 'S', 'N', 'C'], 'on', 'E + S + N + C'],
  ['ESTATE', ['E', 'S', 'T'], 'on', 'E + S + T'],
  ['ESTEEM', ['E', 'S', 'T', 'M'], 'on', 'E + S + T + M'],
  ['ESTUARY', ['E', 'S', 'T', 'R', 'Y'], 'on', 'E + S + T + R + Y'],
  ['ETERNAL', ['E', 'T', 'R', 'N', 'L'], 'on', 'E + T + R + N + L'],
  ['ETHIC', ['E', 'TH', 'C'], 'on', 'E + TH + C'],
  ['ETHOS', ['E', 'TH', 'S'], 'on', 'E + TH + S'],
  ['EULOGY', ['E', 'L', 'G', 'Y'], 'on', 'E + L + G + Y'],
  ['EVADE', ['E', 'V', 'D'], 'on', 'E + V + D'],
  ['EVALUATE', ['E', 'V', 'L', 'T'], 'on', 'E + V + L + T'],
  ['EVENING', ['E', 'V', 'N', 'G'], 'on', 'E + V + N + G'],
  ['EVIDENT', ['E', 'V', 'D', 'N', 'T'], 'on', 'E + V + D + N + T'],
  ['EVOKE', ['E', 'V', 'K'], 'on', 'E + V + K'],
  ['EVOLVE', ['E', 'V', 'L', 'V'], 'on', 'E + V + L + V'],
  ['EXCEED', ['E', 'X', 'C', 'D'], 'on', 'E + X + C + D'],
  ['EXCEL', ['E', 'X', 'C', 'L'], 'on', 'E + X + C + L'],
  ['EXCEPT', ['E', 'X', 'C', 'P', 'T'], 'on', 'E + X + C + P + T'],
  ['EXCESS', ['E', 'X', 'C', 'S'], 'on', 'E + X + C + S'],
  ['EXCHANGE', ['E', 'X', 'CH', 'N', 'G'], 'on', 'E + X + CH + N + G'],
  ['EXCITE', ['E', 'X', 'C', 'T'], 'on', 'E + X + C + T'],
  ['EXCLAIM', ['E', 'X', 'C', 'L', 'M'], 'on', 'E + X + C + L + M'],
  ['EXCLUDE', ['E', 'X', 'C', 'L', 'D'], 'on', 'E + X + C + L + D'],
  ['EXCUSE', ['E', 'X', 'C', 'S'], 'on', 'E + X + C + S'],
  ['EXECUTE', ['E', 'X', 'C', 'T'], 'on', 'E + X + C + T'],
  ['EXEMPT', ['E', 'X', 'M', 'P', 'T'], 'on', 'E + X + M + P + T'],
  ['EXERCISE', ['E', 'X', 'R', 'C', 'S'], 'on', 'E + X + R + C + S'],
  ['EXERT', ['E', 'X', 'R', '/', 'T'], 'on', 'E + X + R / T'],
  ['EXHALE', ['E', 'X', 'H', 'L'], 'on', 'E + X + H + L'],
  ['EXHIBIT', ['E', 'X', 'H', 'B', 'T'], 'on', 'E + X + H + B + T'],
  ['EXHORT', ['E', 'X', 'H', 'R', '/', 'T'], 'on', 'E + X + H + R / T'],
  ['EXILE', ['E', 'X', 'L'], 'on', 'E + X + L'],
  ['EXIST', ['E', 'X', 'S', 'T'], 'on', 'E + X + S + T'],
  ['EXODUS', ['E', 'X', 'D', 'S'], 'on', 'E + X + D + S'],
  ['EXOTIC', ['E', 'X', 'T', 'C'], 'on', 'E + X + T + C'],
];

// Beat 1 continuous 1-stroke joins come FIRST, followed by the gated disjoined milestone sequence
// (TO-DO -> DATE -> DID -> TIGHT -> RIGHT -> RED), then remaining Beat 1..4 priority vocabulary.
const CURATED_WORD_FREQUENCY_ORDER = [
  // Beat 1: Core continuous 1-stroke joins (taught immediately after base letters)
  'HAT', 'TOP', 'HER', 'TO-THE',
  // Beat 1 Milestone: Disjoined 2-stroke outlines (gated until 3+ distinct continuous families are proven; 1-by-1)
  'TO-DO', 'DATE', 'DID', 'TIGHT', 'RIGHT', 'RED',
  // Remaining Beat 1 continuous & disjoined words feeding Tier 1 statements & passages
  'PUT', 'PATH', 'THAT', 'THERE', 'HAD', 'PAPER', 'READ', 'WRITE', 'HARD', 'REPORT', 'PART', 'PORT', 'ROAD',
  'HIT', 'HOT', 'PET', 'PAT', 'TAP', 'TIP', 'DIP', 'DEEP', 'THEIR', 'THREE', 'THIRD', 'RATE', 'HEARD', 'TRIP', 'DROP', 'DRIP',
  // Beat 2–4 priority vocabulary feeding Tier 2–4 Read-Back Statements & Sentences
  'CAT', 'CAR', 'SAME', 'MAN', 'NEWS', 'LOCAL', 'COUNCIL', 'POLICE', 'PRESS', 'STORY', 'COURT',
  'CALL', 'MEET', 'LATER', 'WE-WILL', 'IN-THE', 'CITY', 'CLASS', 'POST', 'START', 'STREET',
  'DOG', 'BAD', 'FOR', 'BLACK', 'JUDGE', 'BRIEF', 'FIND', 'TRUTH', 'NORTH', 'WEST', 'FROM-THE',
  'TAKE', 'BOOK', 'WORK', 'TEA', 'RAY', 'ON', 'UP', 'OFFICE', 'GOOD', 'GOVERNMENT', 'PLAN', 'MORE',
  'EXACT', 'TIME', 'SEE', 'I-WILL', 'AT-THE', 'WE-HAVE', 'DO-YOU', 'CHECK', 'WHAT', 'QUITE', 'ZERO', 'VERY', 'BOX', 'EXTRA',
];

// Automated cross-check metadata against gonzo-engineering/teeline-online (MIT Licence)
// Sources: website/src/lib/data/outlines.json, special-outlines.json, and disemvowel.ts
const TEELINE_ONLINE_CURATED = new Set(["MEMBER","MORE","MAIN","MEAN","WORD","CARE","CODE","COUNCIL","NORTH","BEAT","BOAT","FAIR","FALL","FEAR","FILE","CHIEF","MAY","SEE","HAVE","SAVE","GOVERNMENT","ABOUT","BOUGHT","CHEAT","CHEF","DEFEAT"]);
const TEELINE_ONLINE_RULE = new Set(["HAD","HIT","HOT","PET","PUT","PAT","TAP","TIP","DIP","DEEP","PATH","THIRD","READ","ROAD","PORT","HARD","HEARD","RATE","PAPER","TRIP","DROP","DRIP","TEAM","NAME","HOME","HOUSE","HEAD","LAND","LINE","LIST","LAST","LATE","LETTER","LATER","MATTER","MEET","MIND","MONTH","MOST","WEST","WATER","WAIT","SHIP","SHOP","SHOT","SHOW","SHORT","SHARE","START","STATE","STAND","STREET","STAGE","COST","CASE","CALL","COLD","CARD","CASH","CLAIM","CLEAR","CLOSE","COAT","NINE","NOTE","NEED","NIGHT","REPORT","PLAN","PLANT","POWER","PRINT","SPORT","STORE","STORM","TRAIN","TRADE","TRIAL","TRUST","TRUTH","SORT","BACK","BASE","BEST","BILL","BIRD","BOARD","BOND","BORN","BOTH","BRIEF","BROAD","BUILD","FARM","FAST","FILM","FIND","FINE","FIRM","FIRST","FLAG","FLAT","FLOOR","FOOD","FOOT","FORM","FRESH","FRIEND","FRONT","STAFF","GAME","GATE","GIRL","GLAD","GOAL","GOLD","GOOD","GRAND","GRANT","GREAT","GREEN","GROUP","GUARD","GUEST","JOIN","JOINT","JUST","CHANGE","CHARGE","CHART","CHEAP","QUOTE","QUICK","QUEEN","QUARTER","ZONE","FREE","TREE","IDEA","OPEN","OVER","ORDER","OFFER","UNDER","UNIT","UNION","KEEP","KING","WEEK","WALK","TALK","MARK","MARKET","DARK","PARK","TASK","RISK","DESK","LINK","LOOK","MAKE","SPEAK","BREAK","BANK","VALUE","VIEW","VOTE","VISIT","EVENT","MOVE","LOVE","LIVE","GIVE","SERVE","DRIVE","PROVE","SEVEN","YEAR","YOUNG","YET","YES","TAX","TEXT","FIX","SIX","ABOVE","ACCESS","ACROSS","ACTION","ACTIVE","ACTOR","ACTUAL","ADMIT","ADOPT","ADULT","ADVICE","ADVISE","AFFAIR","AGAIN","AGENT","AHEAD","AIMED","ALARM","ALBUM","ALERT","ALIKE","ALIVE","ALLOW","ALONE","ALONG","ALTER","AMONG","ANGLE","ANNUAL","ANSWER","ANYONE","APART","APPEAL","APPEAR","APPLE","APPLY","ARCHIVE","ARISE","ARMED","ARRIVE","ARTICLE","ARTIST","ASIDE","ASKED","ASPECT","ASSET","ASSIGN","ASSUME","ATTACH","ATTAIN","ATTEND","AUTHOR","AUTUMN","AVOID","AWAKE","AWARD","AWARE","BACKUP","BAKERY","BALANCE","BALLOT","BANNER","BARGAIN","BARREL","BASED","BASIC","BASIN","BASKET","BATCH","BEACH","BEACON","BEHALF","BEHAVE","BEHIND","BELIEF","BELONG","BELOW","BENCH","BENEFIT","BESIDE","BETTER","BEYOND","BICYCLE","BIGGER","BILLION","BINARY","BISHOP","BITTER","BLAME","BLANK","BLANKET","BLEND","BLESS","BLOCK","BLOOM","BOAST","BONUS","BOOST","BOOTH","BORDER","BORROW","BOTHER","BOTTLE","BOTTOM","BOUNCE","BOUND","BRANCH","BRAND","BRAVE","BREAD","BREATH","BREEZE","BRICK","BRIGHT","BRING","BROKEN","BROKER","BRONZE","BROOK","BROTHER","BROUGHT","BROWN","BRUSH","BUCKET","BUFFER","BUILT","BUNDLE","BURDEN","BURST","BUTTER","BUTTON","BUYER","CABIN","CABLE","CACHE","CALLED","CALM","CAMPUS","CANAL","CANCEL","CANDLE","CANVAS","CAPABLE","CAPITAL","CAPTAIN","CAPTURE","CARBON","CAREFUL","CARPET","CARROT","CARRY","CARTON","CARVE","CASTLE","CASUAL","CATCH","CAUSE","CAUTION","CEASE","CEILING","CELLAR","CEMENT","CENTRE","CENTURY","CERAMIC","CEREAL","CERTAIN","CHAIN","CHAIR","CHALK","CHAMBER","CHANCE","CHANNEL","CHAOS","CHAPTER","CHARITY","CHARM","CHARTER","CHASE","CHEEK","CHEER","CHEESE","CHERRY","CHEST","CHICKEN","CHILL","CHIMNEY","CHOOSE","CHORD","CHORUS","CHOSEN","CHRONIC","CIDER","CIRCLE","CIRCUIT","CITIZEN","CIVIC","CIVIL","CLAMP","CLASH","CLASP","CLASSIC","CLAUSE","CLEAN","CLERK","CLEVER","CLICK","CLIENT","CLIFF","CLIMATE","CLINIC","CLOCK","CLOSET","CLOTH","CLOUD","CLOVER","CLUSTER","COACH","COAST","COHORT","COLLAR","COLLECT","COLLEGE","COLOUR","COLUMN","COMBAT","COMBINE","COMEDY","COMFORT","COMIC","COMMAND","COMMENT","COMMERCE","COMMIT","COMMON","COMPACT","COMPARE","COMPASS","COMPEL","COMPETE","COMPILE","COMPLEX","COMPLY","COMPOSE","COMPUTE","CONCEAL","CONCEDE","CONCEPT","CONCERN","CONCERT","CONCISE","CONCLUDE","CONCORD","CONCRETE","CONDUCT","CONFER","CONFESS","CONFIDE","CONFIRM","CONFORM","CONFUSE","CONNECT","CONSENT","CONSOLE","CONSULT","CONSUME","CONTACT","CONTAIN","CONTENT","CONTEST","CONTEXT","CONTROL","CONVERT","CONVEY","COOLER","COOPER","COPPER","CORAL","CORNER","CORRECT","CORRIDOR","COSTUME","COTTAGE","COTTON","COUCH","COUNSEL","COUNT","COUNTER","COUPLE","COUPON","COURAGE","COURSE","COUSIN","COVER","COVERT","CRAFT","CRANE","CRATE","CRAVE","CRAWL","CRAZY","CREAM","CREATE","CREDIT","CREEK","CREST","CRICKET","CRISP","CRITIC","CROFT","CROSS","CROWD","CROWN","CRUDE","CRUCIAL","CRUISE","CRUSH","CRUST","CULTURE","CUPBOARD","CURATOR","CURFEW","CURIOUS","CURRENT","CURRY","CURTAIN","CURVE","CUSHION","CUSTARD","CUSTODY","CUSTOM","CUTTER","CYCLE","DAILY","DAIRY","DAISY","DAMAGE","DANCE","DANGER","DARING","DARKER","DASHED","DATABASE","DAUGHTER","DAWN","DAYLIGHT","DEALER","DEARLY","DEBATE","DEBRIS","DEBTOR","DECADE","DECAY","DECEIVE","DECENT","DECIDE","DECLARE","DECLINE","DECODE","DECOR","DEFECT","DEFENCE","DEFEND","DEFER","DEFINE","DELAY","DELETE","DELIGHT","DELIVER","DEMAND","DENIAL","DENIM","DENSE","DENTAL","DEPART","DEPEND","DEPICT","DEPLOY","DEPOSIT","DEPOT","DEPTH","DEPUTY","DERBY","DERIVE","DESERT","DESERVE","DESIGN","DESIRE","DESKTOP","DESPAIR","DESPITE","DESSERT","DESTINY","DETAIL","DETAIN","DETECT","DETOUR","DEVICE","DEVISE","DEVOTE","DIAGRAM","DIALECT","DIAMOND","DIARY","DIESEL","DIFFER","DIGEST","DIGITAL","DIGNITY","DILUTE","DIMLY","DINER","DINNER","DIRECT","DIRTY","DISABLE","DISCARD","DISCERN","DISCLOSE","DISCOVER","DISCUSS","DISGUISE","DISMAY","DISMISS","DISPLAY","DISPOSE","DISPUTE","DISRUPT","DISTANT","DISTIL","DISTORT","DISTURB","DITCH","DIVERSE","DIVERT","DIVIDE","DIVINE","DIVING","DIZZY","DOCKET","DOCTOR","DOCTRINE","DOCUMENT","DOLLAR","DOMAIN","DOMESTIC","DONATE","DONKEY","DONOR","DOORWAY","DOSAGE","DOUBLE","DOUBT","DOZEN","DRAFT","DRAGON","DRAIN","DRAPE","DRASTIC","DRAWER","DREAM","DRESS","DRIED","DRIFT","DRILL","DRINK","DRIVER","DRIZZLE","DRONE","DROVE","DROWN","DRUMMER","DRYER","DUAL","DUCHESS","DULY","DUMMY","DURING","DUSTER","DUSTY","DUTCH","DUTY","DWARF","DWELL","DYNAMIC","EAGER","EAGLE","EARLY","EARNEST","EARTH","EASEL","EASILY","EASTERN","EATERY","ECLIPSE","ECOLOGY","ECONOMY","EDIBLE","EDICT","EDIFICE","EDITION","EDITOR","EDUCATE","EFFECT","EFFORT","EIGHT","EIGHTH","EIGHTY","EITHER","ELAPSE","ELASTIC","ELBOW","ELDER","ELECT","ELEGANT","ELEMENT","ELEVATE","ELEVEN","ELICIT","ELIGIBLE","ELITE","ELM","ELOQUENT","EMBARK","EMBASSY","EMBED","EMBER","EMBLEM","EMBODY","EMBRACE","EMERALD","EMERGE","EMIT","EMOTION","EMPATHY","EMPIRE","EMPOWER","EMPTY","ENABLE","ENACT","ENAMEL","ENCHANT","ENCODE","ENCORE","ENDLESS","ENDORSE","ENDOW","ENDURE","ENERGY","ENFORCE","ENGINE","ENHANCE","ENJOY","ENLARGE","ENLIST","ENQUIRE","ENRICH","ENROL","ENSIGN","ENSURE","ENTAIL","ENTER","ENTICE","ENTIRE","ENTRY","ENVELOPE","ENVOY","ENZYME","EPISODE","EPOCH","EQUATE","EQUATOR","EQUIP","EQUITY","ERASE","ERECT","ERODE","ERRAND","ERRATIC","ESCAPE","ESCORT","ESPECIAL","ESSAY","ESSENCE","ESTEEM","ESTUARY","ETERNAL","ETHIC","ETHOS","EULOGY","EVADE","EVALUATE","EVOKE","EVOLVE","EXCEED","EXCEL","EXCEPT","EXCESS","EXCITE","EXCLAIM","EXCLUDE","EXCUSE","EXECUTE","EXEMPT","EXERCISE","EXERT","EXHALE","EXHIBIT","EXHORT","EXILE","EXODUS","EXOTIC"]);
const TEELINE_ONLINE_SPECIAL_HINTS = {"THAT":"custom","THERE":"THRTR","THEIR":"THRTR","TIME":"custom","HAND":"custom","WORLD":"custom","SHALL":"SH","CITY":"custom","POLICE":"P","POINT":"custom","SPOT":"custom","PUBLIC":"PB","CLUB":"CB","FACT":"custom","INFORM":"custom","GENERAL":"GN","JOB":"custom","JURY":"custom","CHILD":"CHDCHT","CHURCH":"custom","CHAIRMAN":"custom","MUCH":"custom","WHERE":"custom","WHICH":"custom","DAY":"D","WAY":"W","AREA":"custom","ONLY":"custom","KIND":"K","EVERY":"E","NEXT":"custom","ACCOUNT":"AC","AFTER":"A","AMOUNT":"custom","APRIL":"APR","ARRANGE":"custom","AUGUST":"AG","BEGAN":"custom","BEGIN":"custom","COMPANY":"CO","COUNTRY":"custom","COUNTY":"CN","DEVELOP":"DV","DISCOUNT":"DSC","EMPLOY":"custom","ENCLOSE":"EC","EQUAL":"Q","EVIDENT":"custom","EXCHANGE":"custom","EXIST":"custom"};

const DISJOIN_MILESTONE_CONTINUOUS_COUNT = 3; // Prove 3+ continuous 1-stroke words before disjoined 2-stroke outlines unlock
const DISJOIN_STEP_REPS = 2;                  // Clean reps on each disjoined pattern before the next disjoined pattern unlocks

function buildCurriculumEngine(baseSignSpecs, handWordSpecs, composedWordSpecs, curatedFrequencyOrder) {
  const byId = Object.create(null);
  const entries = [];
  const signs = [];
  const words = [];
  const signTierById = Object.create(null);
  const freqRankMap = Object.fromEntries(curatedFrequencyOrder.map((w, i) => [w, i + 1]));
  let nextFallbackRank = curatedFrequencyOrder.length + 1;

  const computeEntryEquivKey = (entry) => {
    if (entry.kind === 'sign') return `SIGN:${entry.id}`;
    const toks = entry.equivTokens || entry.tokens;
    if (toks[0]?.startsWith('SPECIAL:')) return toks[0];
    // In authentic UK Teeline, T and D share one identical dash when joined continuously after a stroke.
    const norm = toks.map((tok, i) => (i > 0 && toks[i - 1] !== '/' && (tok === 'T' || tok === 'D')) ? 'TD' : tok);
    return `${entry.pos}:${norm.join('+')}`;
  };

  const inferComposedSource = (note) => {
    const m = /^Butler\s+[^:]+/.exec(note || '');
    return m ? `${m[0].trim()} (auto-composed)` : 'Auto-composed (Teeline rules)';
  };

  // 1. Register base signs in canonical curriculum order
  baseSignSpecs.forEach((spec, idx) => {
    const entry = {
      id: spec.id,
      word: spec.word,
      kind: 'sign',
      tokens: [...spec.tokens],
      pos: spec.pos,
      tier: spec.tier,
      frequencyRank: idx + 1,
      familyRoot: spec.familyRoot ?? spec.id,
      skeletonHint: spec.skeletonHint,
      verified: spec.verified ?? true,
      source: spec.source || 'Butler / Teeline Gold',
      briefPrompt: spec.briefPrompt ?? null,
      brief: spec.brief || '',
      dirHint: spec.dirHint || '',
      strokes: spec.strokes,
      reqs: [],
      disjoined: false,
      disjoinOrder: null,
      tdPair: null,
      orderedStrokes: false,
      mustRise: !!spec.mustRise,
      mustRiseFirst: false,
      anyDir: !!spec.anyDir,
      disjoinHighT: false,
      disjoinLowD: false,
      tokenCount: 1,
      complexity: 1,
      // Compatibility aliases for rendering & grading
      label: spec.word,
      rule: spec.skeletonHint,
    };
    entry.equivKey = computeEntryEquivKey(entry);
    byId[entry.id] = entry;
    signTierById[entry.id] = entry.tier;
    signs.push(entry);
    entries.push(entry);
  });

  // 2. Register hand-tuned verified word outlines
  for (const spec of handWordSpecs) {
    const cleanTokens = spec.tokens.filter(t => t !== '/');
    const reqs = [...new Set(cleanTokens)];
    const hasDisjoin = spec.tokens.includes('/') || !!spec.tdPair || spec.strokes.length >= 2;
    const tier = spec.tier ?? Math.max(1, ...reqs.map(r => signTierById[r] || 1));
    const frequencyRank = spec.frequencyRank ?? freqRankMap[spec.id] ?? nextFallbackRank++;
    const entry = {
      id: spec.id,
      word: spec.word,
      kind: 'word',
      tokens: [...spec.tokens],
      equivTokens: spec.equivTokens ? [...spec.equivTokens] : null,
      pos: spec.pos,
      tier,
      frequencyRank,
      familyRoot: spec.familyRoot ?? null,
      skeletonHint: spec.skeletonHint,
      verified: spec.verified ?? true,
      source: spec.source || 'Butler / Teeline Gold',
      briefPrompt: spec.briefPrompt ?? null,
      brief: spec.brief || '',
      dirHint: spec.dirHint || '',
      strokes: spec.strokes,
      reqs,
      disjoined: hasDisjoin,
      disjoinOrder: spec.disjoinOrder ?? null,
      tdPair: spec.tdPair ?? null,
      orderedStrokes: !!(spec.orderedStrokes || hasDisjoin),
      mustRise: !!spec.mustRise,
      mustRiseFirst: !!spec.mustRiseFirst,
      anyDir: !!spec.anyDir,
      disjoinHighT: !!spec.disjoinHighT,
      disjoinLowD: !!spec.disjoinLowD,
      tokenCount: cleanTokens.length,
      complexity: cleanTokens.length + (hasDisjoin ? 1 : 0),
      // Compatibility aliases for rendering & grading
      label: spec.word,
      rule: spec.skeletonHint,
    };
    entry.equivKey = computeEntryEquivKey(entry);
    byId[entry.id] = entry;
    words.push(entry);
    entries.push(entry);
  }

  // 3. Register auto-composed word entries into the same unified schema
  for (const [word, tokens, pos, note] of composedWordSpecs) {
    if (byId[word]) continue; // Never overwrite verified hand-tuned outlines
    const cleanTokens = tokens.filter(t => t !== '/');
    const reqs = [...new Set(cleanTokens)];
    const hasDisjoin = tokens.includes('/');
    const disjoinIdx = tokens.indexOf('/');
    const disjoinChar = hasDisjoin ? tokens[disjoinIdx + 1] : null;
    const formula = tokens.map(t => t === '/' ? ' + DISJOINED ' : t).join(' + ').replace(/ \+  \+ DISJOINED  \+ /g, ' + DISJOINED ');
    const skeletonHint = `${formula} (drop silent/middle vowels)`;
    const tier = Math.max(1, ...reqs.map(r => signTierById[r] || 1));
    const frequencyRank = freqRankMap[word] ?? nextFallbackRank++;
    const entry = {
      id: word,
      word,
      kind: 'word',
      tokens: [...tokens],
      equivTokens: null,
      pos,
      tier,
      frequencyRank,
      familyRoot: null,
      skeletonHint,
      verified: TEELINE_ONLINE_CURATED.has(word) || TEELINE_ONLINE_RULE.has(word),
      source: TEELINE_ONLINE_CURATED.has(word)
        ? 'teeline.online (curated outline)'
        : TEELINE_ONLINE_RULE.has(word)
          ? 'teeline.online (disemvowel rule)'
          : inferComposedSource(note),
      specialHint: TEELINE_ONLINE_SPECIAL_HINTS[word] || null,
      briefPrompt: null,
      brief: note,
      dirHint: hasDisjoin
        ? `1) Draw ${tokens.slice(0, disjoinIdx).join('+')}  2) Lift pen, dash ${disjoinChar} ${disjoinChar === 'T' ? 'HIGH' : 'LOW'}`
        : `Join ${cleanTokens.join(' → ')} in one continuous stroke`,
      strokes: composeTeelineStrokes(tokens, pos, byId),
      reqs,
      disjoined: hasDisjoin,
      disjoinOrder: null,
      tdPair: null,
      orderedStrokes: hasDisjoin,
      mustRise: false,
      mustRiseFirst: cleanTokens[0] === 'R',
      anyDir: false,
      disjoinHighT: disjoinChar === 'T',
      disjoinLowD: disjoinChar === 'D',
      tokenCount: cleanTokens.length,
      complexity: cleanTokens.length + (hasDisjoin ? 1 : 0),
      // Compatibility aliases for rendering & grading
      label: word,
      rule: skeletonHint,
    };
    entry.equivKey = computeEntryEquivKey(entry);
    byId[entry.id] = entry;
    words.push(entry);
    entries.push(entry);
  }

  // 4. Populate canonical familyRoot per outline equivalence group (lowest frequencyRank leads each family)
  const familyGroups = new Map();
  for (const w of words) {
    if (!familyGroups.has(w.equivKey)) familyGroups.set(w.equivKey, []);
    familyGroups.get(w.equivKey).push(w);
  }
  for (const group of familyGroups.values()) {
    group.sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0) || a.frequencyRank - b.frequencyRank || a.id.localeCompare(b.id));
    const rootId = group[0].id;
    for (const item of group) {
      if (!item.familyRoot) item.familyRoot = rootId;
    }
  }

  const signOrder = signs.map(s => s.id);
  const wordIds = words.map(w => w.id);
  const disjoinMilestones = words
    .filter(w => w.disjoinOrder !== null)
    .sort((a, b) => a.disjoinOrder - b.disjoinOrder);

  function buildSkeletonBreakdown(entry) {
    if (!entry || entry.kind !== 'word') return null;
    const rawTokens = entry.tokens || [];
    const cleanTokens = rawTokens.filter(t => t !== '/');
    const formula = rawTokens
      .reduce((acc, tok) => {
        if (tok === '/') return acc ? `${acc} / ` : '/';
        if (!acc) return tok;
        return acc.endsWith('/ ') ? `${acc}${tok}` : `${acc} + ${tok}`;
      }, '');

    const wordUpper = entry.word.toUpperCase();
    const segments = [];
    let cursor = 0;

    const pushSeg = (text, kept) => {
      if (!text) return;
      const last = segments[segments.length - 1];
      if (last && last.kept === kept) last.text += text;
      else segments.push({ text, kept });
    };

    for (const tok of cleanTokens) {
      let matchIdx = -1;
      let matchLen = tok.length;
      const patterns = [tok];
      if (tok === 'C') patterns.push('CK', 'K');
      else if (tok === 'F') patterns.push('PH', 'GH');
      else if (tok === 'Q') patterns.push('QU');
      else if (tok === 'G') patterns.push('DG');
      else if (tok === 'S') patterns.push('SS', 'Z');

      for (const pat of patterns) {
        const idx = wordUpper.indexOf(pat, cursor);
        if (idx !== -1 && (matchIdx === -1 || idx < matchIdx)) {
          matchIdx = idx;
          matchLen = pat.length;
        }
      }

      if (matchIdx !== -1) {
        if (matchIdx > cursor) pushSeg(wordUpper.slice(cursor, matchIdx).toLowerCase(), false);
        pushSeg(wordUpper.slice(matchIdx, matchIdx + matchLen), true);
        cursor = matchIdx + matchLen;
      }
    }
    if (cursor < wordUpper.length) pushSeg(wordUpper.slice(cursor).toLowerCase(), false);

    return { segments, formula };
  }

  return {
    entries,
    signs,
    signOrder,
    words,
    wordIds,
    byId,
    disjoinMilestones,
    get(id) { return byId[id] || null; },
    isSign(id) { return byId[id]?.kind === 'sign'; },
    isWord(id) { return byId[id]?.kind === 'word'; },
    isDisjoined(id) { return !!byId[id]?.disjoined; },
    getReqs(id) { return byId[id]?.reqs || []; },
    getTokenCount(id) { return byId[id]?.tokenCount ?? 3; },
    getBriefPrompt(id) { return byId[id]?.briefPrompt || null; },
    getSkeletonBreakdown(id) { return buildSkeletonBreakdown(byId[id]); },
    getFamily(id) {
      const entry = byId[id];
      if (!entry) return [];
      return words.filter(w => w.familyRoot === entry.familyRoot);
    },
    sortWords(ids) {
      return [...ids].sort((a, b) => {
        const ea = byId[a], eb = byId[b];
        const la = ea?.tokenCount ?? 3;
        const lb = eb?.tokenCount ?? 3;
        const va = ea?.verified ? 0 : 1;
        const vb = eb?.verified ? 0 : 1;
        const ra = ea?.frequencyRank ?? 9999;
        const rb = eb?.frequencyRank ?? 9999;
        return la - lb || va - vb || ra - rb || a.localeCompare(b);
      });
    },
    getUnlockedWords(unlockedSigns) {
      const set = new Set(unlockedSigns);
      return wordIds.filter(id => byId[id].reqs.every(req => set.has(req)));
    },
    getProvenContinuousCount(skillFn) {
      const provenFamilies = new Set();
      for (const w of words) {
        if (!w.disjoined && skillFn(w.id).reps >= DISJOIN_STEP_REPS) {
          provenFamilies.add(w.familyRoot);
        }
      }
      return provenFamilies.size;
    },
    isContinuousJoiningEstablished(skillFn) {
      return this.getProvenContinuousCount(skillFn) >= DISJOIN_MILESTONE_CONTINUOUS_COUNT;
    },
    isDisjoinedEligible(id, unlockedSigns, skillFn) {
      const entry = byId[id];
      if (!entry || !entry.disjoined) return true;
      // Preserve any disjoined outline already started in a player's saved career
      if (skillFn(id).reps >= 1) return true;
      // Gate ALL disjoined 2-stroke outlines behind the continuous-joining milestone
      if (!this.isContinuousJoiningEstablished(skillFn)) return false;

      const signSet = new Set(unlockedSigns);
      if (entry.disjoinOrder !== null) {
        // Introduce Beat 1 disjoined patterns strictly one at a time in milestone order
        for (const prev of disjoinMilestones) {
          if (prev.disjoinOrder >= entry.disjoinOrder) break;
          if (prev.reqs.every(r => signSet.has(r)) && skillFn(prev.id).reps < DISJOIN_STEP_REPS) {
            return false;
          }
        }
        return true;
      }

      // Secondary R-disjoined words wait for their Beat 1 archetype (RIGHT for high T, RED for low D)
      if (entry.disjoinHighT && signSet.has('R') && signSet.has('T')) {
        return skillFn('RIGHT').reps >= DISJOIN_STEP_REPS;
      }
      if (entry.disjoinLowD && signSet.has('R') && signSet.has('D')) {
        return skillFn('RED').reps >= DISJOIN_STEP_REPS;
      }
      return true;
    },
  };
}

const CURRICULUM = buildCurriculumEngine(
  BASE_SIGN_SPECS,
  HAND_WORD_SPECS,
  COMPOSED_WORD_SPECS,
  CURATED_WORD_FREQUENCY_ORDER
);
const OUTLINES = CURRICULUM.byId;
const SIGN_ORDER = CURRICULUM.signOrder;

// Minimal-pair contrast sets for near-twin Teeline signs (#5)
const MINIMAL_PAIRS = [
  { id: 'T_D', pair: ['T', 'D'], title: 'T (ABOVE) vs D (ON BASELINE)', cue: 'Same horizontal dash — height is everything: <strong>T</strong> sits high on the T-line, <strong>D</strong> rests right on the baseline.' },
  { id: 'H_P', pair: ['H', 'P'], title: 'H (ON LINE) vs P (THROUGH LINE)', cue: 'Same vertical downstroke — <strong>H</strong> stops cleanly on the baseline, <strong>P</strong> slices straight through below it.' },
  { id: 'M_W', pair: ['M', 'W'], title: 'M (ARCH) vs W (BOWL)', cue: 'Exact mirror images on the baseline: <strong>M</strong> arches up like a hill, <strong>W</strong> dips down like a shallow bowl.' },
  { id: 'C_L', pair: ['C', 'L'], title: 'C (SHORT CRESCENT) vs L (TALL SWEEP)', cue: '<strong>C</strong> is a compact crescent on the baseline; <strong>L</strong> starts twice as high and sweeps boldly down-left.' },
  { id: 'R_L', pair: ['R', 'L'], title: 'R (UPWARDS) vs L (DOWNWARDS)', cue: 'Direction separates them: <strong>R</strong> always sweeps upwards from the baseline, <strong>L</strong> always sweeps downwards.' },
  { id: 'O_U', pair: ['O', 'U'], title: 'O (SHALLOW CURVE) vs U (NARROW CUP)', cue: '<strong>O</strong> is a short, wide shallow dip; <strong>U</strong> drops straight down into a tight narrow cup and straight back up.' },
  { id: 'I_V', pair: ['I', 'V'], title: 'I (SMALL TICK) vs V (TALL SHARP V)', cue: 'Both are angled ticks on the line — <strong>I</strong> is compact and sloped, <strong>V</strong> is taller and sharply upright.' },
];

function getMinimalPairFor(signId) {
  return MINIMAL_PAIRS.find(mp => mp.pair[1] === signId) || MINIMAL_PAIRS.find(mp => mp.pair[0] === signId) || null;
}

function getHomographWords(id) {
  const fam = CURRICULUM.getFamily(id);
  return fam.length >= 2 ? fam.map(w => w.word) : [];
}

// Butler p. 19 upward Teeline full-stop slash (used at the end of full written sentences, #9)
const FULL_STOP_OUTLINE = {
  id: '/',
  word: '/',
  label: 'FULL STOP (/)',
  rule: 'Tall upward slash for full stop (Butler p. 19)',
  brief: 'Teeline full stop',
  pos: 'on',
  mustRise: true,
  dirHint: 'Sweep a tall slash UPWARDS from below the line',
  strokes: [polyPath([[-0.32, -0.15], [0.42, 1.55]])],
  reqs: [],
  kind: 'punctuation',
};

// =============================================================================
// MULTI-WORD WRITING LADDER (#9: 2-word phrases → 3-word clauses → full sentences + '/')
// =============================================================================
const WRITE_PHRASES = [
  // Level 1: 2-Word Phrases & Authentic Groupings
  { id: 'W2_RED_HAT', kind: 'pair', outlines: ['RED', 'HAT'], text: 'Red hat' },
  { id: 'W2_HER_HAT', kind: 'pair', outlines: ['HER', 'HAT'], text: 'Her hat' },
  { id: 'W2_TO_TOP', kind: 'pair', outlines: ['TO-THE', 'TOP'], text: 'To the top' },
  { id: 'W2_HE_HAD', kind: 'pair', outlines: ['H', 'HAD'], text: 'He had' },
  { id: 'W2_READ_TH', kind: 'pair', outlines: ['READ', 'TH'], text: 'Read the' },
  { id: 'W2_LOCAL_NEWS', kind: 'pair', outlines: ['LOCAL', 'NEWS'], text: 'Local news' },
  { id: 'W2_WE_MEET', kind: 'pair', outlines: ['W', 'MEET'], text: 'We meet' },
  { id: 'W2_CALL_PRESS', kind: 'pair', outlines: ['CALL', 'PRESS'], text: 'Call press' },

  // Level 2: 3-Word Clauses
  { id: 'W3_HER_RED_HAT', kind: 'clause', outlines: ['HER', 'RED', 'HAT'], text: 'Her red hat' },
  { id: 'W3_READ_PAPER', kind: 'clause', outlines: ['READ', 'TH', 'PAPER'], text: 'Read the paper' },
  { id: 'W3_WRITE_REP', kind: 'clause', outlines: ['WRITE', 'TH', 'REPORT'], text: 'Write the report' },
  { id: 'W3_CALL_PRESS', kind: 'clause', outlines: ['CALL', 'TH', 'PRESS'], text: 'Call the press' },
  { id: 'W3_READ_NEWS', kind: 'clause', outlines: ['READ', 'TH', 'NEWS'], text: 'Read the news' },
  { id: 'W3_CITY_COURT', kind: 'clause', outlines: ['IN-THE', 'CITY', 'COURT'], text: 'In the city court' },

  // Level 3: Full Sentences ending with Butler's upward '/' full stop
  { id: 'WS_HE_HAD_HAT', kind: 'sentence', outlines: ['H', 'HAD', 'TH', 'RED', 'HAT', '/'], text: 'He had the red hat.' },
  { id: 'WS_RED_CAR', kind: 'sentence', outlines: ['H', 'HAD', 'TH', 'RED', 'CAR', '/'], text: 'He had the red car.' },
  { id: 'WS_LOCAL_NEWS', kind: 'sentence', outlines: ['W', 'READ', 'TH', 'LOCAL', 'NEWS', '/'], text: 'We read the local news.' },
  { id: 'WS_FIND_TRUTH', kind: 'sentence', outlines: ['WE-WILL', 'FIND', 'TH', 'TRUTH', '/'], text: 'We will find the truth.' },
  { id: 'WS_GOOD_NEWS', kind: 'sentence', outlines: ['WE-HAVE', 'GOOD', 'NEWS', 'FOR', 'U', '/'], text: 'We have good news for you.' },
];

for (const wp of WRITE_PHRASES) {
  const reqSet = new Set();
  for (const oid of wp.outlines) {
    if (oid === '/') continue;
    const reqs = CURRICULUM.getReqs(oid);
    if (reqs.length > 0) reqs.forEach(r => reqSet.add(r));
    else reqSet.add(oid);
  }
  wp.reqs = [...reqSet];
}

function getUnlockedWritePhrases(signs) {
  const set = new Set(signs);
  return WRITE_PHRASES.filter(p => p.reqs.every(r => set.has(r)));
}

function isSameTeelineOutline(a, b) {
  if (a === b) return true;
  const oa = CURRICULUM.get(a), ob = CURRICULUM.get(b);
  return !!(oa && ob && oa.equivKey && oa.equivKey === ob.equivKey);
}

// =============================================================================
// SHORT STATEMENTS & FULL SENTENCES TO READ (Graded by unlocked signs!)
// Full sentences end with Butler's authentic upward Teeline full-stop slash (p. 19)!
// =============================================================================
const READ_PASSAGES = [
  // Tier 1: Short Statements (Beat 1 Core: T D H P R TH)
  { id: 'P_HER_HAT', kind: 'statement', outlines: ['HER', 'RED', 'HAT'], text: 'Her red hat', distractors: ['Her right hat', 'He had a hat', 'Her hard path'] },
  { id: 'S_HE_HAD_HAT', kind: 'sentence', outlines: ['H', 'HAD', 'TH', 'RED', 'HAT'], text: 'He had the red hat.', distractors: ['He hit the right road.', 'Her hard path to top.', 'He hid the red pot.'] },
  { id: 'P_READ_PAPER', kind: 'statement', outlines: ['READ', 'TH', 'PAPER'], text: 'Read the paper', distractors: ['Write the report', 'Read the part', 'Put the paper'] },
  { id: 'P_TO_TOP', kind: 'statement', outlines: ['TO-THE', 'TOP'], text: 'To the top', distractors: ['To the port', 'To do the trip', 'To the path'] },
  { id: 'P_WRITE_REP', kind: 'statement', outlines: ['WRITE', 'TH', 'REPORT'], text: 'Write the report', distractors: ['Read the paper', 'Right to the port', 'Write the third part'] },
  { id: 'P_HARD_PATH', kind: 'statement', outlines: ['HER', 'HARD', 'PATH'], text: 'Her hard path', distractors: ['Her red hat', 'He had the port', 'Her third trip'] },
  { id: 'P_PUT_POT', kind: 'statement', outlines: ['PUT', 'TH', 'TOP'], text: 'Put the top', distractors: ['Dip the tip', 'Pat the pet', 'Hit the road'] },

  // Tier 2: Press Statements (Beat 2: + C S M N W SH L)
  { id: 'P_LOCAL_COUNCIL', kind: 'statement', outlines: ['TH', 'LOCAL', 'COUNCIL'], text: 'The local council', distractors: ['The local court', 'The police report', 'The city class'] },
  { id: 'P_POLICE_REP', kind: 'statement', outlines: ['TH', 'POLICE', 'REPORT'], text: 'The police report', distractors: ['The press story', 'The public plan', 'The place to print'] },
  { id: 'P_CALL_PRESS', kind: 'statement', outlines: ['CALL', 'TH', 'PRESS'], text: 'Call the press', distractors: ['Clear the street', 'Close the shop', 'Claim the prize'] },
  { id: 'P_READ_NEWS', kind: 'statement', outlines: ['READ', 'TH', 'NEWS'], text: 'Read the news', distractors: ['Write the note', 'Read the list', 'Meet the man'] },
  { id: 'P_WE_MEET', kind: 'statement', outlines: ['WE-WILL', 'MEET', 'LATER'], text: 'We will meet later', distractors: ['We will wait here', 'With the same man', 'We read the letter'] },
  { id: 'P_CITY_COURT', kind: 'statement', outlines: ['IN-THE', 'CITY', 'COURT'], text: 'In the city court', distractors: ['In the cold street', 'On the north coast', 'In the main class'] },

  // Tier 3: Full Newsroom Sentences (Beat 2–3, ends with Teeline full-stop slash!)
  { id: 'S_RED_CAR', kind: 'sentence', outlines: ['H', 'HAD', 'TH', 'RED', 'CAR'], text: 'He had the red car.', distractors: ['He had the right card.', 'Her cat hit the road.', 'He hid the red coat.'] },
  { id: 'S_LOCAL_NEWS', kind: 'sentence', outlines: ['W', 'READ', 'TH', 'LOCAL', 'NEWS'], text: 'We read the local news.', distractors: ['We write the police note.', 'We need the latest list.', 'We met the local man.'] },
  { id: 'S_PRESS_STORY', kind: 'sentence', outlines: ['TH', 'PRESS', 'WRITE', 'TH', 'STORY'], text: 'The press wrote the story.', distractors: ['The police print the report.', 'The staff start the trial.', 'The press read the letter.'] },
  { id: 'S_JUDGE_BRIEF', kind: 'sentence', outlines: ['TH', 'JUDGE', 'HAD', 'TH', 'BRIEF'], text: 'The judge had the brief.', distractors: ['The jury found the fact.', 'The chief built the bridge.', 'The judge heard the charge.'] },
  { id: 'S_FIND_TRUTH', kind: 'sentence', outlines: ['WE-WILL', 'FIND', 'TH', 'TRUTH'], text: 'We will find the truth.', distractors: ['We will guard the front.', 'We will form the group.', 'We will join the trial.'] },
  { id: 'S_NORTH_WEST', kind: 'sentence', outlines: ['FROM-THE', 'NORTH', 'TO-THE', 'WEST'], text: 'From the north to the west.', distractors: ['From the port to the coast.', 'By the bridge to the street.', 'From the front to the back.'] },

  // Tier 4: Classic Harry Butler & Full A–Z Sentences (ends with Teeline full-stop slash!)
  { id: 'S_BUTLER_BOOK', kind: 'sentence', outlines: ['TAKE', 'TH', 'BOOK', 'TO-THE', 'MAN'], text: 'Take the book to the man.', distractors: ['Take the boat to the port.', 'Talk to the boy at the desk.', 'Take the black bag to him.'] },
  { id: 'S_BUTLER_DOG', kind: 'sentence', outlines: ['W', 'TAKE', 'TH', 'DOG', 'IN-THE', 'CAR'], text: 'We take the dog in the car.', distractors: ['We keep the cat in the box.', 'We drive the van to the park.', 'We take the food to the farm.'] },
  { id: 'S_MEET_OFFICE', kind: 'sentence', outlines: ['I-WILL', 'MEET', 'U', 'AT-THE', 'OFFICE'], text: 'I will meet you at the office.', distractors: ['I will offer you a new job.', 'I have a letter at the desk.', 'We will visit the market soon.'] },
  { id: 'S_GOOD_NEWS', kind: 'sentence', outlines: ['WE-HAVE', 'GOOD', 'NEWS', 'FOR', 'U'], text: 'We have good news for you.', distractors: ['We gave a fair vote for you.', 'We have fresh tea for them.', 'You have a great view here.'] },
  { id: 'S_GOV_PLAN', kind: 'sentence', outlines: ['TH', 'GOVERNMENT', 'PLAN', 'TO-DO', 'MORE'], text: 'The government plans to do more.', distractors: ['The council meets at the hall.', 'The general gave a clear order.', 'The public voted for the bill.'] },
  { id: 'S_EXACT_TIME', kind: 'sentence', outlines: ['DO-YOU', 'SEE', 'TH', 'EXACT', 'TIME'], text: 'Do you see the exact time?', distractors: ['Have you read the extra text?', 'Do you know the next exam?', 'Can you save the open file?'] },
];

for (const p of READ_PASSAGES) {
  const reqSet = new Set();
  for (const oid of p.outlines) {
    const reqs = CURRICULUM.getReqs(oid);
    if (reqs.length > 0) reqs.forEach(r => reqSet.add(r));
    else reqSet.add(oid);
  }
  p.reqs = [...reqSet];
}

function getUnlockedPassages(signs) {
  const set = new Set(signs);
  return READ_PASSAGES.filter(p => p.reqs.every(r => set.has(r)));
}

const MASTER_REPS = 20;         // Smooth dimming 0..20 reps until guide & start dot disappear completely!
const WORD_READY_REPS = 3;      // Clean reps required on EVERY component letter before words/passages using it spawn
const SAFE_ACQUISITION_REPS = 5;// Clean reps during which cards wait safely ahead of the bell (form before speed)
const SKELETON_FADE_REPS = 4;   // Word-skeleton breakdown visible on reps 0-1 (full) and 2-3 (muted), hidden at 4+
const BRIEF_MIN_REPS = 14;      // Clean reps before a sign promotes to no-guide Gold Brief recall
const URGENT_MIN_REPS = 16;     // Clean reps before Red Urgent 2x speed cards appear (timed Press Wire / Endless only)
const UNLOCK_REPS = 6;          // Clean reps per active Working sign to unlock the next sign in Cumulative Course
const MAX_WORKING = 6;          // Cap active unmastered Working letters — master one (20/20★) to open a slot for the next!

const STAGES = [
  { id: 0, code: 'GRADIENT', name: 'Cumulative Course', sub: 'Write + Read-Back · 20-rep fade', poolCap: null, shiftGoal: 24, readOnly: false, endless: false },
  { id: 1, code: 'BEAT 1', name: 'Core 6 + 30 Words', sub: 'T·D·H·P·R·TH · 1-stroke joins → disjoined', poolCap: 6, shiftGoal: 24, readOnly: false, endless: false },
  { id: 2, code: 'BEAT 2', name: 'Core + Curves (13)', sub: '+ C·S·M·N·W·SH·L (115+ words)', poolCap: 13, shiftGoal: 26, readOnly: false, endless: false },
  { id: 3, code: 'BEAT 3', name: 'Rare & Blends (21)', sub: '+ B·F·G·J·Q·Z·CH·WH (185+ words)', poolCap: 21, shiftGoal: 28, readOnly: false, endless: false },
  { id: 4, code: 'READ-BACK', name: 'Sub-Editor Reading', sub: 'Words → Statements → Sentences', poolCap: null, shiftGoal: 20, readOnly: true, endless: false },
  { id: 5, code: 'ENDLESS', name: '100 WPM Wire', sub: 'Full 30 signs + 1,000+ outlines', poolCap: 30, shiftGoal: 999, readOnly: false, endless: true },
];

const SIGN_CONCEPTS = {
  T:  { concept: 'NEW LETTER', why: 'Draw a short dash left-to-right along the top <strong>T-line</strong>. On its own, T also stands for <strong>"to"</strong>.' },
  D:  { concept: 'NEW LETTER', why: 'Same dash as T, but right <strong>on the baseline</strong>. Line height is how you tell T and D apart — D stands for <strong>"do / day"</strong>.' },
  H:  { concept: 'NEW LETTER', why: 'A straight stroke down to the baseline. On its own, H stands for <strong>"he"</strong>.' },
  P:  { concept: 'NEW LETTER', why: 'A tall stroke straight <strong>through</strong> the baseline — going below the line keeps it separate from H. Stands for <strong>"people / police"</strong>.' },
  R:  { concept: 'NEW LETTER', why: 'Always drawn <strong>upwards</strong> from bottom-left to top-right. Stands for <strong>"are / our"</strong>.' },
  TH: { concept: 'NEW BLEND', why: 'One sharp <strong>┐</strong> corner (T into H) writes the whole <strong>TH</strong> sound — and stands alone for <strong>"the"</strong>.' },
  C:  { concept: 'NEW LETTER', why: 'An open crescent curve on the baseline (also used for <strong>CK</strong>). Stands for <strong>"can / could"</strong>.' },
  S:  { concept: 'NEW LETTER', why: 'A small closed circle resting on the baseline. Stands for <strong>"is / his / so"</strong>.' },
  M:  { concept: 'NEW LETTER', why: 'A wide single arch like a hill sitting on the baseline. Stands for <strong>"me / may"</strong>.' },
  N:  { concept: 'NEW LETTER', why: 'A narrow rounded hook that curves up-right and drops straight to the baseline. Stands for <strong>"in / not"</strong>.' },
  W:  { concept: 'NEW LETTER', why: 'A wide, shallow bowl resting on the baseline — the reverse of M. Stands for <strong>"we"</strong>.' },
  SH: { concept: 'NEW BLEND', why: 'A classic curved longhand <strong>S-wave</strong> resting on the baseline (since the small circle is S).' },
  L:  { concept: 'NEW LETTER', why: 'A tall downward curve sweeping down-left and curling right on the baseline. Stands for <strong>"letter / local"</strong>.' },
  B:  { concept: 'NEW LETTER', why: 'A tall cursive <strong>b-loop</strong> resting on the baseline. Stands for <strong>"be / been"</strong>.' },
  F:  { concept: 'NEW LETTER', why: 'A tall upward-and-back loop resting on the baseline (also used for <strong>PH / GH</strong>). Stands for <strong>"from / for"</strong>.' },
  G:  { concept: 'NEW LETTER', why: 'A curved arch sweeping down-left <strong>through</strong> the baseline. Stands for <strong>"go"</strong>.' },
  J:  { concept: 'NEW LETTER', why: 'Drops straight <strong>through</strong> the baseline and curves left at the bottom — no dot. Stands for <strong>"just / judge"</strong>.' },
  Q:  { concept: 'NEW LETTER', why: 'A deep U-loop cutting <strong>through</strong> the baseline — Q already implies the U after it. Stands for <strong>"quite / question"</strong>.' },
  Z:  { concept: 'NEW LETTER', why: 'A small top loop slashing down-left <strong>through</strong> the baseline.' },
  CH: { concept: 'NEW BLEND', why: 'A small <strong>C-curve</strong> at the top joined straight down into <strong>H</strong> on the baseline.' },
  WH: { concept: 'NEW BLEND', why: 'A shallow <strong>W-bowl</strong> at the top joined straight down into <strong>H</strong> on the baseline.' },
  A:  { concept: 'VOWEL', why: 'The small pointed peak of capital <strong>A</strong> sitting on the baseline — written when an initial or final vowel is needed.' },
  E:  { concept: 'VOWEL', why: 'The small bottom-left <strong>L-corner</strong> of Roman E sitting on the baseline.' },
  I:  { concept: 'VOWEL', why: 'A short sloped acute tick on the baseline (smaller than V). Stands for <strong>"I / eye"</strong>.' },
  O:  { concept: 'VOWEL', why: 'A short shallow bottom curve on the baseline — smaller than W and wider than U.' },
  U:  { concept: 'VOWEL', why: 'A small, very narrow U-cup on the baseline (tighter than O). Stands for <strong>"you"</strong>.' },
  K:  { concept: 'NEW LETTER', why: 'The sharp right-hand <strong>&lt;</strong> angle of capital K on the baseline. Stands for <strong>"kind / like"</strong>.' },
  V:  { concept: 'NEW LETTER', why: 'A sharp upright <strong>V</strong> sitting on the baseline — larger and steeper than I. Stands for <strong>"very / have"</strong>.' },
  X:  { concept: '2-STROKE LETTER', why: 'Drawn in <strong>2 crossing strokes</strong> on the baseline: draw stroke 1, lift your pen, then cross with stroke 2.' },
  Y:  { concept: 'NEW LETTER', why: 'A cursive <strong>Y</strong> without the tail, dipping and dropping back onto the baseline. Stands for <strong>"your / year"</strong>.' },
};

export {
  polylineLength,
  resamplePolyline,
  smoothPath,
  circlePath,
  polyPath,
  joinPaths,
  BASE_SIGN_SPECS,
  HAND_WORD_SPECS,
  COMPOSED_WORD_SPECS,
  CURATED_WORD_FREQUENCY_ORDER,
  DISJOIN_MILESTONE_CONTINUOUS_COUNT,
  DISJOIN_STEP_REPS,
  composeTeelineStrokes,
  buildCurriculumEngine,
  CURRICULUM,
  OUTLINES,
  SIGN_ORDER,
  MINIMAL_PAIRS,
  getMinimalPairFor,
  getHomographWords,
  isSameTeelineOutline,
  READ_PASSAGES,
  getUnlockedPassages,
  FULL_STOP_OUTLINE,
  WRITE_PHRASES,
  getUnlockedWritePhrases,
  MASTER_REPS,
  WORD_READY_REPS,
  SAFE_ACQUISITION_REPS,
  SKELETON_FADE_REPS,
  BRIEF_MIN_REPS,
  URGENT_MIN_REPS,
  UNLOCK_REPS,
  MAX_WORKING,
  STAGES,
  SIGN_CONCEPTS,
};
