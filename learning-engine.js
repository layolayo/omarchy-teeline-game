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
    avgAcc: null,
    lastAcc: null,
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

// Effective retention urgency combining FSRS retrievability with rolling form clarity (avgAcc).
// Items scraped through with shaky accuracy (< 78%) resurface sooner than spotless (94%+) outlines!
export function computeRetentionUrgency(channel, nowTurn) {
  const baseR = computeRetrievability(channel, nowTurn);
  if (baseR <= 0) return 0;
  const bands = PROGRESSION_MATRIX.accuracyBands;
  const avg = channel?.avgAcc;
  if (typeof avg === 'number' && avg < bands.shakyAvgThreshold) {
    const clarityPenalty = Math.min(0.18, (bands.shakyAvgThreshold - avg) * 0.008);
    return Math.max(0.05, +(baseR - clarityPenalty).toFixed(4));
  }
  return baseR;
}

// Map gameplay outcome + real accuracy % to FSRS rating: 1 (Again), 2 (Hard), 3 (Good), 4 (Easy)
export function accuracyToRating({ passed, accuracy = 80, usedHint = false }) {
  const bands = PROGRESSION_MATRIX.accuracyBands;
  if (!passed || accuracy < bands.passMin) return 1;
  if (usedHint || accuracy < bands.cleanMin) return 2;
  if (accuracy >= bands.crispMin) return 4;
  return 3;
}

