// =============================================================================
// TEELINE PRESS — STANDALONE LEARNING ENGINE (FSRS + SKILL-GRAPH DAG) (#41)
// Pure zero-DOM, zero-Three.js ES module for dual-channel motor/read memory,
// prerequisite error attribution, blind-card gating, and adaptive WPM.
// =============================================================================

import { CURRICULUM, OUTLINES, SIGN_ORDER, READ_PASSAGES, PROGRESSION_MATRIX, getOutlineCategory, BRIEF_MIN_REPS, UNLOCK_REPS } from './curriculum.js';
import { generateDynamicPassages } from './sentence-generator.js';

// FSRS-4.5 power-law forgetting curve: R(t, S) = (1 + t / (9 * S))^-1
export const FSRS_DECAY_FACTOR = 9;
export const DEFAULT_DIFFICULTY = 5.0; // 1.0 (easiest) .. 10.0 (hardest)
export const MIN_BLIND_STABILITY = PROGRESSION_MATRIX.signOff.minFsrsStability;

export function createChannelState() {
  return {
    stability: 1.0,
    difficulty: DEFAULT_DIFFICULTY,
    reps: 0,
    lapses: 0,
    lastTurn: -99,
    dueTurn: 0,
    seenGuided: 0,
  };
}

export function createMemoryNode() {
  return {
    write: createChannelState(),
    read: createChannelState(),
  };
}

export function ensureMemoryNode(memoryMap, id) {
  if (!memoryMap[id]) memoryMap[id] = createMemoryNode();
  if (!memoryMap[id].write) memoryMap[id].write = createChannelState();
  if (!memoryMap[id].read) memoryMap[id].read = createChannelState();
  return memoryMap[id];
}

// Compute current retrievability R in (0, 1] at nowTurn
export function computeRetrievability(channel, nowTurn) {
  if (!channel || channel.reps <= 0) return 0;
  const elapsed = Math.max(0, nowTurn - (channel.lastTurn ?? 0));
  const stability = Math.max(0.5, channel.stability || 1.0);
  return Math.pow(1 + elapsed / (FSRS_DECAY_FACTOR * stability), -1);
}

// Map gameplay outcome to FSRS rating: 1 (Again), 2 (Hard), 3 (Good), 4 (Easy)
export function accuracyToRating({ passed, accuracy = 80, usedHint = false }) {
  if (!passed) return 1;
  if (usedHint || accuracy < 75) return 2;
  if (accuracy >= 88) return 4;
  return 3;
}

// Update a single FSRS channel (write or read) after a review at nowTurn
export function recordChannelReview(channel, { rating, nowTurn, wasGuided = false }) {
  const r = Math.max(1, Math.min(4, Math.round(rating)));
  if (wasGuided) channel.seenGuided = (channel.seenGuided || 0) + 1;

  const prevS = Math.max(0.8, channel.stability || 1.0);
  const prevD = Math.max(1.0, Math.min(10.0, channel.difficulty || DEFAULT_DIFFICULTY));
  const ret = channel.reps > 0 ? computeRetrievability(channel, nowTurn) : 0.85;

  if (r === 1) {
    // Lapse: increase difficulty, pull stability back for rapid re-grooving
    channel.lapses = (channel.lapses || 0) + 1;
    channel.difficulty = Math.min(10.0, +(prevD + 1.15).toFixed(2));
    channel.stability = Math.max(1.0, +(prevS * 0.38).toFixed(2));
    channel.lastTurn = nowTurn;
    channel.dueTurn = nowTurn + 2;
  } else {
    channel.reps = (channel.reps || 0) + 1;
    const dDelta = r === 2 ? 0.35 : r === 3 ? -0.15 : -0.45;
    channel.difficulty = Math.max(1.0, Math.min(10.0, +(prevD + dDelta).toFixed(2)));
    const easeFactor = (11 - channel.difficulty) / 6.0; // ~0.17 .. 1.67
    const ratingMult = r === 2 ? 1.18 : r === 3 ? 1.55 : 1.95;
    // Spacing bonus: recalling when retrievability is lower yields higher stability gain
    const spacingBonus = 1 + (1 - ret) * 0.6;
    const nextS = channel.reps === 1
      ? (r === 4 ? 3.2 : r === 3 ? 2.2 : 1.4)
      : Math.min(120, prevS * (1 + (ratingMult - 1) * easeFactor * spacingBonus));
    channel.stability = +Math.max(1.0, nextS).toFixed(2);
    channel.lastTurn = nowTurn;
    const interval = Math.max(2, Math.min(36, Math.round(channel.stability * 1.15)));
    channel.dueTurn = nowTurn + interval;
  }

  return channel;
}

