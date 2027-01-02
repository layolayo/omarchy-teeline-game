// =============================================================================
// TEELINE PRESS — STANDALONE UK TEELINE CURRICULUM DATA & ENGINE
// Zero-dependency ES module (importable by index.html and Node.js audit scripts)
// =============================================================================

import { LEXICON_CORE_PACK } from './curriculum/lexicon-core.js';
import { NCTJ_ADVANCED_SPECS, C_FACTOR_IDS, NUMBERS_AND_TICKS_IDS } from './curriculum/nctj-specials.js';
import { TEELINE_GOLD_VERIFIED_COMMON } from './curriculum/teeline-gold-verified.js';

function unpackLexiconPack(packStr) {
  if (!packStr) return [];
  return packStr.split('\n').filter(Boolean).map(line => {
    const [word, tokStr, pos, rankStr, vStr, dom, sp] = line.split('|');
    const tokens = tokStr.split(',');
    const formula = tokens.reduce((acc, t) => t === '/' ? (acc ? acc + ' / ' : '/') : (!acc ? t : acc.endsWith('/ ') ? acc + t : acc + ' + ' + t), '');
    return [word, tokens, pos, formula, Number(rankStr) || 9999, Number(vStr) || 0, sp || null, dom || null];
  });
}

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
    id: 'P', word: 'P', tokens: ['P'], pos: 'through', tier: 1, briefPrompt: 'POLICE / PAGE',
    skeletonHint: 'Tall vertical stroke CUTTING THROUGH the line', brief: 'Brief: "page / pence / police" (people = L through)',
    dirHint: 'Straight down through the baseline', verified: true, source: 'NCTJ / Teeline Gold',
    strokes: [polyPath([[0, 1.0], [0, -1.0]])],
  },
  {
    id: 'R', word: 'R', tokens: ['R'], pos: 'on', tier: 1, briefPrompt: 'ARE',
    skeletonHint: 'Long diagonal drawn UPWARDS from the line', brief: 'Always upwards! ("are / authority")',
    mustRise: true, dirHint: 'Sweep upwards left → top-right', verified: true, source: 'NCTJ / Teeline Gold',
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
    skeletonHint: 'Small anti-clockwise circle on the line', brief: 'Brief: "is / his / so"',
    anyDir: true, dirHint: 'Anti-clockwise small circle (anti-clockwise on straight strokes, inside curves)', verified: true, source: 'Butler / Teeline Gold',
    strokes: [circlePath(0, 0.28, 0.28, 0.28, Math.PI, -Math.PI * 2)],
  },
  {
    id: 'M', word: 'M', tokens: ['M'], pos: 'on', tier: 2, briefPrompt: 'ME',
    skeletonHint: 'Wide single arch resting on the line', brief: 'Special form: "me / may"',
    dirHint: 'Arch smoothly left → right', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.85, 0.02], [-0.42, 0.42], [0.0, 0.54], [0.42, 0.42], [0.85, 0.02]])],
  },
  {
    id: 'N', word: 'N', tokens: ['N'], pos: 'on', tier: 2, briefPrompt: 'IN / AND',
    skeletonHint: 'Narrow rounded hook dropping to the line', brief: 'Special form: "in / and / new" (N below = "begin")',
    dirHint: 'Narrow arch up-right then drop straight to baseline', verified: true, source: 'NCTJ / Teeline Gold',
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
    skeletonHint: 'Tall boldly curved downward stroke on the line', brief: 'Brief: "letter" (local = C below line)',
    dirHint: 'Start high right, sweep down-left & curl right', verified: true, source: 'NCTJ / Teeline Gold',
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
    id: 'F', word: 'F', tokens: ['F'], pos: 'on', tier: 3, briefPrompt: 'FROM',
    skeletonHint: 'Tall loop resting on the line (also PH / GH)', brief: 'Brief: "from" (distinct from "for")',
    dirHint: 'Rise right into a tall loop, drop back to baseline', verified: true, source: 'NCTJ / Teeline Gold',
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
    id: 'Q', word: 'Q', tokens: ['Q'], pos: 'through', tier: 3, briefPrompt: 'QUESTION',
    skeletonHint: 'Deep U-loop THROUGH the line (QU)', brief: 'Brief: "question" (QUITE = Q+T, QUIET = Q+I+T)',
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
    id: 'O', word: 'O', tokens: ['O'], pos: 'on', tier: 4, briefPrompt: null,
    skeletonHint: 'Short, shallow bottom curve of O on the line', brief: 'Vowel O (write O ABOVE the line for "of")',
    dirHint: 'Short gentle curve dipping down and up on the line', verified: true, source: 'NCTJ / Teeline Gold',
    strokes: [smoothPath([[-0.44, 0.30], [-0.20, 0.06], [0.0, 0.02], [0.20, 0.06], [0.44, 0.30]])],
  },
  {
    id: 'U', word: 'U', tokens: ['U'], pos: 'on', tier: 4, briefPrompt: 'YOU',
    skeletonHint: 'Small very narrow cup on the line (distinct from O)', brief: 'Special form: "you"',
    dirHint: 'Straight down, tight narrow base, straight back up', verified: true, source: 'Butler / Teeline Gold',
    strokes: [smoothPath([[-0.22, 0.56], [-0.20, 0.12], [0.0, 0.02], [0.20, 0.12], [0.22, 0.56]])],
  },
  {
    id: 'K', word: 'K', tokens: ['K'], pos: 'on', tier: 4, briefPrompt: 'KIND',
    skeletonHint: 'Sharp right-hand angle < of capital K', brief: 'Brief: "kind / knowledge" (K below line = "like")',
    dirHint: 'Slash down-left to vertex, then down-right', verified: true, source: 'NCTJ / Teeline Gold',
    strokes: [polyPath([[0.34, 0.74], [-0.30, 0.36], [0.36, 0.02]])],
  },
  {
    id: 'V', word: 'V', tokens: ['V'], pos: 'on', tier: 4, briefPrompt: 'HAVE',
    skeletonHint: 'Upright sharp V on the line (larger than I)', brief: 'Brief: "have"',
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
    skeletonHint: 'Two small crossing strokes on the line', brief: 'Only pen-lift letter ("accident / cross")',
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
    id: 'TOP', word: 'TOP', tokens: ['T', 'P'], pos: 'above',
    skeletonHint: 'T + P (T above line → P straight through baseline)',
    brief: 'Butler Ex. 4: shares T+P outline with tap / tip / tape',
    dirHint: 'Draw T above the line, plunge straight down for P',
    verified: true, source: 'Butler Ex. 4',
    strokes: [joinPaths(
      polyPath([[-0.65, 1.15], [0.35, 1.15]], 20),
      polyPath([[0.35, 1.15], [0.35, -0.95]], 28),
    )],
  },
  {
    id: 'TAP', word: 'TAP', tokens: ['T', 'P'], pos: 'above',
    skeletonHint: 'T + P (same outline as TOP / TIP / TAPE)',
    brief: 'Butler Ex. 4: shares T+P outline with top / tip / tape',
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
    id: 'TO-THE', word: 'TO-THE', tokens: ['T', 'TH'], pos: 'above',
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
    id: 'TO-DO', word: 'TO-DO', tokens: ['T', '/', 'D'], pos: 'above',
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
    id: 'DOG', word: 'DOG', tokens: ['D', 'G'], pos: 'on',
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
// =============================================================================
// AUTHENTIC UK TEELINE CORE BLENDS (#17) & AFFIXES (#13)
// =============================================================================
// Authentic UK Teeline Core Blends (#17, #70 — visually verified against Teeline for Journalists Units 14, 17, 25, 29 & Teeline Gold Word List)
const TEELINE_BLENDS = {
  PR:  { reqs: ['P', 'R'], strokes: [polyPath([[0.0, 0.96], [0.0, -0.68], [0.82, 0.68]], 34)] },
  PL:  { reqs: ['P', 'L'], strokes: [smoothPath([[0.0, 0.98], [-0.08, 0.10], [-0.22, -0.62], [0.18, -0.82], [0.68, -0.52]], 34)] },
  TR:  { reqs: ['T', 'R'], strokes: [polyPath([[-1.05, 1.25], [1.05, 1.25]], 34)] },
  DR:  { reqs: ['D', 'R'], strokes: [polyPath([[-1.05, 0.04], [1.05, 0.04]], 34)] },
  ST:  { reqs: ['S', 'T'], strokes: [joinPaths(circlePath(-0.45, 1.44, 0.22, 0.22, -Math.PI / 2, -Math.PI * 2, 20), polyPath([[-0.45, 1.22], [0.70, 1.22]], 18))] },
  STR: { reqs: ['S', 'T', 'R'], strokes: [joinPaths(circlePath(-0.78, 1.44, 0.22, 0.22, -Math.PI / 2, -Math.PI * 2, 20), polyPath([[-0.78, 1.22], [1.05, 1.22]], 22))] },
  CR:  { reqs: ['C', 'R'], throughBase: 'C', strokes: [smoothPath([[0.22, 0.76], [-0.24, 0.58], [-0.24, 0.14], [0.22, 0.08], [0.84, 1.18]], 34)] },
  CL:  { reqs: ['C', 'L'], strokes: [joinPaths(smoothPath([[0.32, 1.62], [-0.14, 1.54], [-0.30, 1.26], [0.08, 1.06]], 18), smoothPath([[0.08, 1.06], [-0.34, 0.56], [-0.14, 0.04], [0.46, 0.22]], 20))] },
  BR:  { reqs: ['B', 'R'], throughBase: 'B', strokes: [joinPaths(smoothPath([[0.24, 1.62], [-0.14, 1.04], [-0.32, 0.42], [-0.06, 0.04], [0.34, 0.22], [0.20, 0.58], [-0.14, 0.36]], 24), polyPath([[-0.14, 0.36], [0.84, 1.32]], 14))] },
  BL:  { reqs: ['B', 'L'], strokes: [joinPaths(smoothPath([[0.22, 1.62], [-0.16, 1.02], [-0.34, 0.42], [-0.06, 0.04], [0.34, 0.22], [0.22, 0.58], [-0.18, 0.42]], 24), smoothPath([[-0.18, 0.42], [-0.28, -0.26], [0.02, -0.68], [0.54, -0.44]], 18))] },
  FR:  { reqs: ['F', 'R'], strokes: [joinPaths(smoothPath([[-0.52, 0.04], [-0.26, 0.56], [-0.08, 0.96], [-0.26, 1.02], [-0.46, 0.58], [-0.52, 0.04]], 24), polyPath([[-0.52, 0.04], [0.76, 1.24]], 18))] },
  RF:  { reqs: ['R', 'F'], strokes: [smoothPath([[-0.64, 0.04], [0.22, 1.04], [0.44, 1.18], [0.42, 0.92], [0.16, 0.88]], 30)] },
  FL:  { reqs: ['F', 'L'], strokes: [smoothPath([[-0.26, 0.04], [0.22, 1.46], [-0.18, 1.48], [-0.32, 0.22], [0.38, 0.18]], 36)] },
  GR:  { reqs: ['G', 'R'], throughBase: 'G', strokes: [smoothPath([[-0.28, 0.50], [0.24, 0.68], [0.22, 0.12], [-0.24, -0.64], [0.76, 0.84]], 34)] },
  GL:  { reqs: ['G', 'L'], strokes: [smoothPath([[-0.28, 0.54], [0.24, 0.70], [0.22, 0.14], [-0.22, -0.68], [0.16, -0.18], [0.72, 0.88]], 36)] },
  // Double-length & smoothed blends (NCTJ Teeline Gold Units 18–19)
  MR:  { reqs: ['M', 'R'], strokes: [smoothPath([[-0.98, 0.02], [-0.48, 0.44], [0.0, 0.56], [0.48, 0.44], [0.98, 0.02]], 34)] },
  WR:  { reqs: ['W', 'R'], strokes: [smoothPath([[-0.98, 0.46], [-0.48, 0.08], [0.0, 0.02], [0.48, 0.08], [0.98, 0.46]], 34)] },
  LR:  { reqs: ['L', 'R'], strokes: [smoothPath([[0.18, 1.28], [-0.08, 0.54], [-0.22, -0.34], [-0.14, -0.94], [0.24, -0.82]], 34)] },
  RN:  { reqs: ['R', 'N'], strokes: [smoothPath([[-0.45, 0.02], [-0.04, 0.92], [0.30, 0.54], [0.34, 0.02]], 28)] },
  // R-Principle AR / OR / UR (Unit 30: write following consonant THROUGH full vowel)
  AR:  { reqs: ['A', 'R'], throughBase: 'A', strokes: [polyPath([[-0.42, 0.02], [0.0, 0.78], [0.42, 0.02]], 24)] },
  OR:  { reqs: ['O', 'R'], throughBase: 'O', strokes: [smoothPath([[-0.42, 0.48], [-0.18, 0.06], [0.18, 0.06], [0.42, 0.48]], 24)] },
  UR:  { reqs: ['U', 'R'], throughBase: 'U', strokes: [smoothPath([[-0.28, 0.62], [-0.22, 0.06], [0.22, 0.06], [0.28, 0.62]], 24)] },
  // X Blends (Unit 21: write downward backslash \ of X THROUGH base letter)
  LX:  { reqs: ['X', 'L'], xThrough: 'L', strokes: [smoothPath([[0.18, 1.24], [-0.18, 0.52], [-0.16, 0.04], [0.36, 0.16]], 26)] },
  PLX: { reqs: ['X', 'P', 'L'], xThrough: 'PL', strokes: [smoothPath([[0.0, 0.98], [-0.08, 0.10], [-0.22, -0.62], [0.18, -0.82], [0.68, -0.52]], 32)] },
  PX:  { reqs: ['X', 'P'], xThrough: 'P', strokes: [polyPath([[0.0, 1.18], [0.0, -0.82]], 24)] },
  XC:  { reqs: ['X', 'C'], xThrough: 'C', strokes: [smoothPath([[0.28, 0.68], [-0.22, 0.52], [-0.22, 0.10], [0.28, 0.04]], 24)] },
};

// Authoritative NCTJ Teeline Gold Affixes & Vowel-Indicator Endings (Units 10–16, 22):
const TEELINE_AFFIXES = {
  '-ING':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: [],         strokes: [polyPath([[0.12, 0.38], [-0.08, 0.0]], 12)] },
  '-ANG':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['A'],      strokes: [polyPath([[0.0, 0.42], [0.26, 0.0]], 14)] },
  '-ONG':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['O'],      strokes: [smoothPath([[-0.22, 0.24], [0.0, 0.02], [0.22, 0.24]], 16)] },
  '-UNG':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['U'],      strokes: [smoothPath([[-0.16, 0.32], [-0.12, 0.02], [0.12, 0.02], [0.16, 0.32]], 16)] },
  '-ENG':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['E'],      strokes: [polyPath([[0.0, 0.34], [0.0, 0.02], [0.28, 0.02]], 16)] },
  '-ANK':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['A', 'C'], strokes: [joinPaths(polyPath([[0.0, 0.40], [0.22, 0.06]], 12), smoothPath([[0.48, 0.34], [0.24, 0.22], [0.26, 0.02], [0.52, 0.02]], 14))] },
  '-INK':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['I', 'C'], strokes: [joinPaths(polyPath([[0.10, 0.36], [-0.06, 0.04]], 12), smoothPath([[0.22, 0.32], [0.0, 0.20], [0.02, 0.02], [0.28, 0.02]], 14))] },
  '-ONK':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['O', 'C'], strokes: [joinPaths(smoothPath([[-0.22, 0.22], [0.0, 0.02], [0.18, 0.18]], 12), smoothPath([[0.44, 0.30], [0.20, 0.18], [0.22, 0.02], [0.46, 0.02]], 14))] },
  '-UNK':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['U', 'C'], strokes: [joinPaths(smoothPath([[-0.16, 0.30], [-0.10, 0.02], [0.12, 0.02], [0.16, 0.26]], 12), smoothPath([[0.42, 0.30], [0.18, 0.18], [0.20, 0.02], [0.44, 0.02]], 14))] },
  '-NCE':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['C'],      strokes: [smoothPath([[0.22, 0.42], [-0.12, 0.28], [-0.10, 0.04], [0.24, 0.02]], 18)] },
  '-NCH':  { kind: 'suffix', disjoin: true,  tPos: false, reqs: ['CH'],     strokes: [joinPaths(smoothPath([[0.22, 0.68], [-0.08, 0.56], [-0.06, 0.38], [0.16, 0.38]], 12), polyPath([[0.16, 0.38], [0.16, 0.0]], 10))] },
  '-TION': { kind: 'suffix', disjoin: true,  tPos: true,  reqs: ['N'],      strokes: [smoothPath([[-0.22, 0.44], [0.0, 0.62], [0.16, 0.44], [0.18, 0.02]], 20)] },
  '-MENT': { kind: 'suffix', disjoin: true,  tPos: true,  reqs: ['M'],      strokes: [smoothPath([[-0.38, 0.02], [-0.18, 0.26], [0.0, 0.32], [0.18, 0.26], [0.38, 0.02]], 22)] },
  '-LY':   { kind: 'suffix', disjoin: false, tPos: false, reqs: ['L'],      strokes: [smoothPath([[0.18, 0.85], [-0.14, 0.36], [0.28, 0.08]], 20)] },
  'COM-':  { kind: 'prefix', disjoin: false, tPos: false, reqs: ['C', 'M'], strokes: [smoothPath([[0.12, 0.56], [-0.28, 0.48], [-0.28, 0.14], [0.08, 0.10], [0.38, 0.34], [0.68, 0.04]], 26)] },
  'CON-':  { kind: 'prefix', disjoin: true,  tPos: false, reqs: ['C'],      strokes: [smoothPath([[0.20, 0.42], [-0.12, 0.24], [0.18, 0.04]], 18)] },
};