// Update a single FSRS channel (write or read) after a review at nowTurn,
// scaling stability, difficulty, and rolling form clarity directly by accuracy %.
export function recordChannelReview(channel, { rating, accuracy = null, nowTurn, wasGuided = false, implicit = false }) {
  const bands = PROGRESSION_MATRIX.accuracyBands;
  const r = Math.max(1, Math.min(4, Math.round(rating)));
  if (wasGuided && !implicit) channel.seenGuided = (channel.seenGuided || 0) + 1;

  // Update exponential moving average of stroke/read accuracy %
  const hasAcc = typeof accuracy === 'number' && Number.isFinite(accuracy);
  const clampedAcc = hasAcc ? Math.max(0, Math.min(100, Math.round(accuracy))) : null;
  if (clampedAcc !== null) {
    const alpha = implicit ? bands.emaAlpha * 0.35 : bands.emaAlpha;
    channel.lastAcc = clampedAcc;
    channel.avgAcc = typeof channel.avgAcc === 'number'
      ? Math.round(channel.avgAcc * (1 - alpha) + clampedAcc * alpha)
      : clampedAcc;
  }

  // Continuous accuracy-to-stability multiplier (65% -> ~0.85x, 80% -> 1.00x, 94%+ -> 1.15x)
  const accScale = clampedAcc === null
    ? 1.0
    : clampedAcc >= bands.spotOnMin
      ? bands.spotOnStabilityMult
      : Math.max(0.82, Math.min(bands.spotOnStabilityMult, 0.85 + ((clampedAcc - bands.passMin) / (bands.spotOnMin - bands.passMin)) * 0.30));

  const prevS = Math.max(0.8, channel.stability || 1.0);
  const prevD = Math.max(1.0, Math.min(10.0, channel.difficulty || DEFAULT_DIFFICULTY));
  const ret = channel.reps > 0 ? computeRetrievability(channel, nowTurn) : 0.85;

  if (implicit) {
    // Implicit component-sign credit when a sign is used inside a word/phrase:
    // Refreshes lastTurn and grows stability fractionally (capped at maxImplicitS = 60)
    // so common letters naturally space out without inflating mastery reps!
    const retCfg = PROGRESSION_MATRIX.retention;
    channel.lastTurn = nowTurn;
    if (r === 1) {
      const missRetain = clampedAcc !== null && clampedAcc >= 50 ? 0.80 : 0.72;
      channel.stability = Math.max(1.0, +(prevS * missRetain).toFixed(2));
      channel.dueTurn = nowTurn + 3;
    } else {
      const easeFactor = (11 - prevD) / 6.0;
      const ratingMult = r === 2 ? 1.18 : r === 3 ? 1.55 : 1.95;
      const gain = (ratingMult - 1) * easeFactor * retCfg.implicitGainScale * accScale;
      channel.stability = +Math.min(retCfg.maxImplicitS, Math.max(prevS, prevS * (1 + gain))).toFixed(2);
      const interval = Math.max(2, Math.min(36, Math.round(channel.stability * 1.15)));
      channel.dueTurn = nowTurn + interval;
    }
    return channel;
  }

  if (r === 1) {
    // Lapse: near-misses (50–64%) pull stability back more gently than total blanks (< 40%)
    const lapseRetain = clampedAcc === null ? 0.38 : (clampedAcc >= 50 ? 0.52 : clampedAcc >= 35 ? 0.42 : 0.34);
    const lapseDiffAdd = clampedAcc === null ? 1.15 : (clampedAcc >= 50 ? 0.75 : 1.25);
    channel.lapses = (channel.lapses || 0) + 1;
    channel.difficulty = Math.min(10.0, +(prevD + lapseDiffAdd).toFixed(2));
    channel.stability = Math.max(1.0, +(prevS * lapseRetain).toFixed(2));
    channel.lastTurn = nowTurn;
    channel.dueTurn = nowTurn + 2;
  } else {
    channel.reps = (channel.reps || 0) + 1;
    const isSpotOn = clampedAcc !== null && clampedAcc >= bands.spotOnMin;
    const dDelta = r === 2 ? 0.35 : r === 3 ? -0.15 : (isSpotOn ? -0.60 : -0.45);
    channel.difficulty = Math.max(1.0, Math.min(10.0, +(prevD + dDelta).toFixed(2)));
    const easeFactor = (11 - channel.difficulty) / 6.0; // ~0.17 .. 1.67
    const ratingMult = r === 2 ? 1.18 : r === 3 ? 1.55 : 1.95;
    // Spacing bonus: recalling when retrievability is lower yields higher stability gain
    const spacingBonus = 1 + (1 - ret) * 0.6;
    const nextS = channel.reps === 1
      ? ((r === 4 ? 3.2 : r === 3 ? 2.2 : 1.4) * accScale)
      : Math.min(120, prevS * (1 + (ratingMult - 1) * easeFactor * spacingBonus * accScale));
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
let _cachedGraphLen = -1;
export function getSkillGraph() {
  if (!_cachedGraph || _cachedGraphLen !== CURRICULUM.words.length) {
    _cachedGraph = buildSkillGraph();
    _cachedGraphLen = CURRICULUM.words.length;
  }
  return _cachedGraph;
}

// Identify the weakest prerequisite sign when a learner fails an outline
export function diagnoseFailure(id, { getMemory, getSkill } = {}) {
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
  isBoss = false,
  mem = null,
  reps = 0,
  isPassage = false,
  hasHomographFamily = false,
  reiterate = false,
  shiftIndex = 0,
  shiftTotal = 18,
} = {}) {
  const sg = PROGRESSION_MATRIX.subGames;
  const modality = getOfficeModality(officeNum);
  const group = sg.officeGroupOf(officeNum);
  const floorSubs = sg.byFloor[Math.max(1, Math.min(5, worldNum))] || sg.byFloor[1];
  const allowed = floorSubs[group] || [];
  const act = shiftIndex < Math.ceil(shiftTotal / 3) ? 1 : shiftIndex < Math.ceil((shiftTotal * 2) / 3) ? 2 : 3;

  // Timed Star Runs (★★–★★★★★) stay strictly clock-honest!
  if (speedTierId >= 2) {
    return { modality, act, subGame: modality === 'read' ? sg.timedRunSubGame.read : sg.timedRunSubGame.write };
  }

  // Sign-Off Bosses stay strictly clock-honest (never hijacked by Tray / Cloze / Red Pen / Blue Pencil)!
  if (isBoss) {
    const bossSg = group === 'coldRead'
      ? (sg.bossSubGame.coldReadByFloor[worldNum] || 'remington')
      : 'blind_write';
    return { modality, act, subGame: bossSg };
  }

  if (modality === 'read') {
    const readStab = mem?.read?.stability || 0;
    const readReps = mem?.read?.reps || 0;
    // Never hijack a missed Cold-Read card with Typesetter's Tray or Cloze!
    if (reiterate) {
      return { modality, act, subGame: sg.guards.reiterateReadMode };
    }
    if (readReps < 1) {
      return { modality, act, subGame: (!isPassage && act === 1 && allowed.includes('typesetter_tray')) ? 'typesetter_tray' : 'read_cards' };
    }
    if (allowed.includes('headline_cloze') && hasHomographFamily && !isPassage && act === 2) {
      return { modality, act, subGame: 'headline_cloze' };
    }
    if (allowed.includes('red_pen') && isPassage && act === 2) {
      return { modality, act, subGame: 'red_pen' };
    }
    if (allowed.includes('cut_and_paste') && isPassage && (readStab < 5.0 || act === 1)) {
      return { modality, act, subGame: 'cut_and_paste' };
    }
    if (allowed.includes('remington') && (readStab >= 5.0 || act === 3)) {
      return { modality, act, subGame: 'remington' };
    }
    return { modality, act, subGame: (!isPassage && act === 2 && allowed.includes('typesetter_tray')) ? 'typesetter_tray' : 'read_cards' };
  }

  // Write modality (Sign Offices, Core Joins, Mixed Joins, Corner Office)
  if (group === 'cornerOffice') return { modality, act, subGame: 'blind_write' };
  const writeStab = mem?.write?.stability || 0;
  if (reiterate || reps < 1) {
    return { modality, act, subGame: (!reiterate && allowed.includes('blue_pencil')) ? 'blue_pencil' : 'guided_stroke' };
  }
  if (act === 3 && writeStab >= MIN_BLIND_STABILITY) {
    if (allowed.includes('dictation_wire')) return { modality, act, subGame: 'dictation_wire' };
    if (allowed.includes('notebook_relay')) return { modality, act, subGame: 'notebook_relay' };
    return { modality, act, subGame: 'blind_write' };
  }
  if (act === 2 && writeStab >= 4.0) {
    if (allowed.includes('stop_press') && reps >= sg.guards.stopPressMinReps) return { modality, act, subGame: 'stop_press' };
    if (allowed.includes('double_take')) return { modality, act, subGame: 'double_take' };
  }
  const cat = getOutlineCategory(id);
  const blindAt = PROGRESSION_MATRIX.categories[cat]?.blindAtRep ?? PROGRESSION_MATRIX.categories.sign.blindAtRep;
  return { modality, act, subGame: reps >= blindAt ? 'blind_write' : 'guided_stroke' };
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
    name: 'The Apprentice Setter',
    role: 'Sign Batch 1 · Blind Sign-Off',
    hpByWorld: { 1: 14, 2: 14, 3: 16, 4: 16, 5: 18 },
    lives: 3,
    icon: '🖋',
    introQuip: 'Letters and Gold Briefs — show me every height and direction, blind!',
    lowHpQuip: 'Sharp strokes — these signs are locking in!',
    defeatQuip: 'First sign batch signed off! Step into the next office.',
  },
  12: {
    name: 'The Linotype Operator',
    role: 'Sign Batch 2 · Blind Sign-Off',
    hpByWorld: { 1: 16, 2: 16, 3: 16, 4: 16, 5: 18 },
    lives: 3,
    icon: '⚙',
    introQuip: 'New letters, Gold Briefs, and contrasts — show me every curve blind!',
    lowHpQuip: 'Crisp lead type — nearly through this batch!',
    defeatQuip: 'Second sign batch signed off! Onto the next room.',
  },
  1: {
    name: 'The Typesetter',
    role: 'Final Sign Batch · Blind Sign-Off',
    hpByWorld: { 1: 18, 2: 18, 3: 18, 4: 18, 5: 24 },
    lives: 3,
    icon: '✒',
    introQuip: 'Full floor sign-off: every letter, Gold Brief, and contrast — all blind!',
    lowHpQuip: 'Crisp lead type… you’ve grooved these signs!',
    defeatQuip: 'All floor signs locked in! Ready for Core Joins.',
  },
  21: {
    name: 'The Copy Sub',
    role: 'Core Word Joins · Blind Sign-Off',
    hpByWorld: { 1: 16, 2: 18, 3: 18, 4: 20, 5: 22 },
    lives: 3,
    icon: '✎',
    introQuip: 'Core joins, briefs, and sharp sign contrasts — prove them all blind!',
    lowHpQuip: 'Clean strokes — these core joins are sticking!',
    defeatQuip: 'Core joins signed off! Step through to Mixed Joins.',
  },
  2: {
    name: 'The Sub-Editor',
    role: 'Constructs Sign-Off · Blind Words',
    hpByWorld: { 1: 20, 2: 22, 3: 24, 4: 24, 5: 26 },
    lives: 3,
    icon: '✂',
    introQuip: 'Mixed joins, core retention, and blind briefs — show me you know every rule!',
    lowHpQuip: 'My red pen has nothing left to slash!',
    defeatQuip: 'Clean joins across every construct. Pass to Proofreading.',
  },
  3: {
    name: 'The Proofreader',
    role: 'Cold-Read Sign-Off · Transcription',
    hpByWorld: { 1: 16, 2: 18, 3: 18, 4: 20, 5: 20 },
    lives: 3,
    icon: '🔍',
    introQuip: 'Isolated outlines and full passages — read every bit back cold!',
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
    { id: 'w1_td_joins',   name: 'T/D Height Joins',     target: 3, match: w => w.tier === 1 && !w.disjoined && !w.reqs.includes('H') && !w.reqs.includes('R') && !w.reqs.includes('TH') },
    { id: 'w1_hp_joins',   name: 'H/P Downstroke Joins', target: 4, match: w => w.tier === 1 && !w.disjoined && (w.reqs.includes('H') || w.reqs.includes('P')) && (w.reqs.includes('T') || w.reqs.includes('D')) },
    { id: 'w1_r_joins',    name: 'Upward R Joins',       target: 5, match: w => w.tier === 1 && !w.disjoined && w.reqs.includes('R') },
    { id: 'w1_rt_disjoin', name: 'R/T & R/D Disjoins',   target: 6, match: w => w.tier === 1 && !!w.disjoined },
    { id: 'w1_th_joins',   name: 'TH Blend Joins',       target: 4, match: w => w.tier === 1 && w.reqs.includes('TH') },
  ],
  2: [
    { id: 'w2_s_circle',   name: 'S-Circle Joins',       target: 5, match: w => w.tier === 2 && w.reqs.includes('S') },
    { id: 'w2_l_sweep',    name: 'Sweeping L Joins',     target: 5, match: w => w.tier === 2 && w.reqs.includes('L') },
    { id: 'w2_c_crescent', name: 'C / CK Crescent Joins',target: 5, match: w => w.tier === 2 && w.reqs.includes('C') },
    { id: 'w2_mw_curves',  name: 'M & W Arch-Bowls',     target: 5, match: w => w.tier === 2 && (w.reqs.includes('M') || w.reqs.includes('W')) },
    { id: 'w2_n_hook',     name: 'N Hook Joins',         target: 5, match: w => w.tier === 2 && w.reqs.includes('N') },
    { id: 'w2_sh_wave',    name: 'SH Wave Joins',        target: 4, match: w => w.tier === 2 && w.reqs.includes('SH') },
  ],
  3: [
    { id: 'w3_bf_loops',   name: 'B & F Tall Loops',     target: 5, match: w => w.tier === 3 && (w.reqs.includes('B') || w.reqs.includes('F')) },
    { id: 'w3_gj_desc',    name: 'G & J Descenders',     target: 5, match: w => w.tier === 3 && (w.reqs.includes('G') || w.reqs.includes('J')) },
    { id: 'w3_qz_rare',    name: 'Q & Z Through-Lines',  target: 4, match: w => w.tier === 3 && (w.reqs.includes('Q') || w.reqs.includes('Z')) },
    { id: 'w3_ch_wh',      name: 'CH & WH Digraphs',     target: 5, match: w => w.tier === 3 && (w.reqs.includes('CH') || w.reqs.includes('WH')) },
    { id: 'w3_disj',       name: 'Tier-3 Disjoins',      target: 5, match: w => w.tier === 3 && !!w.disjoined },
  ],
  4: [
    { id: 'w4_vowels',     name: 'Initial/Final Vowels', target: 5, match: w => w.tier === 4 && ['A', 'E', 'I', 'O', 'U'].some(v => w.reqs.includes(v)) },
    { id: 'w4_k_angle',    name: 'K Sharp Angle Joins',  target: 5, match: w => w.tier === 4 && w.reqs.includes('K') },
    { id: 'w4_v_tick',     name: 'V Upright Joins',      target: 5, match: w => w.tier === 4 && w.reqs.includes('V') },
    { id: 'w4_x_cross',    name: 'X Crossing Strokes',   target: 4, match: w => w.tier === 4 && w.reqs.includes('X') },
    { id: 'w4_y_tail',     name: 'Y Dip Joins',          target: 4, match: w => w.tier === 4 && w.reqs.includes('Y') },
  ],
  5: [
    { id: 'w5_blends',     name: 'Core NCTJ Blends',     target: 6, match: w => w.featureTag === 'blend' },
    { id: 'w5_affixes',    name: 'Prefixes & Suffixes',  target: 6, match: w => w.featureTag === 'affix' },
    { id: 'w5_specials',   name: 'NCTJ Special Outlines',target: 12, match: w => w.featureTag === 'special' || !!w.specialHint },
    { id: 'w5_dist',       name: 'Distinguishing Pairs', target: 8, match: w => DISTINGUISHING_IDS.has(w.id) },
  ],
};