// =============================================================================
// SKILL-GRAPH PREREQUISITE DAG & ROOT-CAUSE ERROR ATTRIBUTION
// =============================================================================
export function buildSkillGraph() {
  const nodes = new Map();
  for (const id of CURRICULUM.signOrder) {
    nodes.set(id, {
      id,
      kind: 'sign',
      tier: CURRICULUM.get(id)?.tier || 1,
      prerequisites: [],
      siblings: [],
      mechanics: [],
    });
  }
  for (const w of CURRICULUM.words) {
    const mechanics = [];
    if (w.disjoined) mechanics.push('disjoined');
    if (w.featureTag) mechanics.push(w.featureTag);
    if (w.specialHint) mechanics.push('special');
    const fam = CURRICULUM.getFamily(w.id).map(f => f.id).filter(fid => fid !== w.id);
    nodes.set(w.id, {
      id: w.id,
      kind: 'word',
      tier: w.tier || 1,
      prerequisites: [...(w.reqs || [])],
      siblings: fam,
      mechanics,
    });
  }
  return nodes;
}

let _cachedGraph = null;
export function getSkillGraph() {
  if (!_cachedGraph) _cachedGraph = buildSkillGraph();
  return _cachedGraph;
}

// Identify the weakest prerequisite sign when a learner fails an outline
export function diagnoseFailure(id, { getMemory, getSkill }) {
  const graph = getSkillGraph();
  const node = graph.get(id);
  if (!node || node.prerequisites.length === 0) {
    return { failedId: id, weakestPrereq: null, reason: `Practise ${id} cleanly before advancing` };
  }
  const scored = node.prerequisites.map(pid => {
    const mem = getMemory ? getMemory(pid) : null;
    const sk = getSkill ? getSkill(pid) : { reps: 0 };
    const stability = mem?.write?.stability ?? Math.max(1, sk.reps * 0.8);
    return { id: pid, stability, reps: sk.reps };
  }).sort((a, b) => a.stability - b.stability || a.reps - b.reps);

  const weakest = scored[0];
  if (weakest && (weakest.reps < UNLOCK_REPS || weakest.stability < 4.5)) {
    const hint = OUTLINES[weakest.id]?.dirHint || weakest.id;
    return {
      failedId: id,
      weakestPrereq: weakest.id,
      reason: `Reinforce ${weakest.id} (${hint}) before retrying ${id}`,
    };
  }
  return { failedId: id, weakestPrereq: null, reason: `Practise ${id} cleanly before advancing` };
}

// =============================================================================
// DUAL-CHANNEL BLIND-CARD GATING (Zero Blind-Card Ambushes)
// =============================================================================
export const READ_MIN_WRITE_REPS = PROGRESSION_MATRIX.reading.minWriteReps;

export function canServeBlind(id, { mem, reps = 0, seenBriefs = [], reiterateIds = new Set() }) {
  if (!id || reiterateIds.has(id)) return false;
  const seenBefore = (mem?.write?.seenGuided || 0) > 0 || seenBriefs.includes(id);
  if (!seenBefore) return false;
  const writeStable = (mem?.write?.stability || 0) >= MIN_BLIND_STABILITY;
  const repReady = reps >= BRIEF_MIN_REPS;
  return repReady || (writeStable && reps >= Math.floor(BRIEF_MIN_REPS * 0.7));
}