function expandTokenReqs(tokens) {
  const out = [];
  for (const tok of tokens) {
    if (tok === '/') continue;
    if (TEELINE_BLENDS[tok]) out.push(...TEELINE_BLENDS[tok].reqs);
    else if (TEELINE_AFFIXES[tok]) out.push(...TEELINE_AFFIXES[tok].reqs);
    else out.push(tok);
  }
  return [...new Set(out)];
}

function getStrokeForToken(tok, signById) {
  if (TEELINE_BLENDS[tok]) return TEELINE_BLENDS[tok].strokes[0];
  if (TEELINE_AFFIXES[tok]) return TEELINE_AFFIXES[tok].strokes[0];
  return (signById ? signById[tok] : OUTLINES[tok]).strokes[0];
}

// General UK Teeline Horizontal-to-Horizontal Disjoin Rule (Teeline Gold Word List pp. 165–166):
// Any stroke ending horizontally (T, D, TR, DR, ST, STR) followed by a stroke starting horizontally
// (T, D, TR, DR, TH) MUST lift and step (up for T/TR/TH, down for D/DR) so the two bars never merge!
const ENDS_HORIZ_TOKS = new Set(['T', 'D', 'TR', 'DR', 'ST', 'STR']);
const STARTS_HORIZ_TOKS = new Set(['T', 'D', 'TR', 'DR', 'TH']);
const STEP_DOWN_HORIZ_TOKS = new Set(['D', 'DR']);

function hasSteppedDisjoin(cleanTokens) {
  for (let i = 1; i < cleanTokens.length; i++) {
    const a = cleanTokens[i - 1], b = cleanTokens[i];
    if (ENDS_HORIZ_TOKS.has(a) && STARTS_HORIZ_TOKS.has(b)) return true;
    if ((a === 'H' || a === 'P') && (b === 'H' || b === 'P')) return true;
    if (a === 'R' && b === 'R') return true;
  }
  return false;
}

function isThroughCrossRPrinciple(tokens) {
  return tokens.length === 2 && !!TEELINE_BLENDS[tokens[0]]?.throughBase && tokens[1] !== '/' && !TEELINE_AFFIXES[tokens[1]];
}

function isXThroughBlend(tokens) {
  return tokens.length >= 1 && !!TEELINE_BLENDS[tokens[0]]?.xThrough;
}