const _constructBucketCache = new Map();
function getCachedConstructBuckets(worldNum) {
  const wordsLen = CURRICULUM.words.length;
  const cacheKey = `${worldNum}:${wordsLen}`;
  if (_constructBucketCache.has(cacheKey)) return _constructBucketCache.get(cacheKey);
  const specs = WORLD_CONSTRUCT_SPECS[worldNum] || WORLD_CONSTRUCT_SPECS[1];
  const buckets = specs.map(spec => {
    const matched = CURRICULUM.words.filter(spec.match);
    // Group matched words by distinct Teeline outline shape (equivKey) ONCE per lexicon size
    const famMap = new Map();
    for (const w of matched) {
      const famKey = w.equivKey || w.id;
      if (!famMap.has(famKey)) famMap.set(famKey, []);
      famMap.get(famKey).push(w.id);
    }
    const families = [];
    for (const [famKey, ids] of famMap.entries()) {
      families.push({ famKey, ids });
    }
    const repIds = families.map(f => f.ids[0]);
    const distinctCount = families.length;
    const target = Math.min(spec.target, distinctCount);
    const examples = CURRICULUM.sortWords(repIds).slice(0, Math.max(6, target + 2));
    return { spec, families, distinctCount, target, examples };
  });
  _constructBucketCache.set(cacheKey, buckets);
  return buckets;
}