// Reading / Transcription gate: an outline may be served for reading only once writing motor memory is built
export function canServeRead(id, { mem, writeReps = 0 } = {}) {
  if (!id) return false;
  const effectiveWriteReps = Math.max(mem?.write?.reps || 0, writeReps || 0);
  return effectiveWriteReps >= READ_MIN_WRITE_REPS;
}

// Single source of truth for per-office modality: Offices 1, 2, 4 = pure Writing; Office 3 = pure Reading
export function getOfficeModality(stageNum) {
  return Number(stageNum) === 3 ? 'read' : 'write';
}

export function computeReadTranscriptionSpeed({ decodedWords = 0, elapsedReadSec = 0, firstTryHits = 0, totalCards = 0 } = {}) {
  const safeMin = Math.max(0.08, (Number(elapsedReadSec) || 0) / 60);
  const dwpm = Math.round((Number(decodedWords) || 0) / safeMin);
  const cleanAcc = totalCards > 0 ? Math.round((firstTryHits / totalCards) * 100) : 100;
  return { dwpm, cleanAcc };
}

// =============================================================================
// FSRS SUB-GAME SELECTOR & 3-ACT SHIFT PACING (#55)
// Maps FSRS stability, reps, floor number, and speed tier onto the 6-tier ladder
// =============================================================================
export function selectSubGameForItem(id, {
  officeNum = 1,
  worldNum = 1,
  speedTierId = 0,
  mem = null,
  reps = 0,
  isPassage = false,
  hasHomographFamily = false,
  reiterate = false,
  shiftIndex = 0,
  shiftTotal = 18,
} = {}) {
  const modality = getOfficeModality(officeNum);
  const act = shiftIndex < Math.ceil(shiftTotal / 3) ? 1 : shiftIndex < Math.ceil((shiftTotal * 2) / 3) ? 2 : 3;

  // Timed Star Runs (★–★★★★★) stay clock-honest!
  if (speedTierId >= 2) {
    return { modality, act, subGame: modality === 'read' ? 'remington' : 'blind_write' };
  }

  if (modality === 'read') {
    const readStab = mem?.read?.stability || 0;
    const readReps = mem?.read?.reps || 0;
    if (reiterate || readReps < 1) {
      return { modality, act, subGame: (!isPassage && act === 1 && worldNum <= 2) ? 'typesetter_tray' : 'read_cards' };
    }
    if (worldNum >= 3 && hasHomographFamily && !isPassage && act === 2) {
      return { modality, act, subGame: 'headline_cloze' };
    }
    if (worldNum >= 3 && isPassage && act === 2) {
      return { modality, act, subGame: 'red_pen' };
    }
    if (worldNum >= 2 && isPassage && (readStab < 5.0 || act === 1)) {
      return { modality, act, subGame: 'cut_and_paste' };
    }
    if (worldNum >= 2 && (readStab >= 5.0 || act === 3)) {
      return { modality, act, subGame: 'remington' };
    }
    return { modality, act, subGame: (!isPassage && act === 2) ? 'typesetter_tray' : 'read_cards' };
  }

  // Write modality (Offices 1, 2, 4)
  const writeStab = mem?.write?.stability || 0;
  if (reiterate || reps < 1) {
    return { modality, act, subGame: (officeNum === 2 && worldNum >= 2) ? 'blue_pencil' : 'guided_stroke' };
  }
  if (officeNum === 4 || (act === 3 && writeStab >= MIN_BLIND_STABILITY)) {
    if (worldNum >= 4 && act === 3) return { modality, act, subGame: 'notebook_relay' };
    if (worldNum >= 3 && act === 3) return { modality, act, subGame: 'dictation_wire' };
    return { modality, act, subGame: 'blind_write' };
  }
  if (act === 2 && writeStab >= 4.0) {
    return { modality, act, subGame: worldNum >= 5 ? 'stop_press' : 'double_take' };
  }
  return { modality, act, subGame: 'guided_stroke' };
}