// =============================================================================
// AUTHENTIC UK TEELINE WORD COMPOSER (Joins base Teeline letters, blends & affixes
// following Harry Butler's continuous-join, T-position, descender & disjoined rules!)
// =============================================================================
function composeTeelineStrokes(tokens, pos = 'on', signById = null) {
  // Authentic UK Teeline X-blend (Unit 21): write main outline starting with base (L/PL/P/C) + remaining tokens,
  // then Stroke 2 = downward backslash (\) of X cutting directly THROUGH the first letter!
  if (isXThroughBlend(tokens)) {
    const baseTok = TEELINE_BLENDS[tokens[0]].xThrough;
    const mainStrokes = composeTeelineStrokes([baseTok, ...tokens.slice(1)], pos, signById);
    const s1 = mainStrokes[0];
    const focusN = Math.max(6, Math.min(s1.length, Math.floor(s1.length / Math.max(1, tokens.length))));
    const focusPts = s1.slice(0, focusN);
    const mid = focusPts.reduce((a, p) => [a[0] + p[0] / focusPts.length, a[1] + p[1] / focusPts.length], [0, 0]);
    const xSlash = polyPath([[mid[0] - 0.34, mid[1] + 0.36], [mid[0] + 0.34, mid[1] - 0.36]], 18);
    return [...mainStrokes, xSlash];
  }

  // Authentic UK Teeline R-principle (#70 & Unit 30): for CR/BR/GR/AR/OR/UR + consonant (e.g. CRIME, GROUP, ARGUE),
  // write Stroke 1 = base letter (C/B/G) and Stroke 2 = following consonant cutting directly THROUGH Stroke 1!
  if (isThroughCrossRPrinciple(tokens)) {
    const baseTok = TEELINE_BLENDS[tokens[0]].throughBase;
    const s1 = resamplePolyline(getStrokeForToken(baseTok, signById), 30);
    const s2Raw = resamplePolyline(getStrokeForToken(tokens[1], signById), 30);
    const mid1 = s1.reduce((a, p) => [a[0] + p[0] / s1.length, a[1] + p[1] / s1.length], [0, 0]);
    const mid2 = s2Raw.reduce((a, p) => [a[0] + p[0] / s2Raw.length, a[1] + p[1] / s2Raw.length], [0, 0]);
    const s2 = s2Raw.map(([x, y]) => [x - mid2[0] + mid1[0], y - mid2[1] + mid1[1]]);
    const rawTwo = [s1, s2];
    const all = rawTwo.flat();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of all) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const w = Math.max(0.2, maxX - minX), h = Math.max(0.2, maxY - minY);
    const scale = Math.min(1.0, 2.2 / w, 2.0 / h);
    const cxMid = (minX + maxX) / 2;
    let yShift = pos === 'through' ? (-0.08 - ((minY + maxY) / 2) * scale) : (0.04 - minY * scale);
    if (pos === 'through') {
      if (minY * scale + yShift > -0.38) yShift = -0.42 - minY * scale;
      if (maxY * scale + yShift < 0.24) yShift = 0.28 - maxY * scale;
    }
    return rawTwo.map(st => st.map(([x, y]) => [(x - cxMid) * scale, y * scale + yShift]));
  }

  // Split into continuous stroke groups on '/', disjoined affixes, or adjacent horizontal-to-horizontal steps
  const groups = [[]];
  const groupModes = ['main'];
  let lastAddedTok = null;
  for (const tok of tokens) {
    if (tok === '/') {
      groups.push([]);
      groupModes.push(lastAddedTok === 'T' ? 'step_down_d' : 'disjoin_td');
      lastAddedTok = null;
    } else if (TEELINE_AFFIXES[tok]?.disjoin) {
      if (TEELINE_AFFIXES[tok].kind === 'prefix') {
        groups[groups.length - 1].push(tok);
        groupModes[groupModes.length - 1] = 'prefix';
        groups.push([]);
        groupModes.push('main_after_prefix');
      } else {
        groups.push([tok]);
        groupModes.push('suffix');
      }
      lastAddedTok = tok;
    } else {
      const sameHorizontal = lastAddedTok && ENDS_HORIZ_TOKS.has(lastAddedTok) && STARTS_HORIZ_TOKS.has(tok);
      const sameVertical = (lastAddedTok === 'H' || lastAddedTok === 'P') && (tok === 'H' || tok === 'P');
      const sameDiagR = lastAddedTok === 'R' && tok === 'R';
      if (sameHorizontal) {
        groups.push([tok]);
        groupModes.push(STEP_DOWN_HORIZ_TOKS.has(tok) ? 'step_down_d' : 'step_up_t');
      } else if (sameVertical || sameDiagR) {
        groups.push([tok]);
        groupModes.push('step_right');
      } else {
        groups[groups.length - 1].push(tok);
      }
      lastAddedTok = tok;
    }
  }
  const rawStrokes = [];
  let prevEnd = [0, 0];
  let prevMaxY = 1.0, prevMinY = 0.0;

  for (let gi = 0; gi < groups.length; gi++) {
    const grp = groups[gi];
    if (grp.length === 0) continue;
    const mode = groupModes[gi];
    let cx = 0, cy = 0;
    if (gi > 0) {
      if (mode === 'main_after_prefix') {
        cx = prevEnd[0] + 0.14;
        cy = 0.0;
      } else if (mode === 'suffix') {
        cx = prevEnd[0] + 0.18;
        if (TEELINE_AFFIXES[grp[0]]?.tPos) {
          // Disjoined -TION (N) and -MENT (M) sit high in the T-position close to the first part of the outline
          cy = Math.max(0.95, prevMaxY * 0.88);
        } else {
          cy = grp[0] === '-ING' ? Math.max(0.18, prevEnd[1] + 0.12) : (prevMinY + (prevMaxY - prevMinY) * 0.25);
        }
      } else if (mode === 'step_down_d') {
        // Butler p. 12: high T -> lift & step closely DOWN for D (TODAY / TO-DO / WANTED)
        cx = prevEnd[0] - 0.14;
        cy = prevEnd[1] - 0.46;
      } else if (mode === 'step_up_t') {
        // Horizontal D -> lift & step closely UP for T (DAUGHTER / DUTY / CREDIT)
        cx = prevEnd[0] - 0.14;
        cy = prevEnd[1] + 0.46;
      } else if (mode === 'step_right') {
        // Same-direction vertical (H+P, P+P) or diagonal (R+R): step slightly right as a 2nd stroke (HOPE / HAPPY / PERHAPS)
        cx = prevEnd[0] + 0.34;
        cy = 0.0;
      } else {
        // Disjoined second stroke (e.g. Butler's T high or D low after R!)
        cx = prevEnd[0] + 0.16;
        cy = grp[0] === 'T' ? Math.max(prevEnd[1], prevMaxY * 0.92) : (prevMinY + (prevMaxY - prevMinY) * 0.30);
      }
    } else if (mode === 'prefix') {
      cy = 1.15;
    }
    const pts = [];
    const letterScale = mode === 'prefix' || mode === 'suffix' ? 0.72 : (grp.length >= 4 ? 0.62 : grp.length === 3 ? 0.72 : 0.84);
    let firstTokMinY = Infinity, firstTokMaxY = -Infinity;
    const VOWEL_TOKS = new Set(['A', 'E', 'I', 'O', 'U']);
    const UPWARD_L_PREV = new Set(['G', 'P', 'J', 'H', 'M', 'N']);
    const NOCURL_L_NEXT = new Set(['C', 'G', 'M', 'N']);
    for (let ti = 0; ti < grp.length; ti++) {
      const tok = grp[ti];
      let base = getStrokeForToken(tok, signById);
      // Authentic Teeline Gold joining geometry (NCTJ Teeline Gold Course Book Units 4 & 13):
      // 1) S-circle: anti-clockwise on straight strokes; tucked INSIDE curved strokes (M arch, W bowl, C/L/G).
      if (tok === 'S') {
        const adj = grp[ti - 1] || grp[ti + 1] || null;
        if (adj === 'M') {
          base = circlePath(0, 0.26, 0.25, 0.25, Math.PI / 2, Math.PI * 2); // clockwise under M's arch
        } else if (adj === 'W') {
          base = circlePath(0, 0.26, 0.25, 0.25, -Math.PI / 2, -Math.PI * 2); // anti-clockwise inside W's bowl
        } else {
          base = circlePath(0, 0.26, 0.25, 0.25, Math.PI, -Math.PI * 2); // anti-clockwise on straight strokes & inside C/L/G
        }
      } else if (tok === 'L') {
        // 2) Exact 3 forms of L (Unit 13 pp. 79-82):
        //    - Upward L ONLY after G, P, J, H, M, N (never at start of word)
        //    - Downward L without bottom curl before C, G, M, N
        //    - Standard downward L with bottom curl everywhere else
        const prevTok = ti > 0 ? grp[ti - 1] : null;
        const nextTok = ti + 1 < grp.length ? grp[ti + 1] : null;
        if (prevTok && UPWARD_L_PREV.has(prevTok)) {
          base = smoothPath([[0.0, 0.0], [0.20, 0.32], [0.42, 0.76], [0.54, 1.16]], 24);
        } else if (nextTok && NOCURL_L_NEXT.has(nextTok)) {
          base = smoothPath([[0.18, 1.18], [-0.08, 0.62], [-0.14, 0.02]], 24);
        }
      }
      // 3) Compact vowel indicators when joined inside multi-letter outlines (never full-size alphabet letters)
      const tokScale = (grp.length >= 2 && VOWEL_TOKS.has(tok)) ? letterScale * 0.56 : letterScale;
      const sampled = resamplePolyline(base, 14);
      const sx0 = sampled[0][0] * tokScale, sy0 = sampled[0][1] * tokScale;
      for (let i = 0; i < sampled.length; i++) {
        if (pts.length > 0 && i === 0) continue;
        const px = cx + sampled[i][0] * tokScale - sx0;
        const py = cy + sampled[i][1] * tokScale - sy0;
        pts.push([px, py]);
        if (gi === 0 && ti === 0) {
          if (py < firstTokMinY) firstTokMinY = py;
          if (py > firstTokMaxY) firstTokMaxY = py;
        }
      }
      const last = pts[pts.length - 1];
      cx = last[0]; cy = last[1];
    }
    if (gi === 0 && firstTokMinY !== Infinity) {
      rawStrokes._firstMinY = firstTokMinY;
      rawStrokes._firstMaxY = firstTokMaxY;
    }
    rawStrokes.push(resamplePolyline(pts, Math.min(54, Math.max(16, grp.length * 14))));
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
  // Authentic UK Teeline descender rule: if a non-initial token is a descender (P, G, J, Q, PR, PL, GR),
  // anchor the FIRST token to its true line (T-line or baseline) so the descender plunges cleanly BELOW the baseline!
  const DESCENDER_TOKS = new Set(['P', 'G', 'J', 'Q', 'PR', 'PL', 'GR']);
  const hasTrailingDescender = tokens.slice(1).some(t => DESCENDER_TOKS.has(t));
  const maxHeightBudget = pos === 'below' ? 0.88 : ((pos === 'above' && !hasTrailingDescender) ? 1.38 : 2.05);
  const scale = Math.min(1.0, 2.35 / w, maxHeightBudget / h);
  const cxMid = (minX + maxX) / 2;
  const scaledH = h * scale;
  const fMinY = rawStrokes._firstMinY ?? minY;

  let yShift = 0;
  if (pos === 'above') {
    if (hasTrailingDescender) {
      yShift = 1.12 - fMinY * scale;
      if (maxY * scale + yShift > 1.88) yShift = 1.88 - maxY * scale;
    } else {
      yShift = (0.72 + Math.max(0, 0.50 - scaledH * 0.5)) - minY * scale;
      if (maxY * scale + yShift > 1.85) yShift = Math.max(0.45 - minY * scale, 1.85 - maxY * scale);
    }
  } else if (pos === 'through') {
    const targetMid = -0.08;
    yShift = targetMid - ((minY + maxY) / 2) * scale;
    // Guarantee it cleanly crosses both above and below the baseline
    if (minY * scale + yShift > -0.38) yShift = -0.42 - minY * scale;
    if (maxY * scale + yShift < 0.24) yShift = 0.28 - maxY * scale;
  } else if (pos === 'below') {
    // NCTJ / Teeline Gold 'below the line' position (e.g. evidence = V below, local = C below, like = K below)
    yShift = -0.22 - maxY * scale;
    if (minY * scale + yShift < -1.12) yShift = -1.12 - minY * scale;
  } else {
    if (hasTrailingDescender) {
      yShift = 0.04 - fMinY * scale;
      if (minY * scale + yShift < -1.12) yShift = -1.12 - minY * scale;
    } else {
      yShift = 0.04 - minY * scale;
    }
    if (maxY * scale + yShift > 1.78) yShift = 1.78 - maxY * scale;
  }

  return rawStrokes.map(st => st.map(([x, y]) => [(x - cxMid) * scale, y * scale + yShift]));
}