export function getConstructGroupsForWorld(worldNum, getSkill, minReps = null) {
  const buckets = getCachedConstructBuckets(worldNum);
  const defaultReq = PROGRESSION_MATRIX.categories.simpleWord?.constructProveReps || 5;
  return buckets.map(({ spec, families, distinctCount, target, examples }) => {
    const progressScores = [];
    for (let i = 0; i < families.length; i++) {
      const ids = families[i].ids;
      let bestSc = 0;
      for (let j = 0; j < ids.length; j++) {
        const id = ids[j];
        const reps = getSkill(id).reps;
        if (reps <= 0) continue;
        const req = minReps != null ? minReps : (PROGRESSION_MATRIX.categories[getOutlineCategory(id, getSkill)]?.constructProveReps || defaultReq);
        const sc = reps >= req ? 1 : (reps / Math.max(1, req));
        if (sc > bestSc) {
          bestSc = sc;
          if (bestSc >= 1) break;
        }
      }
      progressScores.push(bestSc);
    }
    progressScores.sort((a, b) => b - a);
    let proven = 0;
    for (let i = 0; i < progressScores.length; i++) {
      if (progressScores[i] >= 1) proven++;
      else break;
    }
    let partialUnits = 0;
    for (let i = 0; i < Math.min(target, progressScores.length); i++) partialUnits += progressScores[i];
    return {
      id: spec.id,
      name: spec.name,
      proven: Math.min(proven, target),
      partialUnits: Math.min(target, partialUnits),
      target,
      totalInGroup: distinctCount,
      done: target > 0 && proven >= target,
      examples,
    };
  });
}

const _shapeCovCache = new Map();
function getCachedShapeBuckets(worldNum) {
  const wordsLen = CURRICULUM.words.length;
  const cacheKey = `${worldNum}:${wordsLen}`;
  if (_shapeCovCache.has(cacheKey)) return _shapeCovCache.get(cacheKey);
  const signs = (WORLD_SIGN_BATCHES[worldNum] || []).flatMap(b => b.signs);
  const words = worldNum === 5
    ? CURRICULUM.words.filter(w => w.featureTag === 'blend' || w.featureTag === 'affix' || !!w.specialHint)
    : CURRICULUM.words.filter(w => w.tier === worldNum);
  const buildFams = list => {
    const m = new Map();
    for (const w of list) {
      const k = w.equivKey || w.id;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(w.id);
    }
    return [...m.values()];
  };
  const entry = {
    signs,
    fams2: buildFams(words.filter(w => (w.tokenCount || 2) === 2)),
    fams3: buildFams(words.filter(w => (w.tokenCount || 2) >= 3)),
  };
  _shapeCovCache.set(cacheKey, entry);
  return entry;
}