// =============================================================================
// ADAPTIVE WPM ENVELOPE (Form First -> Smooth 60 / 80 / 100 WPM Ramp)
// =============================================================================
export function computeAdaptiveWpm({ rollingAccuracy = 0.85, avgStrokeMs = 1400, currentWpm = 50 }) {
  const acc = Math.max(0, Math.min(1, rollingAccuracy));
  let target = currentWpm;
  if (acc >= 0.90 && avgStrokeMs <= 1600) {
    target = currentWpm + 4;
  } else if (acc >= 0.84) {
    target = currentWpm + 1.5;
  } else if (acc < 0.72) {
    target = currentWpm - 6;
  } else if (acc < 0.80) {
    target = currentWpm - 2.5;
  }
  return Math.round(Math.max(40, Math.min(110, target)));
}

// =============================================================================
// FSRS RETRIEVABILITY RANKER (Preserves Lower-Tier Priority)
// =============================================================================
export function rankCandidatesByRetrievability(ids, { nowTurn, channel = 'write', getMemory }) {
  return [...ids].sort((a, b) => {
    const ta = CURRICULUM.get(a)?.tier ?? 9;
    const tb = CURRICULUM.get(b)?.tier ?? 9;
    const ma = getMemory(a)?.[channel];
    const mb = getMemory(b)?.[channel];
    const ra = computeRetrievability(ma, nowTurn);
    const rb = computeRetrievability(mb, nowTurn);
    // Due items (retrievability < 0.88) bubble up, with earlier tiers winning ties
    const aDue = ra > 0 && ra < 0.88 ? 0 : 1;
    const bDue = rb > 0 && rb < 0.88 ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    if (ta !== tb) return ta - tb;
    return ra - rb;
  });
}

// =============================================================================
// CONSTRUCT GROUP MASTERY & ALL-BLIND WORLD MASTERY EXAM (#45)
// Prove 2-3 representative words per structural construct -> whole group proven!
// =============================================================================
export const BLIND_EXAM_LENGTH = 24;
export const BLIND_EXAM_MIN_ACC = 85;

// =============================================================================
// FLEET STREET OFFICE FLOORS: STAGE MINI-BOSSES & FLOOR BOSSES (#46)
// Climb from Floor 1 (Basement Copy Desk) up to Floor 5 (The Editor-in-Chief)!
// =============================================================================
export const FLOOR_BOSSES = {
  1: {
    floor: 'Floor 1 · Basement Copy Desk',
    name: 'Arthur "Red-Pen" Pendelton',
    role: 'Copy Desk Chief',
    hp: 24,
    lives: 3,
    icon: '✒',
    introQuip: 'Let’s see if your strokes survive without training wheels.',
    lowHpQuip: 'Blimey — clean heights! Hold the front page!',
    defeatQuip: 'Right then. Take the lift to Floor 2, cub reporter.',
  },
  2: {
    floor: 'Floor 2 · Newsroom Bullpen',
    name: 'Evelyn Vance',
    role: 'Night News Editor',
    hp: 28,
    lives: 3,
    icon: '⏱',
    introQuip: 'Curves, arches, and zero hesitation. Show me your notebook.',
    lowHpQuip: 'Not a single smudge on the S-circles… impressive.',
    defeatQuip: 'Clean copy! You’ve earned your desk on Floor 3.',
  },
  3: {
    floor: 'Floor 3 · Features & News Desk',
    name: 'H. Grimshaw',
    role: 'Senior News Desk Sub',
    hp: 30,
    lives: 3,
    icon: '✒',
    introQuip: 'Loops, descenders, and H-digraphs — take this down blind.',
    lowHpQuip: 'Steady hand through every descender… almost got me!',
    defeatQuip: 'Sharp copy! Take the lift up to Floor 4.',
  },
  4: {
    floor: 'Floor 4 · Chief Sub’s Floor',
    name: 'Sir Nigel Sterling',
    role: 'Managing Editor',
    hp: 32,
    lives: 3,
    icon: '🔔',
    introQuip: 'Full alphabet, vowels, and rare signs — no mercy.',
    lowHpQuip: 'Good heavens, even the X-crossings are spotless!',
    defeatQuip: 'The Editor-in-Chief will see you now. Top floor.',
  },
  5: {
    floor: 'Floor 5 · Editor-in-Chief’s Suite',
    name: 'The Editor-in-Chief',
    role: 'Editor of The Daily Press',
    hp: 40,
    lives: 4,
    icon: '📰',
    introQuip: 'Forty blind outlines. Pass this and the front page is yours.',
    lowHpQuip: 'Stop the presses — we’ve got a genuine Fleet Street star!',
    defeatQuip: 'PRINT IT! Welcome to the front page, Chief Reporter.',
  },
};