// Verified NCTJ Special Outlines, Distinguishing Outlines, Affixes & Blends imported from ./curriculum/nctj-specials.js (#32)

// Auto-composed vocabulary specifications fed into the unified curriculum engine.
// Format: [word, tokens ('/' = Butler disjoined T high / D low), pos, briefNote]
// Frequency-ranked UK English lexicon loaded from ./curriculum/lexicon.js (#15, #16)
const COMPOSED_WORD_SPECS = [
  ...unpackLexiconPack(LEXICON_CORE_PACK),
  // Ensure curated Beat 1 homograph siblings are always present in the core lexicon
  ['PAT', ['P', 'T'], 'through', 'Butler Ex. 4: shares P+T outline with put / pet'],
  ['DIP', ['D', 'P'], 'on', 'Butler Ex. 4: shares D+P outline with deep'],
  ['DRIP', ['DR', 'P'], 'on', 'Shares DR+P outline with drop'],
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
    // Single-token word whose outline IS a base sign in the SAME position (e.g. SEE = S on line) shares that sign's equivKey
    // Below-the-line outlines (e.g. EVIDENCE = V below, MILLION = M below) must NOT collide with on-line base signs!
    if (toks.length === 1 && byId[toks[0]]?.kind === 'sign' && entry.pos === byId[toks[0]].pos) return `SIGN:${toks[0]}`;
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

  // 2b. Verified NCTJ Special Outlines (#14), Word Groupings (#14), Affixes (#13), & Core Blends (#17)
  for (const [word, tokens, pos, note, featureTag, source, domain = null] of NCTJ_ADVANCED_SPECS) {
    if (byId[word]) continue;
    const cleanTokens = tokens.filter(t => t !== '/');
    const reqs = expandTokenReqs(tokens);
    const hasDisjoin = tokens.includes('/') || tokens.some(t => TEELINE_AFFIXES[t]?.disjoin) || hasSteppedDisjoin(cleanTokens) || isThroughCrossRPrinciple(tokens) || isXThroughBlend(tokens);
    const disjoinIdx = tokens.indexOf('/');
    const disjoinChar = disjoinIdx > 0 && tokens[disjoinIdx - 1] === 'R' ? tokens[disjoinIdx + 1] : null;
    const isAdvancedTier5 = cleanTokens.some(t => !!TEELINE_BLENDS[t] || !!TEELINE_AFFIXES[t])
      || featureTag === 'blend' || featureTag === 'affix' || featureTag === 'grouping'
      || domain === 'cfactor' || domain === 'medical';
    const tier = isAdvancedTier5 ? 5 : Math.max(4, ...reqs.map(r => signTierById[r] || 1));
    const frequencyRank = freqRankMap[word] ?? nextFallbackRank++;
    const entry = {
      id: word,
      kind: 'word',
      word,
      tokens: [...tokens],
      pos,
      tier,
      frequencyRank,
      familyRoot: null,
      skeletonHint: note,
      verified: true,
      source,
      featureTag,
      domain,
      specialHint: null,
      briefPrompt: null,
      brief: note,
      dirHint: hasDisjoin ? `${note} (lift pen for disjoined stroke)` : `${note} in one smooth stroke`,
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
      label: word,
      rule: note,
    };
    let cachedStrokes = null;
    Object.defineProperty(entry, 'strokes', {
      enumerable: true,
      get() {
        if (!cachedStrokes) cachedStrokes = composeTeelineStrokes(tokens, pos, byId);
        return cachedStrokes;
      },
    });
    entry.equivKey = computeEntryEquivKey(entry);
    byId[entry.id] = entry;
    words.push(entry);
    entries.push(entry);
  }

  // Map every single-letter Gold Brief word (e.g. CAN -> C, TO -> T, DO/DAY -> D, POLICE/PAGE -> P)
  // back to its canonical single-letter sign so the lexicon NEVER contradicts the brief with a spelled-out form (like C+N)!
  const briefWordToSign = Object.create(null);
  for (const s of signs) {
    if (!s.briefPrompt) continue;
    for (const part of s.briefPrompt.split('/').map(x => x.trim().toUpperCase())) {
      if (part && part !== s.id && !briefWordToSign[part]) {
        briefWordToSign[part] = s;
      }
    }
  }

  // 3. Frequency-ranked UK English lexicon (lazy stroke synthesis, #15, #16, #30, #31)
  function registerComposedRow(row) {
    const [word, rawTokens, rawPos, note, empRank, verifyCode = 0, rawSpecialHint = null, domain = null] = row;
    if (byId[word]) return;
    const briefSign = briefWordToSign[word] || null;
    if (briefSign) {
      const frequencyRank = freqRankMap[word] ?? (curatedFrequencyOrder.length + (empRank ?? nextFallbackRank++));
      const entry = {
        id: word,
        kind: 'word',
        word,
        tokens: [briefSign.id],
        pos: briefSign.pos,
        tier: briefSign.tier,
        frequencyRank,
        familyRoot: briefSign.id,
        skeletonHint: `${briefSign.id} (Single-letter Teeline brief for ${word})`,
        verified: true,
        source: 'Teeline Gold (Single-Letter Brief)',
        featureTag: 'special',
        domain,
        specialHint: `Single-letter brief: ${word} = ${briefSign.id}`,
        briefPrompt: null,
        brief: `Teeline brief: "${word.toLowerCase()}" is written simply as ${briefSign.id}`,
        dirHint: briefSign.dirHint,
        strokes: briefSign.strokes,
        reqs: [briefSign.id],
        disjoined: false,
        disjoinOrder: null,
        tdPair: null,
        orderedStrokes: false,
        mustRise: !!briefSign.mustRise,
        mustRiseFirst: false,
        anyDir: !!briefSign.anyDir,
        disjoinHighT: false,
        disjoinLowD: false,
        tokenCount: 1,
        complexity: 2,
        label: word,
        rule: `${briefSign.id} (Single-letter Teeline brief for ${word})`,
        equivKey: briefSign.equivKey,
      };
      byId[entry.id] = entry;
      words.push(entry);
      entries.push(entry);
      return;
    }
    const pv = TEELINE_GOLD_VERIFIED_COMMON[word];
    const tokens = pv ? pv[0] : rawTokens;
    const pos = pv ? pv[1] : rawPos;
    const specialHint = pv ? null : rawSpecialHint;
    const cleanTokens = tokens.filter(t => t !== '/');
    const reqs = expandTokenReqs(tokens);
    const disjoinIdx = tokens.indexOf('/');
    const hasDisjoin = disjoinIdx !== -1 || tokens.some(t => TEELINE_AFFIXES[t]?.disjoin) || hasSteppedDisjoin(cleanTokens) || isThroughCrossRPrinciple(tokens) || isXThroughBlend(tokens);
    const disjoinChar = disjoinIdx !== -1 ? tokens[disjoinIdx + 1] : null;
    const skeletonHint = pv
      ? pv[3]
      : (hasDisjoin && disjoinChar
        ? `${tokens.slice(0, disjoinIdx).join(' + ')} + disjoined ${disjoinChar} (${disjoinChar === 'T' ? 'HIGH' : 'LOW'})`
        : `${cleanTokens.join(' + ')} (${pos === 'above' ? 'starts above line' : pos === 'through' ? 'cuts through line' : 'on baseline'})`);
    const hasBlend = cleanTokens.some(t => !!TEELINE_BLENDS[t]);
    const hasAffix = cleanTokens.some(t => !!TEELINE_AFFIXES[t]);
    const tier = (hasBlend || hasAffix) ? 5 : Math.max(...reqs.map(r => signTierById[r] || 1));
    const frequencyRank = freqRankMap[word] ?? (curatedFrequencyOrder.length + (empRank ?? nextFallbackRank++));
    const source = pv
      ? `Teeline Gold Word List p. ${pv[2]} · plate-verified`
      : (verifyCode === 1
        ? 'Auto-composed (unverified — matches teeline.online skeleton)'
        : verifyCode === 2
          ? 'Auto-composed (unverified — disemvowel rule)'
          : verifyCode === 3
            ? 'Auto-composed (unverified — blend/affix rule)'
            : inferComposedSource(note));
    const entry = {
      id: word,
      kind: 'word',
      word,
      tokens: [...tokens],
      pos,
      tier,
      frequencyRank,
      familyRoot: null,
      skeletonHint,
      verified: !!pv, // Hand-checked textbook specs & Phase 3 plate-verified everyday words are verified!
      source,
      featureTag: hasAffix ? 'affix' : (hasBlend ? 'blend' : null),
      domain,
      specialHint,
      briefPrompt: null,
      brief: pv ? pv[3] : note,
      dirHint: hasDisjoin
        ? `Draw ${cleanTokens.join(' + ')} (lift pen for disjoined stroke)`
        : `Join ${cleanTokens.join(' → ')} in one continuous stroke`,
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
      label: word,
      rule: skeletonHint,
    };
    let cachedStrokes = null;
    Object.defineProperty(entry, 'strokes', {
      enumerable: true,
      get() {
        if (!cachedStrokes) cachedStrokes = composeTeelineStrokes(tokens, pos, byId);
        return cachedStrokes;
      },
    });
    entry.equivKey = computeEntryEquivKey(entry);
    byId[entry.id] = entry;
    words.push(entry);
    entries.push(entry);
  }

  for (const row of composedWordSpecs) registerComposedRow(row);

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
      const baseTok = tok.replace(/^-|-$/g, '');
      const patterns = [baseTok];
      if (tok === '-TION') patterns.push('SION');
      else if (baseTok === 'C') patterns.push('CK', 'K');
      else if (baseTok === 'F') patterns.push('PH', 'GH');
      else if (baseTok === 'Q') patterns.push('QU');
      else if (baseTok === 'G') patterns.push('DG');
      else if (baseTok === 'S') patterns.push('SS', 'Z');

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
    extendedLoaded: false,
    async loadExtended() {
      if (this.extendedLoaded) return this.entries.length;
      const mod = await import('./curriculum/lexicon-extended.js');
      const extRows = unpackLexiconPack(mod.LEXICON_EXTENDED_PACK);
      for (const row of extRows) {
        registerComposedRow(row);
        if (!wordIds.includes(row[0]) && byId[row[0]]) wordIds.push(row[0]);
      }
      // Re-index familyRoot for newly hydrated words
      const fg = new Map();
      for (const w of words) {
        if (!fg.has(w.equivKey)) fg.set(w.equivKey, []);
        fg.get(w.equivKey).push(w);
      }
      for (const g of fg.values()) {
        g.sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0) || a.frequencyRank - b.frequencyRank || a.id.localeCompare(b.id));
        const rootId = g[0].id;
        for (const item of g) item.familyRoot = rootId;
      }
      this.extendedLoaded = true;
      return this.entries.length;
    },
    getDomainWords(domain) {
      const SPORT_SET = new Set([
        'SPORT', 'SPORTS', 'FOOTBALL', 'CRICKET', 'RUGBY', 'TENNIS', 'GOLF', 'BOXING', 'RACING', 'CYCLING',
        'STADIUM', 'LEAGUE', 'MATCH', 'TEAM', 'PLAYER', 'PLAYERS', 'COACH', 'GOAL', 'GOALS', 'SCORE',
        'TITLE', 'CUP', 'FINAL', 'FINALS', 'CHAMPION', 'CHAMPIONS', 'CHAMPIONSHIP', 'SEASON', 'TOURNAMENT',
        'REFEREE', 'MANAGER', 'CAPTAIN', 'CLUB', 'MEDAL', 'RACE', 'TRACK', 'PITCH', 'ATHLETE', 'OLYMPIC',
        'OLYMPICS', 'DERBY', 'STRIKER', 'VICTORY', 'DEFEAT', 'TROPHY', 'SQUAD', 'FIXTURE', 'PENALTY',
        'KEEPER', 'WINGER', 'DEFENDER', 'MIDFIELD', 'INNINGS', 'WICKET', 'MARATHON', 'SWIMMING', 'GYM',
      ]);
      const CFACTOR_SET = new Set([...C_FACTOR_IDS, ...NUMBERS_AND_TICKS_IDS]);
      const MEDICAL_SET = new Set([
        'HOSPITAL', 'CLINIC', 'PATIENT', 'SURGERY', 'DOCTOR', 'NURSE', 'AMBULANCE', 'SYMPTOM', 'TREATMENT',
        'VACCINE', 'DIAGNOSIS', 'MEDICAL', 'HEALTH', 'MEDICINE', 'VIRUS', 'DOSE', 'BRAIN', 'HEART', 'BLOOD',
        'NERVE', 'DISEASE', 'INJURY', 'CANCER', 'ILLNESS', 'FEVER', 'PAIN', 'THERAPY', 'EMERGENCY', 'DRUG',
      ]);
      if (domain === 'cfactor') {
        return words.filter(w => w.domain === 'cfactor' || CFACTOR_SET.has(w.id)).sort((a, b) => a.frequencyRank - b.frequencyRank);
      }
      if (domain === 'medical') {
        return words.filter(w => w.domain === 'medical' || MEDICAL_SET.has(w.id)).sort((a, b) => a.frequencyRank - b.frequencyRank);
      }
      if (domain === 'sport') {
        return words.filter(w => w.domain === 'sport' || SPORT_SET.has(w.id)).sort((a, b) => a.frequencyRank - b.frequencyRank);
      }
      if (domain === 'science') {
        return words.filter(w => w.domain === 'science' && !SPORT_SET.has(w.id) && !MEDICAL_SET.has(w.id)).sort((a, b) => a.frequencyRank - b.frequencyRank);
      }
      return words.filter(w => w.domain === domain).sort((a, b) => a.frequencyRank - b.frequencyRank);
    },
    getFamily(id) {
      const entry = byId[id];
      if (!entry) return [];
      return words.filter(w => w.familyRoot === entry.familyRoot);
    },
    sortWords(ids) {
      return [...ids].sort((a, b) => {
        const ea = byId[a], eb = byId[b];
        const ta = ea?.tier ?? 1;
        const tb = eb?.tier ?? 1;
        const la = Math.max(2, ea?.tokenCount ?? 3);
        const lb = Math.max(2, eb?.tokenCount ?? 3);
        const va = ea?.verified ? 0 : 1;
        const vb = eb?.verified ? 0 : 1;
        const ra = ea?.frequencyRank ?? 9999;
        const rb = eb?.frequencyRank ?? 9999;
        return ta - tb || la - lb || va - vb || ra - rb || a.localeCompare(b);
      });
    },
    getUnlockedWords(unlockedSigns) {
      const set = new Set(unlockedSigns);
      const allowAdvanced = set.size >= signOrder.length;
      return wordIds.filter(id => {
        const e = byId[id];
        if (!allowAdvanced && e.tier >= 5) return false;
        return e.reqs.every(req => set.has(req));
      });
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
      const signSet = new Set(unlockedSigns);
      // Gate disjoined 2-stroke outlines behind continuous joins, capped by how many continuous families
      // actually exist in the current sign set (e.g. T,D,H only has 2 continuous families -> unlock T/D words after 2!)
      const availContFams = new Set(
        words.filter(w => !w.disjoined && w.reqs.every(r => signSet.has(r))).map(w => w.familyRoot)
      ).size;
      const neededCont = Math.min(DISJOIN_MILESTONE_CONTINUOUS_COUNT, Math.max(1, availContFams));
      if (this.getProvenContinuousCount(skillFn) < neededCont) return false;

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

// Live rule-based Teeline preview for any English word not in the curated dictionary (#12, #62, #66)
function previewRuleOutline(rawWord) {
  const cleanWord = String(rawWord || '').trim().toUpperCase();
  if (!/^[A-Z]{2,18}$/.test(cleanWord)) return null;
  let s = cleanWord;
  const tokens = [];
  if (s.startsWith('KN')) s = 'N' + s.slice(2);
  else if (s.startsWith('WR')) s = 'R' + s.slice(2);
  else if (s.startsWith('GN')) s = 'N' + s.slice(2);
  else if (s.startsWith('PS')) s = 'S' + s.slice(2);
  else if (s.startsWith('EX') && s.length >= 4) s = 'X' + s.slice(2);
  else if (/^WHO(LE|SE|M|EVER|LLY|LESALE)?$/.test(s)) s = 'H' + s.slice(2);

  let finalVowel = null;
  if (s.length >= 2) {
    const last1 = s.slice(-1);
    const last2 = s.slice(-2);
    if (['A', 'I', 'O', 'U'].includes(last1)) finalVowel = last1;
    else if (last2 === 'EE') { finalVowel = 'E'; s = s.slice(0, -2); }
    else if (last2 === 'UE') { finalVowel = 'U'; s = s.slice(0, -2); }
    else if (last2 === 'IE' || last2 === 'AE') { finalVowel = 'I'; s = s.slice(0, -2); }
    else if (last2 === 'OE') { finalVowel = 'O'; s = s.slice(0, -2); }
  }
  if (s.length > 3 && s.endsWith('E') && !/[AEIOU]E$/.test(s)) s = s.slice(0, -1);

  const ghIsF = /^(ENOUGH|TOUGH|ROUGH|COUGH|TROUGH|LAUGH|DRAUGHT|SLOUGH|CHUFF)/.test(cleanWord);
  const isHardGWord = /^(GET|GIV|GIRL|GIFT|GEAR|GEESE|BEGIN|FORGET|FORGIV|TARGET|TIGER|FINGER|ANGER|HUNGER|LONGER|STRONGER|EAGER|TRIGGER|BIGGER|DIGGER|DAGGER|STAGGER)/.test(cleanWord);
  const BLENDS = new Set(['STR', 'PR', 'PL', 'TR', 'DR', 'ST', 'CR', 'CL', 'BR', 'BL', 'FR', 'FL', 'GR', 'GL']);
  let i = 0;
  let lastTokEndIdx = -1;
  while (i < s.length) {
    const rest = s.slice(i);
    let tok = null, step = 1;
    if (rest.startsWith('STR')) { tok = 'STR'; step = 3; }
    else if (BLENDS.has(rest.slice(0, 2))) { tok = rest.slice(0, 2); step = 2; }
    else if (rest.startsWith('TH')) { tok = 'TH'; step = 2; }
    else if (rest.startsWith('SH')) { tok = 'SH'; step = 2; }
    else if (rest.startsWith('CH')) { tok = 'CH'; step = 2; }
    else if (rest.startsWith('WH')) { tok = 'WH'; step = 2; }
    else if (rest.startsWith('CK')) { tok = 'C'; step = 2; }
    else if (rest.startsWith('PH')) { tok = 'F'; step = 2; }
    else if (rest.startsWith('QU')) { tok = 'Q'; step = 2; }
    else if (rest.startsWith('IGH')) { tok = null; step = 3; }
    else if (rest.startsWith('GH')) { tok = (i === 0 ? 'G' : (ghIsF ? 'F' : null)); step = 2; }
    else if (rest.startsWith('DG')) { tok = 'J'; step = 2; }
    else if (rest.startsWith('MB') && i + 2 === s.length) { tok = 'M'; step = 2; }
    else if (rest.startsWith('NK')) { tok = 'N'; step = 1; }
    else {
      const ch = s[i];
      const nextRaw = cleanWord[i + 1] || s[i + 1] || '';
      if ('AEIOU'.includes(ch)) {
        if (i === 0 || (finalVowel && i === s.length - 1 && ch === finalVowel)) {
          tok = ch;
          if (i === s.length - 1 && ch === finalVowel) finalVowel = null;
        }
      } else if (ch === 'C' && /[EIY]/.test(s[i + 1] || '')) {
        tok = 'S';
      } else if (ch === 'G' && !isHardGWord && /[EIY]/.test(nextRaw)) {
        tok = 'J';
      } else if (ch === 'K' && i > 0 && s[i - 1] === 'N') {
        tok = 'C';
      } else if (OUTLINES[ch]) tok = ch;
    }
    if (tok) {
      const prev = tokens[tokens.length - 1];
      const isAdjacentDouble = prev === tok && i === lastTokEndIdx;
      if (!isAdjacentDouble) {
        if (prev === 'R' && (tok === 'T' || tok === 'D')) tokens.push('/');
        tokens.push(tok);
      }
      lastTokEndIdx = i + step;
    }
    i += step;
  }
  if (finalVowel) tokens.push(finalVowel);

  const cleanTokens = tokens.filter(t => t !== '/');
  if (cleanTokens.length === 0) return null;
  const first = cleanTokens[0];
  const pos = ['P', 'G', 'J', 'Q', 'Z'].includes(first) ? 'through' : (first === 'T' ? 'above' : 'on');
  const formula = tokens.reduce((acc, tok) => {
    if (tok === '/') return acc ? `${acc} / ` : '/';
    if (!acc) return tok;
    return acc.endsWith('/ ') ? `${acc}${tok}` : `${acc} + ${tok}`;
  }, '');

  return {
    id: cleanWord,
    word: cleanWord,
    kind: 'preview',
    tokens,
    pos,
    formula,
    disjoined: tokens.includes('/') || hasSteppedDisjoin(cleanTokens) || isThroughCrossRPrinciple(tokens),
    verified: false,
    source: 'Rule-generated preview (not in curated lexicon)',
    strokes: composeTeelineStrokes(tokens, pos, OUTLINES),
  };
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
  { id: 'W2_HE_HAD', kind: 'pair', outlines: ['H', 'HAD'], text: 'He had' },
  { id: 'W2_HE_DID', kind: 'pair', outlines: ['H', 'DID'], text: 'He did' },
  { id: 'W2_TO_DO', kind: 'pair', outlines: ['T', 'D'], text: 'To do' },
  { id: 'W2_TO_HEAD', kind: 'pair', outlines: ['T', 'HEAD'], text: 'To head' },
  { id: 'W2_TO_HIT', kind: 'pair', outlines: ['T', 'HIT'], text: 'To hit' },
  { id: 'W2_TO_HIDE', kind: 'pair', outlines: ['T', 'HIDE'], text: 'To hide' },
  { id: 'W2_TO_HEAT', kind: 'pair', outlines: ['T', 'HEAT'], text: 'To heat' },
  { id: 'W2_TO_DATE', kind: 'pair', outlines: ['T', 'DATE'], text: 'To date' },
  { id: 'W2_DO_TODAY', kind: 'pair', outlines: ['D', 'TODAY'], text: 'Do today' },
  { id: 'W2_HOT_DAY', kind: 'pair', outlines: ['HOT', 'D'], text: 'Hot day' },
  { id: 'W2_TIGHT_HAT', kind: 'pair', outlines: ['TIGHT', 'HAT'], text: 'Tight hat' },
  { id: 'W2_RED_HAT', kind: 'pair', outlines: ['RED', 'HAT'], text: 'Red hat' },
  { id: 'W2_HER_HAT', kind: 'pair', outlines: ['HER', 'HAT'], text: 'Her hat' },
  { id: 'W2_TO_TOP', kind: 'pair', outlines: ['TO-THE', 'TOP'], text: 'To the top' },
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
  // Tier 0: Two-Word Read-Back Pairs (#24 — bridges 1-word Read-Back -> 3-word Statements!)
  { id: 'R2_RED_HAT', kind: 'pair', outlines: ['RED', 'HAT'], text: 'Red hat', distractors: ['Her hat', 'Top hat', 'Hard path'] },
  { id: 'R2_HER_HAT', kind: 'pair', outlines: ['HER', 'HAT'], text: 'Her hat', distractors: ['Red hat', 'He had', 'Top hat'] },
  { id: 'R2_HE_HAD', kind: 'pair', outlines: ['H', 'HAD'], text: 'He had', distractors: ['Her hat', 'Red hat', 'To do'] },
  { id: 'R2_TOP_HAT', kind: 'pair', outlines: ['TOP', 'HAT'], text: 'Top hat', distractors: ['Red hat', 'Her hat', 'Hard path'] },
  { id: 'R2_HARD_PATH', kind: 'pair', outlines: ['HARD', 'PATH'], text: 'Hard path', distractors: ['Red hat', 'Read paper', 'Top hat'] },
  { id: 'R2_READ_PAPER', kind: 'pair', outlines: ['READ', 'PAPER'], text: 'Read paper', distractors: ['Write report', 'Hard path', 'Red hat'] },
  { id: 'R2_LOCAL_NEWS', kind: 'pair', outlines: ['LOCAL', 'NEWS'], text: 'Local news', distractors: ['Call press', 'Read news', 'City court'] },
  { id: 'R2_CALL_PRESS', kind: 'pair', outlines: ['CALL', 'PRESS'], text: 'Call press', distractors: ['Local news', 'Read paper', 'Meet later'] },

  // Tier 1: Three-Word Statements (Beat 1 Core: T D H P R TH — unlocks ONLY after 3+ two-word pairs!)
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

// =============================================================================
// HUMAN LEARNING PROGRESSION MATRIX — Single Source of Truth
// Grounded in Fitts & Posner (1967), Schmidt's Guidance Hypothesis (1989),
// Cowan (2001), Rohrer & Taylor (2007), and Rawson & Dunlosky (2011).
//
// Zero-indexed 4-stage scaffold curve per outline category:
//   [0 .. fullTraceReps-1]                  -> Cognitive: Full guide + moving demo nib + start bead
//   [fullTraceReps .. +fadedGuideReps-1]    -> Associative I: Faded ghost (~34%->18%) + start bead, no nib
//   [.. blindAtRep-1]                       -> Associative II: Start-dot only (0% line, height cue: above/on/through)
//   [blindAtRep .. masteryReps-1]           -> Autonomous: 100% blind interleaved retrieval
//   [masteryReps]                           -> Mastered ★ (ready for blind Senior Desk Sign-Off)
// =============================================================================
const PROGRESSION_MATRIX = Object.freeze({
  categories: Object.freeze({
    // 1-stroke base signs (T, D, H, P, R, TH, C, S, M, N, W, L, etc.)
    // 2 full + 2 faded + 1 start-dot = blind at rep 5; +4 blind recalls = mastery at 9 ★
    sign: Object.freeze({
      fullTraceReps: 2,       // reps 0..1
      fadedGuideReps: 2,      // reps 2..3
      startDotOnlyReps: 1,    // rep 4 (height cue only)
      blindAtRep: 5,          // rep 5+ = 100% blind
      blindTargetReps: 4,     // 4 clean interleaved blind recalls (Rawson & Dunlosky)
      masteryReps: 9,         // 5 scaffolded + 4 blind = 9 ★
      unlockNextAtRep: 6,     // after 1st clean blind recall (rep 5 -> 6)
      wordsReadyAtRep: 6,     // component signs pass 1st clean blind recall before joining
      briefAtRep: 7,          // after 2nd clean blind recall (motor shape stable)
      safeHoldUntilRep: 7,    // conveyor waits until 2 blind recalls complete
      urgentAtRep: 8,         // timed speed pressure only after 3rd blind recall
      maxWorkingSigns: 4,     // Cowan's 4-chunk working-memory cap for interleaving
    }),

    // Simple 2–3 consonant joined words built from known signs (HAT, TOP, DIP)
    // 2 full + 1 faded + 1 start-dot = blind at rep 4; +2..3 blind recalls = 6..7 ★
    simpleWord: Object.freeze({
      fullTraceReps: 2,       // reps 0..1
      fadedGuideReps: 1,      // rep 2
      startDotOnlyReps: 1,    // rep 3 (height cue only)
      blindAtRep: 4,          // rep 4+ = 100% blind
      blindTargetReps: 3,     // 3 blind recalls while signs still working
      masteryReps: 7,         // 4 scaffolded + 3 blind
      groovedMasteryReps: 6,  // 4 scaffolded + 2 blind when all component signs are mastered
      constructProveReps: 5,  // 4 scaffolded + 1 clean blind recall proves construct transfer
    }),

    // Complex / disjoined / blends / affixes / NCTJ special outlines (TODAY, PART, GOVERNMENT)
    // 3 full + 2 faded + 1 start-dot = blind at rep 6; +2..4 blind recalls = 8..10 ★
    complexWord: Object.freeze({
      fullTraceReps: 3,       // reps 0..2 (higher element interactivity / disjoin placement)
      fadedGuideReps: 2,      // reps 3..4
      startDotOnlyReps: 1,    // rep 5 (height cue only)
      blindAtRep: 6,          // rep 6+ = 100% blind
      blindTargetReps: 4,     // 4 blind recalls
      masteryReps: 10,        // 6 scaffolded + 4 blind
      groovedMasteryReps: 8,  // 6 scaffolded + 2 blind when all component signs are mastered
      constructProveReps: 7,  // 6 scaffolded + 1 clean blind recall proves disjoin/special rule
    }),

    // Homograph twins sharing an already-proven outline (HAD/HIT/HOT after HAT)
    // 0 full + 1 faded + 1 start-dot = blind at rep 2; +2 blind recalls = 4 ★
    familyTwin: Object.freeze({
      fullTraceReps: 0,
      fadedGuideReps: 1,      // rep 0 (lexical confirmation — motor pattern already known)
      startDotOnlyReps: 1,    // rep 1 (height confirmation)
      blindAtRep: 2,          // rep 2+ = 100% blind
      blindTargetReps: 2,     // 2 blind lexical retrievals
      masteryReps: 4,         // 2 scaffolded + 2 blind
      constructProveReps: 3,  // 2 scaffolded + 1 blind recall
    }),
  }),

  word: Object.freeze({
    skeletonFadeReps: 4,      // Word-skeleton hint fades out at 4 reps
  }),

  remediation: Object.freeze({
    missRepPenalty: 1,        // -1 rep on miss (avoids punishing downward spirals)
    scaffoldRepsOnMiss: 1,    // 1 immediate faded-guide re-groove rep after a miss
    minSpacingTurns: 2,       // at least 2 intervening turns before blind recovery test
    blindRecoveryRepsSign: 2, // 2 clean spaced blind recalls to clear a missed sign
    blindRecoveryRepsWord: 1, // 1 clean spaced blind recall to clear a missed word
  }),

  reading: Object.freeze({
    minWriteReps: 6,                // outline must have >= 1 clean blind write before Cold-Read
    singlesToUnlockPairs: 5,        // 5 clean single-outline reads -> unlock 2-word pairs
    pairsToUnlockStatements: 8,     // 8 clean 2-word pairs -> unlock 3-word statements
    statementsToUnlockSentences: 8, // 8 clean 3-word statements -> unlock 4+ word sentences
  }),

  writingPhrases: Object.freeze({
    provenWordsToUnlockPairs: 6,
    pairsToUnlockClauses: 6,
    clausesToUnlockSentences: 6,
  }),

  signOff: Object.freeze({
    reqSignReps: 9,           // 100% of floor signs mastered (categories.sign.masteryReps)
    minAccuracy: 85,          // NCTJ-aligned blind sign-off pass threshold (%)
    minFsrsStability: 6.0,    // aligned with 4 clean blind recalls in FSRS-4.5
  }),

  // One-letter-at-a-time combinatorial solidification gate:
  // Master the newest letter (9★), then prove it BLIND across distinct outline families
  // and join positions (initial + medial/final) before the next letter unlocks.
  // Scales naturally as the alphabet grows — early letters move briskly; later letters
  // open rich vocabulary and take longer to consolidate.
  unlockGate: Object.freeze({
    requireAllSignsMastered: true,     // all unlocked letters must reach masteryReps (9★)
    distinctOutlineFamilies: true,     // homographs (HAT/HAD/HIT) count as 1 outline family
    blindRecallsPerWord: 1,            // reps >= cat.blindAtRep + 1 (5 simple, 7 complex)
    minJoinPositions: 2,               // require >= 2 positions (init / med / final), auto-capped by available
    respectFloorBoundary: true,        // never unlock Floor N+1 letters until Floor N is complete
    // Combinatorial scaling by unlocked alphabet size (always capped by available eligible families):
    familiesByUnlockedCount: Object.freeze([
      Object.freeze({ minSigns: 14, families: 6 }),
      Object.freeze({ minSigns: 7,  families: 5 }),
      Object.freeze({ minSigns: 5,  families: 4 }),
      Object.freeze({ minSigns: 3,  families: 3 }),
      Object.freeze({ minSigns: 1,  families: 0 }),
    ]),
  }),

  // FSRS-4.5 cross-floor retention: letters used inside words reset lastTurn & gain fractional stability,
  // naturally becoming more distant over time and resurfacing only when retrievability R(t, S) drops!
  retention: Object.freeze({
    staleTurns: 10,             // legacy fallback floor
    maxStaleTurns: 14,          // legacy fallback ceiling
    softDueR: 0.85,             // R < 0.85 enters soft retention queue
    urgentDueR: 0.72,           // R < 0.72 guarantees next-turn refresher
    maxImplicitS: 60,           // max FSRS stability achievable from implicit word appearances alone
    implicitGainScale: 0.25,    // fractional stability step when a sign appears inside a completed word
    signOfficeCooldownTurns: 6, // max 1 prior-floor retention card every 6 turns in Sign Offices
    joinOfficeCooldownTurns: 4, // max 1 prior-floor retention card every 4 turns in Join Offices
  }),

  // Accuracy-to-Learning Engine Binding:
  // Continuous stroke/read % drives FSRS rating, stability growth, spacing intervals,
  // shaky-form resurfacing, and final ★ mastery sign-off quality.
  accuracyBands: Object.freeze({
    passMin: 65,               // < 65% = Miss (FSRS 1: Again, -1 rep, re-groove)
    cleanMin: 76,              // 65–75% = Borderline pass (FSRS 2: Hard, short interval, cannot lock final ★)
    crispMin: 88,              // 76–87% = Clean pass (FSRS 3: Good); 88%+ = Crisp (FSRS 4: Easy)
    spotOnMin: 94,             // 94%+ = Spot On (extra FSRS stability boost & wider spacing)
    shakyAvgThreshold: 78,     // rolling avgAcc < 78% flags shaky form -> resurfaces sooner in retention
    emaAlpha: 0.32,            // exponential moving average weight for per-outline avgAcc
    spotOnStabilityMult: 1.15, // extra stability multiplier for 94%+ spotless execution
  }),

  // Whole-Building Sub-Game & Modality Escalation Matrix (Floors 1–5 × Offices)
  subGames: Object.freeze({
    officeGroupOf(officeNum) {
      const n = Number(officeNum);
      if (n === 11 || n === 12 || n === 1) return 'signOffice';
      if (n === 21) return 'coreJoins';
      if (n === 2) return 'mixedJoins';
      if (n === 3) return 'coldRead';
      if (n === 4) return 'cornerOffice';
      return 'mixedJoins';
    },
    timedRunSubGame: Object.freeze({ write: 'blind_write', read: 'remington' }),
    bossSubGame: Object.freeze({
      signOffice: 'blind_write',
      coreJoins: 'blind_write',
      mixedJoins: 'blind_write',
      coldReadByFloor: Object.freeze({ 1: 'read_cards', 2: 'remington', 3: 'remington', 4: 'remington', 5: 'remington' }),
      cornerOffice: 'blind_write',
    }),
    guards: Object.freeze({
      bluePencilMaxReps: 1,
      bluePencilMaxTokens: 3,
      relayMinOutlineReps: 2,
      stopPressMinReps: 7,
      dictationMinStability: 6.0,
      trayRequireCanServeRead: true,
      clozeRequireCanServeRead: true,
      reiterateReadMode: 'read_cards',
    }),
    byFloor: Object.freeze({
      1: Object.freeze({
        signOffice:   Object.freeze(['guided_stroke', 'blind_write']),
        coreJoins:    Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil']),
        mixedJoins:   Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'notebook_relay']),
        relayKinds:   Object.freeze(['pair']),
        coldRead:     Object.freeze(['read_cards', 'typesetter_tray']),
        cornerOffice: Object.freeze(['blind_write']),
      }),
      2: Object.freeze({
        signOffice:   Object.freeze(['guided_stroke', 'blind_write']),
        coreJoins:    Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'double_take']),
        mixedJoins:   Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'double_take', 'notebook_relay', 'stop_press']),
        relayKinds:   Object.freeze(['pair', 'clause']),
        coldRead:     Object.freeze(['read_cards', 'typesetter_tray', 'headline_cloze', 'remington']),
        cornerOffice: Object.freeze(['blind_write']),
      }),
      3: Object.freeze({
        signOffice:   Object.freeze(['guided_stroke', 'blind_write']),
        coreJoins:    Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'double_take']),
        mixedJoins:   Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'double_take', 'notebook_relay', 'stop_press', 'dictation_wire']),
        relayKinds:   Object.freeze(['clause', 'sentence']),
        coldRead:     Object.freeze(['read_cards', 'cut_and_paste', 'headline_cloze', 'red_pen', 'remington']),
        cornerOffice: Object.freeze(['blind_write']),
      }),
      4: Object.freeze({
        signOffice:   Object.freeze(['guided_stroke', 'blind_write']),
        coreJoins:    Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'double_take']),
        mixedJoins:   Object.freeze(['guided_stroke', 'blind_write', 'blue_pencil', 'double_take', 'notebook_relay', 'stop_press', 'dictation_wire']),
        relayKinds:   Object.freeze(['clause', 'sentence']),
        coldRead:     Object.freeze(['read_cards', 'cut_and_paste', 'headline_cloze', 'red_pen', 'remington']),
        cornerOffice: Object.freeze(['blind_write']),
      }),
      5: Object.freeze({
        signOffice:   Object.freeze(['guided_stroke', 'blind_write']),
        coreJoins:    Object.freeze(['guided_stroke', 'blind_write', 'double_take']),
        mixedJoins:   Object.freeze(['guided_stroke', 'blind_write', 'double_take', 'notebook_relay', 'stop_press', 'dictation_wire']),
        relayKinds:   Object.freeze(['sentence']),
        coldRead:     Object.freeze(['read_cards', 'cut_and_paste', 'headline_cloze', 'red_pen', 'remington']),
        cornerOffice: Object.freeze(['blind_write']),
      }),
    }),
  }),
});