// Per-Floor distinct outline shape coverage by stroke-part complexity (1-part signs, 2-part joins, 3+-part joins/disjoins)
export function getFloorShapeCoverage(worldNum, getSkill) {
  const { signs, fams2, fams3 } = getCachedShapeBuckets(worldNum);
  const signReq = PROGRESSION_MATRIX.signOff.reqSignReps;
  const proven1 = signs.filter(s => getSkill(s).reps >= signReq).length;
  const defaultReq = PROGRESSION_MATRIX.categories.simpleWord?.constructProveReps || 5;
  const countProven = fams => {
    let proven = 0;
    for (let i = 0; i < fams.length; i++) {
      const ids = fams[i];
      for (let j = 0; j < ids.length; j++) {
        const id = ids[j];
        const reps = getSkill(id).reps;
        if (reps <= 0) continue;
        const req = PROGRESSION_MATRIX.categories[getOutlineCategory(id, getSkill)]?.constructProveReps || defaultReq;
        if (reps >= req) { proven++; break; }
      }
    }
    return { proven, total: fams.length };
  };
  return {
    part1: { proven: proven1, total: signs.length },
    part2: countProven(fams2),
    part3: countProven(fams3),
  };
}

// Single source of truth for per-Floor 2-3 letter Sign Batches (shared by map-ui.js & buildBossEncounterQueue)
export const WORLD_SIGN_BATCHES = {
  1: [
    { num: 11, signs: ['T', 'D', 'H'],      cap: 3 },
    { num: 1,  signs: ['P', 'R', 'TH'],     cap: 6 },
  ],
  2: [
    { num: 11, signs: ['C', 'S'],           cap: 8 },
    { num: 12, signs: ['M', 'N', 'W'],      cap: 11 },
    { num: 1,  signs: ['SH', 'L'],          cap: 13 },
  ],
  3: [
    { num: 11, signs: ['B', 'F', 'G'],      cap: 16 },
    { num: 12, signs: ['J', 'Q', 'Z'],      cap: 19 },
    { num: 1,  signs: ['CH', 'WH'],         cap: 21 },
  ],
  4: [
    { num: 11, signs: ['A', 'E', 'I'],      cap: 24 },
    { num: 12, signs: ['O', 'U', 'K'],      cap: 27 },
    { num: 1,  signs: ['V', 'X', 'Y'],      cap: 30 },
  ],
  5: [
    { num: 1,  signs: SIGN_ORDER,           cap: 30 },
  ],
};

// Build an All-Blind Mastery Queue from scoped Construct Groups!
// opts.preferPractised (used by Office 21/2 Mini-Bosses): ~70% practised words (reps >= 1) + ~30% gentle transfer
// so Mini-Bosses test what you actually learned without ambushing with untaught 4-token monsters!
export function buildBlindMasteryQueue(worldNum, getSkill, count = BLIND_EXAM_LENGTH, opts = {}) {
  const allSpecs = WORLD_CONSTRUCT_SPECS[worldNum] || WORLD_CONSTRUCT_SPECS[1];
  const specs = Array.isArray(opts.specs) && opts.specs.length > 0 ? opts.specs : allSpecs;
  const maxTokens = opts.maxTokens || 99;
  const excludeDisjoined = !!opts.excludeDisjoined;
  const preferPractised = !!opts.preferPractised;
  const chosen = [];
  const seen = new Set();

  const matchesScope = w => {
    if (seen.has(w.id)) return false;
    if (excludeDisjoined && w.disjoined) return false;
    if (maxTokens < 99 && CURRICULUM.getTokenCount(w.id) > maxTokens) return false;
    return true;
  };

  // Pull words round-robin across each scoped construct group so no final group is ever starved (#76)
  const perGroup = Math.max(3, Math.ceil(count / Math.max(1, specs.length)));
  const groupPicks = specs.map(spec => {
    const pool = CURRICULUM.words
      .filter(w => spec.match(w) && matchesScope(w))
      .sort((a, b) => {
        if (!!a.verified !== !!b.verified) return a.verified ? -1 : 1;
        const ra = getSkill(a.id).reps;
        const rb = getSkill(b.id).reps;
        if (preferPractised) {
          const pa = ra >= 1 ? 0 : 1;
          const pb = rb >= 1 ? 0 : 1;
          if (pa !== pb) return pa - pb;
          const ta = CURRICULUM.getTokenCount(a.id), tb = CURRICULUM.getTokenCount(b.id);
          if (ta !== tb) return ta - tb;
          return a.frequencyRank - b.frequencyRank;
        }
        const na = ra === 0 ? 0 : ra <= 2 ? 1 : 2;
        const nb = rb === 0 ? 0 : rb <= 2 ? 1 : 2;
        return na - nb || a.frequencyRank - b.frequencyRank;
      });
    if (preferPractised) {
      const practised = pool.filter(w => getSkill(w.id).reps >= 1);
      const transfer = pool.filter(w => getSkill(w.id).reps === 0);
      const pTarget = Math.min(practised.length, Math.max(1, Math.ceil(perGroup * 0.72)));
      return { spec, picks: [...practised.slice(0, pTarget), ...transfer.slice(0, Math.max(0, perGroup - pTarget))] };
    }
    return { spec, picks: pool.slice(0, perGroup) };
  });

  const maxDepth = Math.max(0, ...groupPicks.map(g => g.picks.length));
  for (let d = 0; d < maxDepth && chosen.length < count; d++) {
    for (const { spec, picks } of groupPicks) {
      if (chosen.length >= count) break;
      const w = picks[d];
      if (!w || seen.has(w.id)) continue;
      seen.add(w.id);
      chosen.push({ id: w.id, constructId: spec.id, constructName: spec.name });
    }
  }

  // Top up from the World's words within the same scope (hand-verified first) if fewer than count
  if (chosen.length < count) {
    const fallback = CURRICULUM.words
      .filter(w => (worldNum === 5 ? (!!w.specialHint || !!w.featureTag) : w.tier === worldNum) && matchesScope(w))
      .sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0) || getSkill(a.id).reps - getSkill(b.id).reps || a.frequencyRank - b.frequencyRank);
    for (const w of fallback) {
      if (chosen.length >= count) break;
      seen.add(w.id);
      chosen.push({ id: w.id, constructId: `w${worldNum}_core`, constructName: `Floor ${worldNum} Transfer` });
    }
  }
  return chosen;
}