export const STAGE_MINIBOSSES = {
  11: {
    name: 'The Typesetter',
    role: 'Sign Batch 1 · Blind Sign-Off',
    hpByWorld: { 1: 8, 2: 8, 3: 9, 4: 9, 5: 12 },
    lives: 3,
    icon: '✒',
    introQuip: 'Just these first signs — clean height and direction, blind!',
    lowHpQuip: 'Sharp strokes — these signs are locking in!',
    defeatQuip: 'First sign batch signed off! Step into the next office.',
  },
  12: {
    name: 'The Typesetter',
    role: 'Sign Batch 2 · Blind Sign-Off',
    hpByWorld: { 1: 8, 2: 9, 3: 9, 4: 9, 5: 12 },
    lives: 3,
    icon: '✒',
    introQuip: 'Next batch of signs — show me every curve blind!',
    lowHpQuip: 'Crisp lead type — nearly through this batch!',
    defeatQuip: 'Second sign batch signed off! Onto the next room.',
  },
  1: {
    name: 'The Typesetter',
    role: 'Final Sign Batch · Blind Sign-Off',
    hpByWorld: { 1: 9, 2: 9, 3: 9, 4: 9, 5: 16 },
    lives: 3,
    icon: '✒',
    introQuip: 'Final signs for this floor — every height and direction, blind!',
    lowHpQuip: 'Crisp lead type… you’ve grooved these signs!',
    defeatQuip: 'All floor signs locked in! Ready for Core Joins.',
  },
  21: {
    name: 'The Copy Sub',
    role: 'Core Word Joins · Blind Sign-Off',
    hpByWorld: { 1: 12, 2: 14, 3: 16, 4: 16, 5: 18 },
    lives: 3,
    icon: '✎',
    introQuip: 'Let’s test your core joins before we mix the full floor!',
    lowHpQuip: 'Clean strokes — these core joins are sticking!',
    defeatQuip: 'Core joins signed off! Step through to Mixed Joins.',
  },
  2: {
    name: 'The Sub-Editor',
    role: 'Constructs Sign-Off · Blind Words',
    hpByWorld: { 1: 16, 2: 18, 3: 20, 4: 20, 5: 22 },
    lives: 3,
    icon: '✂',
    introQuip: 'Show me you know the rules — not just memorised words.',
    lowHpQuip: 'My red pen has nothing left to slash!',
    defeatQuip: 'Clean joins across every construct. Pass to Proofreading.',
  },
  3: {
    name: 'The Proofreader',
    role: 'Cold-Read Sign-Off · Transcription',
    hpByWorld: { 1: 12, 2: 14, 3: 14, 4: 16, 5: 16 },
    lives: 3,
    icon: '🔍',
    introQuip: 'Writing’s only half the job — read this back cold!',
    lowHpQuip: 'Sharp eyes — barely a pause between outlines!',
    defeatQuip: 'Cold-reading cleared! The Corner Office awaits.',
  },
};