function getOfficePolicy(worldNum, roomNum) {
  const w = Math.max(1, Math.min(5, Number(worldNum) || 1));
  const group = PROGRESSION_MATRIX.subGames.officeGroupOf(roomNum);
  const floorSubs = PROGRESSION_MATRIX.subGames.byFloor[w] || PROGRESSION_MATRIX.subGames.byFloor[1];
  if (group === 'signOffice') {
    return {
      group, wordLengthCap: 0, allowWords: false, allowDisjoined: false, allowPhrases: false,
      retentionCooldown: PROGRESSION_MATRIX.retention.signOfficeCooldownTurns,
      allowedSubGames: floorSubs.signOffice, relayKinds: [],
    };
  }
  if (group === 'coreJoins') {
    const isF5 = w === 5;
    return {
      group, wordLengthCap: isF5 ? 6 : 2, allowWords: true, allowDisjoined: isF5, allowPhrases: false,
      retentionCooldown: PROGRESSION_MATRIX.retention.joinOfficeCooldownTurns,
      allowedSubGames: floorSubs.coreJoins, relayKinds: [],
    };
  }
  if (group === 'mixedJoins') {
    return {
      group, wordLengthCap: 6, allowWords: true, allowDisjoined: true, allowPhrases: true,
      retentionCooldown: PROGRESSION_MATRIX.retention.joinOfficeCooldownTurns,
      allowedSubGames: floorSubs.mixedJoins, relayKinds: floorSubs.relayKinds,
    };
  }
  if (group === 'coldRead') {
    return {
      group, wordLengthCap: 6, allowWords: true, allowDisjoined: true, allowPhrases: true,
      retentionCooldown: PROGRESSION_MATRIX.retention.joinOfficeCooldownTurns,
      allowedSubGames: floorSubs.coldRead, relayKinds: [],
    };
  }
  return {
    group: 'cornerOffice', wordLengthCap: 6, allowWords: true, allowDisjoined: true, allowPhrases: false,
    retentionCooldown: 99, allowedSubGames: floorSubs.cornerOffice, relayKinds: [],
  };
}