// Build an encounter queue for any Office Sign-Off (11/12/1, 21, 2, 3) or Corner Office (4) (#46)
export function buildBossEncounterQueue(worldNum, stageNum, getSkill, worldSigns = null) {
  const spec = getBossSpec(worldNum, stageNum);
  const count = spec.hp;

  const shuffleNoRepeat = arr => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    for (let i = 1; i < copy.length; i++) {
      if (copy[i].id === copy[i - 1].id) {
        const swapIdx = copy.findIndex((x, idx) => idx > i && x.id !== copy[i - 1].id);
        if (swapIdx !== -1) [copy[i], copy[swapIdx]] = [copy[swapIdx], copy[i]];
      }
    }
    return copy;
  };

  if (stageNum === 1 || stageNum === 11 || stageNum === 12) {
    // Sign Batch Sign-Off (Apprentice Setter / Linotype Operator / Typesetter):
    // Strictly single signs + their Gold Briefs + prior-batch sign contrasts (e.g. H vs P, T vs TH).
    // Joined words are NEVER ambushed in Sign Offices — joins belong to Core Joins (21) & Mixed Joins (2)!
    const batches = WORLD_SIGN_BATCHES[worldNum] || [];
    const batchIdx = batches.findIndex(b => b.num === stageNum);
    const batchEntry = batchIdx >= 0 ? batches[batchIdx] : null;
    const resolved = (worldSigns && worldSigns.length > 0) ? worldSigns : (batchEntry ? batchEntry.signs : SIGN_ORDER);
    const priorFloorSigns = batchIdx > 0
      ? batches.slice(0, batchIdx).flatMap(b => b.signs)
      : [];

    const out = [];
    const shuffledSigns = shuffleNoRepeat(resolved.map(id => ({ id }))).map(x => x.id);

    // 1) Direct letter recall: ~50% of the Sign-Off (capped so Gold Briefs & contrasts are never sliced off!)
    const letterCap = Math.min(shuffledSigns.length * 2, Math.ceil(count * 0.55));
    for (let i = 0; i < Math.min(letterCap, count); i++) {
      const sid = shuffledSigns[i % shuffledSigns.length];
      out.push({ id: sid, kind: 'write', aspect: 'letter', briefPrompt: sid, blindBoss: true });
    }

    // 2) Blind Brief / Special-Form recall (e.g. TO -> T, DO / DAY -> D, HE -> H, POLICE / PAGE -> P, ARE -> R, THE -> TH)
    const briefSigns = shuffledSigns.filter(sid => !!CURRICULUM.getBriefPrompt(sid));
    const briefTarget = Math.min(Math.max(briefSigns.length * 2, 3), Math.ceil(count * 0.35));
    for (let i = 0; i < briefTarget && briefSigns.length > 0; i++) {
      const sid = briefSigns[i % briefSigns.length];
      out.push({ id: sid, kind: 'write', aspect: 'brief', briefPrompt: CURRICULUM.getBriefPrompt(sid), blindBoss: true });
    }

    // 3) Prior-batch contrast retention on Batch 2 / Final Batch (e.g. H vs P, T vs TH on Floor 1)
    if (priorFloorSigns.length > 0) {
      const shuffledPrior = shuffleNoRepeat(priorFloorSigns.map(id => ({ id }))).map(x => x.id);
      const contrastTarget = Math.min(shuffledPrior.length, 3);
      for (let i = 0; i < contrastTarget; i++) {
        const sid = shuffledPrior[i];
        const bp = CURRICULUM.getBriefPrompt(sid);
        const useBrief = bp && i % 2 === 1;
        out.push({ id: sid, kind: 'write', aspect: 'contrast', briefPrompt: useBrief ? bp : sid, blindBoss: true });
      }
    }

    // Top up any remaining slots with alternating letters & briefs from the current batch
    let topIdx = 0;
    while (out.length < count) {
      const sid = shuffledSigns[topIdx % shuffledSigns.length];
      const bp = CURRICULUM.getBriefPrompt(sid);
      const useBrief = bp && topIdx % 2 === 1;
      out.push({ id: sid, kind: 'write', aspect: useBrief ? 'brief' : 'letter', briefPrompt: useBrief ? bp : sid, blindBoss: true });
      topIdx++;
    }

    return { spec, items: shuffleNoRepeat(out.slice(0, count)) };
  }

  // Helper to sample Floor-scoped Gold Briefs & contrast signs for multi-aspect Join & Corner Office exams
  const floorSignList = (WORLD_SIGN_BATCHES[worldNum] || []).flatMap(b => b.signs);
  const floorBriefSigns = floorSignList.filter(sid => !!CURRICULUM.getBriefPrompt(sid));
  const pickBriefItems = n => {
    const sh = shuffleNoRepeat(floorBriefSigns.map(id => ({ id }))).map(x => x.id);
    const res = [];
    for (let i = 0; i < Math.min(n, sh.length); i++) {
      res.push({ id: sh[i], kind: 'write', aspect: 'brief', briefPrompt: CURRICULUM.getBriefPrompt(sh[i]), blindBoss: true });
    }
    return res;
  };
  const pickContrastItems = n => {
    const sh = shuffleNoRepeat(floorSignList.map(id => ({ id }))).map(x => x.id);
    const res = [];
    for (let i = 0; i < Math.min(n, sh.length); i++) {
      res.push({ id: sh[i], kind: 'write', aspect: 'contrast', briefPrompt: sh[i], blindBoss: true });
    }
    return res;
  };

  if (stageNum === 21) {
    // Core Joins (21): Core Construct words (~65%) + Blind Gold Briefs (~20%) + Sign Contrasts (~15%)!
    // On Floors 1-4 words remain strictly <= 2 tokens & non-disjoined; Floor 5 tests Blends & Affixes.
    const allSpecs = WORLD_CONSTRUCT_SPECS[worldNum] || WORLD_CONSTRUCT_SPECS[1];
    const splitIdx = Math.ceil(allSpecs.length / 2);
    const coreSpecs = allSpecs.slice(0, splitIdx);
    const opts = worldNum === 5
      ? { specs: coreSpecs, preferPractised: true }
      : { specs: coreSpecs, maxTokens: 2, excludeDisjoined: true, preferPractised: true };
    const briefs = pickBriefItems(Math.max(2, Math.round(count * 0.20)));
    const contrasts = pickContrastItems(Math.max(2, Math.round(count * 0.15)));
    const wordNeed = Math.max(4, count - briefs.length - contrasts.length);
    const words = buildBlindMasteryQueue(worldNum, getSkill, wordNeed, opts)
      .map(x => ({ ...x, kind: 'write', aspect: 'word', briefPrompt: x.id, blindBoss: true }));
    return { spec, items: shuffleNoRepeat([...words, ...briefs, ...contrasts].slice(0, count)) };
  }

  if (stageNum === 2) {
    // Mixed Joins (2): Mixed Constructs (~65%, capped at <= 3 tokens on Floor 1 & favouring practised words!) + Core Retention (~20%) + Briefs (~15%)
    const allSpecs = WORLD_CONSTRUCT_SPECS[worldNum] || WORLD_CONSTRUCT_SPECS[1];
    const splitIdx = Math.ceil(allSpecs.length / 2);
    const coreSpecs = allSpecs.slice(0, splitIdx);
    const mixedSpecs = allSpecs.slice(splitIdx);
    const briefs = pickBriefItems(Math.max(2, Math.round(count * 0.15)));
    const coreCount = Math.max(3, Math.round(count * 0.20));
    const coreOpts = worldNum === 5
      ? { specs: coreSpecs, preferPractised: true }
      : { specs: coreSpecs, maxTokens: 2, excludeDisjoined: true, preferPractised: true };
    const coreWords = buildBlindMasteryQueue(worldNum, getSkill, coreCount, coreOpts)
      .map(x => ({ ...x, kind: 'write', aspect: 'contrast', briefPrompt: x.id, blindBoss: true }));
    const mixedNeed = Math.max(6, count - briefs.length - coreWords.length);
    const mixedOpts = worldNum === 1
      ? { specs: mixedSpecs, maxTokens: 3, preferPractised: true }
      : { specs: mixedSpecs, maxTokens: worldNum === 2 ? 4 : 99, preferPractised: true };
    const mixedWords = buildBlindMasteryQueue(worldNum, getSkill, mixedNeed, mixedOpts)
      .map(x => ({ ...x, kind: 'write', aspect: 'word', briefPrompt: x.id, blindBoss: true }));
    return { spec, items: shuffleNoRepeat([...mixedWords, ...coreWords, ...briefs].slice(0, count)) };
  }

  if (stageNum === 3) {
    // Cold-Read Sign-Off (The Proofreader): ~70% Floor-tier passages + ~30% isolated cold-read outlines!
    const unlockedCount = worldNum === 1 ? 6 : worldNum === 2 ? 13 : worldNum === 3 ? 21 : 30;
    const floorSigns = SIGN_ORDER.slice(0, unlockedCount);
    const signSet = new Set(floorSigns);
    const allowedKinds = worldNum === 1 ? new Set(['pair'])
      : worldNum <= 3 ? new Set(['pair', 'statement'])
      : new Set(['sentence']);
    const curatedPassages = READ_PASSAGES.filter(p => p.reqs.every(r => signSet.has(r)) && allowedKinds.has(p.kind));
    const dynPassages = generateDynamicPassages(floorSigns, { maxPerKind: 16, seed: Date.now() & 0xffff }).readPassages
      .filter(p => allowedKinds.has(p.kind));
    const passages = shuffleNoRepeat([...curatedPassages, ...dynPassages]);
    const passageTarget = Math.min(passages.length, Math.ceil(count * 0.70));
    const items = [];
    for (let i = 0; i < passageTarget; i++) {
      const p = passages[i];
      items.push({ id: p.id, passage: p, kind: 'read', aspect: 'passage', blindBoss: true, wordCount: p.outlines.length });
    }
    const singleNeed = count - items.length;
    if (singleNeed > 0) {
      const readWords = buildBlindMasteryQueue(worldNum, getSkill, singleNeed, { preferPractised: true });
      for (const w of readWords) {
        items.push({ id: w.id, kind: 'read', aspect: 'word', blindBoss: true, wordCount: 1 });
      }
    }
    return { spec, items: shuffleNoRepeat(items.slice(0, count)) };
  }

  // Corner Office Sign-Off (4): Comprehensive 24-40 quote All-Blind Floor Exam:
  // ~70% All Floor Construct words (favouring practised words + ~28% short transfer, capped <=3 tokens on Floor 1, <=4 on Floor 2) + ~20% Blind Gold Briefs + ~10% Sign Contrasts!
  const briefs = pickBriefItems(Math.max(4, Math.round(count * 0.20)));
  const contrasts = pickContrastItems(Math.max(2, Math.round(count * 0.10)));
  const wordNeed = Math.max(12, count - briefs.length - contrasts.length);
  const cornerOpts = worldNum === 1
    ? { maxTokens: 3, preferPractised: true }
    : worldNum === 2
      ? { maxTokens: 4, preferPractised: true }
      : { preferPractised: true };
  const words = buildBlindMasteryQueue(worldNum, getSkill, wordNeed, cornerOpts)
    .map(x => ({ ...x, kind: 'write', aspect: 'word', briefPrompt: x.id, blindBoss: true }));
  return { spec, items: shuffleNoRepeat([...words, ...briefs, ...contrasts].slice(0, count)) };
}