export function getBossSpec(worldNum, stageNum = 4) {
  if (stageNum === 4) {
    const fb = FLOOR_BOSSES[worldNum] || FLOOR_BOSSES[1];
    return { ...fb, worldNum, stageNum: 4, isWorldBoss: true };
  }
  const mb = STAGE_MINIBOSSES[stageNum] || STAGE_MINIBOSSES[1];
  const hp = mb.hpByWorld[worldNum] || 12;
  return {
    floor: (FLOOR_BOSSES[worldNum] || FLOOR_BOSSES[1]).floor,
    name: mb.name,
    role: mb.role,
    hp,
    lives: mb.lives,
    icon: mb.icon,
    introQuip: mb.introQuip,
    lowHpQuip: mb.lowHpQuip,
    defeatQuip: mb.defeatQuip,
    worldNum,
    stageNum,
    isWorldBoss: false,
  };
}

const DISTINGUISHING_IDS = new Set([
  'ACCEPT', 'EXCEPT', 'ADAPT', 'ADOPT', 'AFFECT', 'EFFECT',
  'FORM', 'FROM', 'COUNCIL', 'COUNSEL', 'QUIET', 'QUITE', 'PERSONAL', 'PERSONNEL',
]);

export const WORLD_CONSTRUCT_SPECS = {
  1: [
    { id: 'w1_td_joins',   name: 'T/D Height Joins',     target: 2, match: w => w.tier === 1 && !w.disjoined && !w.reqs.includes('H') && !w.reqs.includes('R') && !w.reqs.includes('TH') },
    { id: 'w1_hp_joins',   name: 'H/P Downstroke Joins', target: 2, match: w => w.tier === 1 && !w.disjoined && (w.reqs.includes('H') || w.reqs.includes('P')) && (w.reqs.includes('T') || w.reqs.includes('D')) },
    { id: 'w1_r_joins',    name: 'Upward R Joins',       target: 2, match: w => w.tier === 1 && !w.disjoined && w.reqs.includes('R') },
    { id: 'w1_rt_disjoin', name: 'R/T & R/D Disjoins',   target: 3, match: w => w.tier === 1 && !!w.disjoined },
    { id: 'w1_th_joins',   name: 'TH Blend Joins',       target: 2, match: w => w.tier === 1 && w.reqs.includes('TH') },
  ],
  2: [
    { id: 'w2_s_circle',   name: 'S-Circle Joins',       target: 3, match: w => w.tier === 2 && w.reqs.includes('S') },
    { id: 'w2_l_sweep',    name: 'Sweeping L Joins',     target: 3, match: w => w.tier === 2 && w.reqs.includes('L') },
    { id: 'w2_c_crescent', name: 'C / CK Crescent Joins',target: 3, match: w => w.tier === 2 && w.reqs.includes('C') },
    { id: 'w2_mw_curves',  name: 'M & W Arch-Bowls',     target: 3, match: w => w.tier === 2 && (w.reqs.includes('M') || w.reqs.includes('W')) },
    { id: 'w2_n_hook',     name: 'N Hook Joins',         target: 3, match: w => w.tier === 2 && w.reqs.includes('N') },
    { id: 'w2_sh_wave',    name: 'SH Wave Joins',        target: 2, match: w => w.tier === 2 && w.reqs.includes('SH') },
  ],
  3: [
    { id: 'w3_bf_loops',   name: 'B & F Tall Loops',     target: 3, match: w => w.tier === 3 && (w.reqs.includes('B') || w.reqs.includes('F')) },
    { id: 'w3_gj_desc',    name: 'G & J Descenders',     target: 3, match: w => w.tier === 3 && (w.reqs.includes('G') || w.reqs.includes('J')) },
    { id: 'w3_qz_rare',    name: 'Q & Z Through-Lines',  target: 2, match: w => w.tier === 3 && (w.reqs.includes('Q') || w.reqs.includes('Z')) },
    { id: 'w3_ch_wh',      name: 'CH & WH Digraphs',     target: 3, match: w => w.tier === 3 && (w.reqs.includes('CH') || w.reqs.includes('WH')) },
    { id: 'w3_disj',       name: 'Tier-3 Disjoins',      target: 3, match: w => w.tier === 3 && !!w.disjoined },
  ],
  4: [
    { id: 'w4_vowels',     name: 'Initial/Final Vowels', target: 3, match: w => w.tier === 4 && ['A', 'E', 'I', 'O', 'U'].some(v => w.reqs.includes(v)) },
    { id: 'w4_k_angle',    name: 'K Sharp Angle Joins',  target: 3, match: w => w.tier === 4 && w.reqs.includes('K') },
    { id: 'w4_v_tick',     name: 'V Upright Joins',      target: 3, match: w => w.tier === 4 && w.reqs.includes('V') },
    { id: 'w4_x_cross',    name: 'X Crossing Strokes',   target: 2, match: w => w.tier === 4 && w.reqs.includes('X') },
    { id: 'w4_y_tail',     name: 'Y Dip Joins',          target: 2, match: w => w.tier === 4 && w.reqs.includes('Y') },
  ],
  5: [
    { id: 'w5_blends',     name: 'Core NCTJ Blends',     target: 5, match: w => w.featureTag === 'blend' },
    { id: 'w5_affixes',    name: 'Prefixes & Suffixes',  target: 5, match: w => w.featureTag === 'affix' },
    { id: 'w5_specials',   name: 'NCTJ Special Outlines',target: 10, match: w => !!w.specialHint },
    { id: 'w5_dist',       name: 'Distinguishing Pairs', target: 6, match: w => DISTINGUISHING_IDS.has(w.id) },
  ],
};