function getRequiredFamiliesForUnlock(unlockedCount) {
  const band = PROGRESSION_MATRIX.unlockGate.familiesByUnlockedCount
    .find(b => unlockedCount >= b.minSigns);
  return band ? band.families : 0;
}

function getWordOutlineKey(id) {
  const toks = (CURRICULUM.get(id)?.tokens || [id]).filter(t => t !== '/');
  return toks.join('+');
}

function getSignPositionInWord(wordId, signId) {
  const toks = (CURRICULUM.get(wordId)?.tokens || []).filter(t => t !== '/');
  if (!toks.length) return 'med';
  if (toks[0] === signId) return 'init';
  if (toks[toks.length - 1] === signId) return 'final';
  return 'med';
}

function getOutlineCategory(id, getSkill = null) {
  if (!CURRICULUM.isWord(id)) return 'sign';
  const entry = CURRICULUM.get(id);
  if (!entry) return 'simpleWord';
  if (entry.disjoined || entry.specialHint || entry.featureTag) return 'complexWord';
  if (typeof getSkill === 'function') {
    const fam = CURRICULUM.getFamily(id);
    if (fam.some(w => w.id !== id && getSkill(w.id).reps >= PROGRESSION_MATRIX.categories.simpleWord.blindAtRep)) {
      return 'familyTwin';
    }
  }
  return 'simpleWord';
}