// =============================================================================
// COLD NOTES DELAYED READ-BACK & POST-SPEED INK FORM-RESET (#65)
// Handbook for Teeline Teachers (George Hill, Ch. 13 pp. 77-79)
// =============================================================================
export const COLD_NOTES_MIN_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours
export const COLD_NOTES_MAX_ITEMS = 40;

export function recordWrittenColdNote(progress, { id, text, outlines, kind = 'pair' }, nowMs = Date.now()) {
  if (!progress || !id || !Array.isArray(outlines) || outlines.length === 0) return false;
  if (!Array.isArray(progress.coldNotes)) progress.coldNotes = [];
  const cleanOutlines = outlines.filter(o => o && o !== '/');
  if (!cleanOutlines.length) return false;
  const existingIdx = progress.coldNotes.findIndex(n => n.id === id);
  const rec = {
    id,
    text: text || cleanOutlines.join(' '),
    outlines: cleanOutlines,
    kind,
    writtenAt: nowMs,
    lastReadAt: 0,
  };
  if (existingIdx >= 0) progress.coldNotes.splice(existingIdx, 1);
  progress.coldNotes.push(rec);
  while (progress.coldNotes.length > COLD_NOTES_MAX_ITEMS) {
    // Evict already-transcribed notes before unread due notes (#76)
    const doneIdx = progress.coldNotes.findIndex(n => (Number(n.lastReadAt) || 0) >= (Number(n.writtenAt) || 0));
    if (doneIdx >= 0) progress.coldNotes.splice(doneIdx, 1);
    else progress.coldNotes.shift();
  }
  return true;
}