export function getConstructGroupsForWorld(worldNum, getSkill, minReps = null) {
  const specs = WORLD_CONSTRUCT_SPECS[worldNum] || WORLD_CONSTRUCT_SPECS[1];
  return specs.map(spec => {
    const matched = CURRICULUM.words.filter(spec.match);
    const target = Math.min(spec.target, matched.length);
    const proven = matched.filter(w => {
      const req = minReps != null ? minReps : (PROGRESSION_MATRIX.categories[getOutlineCategory(w.id, getSkill)]?.constructProveReps || 5);
      return getSkill(w.id).reps >= req;
    }).length;
    const examples = CURRICULUM.sortWords(matched.map(w => w.id)).slice(0, 4);
    return {
      id: spec.id,
      name: spec.name,
      proven: Math.min(proven, target),
      target,
      totalInGroup: matched.length,
      done: target > 0 && proven >= target,
      examples,
    };
  });
}

// Build a 12-card All-Blind World Mastery Exam prioritising novel/unseen words from the World's constructs!
export function buildBlindMasteryQueue(worldNum, getSkill, count = BLIND_EXAM_LENGTH) {
  const specs = WORLD_CONSTRUCT_SPECS[worldNum] || WORLD_CONSTRUCT_SPECS[1];
  const chosen = [];
  const seen = new Set();

  // Pull 2-3 words from each construct group, preferring NOVEL/low-rep verified words for genuine transfer testing!
  for (const spec of specs) {
    const pool = CURRICULUM.words
      .filter(w => spec.match(w) && w.verified && !seen.has(w.id))
      .sort((a, b) => {
        const ra = getSkill(a.id).reps;
        const rb = getSkill(b.id).reps;
        // Prefer novel words (reps === 0) first, then low-rep words, then frequency rank
        const na = ra === 0 ? 0 : ra <= 2 ? 1 : 2;
        const nb = rb === 0 ? 0 : rb <= 2 ? 1 : 2;
        return na - nb || a.frequencyRank - b.frequencyRank;
      });
    for (const w of pool.slice(0, 3)) {
      if (chosen.length >= count) break;
      seen.add(w.id);
      chosen.push({ id: w.id, constructId: spec.id, constructName: spec.name });
    }
    if (chosen.length >= count) break;
  }

  // Top up from the World's verified words if fewer than count
  if (chosen.length < count) {
    const fallback = CURRICULUM.words
      .filter(w => (worldNum === 5 ? (!!w.specialHint || !!w.featureTag) : w.tier === worldNum) && w.verified && !seen.has(w.id))
      .sort((a, b) => getSkill(a.id).reps - getSkill(b.id).reps || a.frequencyRank - b.frequencyRank);
    for (const w of fallback) {
      if (chosen.length >= count) break;
      seen.add(w.id);
      chosen.push({ id: w.id, constructId: `w${worldNum}_core`, constructName: `World ${worldNum} Transfer` });
    }
  }
  return chosen;
}