function getGuideState(id, reps, { getSkill = null, isLight = false, forceBlind = false, isMissScaffold = false } = {}) {
  if (forceBlind) {
    return { phase: 'blind', showGhost: false, showDemoOrb: false, ghostOpacity: 0, startOpacity: 0, guidePct: 0, isBlind: true };
  }
  if (isMissScaffold) {
    return { phase: 'faded', showGhost: true, showDemoOrb: false, ghostOpacity: isLight ? 0.30 : 0.36, startOpacity: 0.90, guidePct: 35, isBlind: false };
  }
  const catKey = getOutlineCategory(id, getSkill);
  const cfg = PROGRESSION_MATRIX.categories[catKey] || PROGRESSION_MATRIX.categories.sign;
  const fullEnd = cfg.fullTraceReps;
  const fadedEnd = fullEnd + cfg.fadedGuideReps;
  const blindAt = cfg.blindAtRep;

  if (reps < fullEnd) {
    const t = fullEnd > 1 ? 1 - (reps / fullEnd) * 0.22 : 1;
    return {
      phase: 'full',
      showGhost: true,
      showDemoOrb: true,
      ghostOpacity: (isLight ? 0.54 : 0.64) * t,
      startOpacity: 0.95,
      guidePct: Math.round(100 - (reps / Math.max(1, blindAt)) * 100),
      isBlind: false,
    };
  }
  if (reps < fadedEnd) {
    const step = reps - fullEnd;
    const span = Math.max(1, cfg.fadedGuideReps);
    const fadeFrac = 1 - step / span; // 1.0 -> 0.5 across faded reps
    return {
      phase: 'faded',
      showGhost: true,
      showDemoOrb: false,
      ghostOpacity: (isLight ? 0.16 : 0.20) + fadeFrac * (isLight ? 0.16 : 0.18),
      startOpacity: 0.88,
      guidePct: Math.round(100 - (reps / Math.max(1, blindAt)) * 100),
      isBlind: false,
    };
  }
  if (reps < blindAt) {
    // Associative II: Start-dot only — 0% blue line, height cue only (above / on / through)!
    return {
      phase: 'start_dot',
      showGhost: false,
      showDemoOrb: false,
      ghostOpacity: 0,
      startOpacity: 0.92,
      guidePct: 10,
      isBlind: false,
    };
  }
  return { phase: 'blind', showGhost: false, showDemoOrb: false, ghostOpacity: 0, startOpacity: 0, guidePct: 0, isBlind: true };
}