export function getDueColdNotes(progress, { nowMs = Date.now(), minAgeMs = COLD_NOTES_MIN_AGE_MS, unlockedSigns = null } = {}) {
  if (!Array.isArray(progress?.coldNotes) || progress.coldNotes.length === 0) return [];
  const signSet = unlockedSigns ? new Set(unlockedSigns) : null;
  return progress.coldNotes
    .filter(n => {
      if (!n || !n.id || !Array.isArray(n.outlines) || !n.outlines.length) return false;
      const age = nowMs - (Number(n.writtenAt) || 0);
      if (age < minAgeMs) return false;
      if ((Number(n.lastReadAt) || 0) >= (Number(n.writtenAt) || 0)) return false;
      if (signSet) {
        return n.outlines.every(oid => {
          if (CURRICULUM.isSign(oid)) return signSet.has(oid);
          const reqs = CURRICULUM.getReqs(oid);
          return reqs.length > 0 && reqs.every(r => signSet.has(r));
        });
      }
      return true;
    })
    .sort((a, b) => (a.writtenAt || 0) - (b.writtenAt || 0));
}

export function markColdNoteTranscribed(progress, id, nowMs = Date.now()) {
  if (!Array.isArray(progress?.coldNotes) || !id) return false;
  const entry = progress.coldNotes.find(n => n.id === id);
  if (!entry) return false;
  entry.lastReadAt = Math.max(nowMs, (Number(entry.writtenAt) || 0) + 1);
  return true;
}

export function pickPostSprintFormResetTarget(sprintLog = [], { minAccThreshold = 78, targetAcc = 85 } = {}) {
  if (!Array.isArray(sprintLog) || sprintLog.length === 0) return null;
  const byId = new Map();
  for (const item of sprintLog) {
    if (!item || !item.id || item.id === '/') continue;
    const acc = Number(item.accuracy);
    if (!Number.isFinite(acc)) continue;
    const cur = byId.get(item.id) || { sum: 0, count: 0 };
    cur.sum += acc;
    cur.count += 1;
    byId.set(item.id, cur);
  }
  let worst = null;
  for (const [id, stat] of byId.entries()) {
    const avgAcc = Math.round(stat.sum / Math.max(1, stat.count));
    if (avgAcc < minAccThreshold && (!worst || avgAcc < worst.avgAcc)) {
      worst = { id, avgAcc, attempts: stat.count, targetAcc };
    }
  }
  return worst;
}