// Build an encounter queue for any Stage Mini-Boss (1-3) or Floor Boss (4) (#46)
export function buildBossEncounterQueue(worldNum, stageNum, getSkill, worldSigns = null) {
  const spec = getBossSpec(worldNum, stageNum);
  const count = spec.hp;

  const shuffleNoRepeat = arr => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    // Avoid immediate back-to-back duplicates when possible
    for (let i = 1; i < copy.length; i++) {
      if (copy[i].id === copy[i - 1].id) {
        const swapIdx = copy.findIndex((x, idx) => idx > i && x.id !== copy[i - 1].id);
        if (swapIdx !== -1) [copy[i], copy[swapIdx]] = [copy[swapIdx], copy[i]];
      }
    }
    return copy;
  };

  if (stageNum === 1 || stageNum === 11 || stageNum === 12) {
    // Sign Batch Sign-Off (The Typesetter): blind base signs for this room/floor, shuffled!
    const baseSigns = worldSigns && worldSigns.length > 0
      ? worldSigns
      : (worldNum === 1 ? SIGN_ORDER.slice(0, 6)
        : worldNum === 2 ? SIGN_ORDER.slice(6, 13)
          : worldNum === 3 ? SIGN_ORDER.slice(13, 21)
            : worldNum === 4 ? SIGN_ORDER.slice(21, 30)
              : SIGN_ORDER);
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({ id: baseSigns[i % baseSigns.length], kind: 'write', blindBoss: true });
    }
    return { spec, items: shuffleNoRepeat(out) };
  }

  if (stageNum === 2 || stageNum === 21) {
    // Core Joins (21) or Mixed Constructs (2): blind words spanning the Floor's Construct Groups, shuffled!
    const items = buildBlindMasteryQueue(worldNum, getSkill, count).map(x => ({ ...x, kind: 'write', blindBoss: true }));
    return { spec, items: shuffleNoRepeat(items) };
  }

  if (stageNum === 3) {
    // Stage 3 Sign-Off (The Proofreader): pure cold-read passages (curated + procedural!) + words with accurate word counts!
    const unlockedCount = worldNum === 1 ? 6 : worldNum === 2 ? 13 : worldNum === 3 ? 21 : 30;
    const floorSigns = SIGN_ORDER.slice(0, unlockedCount);
    const signSet = new Set(floorSigns);
    const curatedPassages = READ_PASSAGES.filter(p => p.reqs.every(r => signSet.has(r)));
    const dynPassages = generateDynamicPassages(floorSigns, { maxPerKind: 16, seed: Date.now() & 0xffff }).readPassages;
    const passages = shuffleNoRepeat([...curatedPassages, ...dynPassages]);
    const items = [];
    for (let i = 0; i < Math.min(passages.length, count); i++) {
      const p = passages[i];
      items.push({ id: p.id, passage: p, kind: 'read', blindBoss: true, wordCount: p.outlines.length });
    }
    if (items.length < count) {
      const readWords = buildBlindMasteryQueue(worldNum, getSkill, count - items.length);
      for (const w of readWords) {
        items.push({ id: w.id, kind: 'read', blindBoss: true, wordCount: 1 });
      }
    }
    return { spec, items: shuffleNoRepeat(items.slice(0, count)) };
  }

  // Stage 4 Floor Boss (up to The Editor-in-Chief): full 24-40 HP All-Blind Mastery Exam, shuffled!
  const items = buildBlindMasteryQueue(worldNum, getSkill, count).map(x => ({ ...x, kind: 'write', blindBoss: true }));
  return { spec, items: shuffleNoRepeat(items) };
}