const MASTER_REPS = PROGRESSION_MATRIX.categories.sign.masteryReps;
const BLIND_REPS = PROGRESSION_MATRIX.categories.sign.blindAtRep;
const WORD_READY_REPS = PROGRESSION_MATRIX.categories.sign.wordsReadyAtRep;
const SAFE_ACQUISITION_REPS = PROGRESSION_MATRIX.categories.sign.safeHoldUntilRep;
const SKELETON_FADE_REPS = PROGRESSION_MATRIX.word.skeletonFadeReps;
const BRIEF_MIN_REPS = PROGRESSION_MATRIX.categories.sign.briefAtRep;
const URGENT_MIN_REPS = PROGRESSION_MATRIX.categories.sign.urgentAtRep;
const UNLOCK_REPS = PROGRESSION_MATRIX.categories.sign.unlockNextAtRep;
const MAX_WORKING = PROGRESSION_MATRIX.categories.sign.maxWorkingSigns;

const STAGES = [
  { id: 0, code: 'GRADIENT', name: 'Cumulative Course', sub: 'Write + Read-Back · 4-stage scaffold → blind mastery', poolCap: null, shiftGoal: 24, readOnly: false, endless: false },
  { id: 1, code: 'BEAT 1', name: 'Core 6 + 30 Words', sub: 'T·D·H·P·R·TH · 1-stroke joins → disjoined', poolCap: 6, shiftGoal: 24, readOnly: false, endless: false },
  { id: 2, code: 'BEAT 2', name: 'Core + Curves (13)', sub: '+ C·S·M·N·W·SH·L (115+ words)', poolCap: 13, shiftGoal: 26, readOnly: false, endless: false },
  { id: 3, code: 'BEAT 3', name: 'Rare & Blends (21)', sub: '+ B·F·G·J·Q·Z·CH·WH (185+ words)', poolCap: 21, shiftGoal: 28, readOnly: false, endless: false },
  { id: 4, code: 'READ-BACK', name: 'Sub-Editor Reading', sub: 'Words → Statements → Sentences', poolCap: null, shiftGoal: 20, readOnly: true, endless: false },
  { id: 5, code: 'ENDLESS', name: '100 WPM Wire', sub: 'Full 30 signs + 12,000+ outlines', poolCap: 30, shiftGoal: 999, readOnly: false, endless: true },
];

const SIGN_CONCEPTS = {
  T:  { concept: 'NEW LETTER', why: 'Draw a short dash left-to-right along the top <strong>T-line</strong>. On its own, T also stands for <strong>"to"</strong>.' },
  D:  { concept: 'NEW LETTER', why: 'Same dash as T, but right <strong>on the baseline</strong>. Line height is how you tell T and D apart — D stands for <strong>"do / day"</strong>.' },
  H:  { concept: 'NEW LETTER', why: 'A straight stroke down to the baseline. On its own, H stands for <strong>"he"</strong>.' },
  P:  { concept: 'NEW LETTER', why: 'A tall stroke straight <strong>through</strong> the baseline — going below the line keeps it separate from H. Stands for <strong>"police / page"</strong> (people is L through).' },
  R:  { concept: 'NEW LETTER', why: 'Always drawn <strong>upwards</strong> from bottom-left to top-right. Stands for <strong>"are / authority"</strong>.' },
  TH: { concept: 'NEW BLEND', why: 'One sharp <strong>┐</strong> corner (T into H) writes the whole <strong>TH</strong> sound — and stands alone for <strong>"the"</strong>.' },
  C:  { concept: 'NEW LETTER', why: 'An open crescent curve on the baseline (also used for <strong>CK</strong>). Stands for <strong>"can / could"</strong>.' },
  S:  { concept: 'NEW LETTER', why: 'A small closed circle drawn <strong>anti-clockwise</strong> on straight strokes and <strong>inside curves</strong> (C, M, W, L, G). Stands for <strong>"is / his / so"</strong>.' },
  M:  { concept: 'NEW LETTER', why: 'A wide single arch like a hill sitting on the baseline. Stands for <strong>"me / may"</strong>.' },
  N:  { concept: 'NEW LETTER', why: 'A narrow rounded hook that curves up-right and drops straight to the baseline. Stands for <strong>"in / and"</strong>.' },
  W:  { concept: 'NEW LETTER', why: 'A wide, shallow bowl resting on the baseline — the reverse of M. Stands for <strong>"we"</strong>.' },
  SH: { concept: 'NEW BLEND', why: 'A classic curved longhand <strong>S-wave</strong> resting on the baseline (since the small circle is S).' },
  L:  { concept: 'NEW LETTER', why: 'A tall downward curve sweeping down-left and curling right on the baseline. Stands for <strong>"letter"</strong> (local is C below the line).' },
  B:  { concept: 'NEW LETTER', why: 'A tall cursive <strong>b-loop</strong> resting on the baseline. Stands for <strong>"be / been"</strong>.' },
  F:  { concept: 'NEW LETTER', why: 'A tall upward-and-back loop resting on the baseline (also used for <strong>PH / GH</strong>). Stands for <strong>"from"</strong> (distinct from "for" = F+R).' },
  G:  { concept: 'NEW LETTER', why: 'A curved arch sweeping down-left <strong>through</strong> the baseline. Stands for <strong>"go"</strong>.' },
  J:  { concept: 'NEW LETTER', why: 'Drops straight <strong>through</strong> the baseline and curves left at the bottom — no dot. Stands for <strong>"just / judge"</strong>.' },
  Q:  { concept: 'NEW LETTER', why: 'A deep U-loop cutting <strong>through</strong> the baseline — Q already implies the U after it. Stands for <strong>"question"</strong> (quite = Q+T).' },
  Z:  { concept: 'NEW LETTER', why: 'A small top loop slashing down-left <strong>through</strong> the baseline.' },
  CH: { concept: 'NEW BLEND', why: 'A small <strong>C-curve</strong> at the top joined straight down into <strong>H</strong> on the baseline.' },
  WH: { concept: 'NEW BLEND', why: 'A shallow <strong>W-bowl</strong> at the top joined straight down into <strong>H</strong> on the baseline.' },
  A:  { concept: 'VOWEL', why: 'The small pointed peak of capital <strong>A</strong> sitting on the baseline — written when an initial or final vowel is needed.' },
  E:  { concept: 'VOWEL', why: 'The small bottom-left <strong>L-corner</strong> of Roman E sitting on the baseline.' },
  I:  { concept: 'VOWEL', why: 'A short sloped acute tick on the baseline (smaller than V). Stands for <strong>"I / eye"</strong>.' },
  O:  { concept: 'VOWEL', why: 'A short shallow bottom curve on the baseline — smaller than W and wider than U.' },
  U:  { concept: 'VOWEL', why: 'A small, very narrow U-cup on the baseline (tighter than O). Stands for <strong>"you"</strong>.' },
  K:  { concept: 'NEW LETTER', why: 'The sharp right-hand <strong>&lt;</strong> angle of capital K on the baseline. Stands for <strong>"kind"</strong> (like is K below the line).' },
  V:  { concept: 'NEW LETTER', why: 'A sharp upright <strong>V</strong> sitting on the baseline — larger and steeper than I. Stands for <strong>"have"</strong> (very = V+R).' },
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
  NCTJ_ADVANCED_SPECS,
  TEELINE_BLENDS,
  TEELINE_AFFIXES,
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
  previewRuleOutline,
  isSameTeelineOutline,
  READ_PASSAGES,
  getUnlockedPassages,
  FULL_STOP_OUTLINE,
  WRITE_PHRASES,
  getUnlockedWritePhrases,
  PROGRESSION_MATRIX,
  getOfficePolicy,
  getOutlineCategory,
  getGuideState,
  getRequiredFamiliesForUnlock,
  getWordOutlineKey,
  getSignPositionInWord,
  MASTER_REPS,
  BLIND_REPS,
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
