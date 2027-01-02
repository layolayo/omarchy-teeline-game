// =============================================================================
// TEELINE PRESS — INK-TRAIL GAME WORLD MAP & SIDE-QUESTS UI (#27)
// Standalone UI module rendering the SVG fountain-pen ink trail, 5 Worlds,
// and 4 branching Side-Quests with full Omarchy live theme reactivity.
// =============================================================================

import { CURRICULUM, SIGN_ORDER, MINIMAL_PAIRS, PROGRESSION_MATRIX, MASTER_REPS, WORD_READY_REPS, UNLOCK_REPS } from './curriculum.js';
import { getConstructGroupsForWorld, getFloorShapeCoverage, getBossSpec, BLIND_EXAM_MIN_ACC, WORLD_SIGN_BATCHES } from './learning-engine.js';

export const SPEED_TIERS = [
  { id: 0, code: 'DRAFT',     rank: 'Draft',      label: 'Draft (Untimed)',            short: 'Draft',         targetWpm: 0,   speedMult: 1.0,  timed: false, minAcc: 0,  stars: 0 },
  { id: 1, code: 'BRIEF',     rank: 'Brief',      label: '★ Brief · 20 WPM',           short: '★ 20 WPM',      targetWpm: 20,  speedMult: 0.65, timed: true,  minAcc: 80, stars: 1 },
  { id: 2, code: 'COLUMN',    rank: 'Column',     label: '★★ Column · 40 WPM',         short: '★★ 40 WPM',     targetWpm: 40,  speedMult: 0.85, timed: true,  minAcc: 82, stars: 2 },
  { id: 3, code: 'BYLINE',    rank: 'Byline',     label: '★★★ Byline · 60 WPM',        short: '★★★ 60 WPM',    targetWpm: 60,  speedMult: 1.05, timed: true,  minAcc: 85, stars: 3 },
  { id: 4, code: 'SCOOP',     rank: 'Scoop',      label: '★★★★ Scoop · 80 WPM',        short: '★★★★ 80 WPM',   targetWpm: 80,  speedMult: 1.35, timed: true,  minAcc: 90, stars: 4 },
  { id: 5, code: 'FRONTPAGE', rank: 'Front Page', label: '★★★★★ Front Page · 100 WPM', short: '★★★★★ 100 WPM', targetWpm: 100, speedMult: 1.75, timed: true,  minAcc: 95, stars: 5 },
];

export const READ_SPEED_TIERS = [
  { id: 0, code: 'DRAFT',     rank: 'Draft',      label: 'Draft (Untimed Read)',        short: 'Draft',          targetWpm: 0,  speedMult: 1.0, timed: false, minAcc: 0,  stars: 0 },
  { id: 1, code: 'BRIEF',     rank: 'Brief',      label: '★ Brief · 25 DWPM',           short: '★ 25 DWPM',      targetWpm: 25, speedMult: 1.0, timed: true,  minAcc: 85, stars: 1 },
  { id: 2, code: 'COLUMN',    rank: 'Column',     label: '★★ Column · 40 DWPM',         short: '★★ 40 DWPM',     targetWpm: 40, speedMult: 1.0, timed: true,  minAcc: 88, stars: 2 },
  { id: 3, code: 'BYLINE',    rank: 'Byline',     label: '★★★ Byline · 55 DWPM',        short: '★★★ 55 DWPM',    targetWpm: 55, speedMult: 1.0, timed: true,  minAcc: 90, stars: 3 },
  { id: 4, code: 'SCOOP',     rank: 'Scoop',      label: '★★★★ Scoop · 75 DWPM',        short: '★★★★ 75 DWPM',   targetWpm: 75, speedMult: 1.0, timed: true,  minAcc: 93, stars: 4 },
  { id: 5, code: 'FRONTPAGE', rank: 'Front Page', label: '★★★★★ Front Page · 95 DWPM',  short: '★★★★★ 95 DWPM',  targetWpm: 95, speedMult: 1.0, timed: true,  minAcc: 96, stars: 5 },
];

export function getSpeedTiersForRoom(roomNum) {
  return Number(roomNum) === 3 ? READ_SPEED_TIERS : SPEED_TIERS;
}

export const WORLD_NODES = [
  {
    id: 'w1',
    num: 1,
    name: 'Floor 1 · Copy Desk',
    shortName: 'Floor 1',
    sub: 'T · D · H · P · R · TH — Basement Copy Desk · Editor: Arthur "Red-Pen" Pendelton',
    signs: SIGN_ORDER.slice(0, 6),
    stageIdx: 0, // Cumulative Course (starts with Beat 1)
    x: 84, y: 158,
    isUnlocked: () => true,
    isComplete: (getSkill, progress) => getWorldProgress('w1', getSkill, progress).isComplete,
  },
  {
    id: 'w2',
    num: 2,
    name: 'Floor 2 · Junior Reporters',
    shortName: 'Floor 2',
    sub: '+ C · S · M · N · W · SH · L — Curves & Arches · Editor: Evelyn Vance',
    signs: SIGN_ORDER.slice(6, 13),
    stageIdx: 0,
    x: 222, y: 92,
    isUnlocked: (getSkill, progress) => !!progress?.blindExams?.w1?.passed || (progress?.miniBosses?.w2?.length > 0) || getWorldProgress('w1', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w2', getSkill, progress).isComplete,
  },
  {
    id: 'w3',
    num: 3,
    name: 'Floor 3 · Features & News',
    shortName: 'Floor 3',
    sub: '+ B · F · G · J · Q · Z · CH · WH — Loops & Digraphs · Editor: H. Grimshaw',
    signs: SIGN_ORDER.slice(13, 21),
    stageIdx: 0,
    x: 372, y: 162,
    isUnlocked: (getSkill, progress) => !!progress?.blindExams?.w2?.passed || (progress?.miniBosses?.w3?.length > 0) || getWorldProgress('w2', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w3', getSkill, progress).isComplete,
  },
  {
    id: 'w4',
    num: 4,
    name: 'Floor 4 · Chief Sub’s Floor',
    shortName: 'Floor 4',
    sub: '+ A · E · I · O · U · K · V · X · Y — Full Alphabet · Editor: Sir Nigel Sterling',
    signs: SIGN_ORDER.slice(21, 30),
    stageIdx: 0,
    x: 516, y: 94,
    isUnlocked: (getSkill, progress) => !!progress?.blindExams?.w3?.passed || (progress?.miniBosses?.w4?.length > 0) || getWorldProgress('w3', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w4', getSkill, progress).isComplete,
  },
  {
    id: 'w5',
    num: 5,
    name: 'Floor 5 · Editor’s Office',
    shortName: 'Top Floor',
    sub: 'Blends, Affixes & Specials — Top Floor Editorial Suite · The Editor-in-Chief',
    signs: SIGN_ORDER,
    stageIdx: 0,
    x: 642, y: 156,
    isUnlocked: (getSkill, progress) => !!progress?.blindExams?.w4?.passed || (progress?.miniBosses?.w5?.length > 0) || getWorldProgress('w4', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w5', getSkill, progress).isComplete,
  },
];

export const SIDE_QUESTS = [
  {
    id: 'sq_readback',
    parentId: 'w2',
    kind: 'readback',
    badge: 'TRAINING ROOM · READING',
    name: 'Sub-Editor Read-Back',
    shortName: 'Read-Back',
    sub: 'Pure cold-reading: single outlines → 2-word pairs → statements → sentences',
    stageIdx: 4,
    x: 256, y: 214,
    colourVar: '--green',
    isUnlocked: (getSkill, progress) => !!(progress?.miniBosses?.w1?.includes(2)) || SIGN_ORDER.slice(0, 6).every(s => getSkill(s).reps >= UNLOCK_REPS),
  },
  {
    id: 'sq_homograph',
    parentId: 'w3',
    kind: 'homograph_hunter',
    badge: 'TRAINING ROOM · HOMOGRAPHS',
    name: 'Homograph Desk',
    shortName: 'Homographs',
    sub: 'Practise sibling words sharing one outline (HAT · HAD · HIT · HOT)',
    stageIdx: 0,
    x: 418, y: 52,
    colourVar: '--cyan',
    isUnlocked: (getSkill) => getSkill('HAT').reps >= 1 || getSkill('H').reps >= 2,
  },
  {
    id: 'sq_distinguish',
    parentId: 'w4',
    kind: 'distinguishing_pairs',
    badge: 'TRAINING ROOM · VOWEL TRAPS',
    name: 'Distinguishing Pairs',
    shortName: 'Distinguishing',
    sub: 'NCTJ vowel-indicator traps: ACCEPT/EXCEPT, ADAPT/ADOPT, AFFECT/EFFECT, QUIET/QUITE',
    stageIdx: 0,
    x: 516, y: 52,
    colourVar: '--yellow',
    isUnlocked: () => true,
  },
  {
    id: 'sq_wire',
    parentId: 'w5',
    kind: 'press_wire',
    badge: 'TRAINING ROOM · ARCADE',
    name: '100 WPM Press Wire',
    shortName: '100 WPM Wire',
    sub: 'Endless timed speed-run across all 30 signs & full vocabulary',
    stageIdx: 5,
    x: 618, y: 46,
    colourVar: '--red',
    isUnlocked: () => true,
  },
];

// Floor 6: Optional Specialist Desk Offices — unlocked after defeating The Editor-in-Chief on Floor 5!
export const SPECIALIST_BEATS = [
  { id: 'beat_court',    parentId: 'w5', requiresParentComplete: true, domain: 'court',    kind: 'beat_court',    badge: 'FLOOR 6 · COURT & LAW',      name: 'Court & Law Desk',          shortName: 'Court & Law',    sub: 'Solicitor, barrister, prosecution, custody, inquest, coroner & distinguishing pairs', stageIdx: 5 },
  { id: 'beat_council',  parentId: 'w5', requiresParentComplete: true, domain: 'council',  kind: 'beat_council',  badge: 'FLOOR 6 · COUNCIL & UK',     name: 'Council & UK Geography',    shortName: 'Council & UK',   sub: 'Parliament, minister, budget, England, Scotland, Wales, London, Manchester & Cardiff', stageIdx: 5 },
  { id: 'beat_business', parentId: 'w5', requiresParentComplete: true, domain: 'business', kind: 'beat_business', badge: 'FLOOR 6 · BUSINESS & MONEY', name: 'Business & Figures Desk',   shortName: 'Business',       sub: 'Finance, insurance, balance, pounds, dollars, million, billion & corporate briefs',   stageIdx: 5 },
  { id: 'beat_cfactor',  parentId: 'w5', requiresParentComplete: true, domain: 'cfactor',  kind: 'beat_cfactor',  badge: 'FLOOR 6 · THE C FACTOR',     name: 'The C Factor & Numbers',    shortName: 'C Factor',       sub: 'Ann Dix CM/CN/CNV/-NCE shortcuts (common, convention, convince) & figure scales',     stageIdx: 5 },
  { id: 'beat_medical',  parentId: 'w5', requiresParentComplete: true, domain: 'medical',  kind: 'beat_medical',  badge: 'FLOOR 6 · HEALTH & MEDICAL', name: 'Health & Medical Desk',     shortName: 'Medical',        sub: 'Hospital, patient, surgery, doctor, nurse, ambulance, treatment, vaccine & diagnosis', stageIdx: 5 },
  { id: 'beat_science',  parentId: 'w5', requiresParentComplete: true, domain: 'science',  kind: 'beat_science',  badge: 'FLOOR 6 · SCIENCE & TECH',   name: 'Science & Tech Desk',       shortName: 'Science & Tech', sub: 'Climate, energy, virus, radar, software, research & digital reporting',                stageIdx: 5 },
  { id: 'beat_sport',    parentId: 'w5', requiresParentComplete: true, domain: 'sport',    kind: 'beat_sport',    badge: 'FLOOR 6 · SPORT',            name: 'Sport Desk',                shortName: 'Sport',          sub: 'Match, league, stadium, tournament, captain, trophy & championship copy',              stageIdx: 5 },
];

export function getAllMapNodes() {
  return [...WORLD_NODES, ...SIDE_QUESTS, ...SPECIALIST_BEATS];
}

export function getMapNodeById(id) {
  return getAllMapNodes().find(n => n.id === id) || WORLD_NODES[0];
}

function getWorldWordPool(worldNum) {
  if (worldNum === 5) {
    return CURRICULUM.words.filter(w => w.featureTag === 'blend' || w.featureTag === 'affix' || !!w.specialHint);
  }
  return CURRICULUM.words.filter(w => w.tier === worldNum);
}

function getWorldMechanicSpec(worldNum) {
  if (worldNum === 1) {
    const pool = CURRICULUM.words.filter(w => w.tier === 1 && w.disjoined);
    return { short: 'Disjoins', full: 'R/T & R/D Disjoins', pool, target: Math.min(12, pool.length), fallbackExamples: ['PART', 'HARD', 'REPORT', 'THIRD'] };
  }
  if (worldNum === 2) {
    const pool = CURRICULUM.words.filter(w => w.tier === 2 && (w.tokenCount || 0) >= 3);
    return { short: 'Curves', full: 'Sweeping Curves & Joins', pool, target: Math.min(20, pool.length), fallbackExamples: ['NEWS', 'CLASS', 'LOCAL', 'PRESS', 'STORY'] };
  }
  if (worldNum === 3) {
    const pool = CURRICULUM.words.filter(w => w.tier === 3 && (w.tokenCount || 0) >= 2);
    return { short: 'Digraphs', full: 'Descenders & H-Digraphs', pool, target: Math.min(20, pool.length), fallbackExamples: ['JUDGE', 'QUITE', 'CHECK', 'WHAT', 'ZERO'] };
  }
  if (worldNum === 4) {
    const pool = CURRICULUM.words.filter(w => w.tier === 4 && (w.tokenCount || 0) >= 2);
    return { short: 'Vowels', full: 'Vowels & Rare Outlines', pool, target: Math.min(20, pool.length), fallbackExamples: ['VERY', 'EXTRA', 'BOX', 'RAY', 'WORK'] };
  }
  const pool = CURRICULUM.words.filter(w => !!w.specialHint);
  return { short: 'Specials', full: 'NCTJ Special Outlines', pool, target: Math.min(25, pool.length), fallbackExamples: ['PUBLIC', 'GENERAL', 'GOVERNMENT', 'PEOPLE', 'BECAUSE'] };
}

function getWorldFluencySpec(worldNum, progress) {
  const rs = progress?.readStats || { singles: 0, pairs: 0, statements: 0, sentences: 0 };
  if (worldNum === 1) return { short: 'Cold-Read', full: 'Cold-Read Desk · Pairs', done: (rs.pairs || 0), target: 8, sub: 'Notebook · Red hat · Her hat', detail: 'Pure reading desk: decode single signs and 2-word pairs from your shorthand pad', passReq: 'Transcribe 8 two-word pairs cleanly' };
  if (worldNum === 2) return { short: 'Cold-Read', full: 'Cold-Read Desk · Statements', done: (rs.statements || 0), target: 10, sub: 'Notebook · Read the news', detail: 'Pure reading desk: decode 3-word statements from your shorthand pad', passReq: 'Transcribe 10 three-word statements cleanly' };
  if (worldNum === 3) return { short: 'Cold-Read', full: 'Cold-Read Desk · Clauses', done: (rs.statements || 0), target: 16, sub: 'Notebook · In the city court', detail: 'Pure reading desk: decode 3-word newsroom clauses from your shorthand pad', passReq: 'Transcribe 16 three-word clauses cleanly' };
  if (worldNum === 4) return { short: 'Cold-Read', full: 'Cold-Read Desk · Sentences', done: (rs.sentences || 0), target: 8, sub: 'Notebook · 4+ words + / stop', detail: 'Pure reading desk: transcribe 4–6 word sentences ending with Butler’s / full stop', passReq: 'Transcribe 8 full sentences cleanly' };
  return { short: 'Cold-Read', full: 'Cold-Read Desk · Full Copy', done: (rs.sentences || 0), target: 15, sub: 'Notebook · Full copy', detail: 'Pure reading desk: transcribe full newsroom sentences with blends, affixes & specials', passReq: 'Transcribe 15 full newsroom sentences' };
}

// Stage Readiness & Review Gate (#44): checks if any prerequisite signs/words have active lapses before advancing
export function checkStageReadiness(worldId, getSkill, progress) {
  const w = WORLD_NODES.find(n => n.id === worldId) || WORLD_NODES[0];
  const signSet = new Set(w.signs);
  const reviewItems = [];
  const reit = progress?.reiterate || {};
  for (const [id, rem] of Object.entries(reit)) {
    if ((Number(rem) || 0) <= 0) continue;
    if (signSet.has(id) || (CURRICULUM.isWord(id) && CURRICULUM.get(id)?.tier === w.num)) {
      reviewItems.push(id);
    }
  }
  const mem = progress?.memory || {};
  for (const sid of w.signs) {
    const ch = mem[sid]?.write;
    if (ch && ch.lapses > 0 && ch.stability < 3.5 && getSkill(sid).reps < UNLOCK_REPS && !reviewItems.includes(sid)) {
      reviewItems.push(sid);
    }
  }
  return {
    ready: reviewItems.length === 0,
    needsReview: reviewItems.length > 0,
    reviewItems: reviewItems.slice(0, 5),
  };
}

export function getWorldProgress(worldId, getSkill, progress) {
  const idx = WORLD_NODES.findIndex(w => w.id === worldId);
  const w = idx >= 0 ? WORLD_NODES[idx] : WORLD_NODES[0];
  const nextW = idx >= 0 && idx + 1 < WORLD_NODES.length ? WORLD_NODES[idx + 1] : null;
  const reqSignReps = PROGRESSION_MATRIX.signOff.reqSignReps;
  const neededSigns = w.signs.length;
  const signStates = w.signs.map(s => ({ id: s, done: getSkill(s).reps >= reqSignReps, reps: getSkill(s).reps }));
  const doneSigns = signStates.filter(s => s.done).length;

  // Per-room 2-3 letter Sign Batches (Floor 5 Office 1 requires 15 distinct blind brief/sign reviews so it never auto-completes!)
  const f5Reviewed = Array.isArray(progress?.f5BriefReviewIds) ? progress.f5BriefReviewIds.length : 0;
  const signBatches = (WORLD_SIGN_BATCHES[w.num] || [{ num: 1, signs: w.signs, cap: 30 }]).map((b, bIdx) => {
    const states = b.signs.map(s => ({ id: s, done: getSkill(s).reps >= reqSignReps, reps: getSkill(s).reps }));
    if (w.num === 5) {
      const target = 15;
      const doneCount = Math.min(target, f5Reviewed);
      return { ...b, displayNum: bIdx + 1, states, done: doneCount, target, ready: doneCount >= target };
    }
    const doneCount = states.filter(s => s.done).length;
    return { ...b, displayNum: bIdx + 1, states, done: doneCount, target: b.signs.length, ready: doneCount >= b.signs.length };
  });

  // Stage 2: Construct Group Mastery (#45 — driven directly by PROGRESSION_MATRIX)
  const constructs = getConstructGroupsForWorld(w.num, getSkill);
  const doneConstructs = constructs.filter(c => c.done).length;
  const neededConstructs = constructs.length;

  // Stage 3: Multi-Word Fluency (#44)
  const fluency = getWorldFluencySpec(w.num, progress);

  // Progressive Sign-Off sequence: Sign Batches (11 -> 12 -> 1) -> Core Joins (21) -> Mixed Joins (2) -> Cold-Read (3) -> Corner Office (4)
  const readiness = checkStageReadiness(w.id, getSkill, progress);
  const miniCleared = Array.isArray(progress?.miniBosses?.[w.id]) ? progress.miniBosses[w.id] : [];
  const hasCoreOffice = constructs.length >= 4;
  const splitIdx = Math.ceil(constructs.length / 2);
  const coreConstructs = hasCoreOffice ? constructs.slice(0, splitIdx) : constructs;
  const mixedConstructs = hasCoreOffice ? constructs.slice(splitIdx) : [];
  const doneCoreConstructs = coreConstructs.filter(c => c.done).length;
  const doneMixedConstructs = mixedConstructs.filter(c => c.done).length;

  const allSignBatchesCleared = signBatches.every(b => miniCleared.includes(b.num));
  const stage1Done = doneSigns >= neededSigns;
  const coreDone = !hasCoreOffice || doneCoreConstructs >= coreConstructs.length;
  const stage2Done = doneConstructs >= neededConstructs;
  const stage3Done = fluency.done >= fluency.target;
  const bossDefeated = !!progress?.blindExams?.[w.id]?.passed;
  const bossBestAcc = progress?.blindExams?.[w.id]?.bestAcc || 0;

  let nextBoss = null;
  const coreDisp = signBatches.length + 1;
  const mixedDisp = signBatches.length + (hasCoreOffice ? 2 : 1);
  const readDisp = signBatches.length + (hasCoreOffice ? 3 : 2);
  const cornerDisp = signBatches.length + (hasCoreOffice ? 4 : 3);
  // Progressive Floor Sign-Off speed floor: Floor 1 starts untimed (Studio), Floor 2 = 20 WPM, Floors 3-4 = 40 WPM, Floor 5 = 60 WPM!
  const floorBaseSpeedTier = w.num <= 1 ? 0 : (w.num === 2 ? 1 : (w.num <= 4 ? 2 : 3));
  if (!bossDefeated) {
    // Check Sign Batches in strict order (11 -> 12 -> 1)
    if (readiness.ready) {
      let prevSignCleared = true;
      for (const b of signBatches) {
        if (prevSignCleared && b.ready && !miniCleared.includes(b.num)) {
          nextBoss = { ...getBossSpec(w.num, b.num), worldId: w.id, roomSigns: b.signs, displayNum: b.displayNum, speedTierId: floorBaseSpeedTier, isInitialSignOff: true };
          break;
        }
        if (!miniCleared.includes(b.num)) { prevSignCleared = false; break; }
      }
      if (!nextBoss && allSignBatchesCleared) {
        if (hasCoreOffice && coreDone && !miniCleared.includes(21)) nextBoss = { ...getBossSpec(w.num, 21), worldId: w.id, displayNum: coreDisp, speedTierId: floorBaseSpeedTier, isInitialSignOff: true };
        else if ((hasCoreOffice ? (miniCleared.includes(21) && doneMixedConstructs >= mixedConstructs.length) : stage2Done) && !miniCleared.includes(2)) nextBoss = { ...getBossSpec(w.num, 2), worldId: w.id, displayNum: mixedDisp, speedTierId: floorBaseSpeedTier, isInitialSignOff: true };
      }
    }
    // Cold-Read Office (3) is pen-locked: never let a stale writing-channel reiterate block The Proofreader Sign-Off once 100% is hit!
    if (!nextBoss && allSignBatchesCleared && stage3Done && miniCleared.includes(2) && !miniCleared.includes(3)) {
      nextBoss = { ...getBossSpec(w.num, 3), worldId: w.id, displayNum: readDisp, speedTierId: floorBaseSpeedTier, isInitialSignOff: true };
    }
    // Corner Office (4) opens as soon as all prior offices (1..readDisp) are signed off —
    // anchored on miniCleared so existing saves are never locked out when construct targets evolve!
    if (!nextBoss && allSignBatchesCleared && (!hasCoreOffice || miniCleared.includes(21)) && miniCleared.includes(2) && miniCleared.includes(3)) {
      nextBoss = { ...getBossSpec(w.num, 4), worldId: w.id, displayNum: cornerDisp, speedTierId: floorBaseSpeedTier, isInitialSignOff: true };
    }
  }
  const priorOfficesCleared = allSignBatchesCleared && (!hasCoreOffice || miniCleared.includes(21)) && miniCleared.includes(2) && miniCleared.includes(3);
  const bossReady = !!(nextBoss && nextBoss.isWorldBoss);
  const complete = stage1Done && (stage2Done || priorOfficesCleared) && stage3Done && readiness.ready && bossDefeated;
  const p1 = Math.min(1, doneSigns / Math.max(1, neededSigns));
  const p2 = Math.min(1, doneConstructs / Math.max(1, neededConstructs));
  const p3 = Math.min(1, fluency.done / Math.max(1, fluency.target));
  const p4 = bossDefeated ? 1 : 0;
  const pct = complete ? 100 : Math.min(99, Math.round(((p1 + p2 + p3 + p4) / 4) * 100));
  return {
    worldNum: w.num,
    name: w.shortName,
    doneSigns,
    neededSigns,
    totalSigns: w.signs.length,
    reqSignReps,
    signBatches,
    constructs,
    hasCoreOffice,
    coreConstructs,
    mixedConstructs,
    doneCoreConstructs,
    doneMixedConstructs,
    doneConstructs,
    neededConstructs,
    // Keep doneWords/neededWords aliases for HUD bar backwards compatibility
    doneWords: doneConstructs,
    neededWords: neededConstructs,
    doneFluency: Math.min(fluency.done, fluency.target),
    neededFluency: fluency.target,
    miniCleared,
    nextBoss,
    bossReady,
    bossDefeated,
    bossBestAcc,
    pct,
    signStates,
    readiness,
    nextWorldName: nextW ? `Floor ${nextW.num}: ${nextW.shortName}` : 'Front-Page Byline',
    isComplete: complete,
  };
}

export function getWorldSubMap(worldId, getSkill, progress) {
  const wp = getWorldProgress(worldId, getSkill, progress);
  const w = WORLD_NODES.find(n => n.id === worldId) || WORLD_NODES[0];
  const fluency = getWorldFluencySpec(w.num, progress);
  const fb = getBossSpec(w.num, 4);
  const mb21 = getBossSpec(w.num, 21);
  const mb2 = getBossSpec(w.num, 2);
  const mb3 = getBossSpec(w.num, 3);

  const fmtConstructs = list => list.map(c => `${c.done ? '✓' : '·'} ${c.name} (${c.proven}/${c.target})`).join(' · ');
  const shortConstructs = list => list.slice(0, 2).map(c => c.name.split(' ')[0]).join(' · ') + (list.length > 2 ? ' …' : '');

  const steps = [];
  let disp = 1;
  let prevDone = true;
  for (const b of wp.signBatches) {
    const mbSign = { ...getBossSpec(w.num, b.num), roomSigns: b.signs };
    const bDone = prevDone && wp.miniCleared.includes(b.num);
    const titleTxt = w.num === 5 ? 'Sign Review' : b.signs.join(' · ');
    steps.push({
      num: b.num,
      displayNum: disp,
      title: titleTxt,
      roomLabel: `OFFICE ${disp} · ${w.num === 5 ? 'SIGN REVIEW' : `SIGNS ${titleTxt}`}`,
      fullTitle: `${titleTxt} + ${mbSign.name} (${mbSign.hp} quotes)`,
      done: b.done,
      target: b.target,
      signs: b.signs,
      cumulativeSignCap: b.cap,
      sub: prevDone ? b.signs.join(' · ') : `Locked — finish Office ${disp - 1} first`,
      learns: w.num === 5 ? 'All 30 Teeline signs mastered' : `Base signs: ${b.signs.join(', ')}`,
      passReq: `Master ${titleTxt} (${wp.reqSignReps}/${wp.reqSignReps} ★), then pass ${mbSign.name} (${mbSign.hp} blind) to open Office ${disp + 1}`,
      boss: mbSign,
      bossReady: prevDone && b.ready && wp.readiness.ready && !wp.miniCleared.includes(b.num),
      bossDefeated: wp.miniCleared.includes(b.num),
      status: bDone ? 'done' : (prevDone ? 'active' : 'locked'),
      required: true,
    });
    prevDone = bDone;
    disp++;
  }

  const step1Done = prevDone;
  const coreDone = !wp.hasCoreOffice || (step1Done && wp.miniCleared.includes(21));
  const step2Done = coreDone && wp.miniCleared.includes(2);
  const step3Done = step2Done && wp.miniCleared.includes(3);
  const step4Done = wp.bossDefeated;

  const sumProven = list => list.reduce((s, c) => s + Math.min(c.target, c.proven), 0);
  const sumTarget = list => list.reduce((s, c) => s + Math.max(1, c.target), 0);

  if (wp.hasCoreOffice) {
    const dCore = disp++;
    const dMixed = disp++;
    const coreWordsDone = sumProven(wp.coreConstructs);
    const coreWordsTarget = sumTarget(wp.coreConstructs);
    const mixedWordsDone = sumProven(wp.mixedConstructs);
    const mixedWordsTarget = sumTarget(wp.mixedConstructs);
    steps.push(
      {
        num: 21,
        displayNum: dCore,
        title: w.num === 5 ? 'Blends & Affixes' : 'Core Joins',
        roomLabel: `OFFICE ${dCore} · ${w.num === 5 ? 'BLENDS' : 'CORE JOINS'}`,
        fullTitle: `${w.num === 5 ? 'Blends & Affixes' : 'Core Joins'} + ${mb21.name} (${mb21.hp} quotes)`,
        done: coreWordsDone,
        target: coreWordsTarget,
        sub: step1Done ? shortConstructs(wp.coreConstructs) : `Locked — finish Office ${dCore - 1} first`,
        learns: fmtConstructs(wp.coreConstructs),
        constructIds: wp.coreConstructs.map(c => c.id),
        passReq: `Prove ${coreWordsTarget} core join words across ${wp.coreConstructs.length} groups, then pass ${mb21.name} (${mb21.hp} blind) to open Office ${dMixed}`,
        boss: mb21,
        bossReady: step1Done && wp.doneCoreConstructs >= wp.coreConstructs.length && wp.readiness.ready && !wp.miniCleared.includes(21),
        bossDefeated: wp.miniCleared.includes(21),
        status: coreDone ? 'done' : (step1Done ? 'active' : 'locked'),
        required: true,
      },
      {
        num: 2,
        displayNum: dMixed,
        title: w.num === 5 ? 'Specials & Pairs' : 'Mixed Joins',
        roomLabel: `OFFICE ${dMixed} · ${w.num === 5 ? 'SPECIALS' : 'MIXED JOINS'}`,
        fullTitle: `${w.num === 5 ? 'Specials & Pairs' : 'Mixed Joins'} + ${mb2.name} (${mb2.hp} quotes)`,
        done: mixedWordsDone,
        target: mixedWordsTarget,
        sub: coreDone ? shortConstructs(wp.mixedConstructs) : `Locked — finish Office ${dCore} first`,
        learns: fmtConstructs(wp.mixedConstructs),
        constructIds: wp.mixedConstructs.map(c => c.id),
        passReq: `Prove ${mixedWordsTarget} mixed words across ${wp.mixedConstructs.length} groups, then pass ${mb2.name} (${mb2.hp} blind) to open Office ${disp}`,
        boss: mb2,
        bossReady: coreDone && wp.doneMixedConstructs >= wp.mixedConstructs.length && wp.readiness.ready && !wp.miniCleared.includes(2),
        bossDefeated: wp.miniCleared.includes(2),
        status: step2Done ? 'done' : (coreDone ? 'active' : 'locked'),
        required: true,
      },
    );
  } else {
    const dCon = disp++;
    steps.push({
      num: 2,
      displayNum: dCon,
      title: 'Constructs',
      roomLabel: `OFFICE ${dCon} · CONSTRUCTS`,
      fullTitle: `Constructs + ${mb2.name} (${mb2.hp} quotes)`,
      done: wp.doneConstructs,
      target: wp.neededConstructs,
      sub: step1Done ? shortConstructs(wp.constructs) : `Locked — finish Office ${dCon - 1} first`,
      learns: fmtConstructs(wp.constructs),
      constructIds: wp.constructs.map(c => c.id),
      passReq: `Prove all ${wp.neededConstructs} construct groups, then pass ${mb2.name} (${mb2.hp} blind) to open Office ${disp}`,
      boss: mb2,
      bossReady: step1Done && wp.doneConstructs >= wp.neededConstructs && !wp.miniCleared.includes(2),
      bossDefeated: wp.miniCleared.includes(2),
      status: step2Done ? 'done' : (step1Done ? 'active' : 'locked'),
      required: true,
    });
  }

  const readDisp = disp++;
  const bossDisp = disp++;
  steps.push(
    {
      num: 3,
      displayNum: readDisp,
      title: fluency.short,
      roomLabel: `OFFICE ${readDisp} · ${fluency.short.toUpperCase()}`,
      fullTitle: `${fluency.full} + ${mb3.name} (${mb3.hp} quotes)`,
      done: wp.doneFluency,
      target: wp.neededFluency,
      sub: step2Done ? fluency.sub : `Locked — finish Office ${readDisp - 1} first`,
      learns: fluency.detail,
      passReq: `${fluency.passReq}, then pass ${mb3.name} (${mb3.hp} cold-read) to open Corner Office`,
      boss: mb3,
      bossReady: step2Done && wp.doneFluency >= wp.neededFluency && !wp.miniCleared.includes(3),
      bossDefeated: wp.miniCleared.includes(3),
      status: step3Done ? 'done' : (step2Done ? 'active' : 'locked'),
      required: true,
    },
    {
      num: 4,
      displayNum: bossDisp,
      title: w.num === 5 ? 'Editor’s Office' : 'Corner Office',
      roomLabel: w.num === 5 ? 'CORNER OFFICE · EDITOR' : 'CORNER OFFICE · SIGN-OFF',
      fullTitle: `${fb.name} (${fb.hp} quotes · ${fb.lives} ✕ strikes)`,
      done: step4Done ? 1 : 0,
      target: 1,
      sub: step4Done ? `Signed off (${wp.bossBestAcc}%)` : (wp.bossReady ? 'Door open — prove yourself!' : `Locked — finish Offices 1–${readDisp}`),
      learns: `${fb.role} — novel words from all Floor ${w.num} constructs, zero guide lines!`,
      passReq: `Pass ${fb.name} (${fb.hp} quotes, ${BLIND_EXAM_MIN_ACC}%+ accuracy) to take the lift to ${wp.nextWorldName}`,
      boss: fb,
      bossReady: wp.bossReady && !step4Done,
      bossDefeated: step4Done,
      status: step4Done ? 'done' : (wp.bossReady ? 'active' : 'locked'),
      required: true,
    },
  );
  return { wp, steps };
}

export function getSubLevelEarnedStars(worldId, subLevelNum, progress) {
  const rec = progress?.subLevelMedals?.[worldId];
  if (!rec) return 0;
  let best = 0;
  for (const tierId of [1, 2, 3, 4, 5]) {
    if (Array.isArray(rec[tierId]) && rec[tierId].includes(subLevelNum)) best = tierId;
  }
  return best;
}

// 2-Capstone Floor Medal: Corner Office (4 = Writing WPM) + Cold-Read Desk (3 = Transcription DWPM)!
// Eliminates 35-replay grind across 5/6/7-office floors while preserving optional per-office stars.
export const FLOOR_MEDAL_ROOMS = [4, 3];

export function getClearedSubLevelsForSpeed(worldId, speedTierId, progress) {
  const arr = progress?.subLevelMedals?.[worldId]?.[speedTierId];
  return Array.isArray(arr) ? arr.filter(n => FLOOR_MEDAL_ROOMS.includes(n)) : [];
}

export function getNextSubLevelForSpeed(worldId, speedTierId, progress) {
  const cleared = getClearedSubLevelsForSpeed(worldId, speedTierId, progress);
  for (const n of FLOOR_MEDAL_ROOMS) {
    if (!cleared.includes(n)) return n;
  }
  return FLOOR_MEDAL_ROOMS[0];
}

// Per-room auto-upgrade (#49, #52): once a room is cleared in Studio, replaying it auto-steps 20 -> 40 -> 60 -> 80 -> 100 WPM!
export function getNextRoomSpeedTier(worldId, roomNum, isRoomDone, progress) {
  if (!isRoomDone) return 0;
  const stars = getSubLevelEarnedStars(worldId, roomNum, progress);
  return Math.min(5, stars + 1);
}

// Permanent floor pass check: once a Floor's Corner Office Boss is defeated, Speed Tiers, Lift doors & Floor 6 never re-lock!
function hasFloorPassed(worldId, getSkill, progress) {
  return !!progress?.blindExams?.[worldId]?.passed || getWorldProgress(worldId, getSkill, progress).isComplete;
}

// Speed tiers unlock sequentially (0..5), with Floor Medal = lowest star cleared across both capstones (#43, #52)
export function getMaxUnlockedSpeedTier(worldId, getSkill, progress) {
  if (!hasFloorPassed(worldId, getSkill, progress)) return 0;
  const earnedMedal = progress?.worldMedals?.[worldId] || 0;
  return Math.min(5, earnedMedal + 1);
}

export function recordSubLevelSpeedClear(progress, worldId, speedTierId, subLevelNum, { achievedWpm = 0, avgAcc = 100 } = {}) {
  if (!progress.subLevelMedals || typeof progress.subLevelMedals !== 'object') progress.subLevelMedals = {};
  if (!progress.subLevelMedals[worldId] || typeof progress.subLevelMedals[worldId] !== 'object') progress.subLevelMedals[worldId] = {};

  // Automatic skip-ahead credit (#52): hitting a higher WPM/DWPM + accuracy awards all lower tiers in one go!
  const tiers = getSpeedTiersForRoom(subLevelNum);
  let highestCredited = speedTierId;
  for (const t of tiers) {
    if (t.id > 0 && achievedWpm >= t.targetWpm && avgAcc >= t.minAcc) {
      highestCredited = Math.max(highestCredited, t.id);
    }
  }

  let newWorldMedal = false;
  let highestAllCleared = 0;
  for (let tid = 1; tid <= highestCredited; tid++) {
    const existing = Array.isArray(progress.subLevelMedals[worldId][tid]) ? progress.subLevelMedals[worldId][tid] : [];
    if (!existing.includes(subLevelNum)) existing.push(subLevelNum);
    existing.sort((a, b) => a - b);
    progress.subLevelMedals[worldId][tid] = existing;
    if (FLOOR_MEDAL_ROOMS.every(n => existing.includes(n))) {
      highestAllCleared = tid;
      if (!progress.worldMedals || typeof progress.worldMedals !== 'object') progress.worldMedals = {};
      if ((progress.worldMedals[worldId] || 0) < tid) {
        progress.worldMedals[worldId] = tid;
        newWorldMedal = true;
      }
    }
  }
  const clearedAtHighest = (progress.subLevelMedals[worldId][highestCredited] || []).filter(n => FLOOR_MEDAL_ROOMS.includes(n));
  return {
    clearedCount: clearedAtHighest.length,
    totalCapstones: FLOOR_MEDAL_ROOMS.length,
    allCleared: highestAllCleared >= highestCredited && highestCredited > 0,
    earnedMedalTier: highestAllCleared,
    newWorldMedal,
    highestCredited,
  };
}

let _bossClipSeq = 0;

// =============================================================================
// EVOLVING PER-FLOOR BOSS & MINI-BOSS SVG EMBLEMS (#47)
// Distinct editorial silhouette + floor palette per Floor (1-5) x Stage (1-4)
// =============================================================================
const FLOOR_COLOURS = {
  1: { rim: '#f87171', fill: '#1e293b', accent: '#34d399' }, // Basement: Red-Pen & Green Eyeshade
  2: { rim: '#fbbf24', fill: '#1e293b', accent: '#38bdf8' }, // Bullpen: Brass & Wire Cyan
  3: { rim: '#c084fc', fill: '#1e1b2e', accent: '#f43f5e' }, // Courts: Legal Crimson & Violet
  4: { rim: '#60a5fa', fill: '#172554', accent: '#fbbf24' }, // Westminster: Royal Blue & Gold
  5: { rim: '#facc15', fill: '#1c1917', accent: '#fef08a' }, // Top Floor: Pure Gold & Ink
};

export function renderBossEmblemSvg(worldNum = 1, stageNum = 4, { lowHp = false, size = 34 } = {}) {
  const c = FLOOR_COLOURS[worldNum] || FLOOR_COLOURS[1];
  const skin = worldNum === 2 ? '#f3c6a5' : worldNum === 4 ? '#f6d2b8' : '#efc39f';
  const suit = worldNum === 5 ? '#1c1917' : worldNum === 4 ? '#1e3a8a' : worldNum === 3 ? '#3b1d4a' : '#334155';
  const hair = worldNum === 1 ? '#5c4033' : worldNum === 2 ? '#292524' : worldNum === 3 ? '#64748b' : worldNum === 4 ? '#94a3b8' : '#e2e8f0';
  const browTilt = lowHp ? 1.5 : 0;
  const mouth = lowHp
    ? `<path d="M15.2 23.2c1-1.3 4.6-1.3 5.6 0" fill="none" stroke="#7c2d12" stroke-width="1.4" stroke-linecap="round"/>`
    : `<path d="M15.2 22.6c1.2 0.9 4.4 0.9 5.6 0" fill="none" stroke="#7c2d12" stroke-width="1.4" stroke-linecap="round"/>`;

  // Shoulders, crisp shirt collar, tie & head
  let portrait = `
    <path d="M6 34c1-6 5.5-8 12-8s11 2 12 8z" fill="${suit}"/>
    <polygon points="15,26 18,31 21,26" fill="#f8fafc"/>
    <polygon points="17.2,27.5 18.8,27.5 19.2,34 16.8,34" fill="${c.rim}"/>
    <ellipse cx="18" cy="18.5" rx="7.2" ry="8.2" fill="${skin}"/>
    <circle cx="15.2" cy="18.2" r="1.15" fill="#0f172a"/>
    <circle cx="20.8" cy="18.2" r="1.15" fill="#0f172a"/>
    <line x1="13.5" y1="${15.8 - browTilt}" x2="16.8" y2="${16.2 + browTilt}" stroke="${hair}" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="22.5" y1="${15.8 - browTilt}" x2="19.2" y2="${16.2 + browTilt}" stroke="${hair}" stroke-width="1.3" stroke-linecap="round"/>
    ${mouth}
  `;

  // Distinct Fleet Street character headgear & props per role & floor!
  if (stageNum === 11) {
    // Sign Batch 1: The Apprentice Setter — classic Fleet Street flat press cap + ink smudge
    portrait += `
      <path d="M9.5 15.2c1.2-4.8 15.8-4.8 17 0-4.2-1.4-12.8-1.4-17 0z" fill="#334155" stroke="#94a3b8" stroke-width="0.9"/>
      <path d="M10.5 14.8c4-1.2 11-1.2 16 0.6l-1 1.4c-4.5-1.2-10.5-1.2-14.5-0.4z" fill="#1e293b"/>
      <circle cx="22.8" cy="21.2" r="1.2" fill="#38bdf8" opacity="0.75"/>
    `;
  } else if (stageNum === 12) {
    // Sign Batch 2: The Linotype Operator — brass jeweller's loupe over one eye + strap
    portrait += `
      <path d="M10.8 15c0.8-5.2 13.6-5.2 14.4 0-3-1.4-11.4-1.4-14.4 0z" fill="${hair}"/>
      <line x1="10.2" y1="18.2" x2="25.8" y2="18.2" stroke="#94a3b8" stroke-width="1.2"/>
      <circle cx="20.8" cy="18.2" r="3.1" fill="#0f172a" stroke="#fbbf24" stroke-width="1.4"/>
      <circle cx="20.8" cy="18.2" r="1.5" fill="#38bdf8" opacity="0.55"/>
    `;
  } else if (stageNum === 1) {
    // Stage 1: The Typesetter — green celluloid press eyeshade visor + round spectacles
    portrait += `
      <path d="M10.8 14.8c1-4.8 13.4-4.8 14.4 0" fill="${hair}"/>
      <path d="M9.5 14.8c2.8-2.6 14.2-2.6 17 0l-1.2 2.2c-4-1.6-10.6-1.6-14.6 0z" fill="#10b981" fill-opacity="0.88" stroke="#065f46" stroke-width="0.9"/>
      <circle cx="15.2" cy="18.2" r="2.3" fill="none" stroke="#94a3b8" stroke-width="1"/>
      <circle cx="20.8" cy="18.2" r="2.3" fill="none" stroke="#94a3b8" stroke-width="1"/>
      <line x1="17.5" y1="18.2" x2="18.5" y2="18.2" stroke="#94a3b8" stroke-width="1"/>
    `;
  } else if (stageNum === 21) {
    // Core Joins: The Copy Sub — blue pencil behind ear + crisp collar
    portrait += `
      <path d="M10.8 15c0.8-5.2 13.6-5.2 14.4 0-3-1.4-11.4-1.4-14.4 0z" fill="${hair}"/>
      <line x1="23.5" y1="15.5" x2="30.5" y2="10.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
      <line x1="29.5" y1="11.2" x2="31" y2="10.1" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M13 18.8h4.5M18.5 18.8h4.5" stroke="#94a3b8" stroke-width="1.1"/>
    `;
  } else if (stageNum === 2) {
    // Stage 2: The Sub-Editor — red pencil tucked behind ear + half-moon spectacles
    portrait += `
      <path d="M10.8 15c0.8-5.2 13.6-5.2 14.4 0-3-1.4-11.4-1.4-14.4 0z" fill="${hair}"/>
      <line x1="23.5" y1="15.5" x2="30.5" y2="10.5" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>
      <line x1="29.5" y1="11.2" x2="31" y2="10.1" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M13 18.4h4.4c0 1.8-4.4 1.8-4.4 0zM18.6 18.4H23c0 1.8-4.4 1.8-4.4 0z" fill="rgba(56,189,248,0.22)" stroke="#e2e8f0" stroke-width="0.9"/>
    `;
  } else if (stageNum === 3) {
    // Stage 3: The Proofreader — brass jeweller's magnifying loupe over right eye
    portrait += `
      <path d="M10.8 14.8c1.2-5 13.2-5 14.4 0-4-1.6-10.4-1.6-14.4 0z" fill="${hair}"/>
      <circle cx="21.2" cy="18.2" r="3.4" fill="rgba(56,189,248,0.28)" stroke="#fbbf24" stroke-width="1.6"/>
      <line x1="24.2" y1="18.2" x2="26.2" y2="17.2" stroke="#fbbf24" stroke-width="1.2"/>
    `;
  } else {
    // Stage 4: Floor Editors -> Penthouse Editor-in-Chief
    if (worldNum === 1) {
      // Arthur "Red-Pen" Pendelton: Press trilby hat with white PRESS card + walrus moustache
      portrait += `
        <path d="M9 13.5h18l-2.2-5.5c-2.5-1.5-11.1-1.5-13.6 0z" fill="#475569" stroke="#cbd5e1" stroke-width="0.8"/>
        <rect x="20.5" y="9.2" width="4.4" height="3.2" rx="0.5" fill="#f8fafc" transform="rotate(10 22 10)"/>
        <path d="M13.8 21.4c1.6-1.4 6.8-1.4 8.4 0-1.6 1.2-6.8 1.2-8.4 0z" fill="${hair}"/>
      `;
    } else if (worldNum === 2) {
      // Evelyn Vance: 1950s newsroom bob + cat-eye spectacles + gold earrings
      portrait += `
        <path d="M9.8 19.5c0-7.5 3-11 8.2-11s8.2 3.5 8.2 11c-1.2-2-2.2-4.8-2.4-6.2-3.6 0.8-8 0.8-11.6 0-0.2 1.4-1.2 4.2-2.4 6.2z" fill="${hair}"/>
        <path d="M12.6 17.5l4.6 0.5-0.6 1.8h-3.4zM23.4 17.5l-4.6 0.5 0.6 1.8h3.4z" fill="none" stroke="${c.rim}" stroke-width="1.1"/>
        <circle cx="10.4" cy="21" r="1.2" fill="#fbbf24"/><circle cx="25.6" cy="21" r="1.2" fill="#fbbf24"/>
      `;
    } else if (worldNum === 4) {
      // Sir Nigel Sterling: Bowler hat + brass monocle & chain
      portrait += `
        <path d="M9.5 13.8h17M11.5 13.8c0-6 13-6 13 0z" fill="#1e293b" stroke="#94a3b8" stroke-width="1"/>
        <circle cx="20.8" cy="18.2" r="2.6" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.3"/>
        <path d="M23.4 19c1.2 3 0.8 6-0.6 8" fill="none" stroke="#fbbf24" stroke-width="0.9" stroke-dasharray="1.4 1.2"/>
      `;
    } else if (worldNum === 5) {
      // The Editor-in-Chief: Gold-banded fedora + distinguished silver beard
      portrait += `
        <path d="M8.5 13.5h19l-2.4-5.8c-2.6-1.4-11.6-1.4-14.2 0z" fill="#1c1917" stroke="#facc15" stroke-width="1.1"/>
        <line x1="11.2" y1="12.2" x2="24.8" y2="12.2" stroke="#facc15" stroke-width="1.8"/>
        <path d="M12.5 21.8c1 4.2 10 4.2 11 0-2 1.6-9 1.6-11 0z" fill="#e2e8f0"/>
      `;
    } else {
      // Floor 3 H. Grimshaw: Stern square spectacles & parted greying hair
      portrait += `
        <path d="M10.8 14.8c1.2-5.2 13.2-5.2 14.4 0-4.2-1.4-10.2-1.4-14.4 0z" fill="${hair}"/>
        <rect x="12.8" y="16.4" width="4.4" height="3.2" rx="0.6" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
        <rect x="18.8" y="16.4" width="4.4" height="3.2" rx="0.6" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
        <line x1="17.2" y1="18" x2="18.8" y2="18" stroke="#e2e8f0" stroke-width="1.1"/>
      `;
    }
  }

  const sweat = lowHp
    ? `<path class="boss-sweat" d="M29 9c1.5 2.5 1.5 4 0 4s-1.5-1.5 0-4z" fill="#38bdf8"/><path class="boss-sweat" d="M7 11c1.2 2 1.2 3.3 0 3.3s-1.2-1.3 0-3.3z" fill="#38bdf8"/>`
    : '';

  const clipId = `bp-${worldNum}-${stageNum}-${++_bossClipSeq}`;
  return `<svg class="boss-emblem-svg${lowHp ? ' sweating' : ''}" width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <defs><clipPath id="${clipId}"><circle cx="18" cy="18" r="15.2"/></clipPath></defs>
    <circle cx="18" cy="18" r="16" fill="${c.fill}" stroke="${c.rim}" stroke-width="1.8" />
    <g clip-path="url(#${clipId})">${portrait}</g>
    ${sweat}
  </svg>`;
}

export function renderWorldSubMap(containerEl, worldId, { getSkill, progress, onSelectRoom = null }) {
  if (!containerEl) return;
  const { wp, steps } = getWorldSubMap(worldId, getSkill, progress);
  const speedId = Math.min(progress?.selectedSpeedTier || 0, getMaxUnlockedSpeedTier(worldId, getSkill, progress));
  const tierObj = SPEED_TIERS[speedId] || SPEED_TIERS[0];
  const clearedAtSpeed = speedId > 0 ? getClearedSubLevelsForSpeed(worldId, speedId, progress) : [];
  const nextSub = speedId > 0 ? getNextSubLevelForSpeed(worldId, speedId, progress) : null;

  // Dynamic Architectural Office Floor Plan: lays out 4, 5, 6, or 7 offices cleanly on two rows along the Main Corridor!
  const topCount = Math.ceil(steps.length / 2);
  const botCount = steps.length - topCount;
  const makeRow = (count, y, doorY, swingDir, startIdx) => {
    const startX = 96, totalW = 502, gap = 8;
    const wRoom = Math.floor((totalW - gap * (count - 1)) / count);
    const out = [];
    for (let i = 0; i < count; i++) {
      const x = startX + i * (wRoom + gap);
      const step = steps[startIdx + i];
      const desk = step?.num === 4 ? 'corner' : step?.num === 3 ? 'read' : (step?.num === 2 || step?.num === 21) ? 'constructs' : 'signs';
      // Top row: anchor door near right edge (clear of portrait/boss text); bottom row: centre in top middle (clear of top-right status/SIGN-OFF text)
      const doorX = swingDir === -1 ? Math.round(x + wRoom / 2 - 7) : Math.round(x + wRoom - 22);
      out.push({ x, y, w: wRoom, h: 96, doorX, doorY, swingDir, desk });
    }
    return out;
  };
  const roomRects = [
    ...makeRow(topCount, 20, 116, 1, 0),
    ...makeRow(botCount, 148, 148, -1, topCount),
  ];

  const roomMeta = steps.map((s, idx) => {
    const isLocked = s.status === 'locked';
    const isDone = s.status === 'done';
    const subStars = getSubLevelEarnedStars(worldId, s.num, progress);
    const nextRoomSpeed = getNextRoomSpeedTier(worldId, s.num, isDone, progress);
    const roomTiers = getSpeedTiersForRoom(s.num);
    const nextRoomTier = roomTiers[nextRoomSpeed] || roomTiers[0];
    const qualEntry = progress?.officeSpeedQualified?.[worldId]?.[s.num] || null;
    const qualTier = (isDone && qualEntry?.tierId > subStars) ? Math.min(5, qualEntry.tierId) : 0;
    const qualTierObj = qualTier > 0 ? (roomTiers[qualTier] || roomTiers[1]) : null;
    const unit = s.num === 3 ? 'DWPM' : 'WPM';
    const replayHint = isDone
      ? (qualTierObj
          ? `Office completed at ${qualEntry.bestWpm} ${unit}! Click to face ${s.boss.name} at ${qualTierObj.label} (${qualTierObj.minAcc}%+ accuracy) to solidify your ${qualTierObj.short} star.`
          : (subStars >= 5 ? `5-Star Gold! Click for a 1-min Speed Run at ${roomTiers[5].label}.` : `Click for a 1-min Speed Run to qualify for ${s.boss.name} at ${nextRoomTier.label} (${nextRoomTier.minAcc}%+ accuracy)`))
      : s.passReq;
    return { s, idx, r: roomRects[idx], isLocked, isDone, subStars, nextRoomSpeed, nextRoomTier, qualTier, qualTierObj, replayHint };
  });

  const roomSvgs = roomMeta.map(({ s, r, isLocked, isDone, subStars, nextRoomSpeed, nextRoomTier, qualTier, qualTierObj }) => {
    const pct = isLocked ? 0 : Math.min(100, Math.round((s.done / Math.max(1, s.target)) * 100));
    const fill = isLocked
      ? 'url(#fp-hatch)'
      : qualTierObj
        ? 'rgba(251, 191, 36, 0.16)'
        : isDone
          ? 'rgba(16, 185, 129, 0.14)'
          : s.bossReady
            ? 'rgba(251, 191, 36, 0.16)'
            : 'rgba(56, 189, 248, 0.12)';
    const stroke = isLocked
      ? 'rgba(148, 163, 184, 0.35)'
      : qualTierObj
        ? '#fbbf24'
        : isDone
          ? '#34d399'
          : s.bossReady
            ? '#fbbf24'
            : (s.num === 4 ? '#facc15' : '#38bdf8');
    const bossShort = s.num === 4 ? s.boss.name.split(' ').slice(-1)[0] : s.boss.name.replace(/^The\s+/i, '');
    const statusText = isLocked
      ? 'LOCKED'
      : isDone
        ? (subStars > 0 ? '★'.repeat(subStars) : '✓ SIGNED OFF')
        : s.bossReady
          ? '★ SIGN-OFF'
          : `${s.done}/${s.target}`;
    const statusCol = isLocked ? '#64748b' : isDone ? '#34d399' : s.bossReady ? '#fbbf24' : '#7dd3fc';
    const modTag = s.num === 3 ? 'READING' : s.num === 4 ? 'CORNER OFFICE' : 'WRITING';

    // Architectural desk silhouette inside each room
    const deskSvg = r.desk === 'corner'
      ? `<rect x="${r.x + r.w - 64}" y="${r.y + 44}" width="46" height="20" rx="3" fill="rgba(251,191,36,0.12)" stroke="rgba(251,191,36,0.4)" stroke-width="1"/><circle cx="${r.x + r.w - 41}" cy="${r.y + 73}" r="6" fill="none" stroke="rgba(251,191,36,0.35)" stroke-width="1"/>`
      : r.desk === 'read'
        ? `<rect x="${r.x + r.w - 58}" y="${r.y + 44}" width="40" height="24" rx="2" fill="rgba(52,211,153,0.12)" stroke="rgba(52,211,153,0.4)" stroke-width="1"/><line x1="${r.x + r.w - 52}" y1="${r.y + 52}" x2="${r.x + r.w - 24}" y2="${r.y + 52}" stroke="rgba(52,211,153,0.45)" stroke-width="1"/><line x1="${r.x + r.w - 52}" y1="${r.y + 60}" x2="${r.x + r.w - 28}" y2="${r.y + 60}" stroke="rgba(52,211,153,0.45)" stroke-width="1"/>`
        : `<rect x="${r.x + r.w - 60}" y="${r.y + 46}" width="42" height="16" rx="2" fill="rgba(148,163,184,0.10)" stroke="rgba(148,163,184,0.32)" stroke-width="1"/><circle cx="${r.x + r.w - 39}" cy="${r.y + 71}" r="5.5" fill="none" stroke="rgba(148,163,184,0.30)" stroke-width="1"/>`;

    // Compact 13px quarter-circle door swing opening onto the central corridor (clear of interior text!)
    const doorOpen = !isLocked;
    const dArc = r.swingDir === 1
      ? `<line x1="${r.doorX}" y1="${r.doorY}" x2="${r.doorX + 15}" y2="${r.doorY}" stroke="#0b1220" stroke-width="4"/><path d="M${r.doorX} ${r.doorY} L${r.doorX} ${r.doorY - 13} A13 13 0 0 1 ${r.doorX + 13} ${r.doorY}" fill="none" stroke="${doorOpen ? stroke : 'rgba(148,163,184,0.35)'}" stroke-width="1.3" stroke-dasharray="${doorOpen ? '' : '3 2'}"/>`
      : `<line x1="${r.doorX}" y1="${r.doorY}" x2="${r.doorX + 15}" y2="${r.doorY}" stroke="#0b1220" stroke-width="4"/><path d="M${r.doorX} ${r.doorY} L${r.doorX} ${r.doorY + 13} A13 13 0 0 0 ${r.doorX + 13} ${r.doorY}" fill="none" stroke="${doorOpen ? stroke : 'rgba(148,163,184,0.35)'}" stroke-width="1.3" stroke-dasharray="${doorOpen ? '' : '3 2'}"/>`;

    const showDesk = r.w >= 185;
    const barW = showDesk ? Math.max(70, r.w - 78) : Math.max(60, r.w - 16);
    const titleSize = r.w < 140 ? 9.8 : r.w < 190 ? 11.2 : 13.2;
    const bossLineSize = r.w < 140 ? 7.6 : 8.4;
    const subLine = qualTierObj
      ? `★ ${qualTierObj.short} BOSS`
      : (isDone && subStars < 5 ? `→ ${nextRoomTier.short}` : (isDone ? '★★★★★ GOLD' : ''));
    return `
      <g class="fp-svg-room fp-room ${s.status}${!isLocked ? ' clickable' : ''}" data-room="${s.num}" data-room-speed="${nextRoomSpeed}" data-room-boss-speed="${qualTier}" tabindex="${isLocked ? '-1' : '0'}" style="cursor:${isLocked ? 'default' : 'pointer'}">
        <defs><clipPath id="fp-clip-${s.num}"><rect x="${r.x + 2}" y="${r.y + 2}" width="${r.w - 4}" height="${r.h - 4}" rx="2"/></clipPath></defs>
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${isLocked ? 1.4 : 2.2}" stroke-dasharray="${isLocked ? '5 3' : ''}"/>
        <g clip-path="url(#fp-clip-${s.num})">
          ${showDesk ? deskSvg : ''}
          <text x="${r.x + 8}" y="${r.y + 18}" fill="#94a3b8" font-size="7.2" font-weight="800" letter-spacing="0.6">OFF. ${s.displayNum || s.num}${r.w >= 190 ? ` · ${modTag}` : ''}</text>
          <text x="${r.x + 8}" y="${r.y + 36}" fill="${isLocked ? '#64748b' : '#f8fafc'}" font-size="${titleSize}" font-weight="900">${s.title.toUpperCase()}</text>
          <text x="${r.x + r.w - 8}" y="${r.y + 18}" text-anchor="end" fill="${statusCol}" font-size="7.8" font-weight="900">${statusText}</text>
          <rect x="${r.x + 8}" y="${r.y + 45}" width="${barW}" height="5" rx="2.5" fill="rgba(148,163,184,0.2)"/>
          <rect x="${r.x + 8}" y="${r.y + 45}" width="${Math.round((barW * pct) / 100)}" height="5" rx="2.5" fill="${isDone ? '#34d399' : '#38bdf8'}"/>
          <g transform="translate(${r.x + 7}, ${r.y + 56})">${renderBossEmblemSvg(wp.worldNum, s.num, { size: 24 })}</g>
          <text x="${r.x + 34}" y="${r.y + 67}" fill="${isLocked ? '#64748b' : '#cbd5e1'}" font-size="${bossLineSize}" font-weight="800">${bossShort}</text>
          ${subLine ? `<text x="${r.x + 34}" y="${r.y + 79}" fill="#fbbf24" font-size="7.2" font-weight="800">${subLine}</text>` : ''}
        </g>
        ${dArc}
      </g>`;
  }).join('');

  // Left Entrance Door (Door you came in!)
  const entryTop = wp.worldNum === 1 ? 'ENTRY' : 'LIFT IN';
  const entryLabel = wp.worldNum === 1 ? 'STREET' : `FROM FLR ${wp.worldNum - 1}`;
  const entrySvg = `
    <g class="fp-entry">
      <rect x="20" y="92" width="66" height="80" rx="4" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="53" y="114" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="900">IN →</text>
      <text x="53" y="132" text-anchor="middle" fill="#e2e8f0" font-size="8.5" font-weight="900" letter-spacing="0.6">${entryTop}</text>
      <text x="53" y="145" text-anchor="middle" fill="#94a3b8" font-size="6.8" font-weight="800">${entryLabel}</text>
      <!-- Swinging entry door opening into the Main Corridor -->
      <line x1="86" y1="120" x2="86" y2="144" stroke="#0b1220" stroke-width="4"/>
      <path d="M86 120 L104 120 A18 18 0 0 1 86 138" fill="none" stroke="#38bdf8" stroke-width="1.5"/>
    </g>`;

  // Right Exit Door -> Next Floor Lift Shaft (Stays permanently open once Corner Office is signed off!)
  const liftOpen = wp.bossDefeated || wp.isComplete;
  const liftCol = liftOpen ? '#34d399' : '#64748b';
  const liftSvg = `
    <g class="fp-lift">
      <!-- End door from Main Corridor into the Lift Lobby -->
      <line x1="608" y1="118" x2="608" y2="146" stroke="${liftOpen ? '#0b1220' : '#ef4444'}" stroke-width="${liftOpen ? 4 : 2.5}"/>
      ${liftOpen
        ? `<path d="M608 120 L628 120 A20 20 0 0 1 608 140" fill="none" stroke="#34d399" stroke-width="1.8"/>`
        : `<line x1="603" y1="124" x2="613" y2="140" stroke="#ef4444" stroke-width="1.6"/>`}
      <rect x="614" y="20" width="106" height="224" rx="4" fill="${liftOpen ? 'rgba(16,185,129,0.16)' : 'rgba(15,23,42,0.72)'}" stroke="${liftOpen ? '#34d399' : 'rgba(148,163,184,0.35)'}" stroke-width="${liftOpen ? 2.2 : 1.4}"/>
      <line x1="614" y1="20" x2="720" y2="244" stroke="${liftOpen ? 'rgba(52,211,153,0.22)' : 'rgba(148,163,184,0.14)'}" stroke-width="1"/>
      <line x1="720" y1="20" x2="614" y2="244" stroke="${liftOpen ? 'rgba(52,211,153,0.22)' : 'rgba(148,163,184,0.14)'}" stroke-width="1"/>
      <rect x="630" y="92" width="74" height="80" rx="6" fill="#0f172a" stroke="${liftCol}" stroke-width="1.6"/>
      <text x="667" y="118" text-anchor="middle" fill="${liftOpen ? '#34d399' : '#94a3b8'}" font-size="16">${liftOpen ? '🛗' : '🔒'}</text>
      <text x="667" y="137" text-anchor="middle" fill="${liftOpen ? '#6ee7b7' : '#94a3b8'}" font-size="9" font-weight="900" letter-spacing="0.8">${liftOpen ? 'LIFT OPEN' : 'EXIT LOCKED'}</text>
      <text x="667" y="151" text-anchor="middle" fill="${liftOpen ? '#fef08a' : '#64748b'}" font-size="8.5" font-weight="800">${wp.worldNum < 5 ? `TO FLOOR ${wp.worldNum + 1}` : 'TO FLOOR 6'}</text>
    </g>`;

  const nextCapLabel = nextSub === 3 ? 'Cold-Read Desk' : 'Corner Office';
  const defaultGateMsg = (wp.readiness?.needsReview && !wp.bossReady && !wp.isComplete)
    ? `⚠ Quick review needed: practise <strong>${wp.readiness.reviewItems.join(', ')}</strong> in your active office before Sign-Off.`
    : speedId > 0
      ? `${tierObj.label} Challenge: <strong>${clearedAtSpeed.length}/2 Capstones</strong> cleared${clearedAtSpeed.length < 2 ? ` · Next target: <strong>${nextCapLabel}</strong> (${tierObj.minAcc}%+ accuracy)` : ' · Floor Medal earned!'}`
      : wp.isComplete
        ? `✓ Floor ${wp.worldNum} Signed Off (${wp.bossBestAcc}%) — Lift door open! Click any office to earn <strong>★ → ★★★★★ Copy Grades</strong>.`
        : wp.nextBoss
          ? `★ <strong>${wp.nextBoss.isWorldBoss ? 'CORNER OFFICE SIGN-OFF' : `OFFICE ${wp.nextBoss.displayNum || wp.nextBoss.stageNum} SIGN-OFF`} READY:</strong> ${wp.nextBoss.icon} <strong>${wp.nextBoss.name}</strong> (${wp.nextBoss.hp} Quotes · ${wp.nextBoss.lives} ✕ strikes)`
          : `Click an unlocked office room on the floor plan to begin — earn each sign-off to unlock the next door through to the lift.`;

  const cov = getFloorShapeCoverage(wp.worldNum, getSkill);
  const covStr = `1-PART ${cov.part1.proven}/${cov.part1.total} · 2-PART ${cov.part2.proven}/${cov.part2.total} · 3+PART ${cov.part3.proven}/${cov.part3.total}`;
  containerEl.innerHTML = `
    <div class="floorplan-shell" style="padding:10px 12px">
      <div class="submap-label" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <span>FLOOR ${wp.worldNum} ARCHITECTURAL FLOOR PLAN · ${wp.pct}% COMPLETE</span>
        <span style="color:#7dd3fc;letter-spacing:0.4px">SHAPES: ${covStr}</span>
      </div>
      <svg viewBox="0 0 740 264" width="100%" style="display:block;max-height:248px" role="img" aria-label="Floor ${wp.worldNum} Office Floor Plan">
        <defs>
          <pattern id="fp-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="10" height="10" fill="rgba(15,23,42,0.86)"/>
            <line x1="0" y1="0" x2="0" y2="10" stroke="rgba(148,163,184,0.16)" stroke-width="3"/>
          </pattern>
        </defs>
        <!-- Outer structural walls -->
        <rect x="12" y="10" width="716" height="244" rx="5" fill="#0b1220" stroke="#64748b" stroke-width="2.5"/>
        <rect x="16" y="14" width="708" height="236" rx="3" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>
        <!-- Central Newsroom Corridor from Entry Door to Exit Lift Door -->
        <rect x="88" y="116" width="520" height="32" fill="rgba(30,41,59,0.55)"/>
        <line x1="106" y1="132" x2="600" y2="132" stroke="rgba(148,163,184,0.32)" stroke-width="1.4" stroke-dasharray="5 5"/>
        <text x="348" y="135" text-anchor="middle" fill="rgba(148,163,184,0.62)" font-size="8.5" font-weight="800" letter-spacing="2">MAIN CORRIDOR →</text>
        ${entrySvg}
        ${roomSvgs}
        ${liftSvg}
      </svg>
      <div id="fp-inspector" class="submap-gate ${wp.readiness?.needsReview ? 'warn' : wp.isComplete ? 'done' : ''}">${defaultGateMsg}</div>
    </div>
  `;

  const insp = containerEl.querySelector('#fp-inspector');
  let pinnedRoomNum = null;

  const showRoomChoiceBar = (meta) => {
    if (!insp || !meta) return;
    if (pinnedRoomNum === meta.s.num) {
      pinnedRoomNum = null;
      insp.innerHTML = defaultGateMsg;
      return;
    }
    pinnedRoomNum = meta.s.num;
    const roomTiers = getSpeedTiersForRoom(meta.s.num);
    const unit = meta.s.num === 3 ? 'DWPM' : 'WPM';
    const qualEntry = progress?.officeSpeedQualified?.[worldId]?.[meta.s.num] || null;
    const bestWpmNote = qualEntry?.bestWpm ? ` · Best: ${qualEntry.bestWpm} ${unit}` : '';
    const bossTierId = meta.qualTier > 0 ? meta.qualTier : (meta.subStars > 0 ? meta.subStars : 0);
    const bossTierLabel = bossTierId > 0 ? (roomTiers[bossTierId]?.short || `20 ${unit}`) : 'Studio';
    const nextRunLabel = meta.subStars < 5 ? `Target ${meta.nextRoomTier.short}` : '5★ Gold';
    insp.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
        <span><strong>${meta.s.roomLabel}</strong> (${meta.subStars > 0 ? '★'.repeat(meta.subStars) : 'Signed Off'}${bestWpmNote})</span>
        <span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" class="tool-btn fp-pick-desk" style="padding:5px 10px;font-size:11px;font-weight:800">⏱ 1-Min Speed Run (${nextRunLabel})</button>
          <button type="button" class="primary-btn fp-pick-boss" style="padding:5px 11px;font-size:11px;font-weight:900">★ ${meta.s.boss.name} (${bossTierLabel})</button>
          <button type="button" class="tool-btn fp-pick-close" title="Dismiss" aria-label="Dismiss room selector" style="padding:4px 8px;font-size:11px;font-weight:800">✕</button>
        </span>
      </div>`;
    insp.querySelector('.fp-pick-desk')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onSelectRoom) onSelectRoom(meta.s.num, meta.nextRoomSpeed || 1, 0, false);
    });
    insp.querySelector('.fp-pick-boss')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onSelectRoom) onSelectRoom(meta.s.num, 0, bossTierId, true);
    });
    insp.querySelector('.fp-pick-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      pinnedRoomNum = null;
      insp.innerHTML = defaultGateMsg;
    });
  };

  const submapWrap = containerEl.querySelector('.floorplan-wrap');
  if (submapWrap && insp) {
    submapWrap.addEventListener('mouseleave', () => {
      if (pinnedRoomNum !== null) return;
      insp.innerHTML = defaultGateMsg;
    });
  }

  containerEl.querySelectorAll('.fp-svg-room').forEach(el => {
    const rNum = Number(el.getAttribute('data-room'));
    const meta = roomMeta.find(m => m.s.num === rNum);
    if (meta && insp) {
      el.addEventListener('mouseenter', () => {
        if (pinnedRoomNum !== null) return;
        insp.innerHTML = `<strong>${meta.s.roomLabel} · ${meta.s.boss.name}:</strong> ${meta.s.learns} · <em>${meta.replayHint}</em>`;
      });
    }
    if (onSelectRoom && el.classList.contains('clickable')) {
      const activateRoom = () => {
        if (meta && meta.isDone) {
          showRoomChoiceBar(meta);
          return;
        }
        const rSpeed = Number(el.getAttribute('data-room-speed')) || 0;
        const rBossSpeed = Number(el.getAttribute('data-room-boss-speed')) || 0;
        onSelectRoom(rNum, rSpeed, rBossSpeed, false);
      };
      el.addEventListener('click', activateRoom);
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateRoom();
        }
      });
    }
  });
}

export function isNodeUnlocked(node, getSkill, progress) {
  if (!node) return false;
  if (node.parentId) {
    const parent = WORLD_NODES.find(w => w.id === node.parentId);
    if (parent) {
      if (node.requiresParentComplete) {
        if (!hasFloorPassed(parent.id, getSkill, progress)) return false;
      } else if (!parent.isUnlocked(getSkill, progress)) {
        return false;
      }
    }
  }
  return typeof node.isUnlocked === 'function' ? node.isUnlocked(getSkill, progress) : true;
}

function cubicPath(a, b) {
  const dx = (b.x - a.x) * 0.45;
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

function branchPath(parent, sq) {
  const mx = (parent.x + sq.x) * 0.5;
  return `M ${parent.x} ${parent.y} Q ${mx} ${sq.y}, ${sq.x} ${sq.y}`;
}

export function renderInkTrailMap(containerEl, { progress, getSkill, selectedNodeId, selectedSpeedTier = 0, onSelectNode, onSelectSpeedTier }) {
  if (!containerEl) return;

  const floorStates = WORLD_NODES.map(w => ({
    node: w,
    unlocked: w.isUnlocked(getSkill, progress),
    complete: w.isComplete(getSkill, progress),
  }));

  // Highest unlocked incomplete floor (active frontier)
  const activeFloorIdx = Math.max(0, floorStates.findIndex(fs => fs.unlocked && !fs.complete));

  // 5-Floor Fleet Street Newspaper Building Cross-Section (Floor 1 at bottom -> Floor 5 at top! #47)
  const floorRowY = { 5: 36, 4: 86, 3: 136, 2: 186, 1: 236 };
  const liftX = 76;

  const svgParts = [];
  svgParts.push(`<svg class="ink-map-svg building-map-svg" viewBox="0 0 720 294" role="img" aria-label="Fleet Street Five-Floor Newspaper Office Map">`);

  // Art-Deco Fleet Street Press House Crown (clean unobstructed masthead pill above stepped parapet)
  svgParts.push(`
    <g class="bldg-frame">
      <rect x="78" y="16" width="564" height="10" rx="2" class="bldg-parapet" />
      <rect x="18" y="23" width="684" height="5" rx="2" class="bldg-cornice" />
      <g class="bldg-flutes">
        <line x1="104" y1="18" x2="104" y2="23" /><line x1="112" y1="18" x2="112" y2="23" /><line x1="120" y1="18" x2="120" y2="23" />
        <line x1="600" y1="18" x2="600" y2="23" /><line x1="608" y1="18" x2="608" y2="23" /><line x1="616" y1="18" x2="616" y2="23" />
      </g>
      <rect x="206" y="4" width="308" height="18" rx="9" class="bldg-crown" />
      <text x="360" y="16" text-anchor="middle" class="bldg-sign">THE DAILY PRESS · FLEET STREET</text>
      <rect x="22" y="28" width="676" height="258" rx="4" class="bldg-shell" />
      <rect x="18" y="284" width="684" height="6" rx="2" class="bldg-plinth" />
      <rect x="54" y="32" width="44" height="250" rx="4" class="bldg-shaft" />
    </g>
  `);

  // Lift shaft cable segments climbing Floor 1 -> Floor 5
  for (let i = 0; i < floorStates.length - 1; i++) {
    const a = floorStates[i];
    const b = floorStates[i + 1];
    const y1 = floorRowY[a.node.num] + 22;
    const y2 = floorRowY[b.node.num] + 22;
    const segClass = a.complete && b.unlocked
      ? 'trail-seg done'
      : (a.unlocked && (b.unlocked || i === activeFloorIdx))
        ? 'trail-seg active'
        : 'trail-seg locked';
    svgParts.push(`<line class="${segClass}" x1="${liftX}" y1="${y1}" x2="${liftX}" y2="${y2}" />`);
  }

  // Render Floors 5 down to 1 with clean 2-column layout (zero text collisions!):
  //   Left:  Floor Name + Letter Scope
  //   Right: Office Completion Pill (top) + Dedicated 5-Star WPM Grade Row (bottom)
  for (let i = floorStates.length - 1; i >= 0; i--) {
    const { node: w, unlocked, complete } = floorStates[i];
    const y = floorRowY[w.num];
    const cy = y + 22;
    const selected = selectedNodeId === w.id;
    const isFrontier = i === activeFloorIdx && !complete;
    const cls = `map-world bldg-floor ${complete ? 'done' : unlocked ? 'unlocked' : 'locked'}${selected ? ' selected' : ''}${isFrontier ? ' frontier' : ''}`;
    const { wp, steps } = getWorldSubMap(w.id, getSkill, progress);
    const doneOffices = steps.filter(s => s.status === 'done').length;
    const totalOffices = steps.length;
    const earnedStars = progress?.worldMedals?.[w.id] || 0;
    const liftBadge = complete ? '✓' : unlocked ? `F${w.num}` : '🔒';

    // Subtle floor divider slab
    if (w.num > 1) {
      svgParts.push(`<line x1="26" y1="${y + 47}" x2="694" y2="${y + 47}" class="bldg-slab" />`);
    }

    const lettersSub = w.num === 5
      ? 'Blends, Affixes, Specials & Pairs'
      : w.signs.join(' · ');

    const statusBadge = !unlocked
      ? '🔒 LOCKED'
      : complete
        ? `✓ ${totalOffices}/${totalOffices} OFFICES`
        : `${doneOffices}/${totalOffices} OFFICES`;
    const statusFill = !unlocked ? '#64748b' : complete ? '#34d399' : '#38bdf8';

    // Dedicated 5-star WPM speed grade row (clear separation from office progress!)
    const starsHtml = unlocked
      ? [1, 2, 3, 4, 5].map(n =>
          `<tspan fill="${n <= earnedStars ? '#fbbf24' : 'rgba(148,163,184,0.28)'}">★</tspan>`
        ).join('')
      : `<tspan fill="rgba(148,163,184,0.22)" font-size="8.5">PASS FLOOR ${w.num - 1} FIRST</tspan>`;

    svgParts.push(`
      <g class="${cls}" data-node="${w.id}" tabindex="${unlocked ? '0' : '-1'}" role="button" aria-label="${w.name}">
        <circle class="node-ring" cx="${liftX}" cy="${cy}" r="15" />
        <text class="node-num" style="font-size:11px" x="${liftX}" y="${cy + 4}" text-anchor="middle">${liftBadge}</text>
        <rect class="bldg-room" x="114" y="${y + 2}" width="352" height="40" rx="7" />
        <text class="bldg-floor-title" x="128" y="${y + 18}">${w.name}</text>
        <text class="bldg-floor-sub" x="128" y="${y + 34}">${lettersSub}</text>
        <text x="454" y="${y + 17}" text-anchor="end" fill="${statusFill}" font-size="9.5" font-weight="900" letter-spacing="0.4">${statusBadge}</text>
        <text x="454" y="${y + 34}" text-anchor="end" font-size="11.5" letter-spacing="1.5">${starsHtml}</text>
      </g>
    `);

    // Branching Office Side-Room on this floor (if any)
    const sq = SIDE_QUESTS.find(s => s.parentId === w.id);
    if (sq) {
      const sqUnlocked = isNodeUnlocked(sq, getSkill, progress);
      const sqSelected = selectedNodeId === sq.id;
      const sqCls = `map-sq bldg-side ${sqUnlocked ? 'unlocked' : 'locked'}${sqSelected ? ' selected' : ''}`;
      svgParts.push(`<line class="trail-branch ${sqUnlocked ? 'unlocked' : 'locked'}" style="stroke: var(${sq.colourVar})" x1="466" y1="${cy}" x2="494" y2="${cy}" />`);
      svgParts.push(`
        <g class="${sqCls}" data-node="${sq.id}" tabindex="${sqUnlocked ? '0' : '-1'}" role="button" aria-label="${sq.name}">
          <rect class="bldg-side-room" x="494" y="${y + 7}" width="190" height="30" rx="7" style="--node-col: var(${sq.colourVar})" />
          <text class="sq-icon" x="510" y="${cy + 4}" text-anchor="middle">${sqUnlocked ? '✦' : '🔒'}</text>
          <text class="bldg-side-title" x="524" y="${cy + 4}">${sq.shortName}</text>
        </g>
      `);
    } else {
      svgParts.push(`
        <g class="bldg-decor">
          <rect x="494" y="${y + 10}" width="190" height="24" rx="6" class="bldg-plaque" />
          <text x="589" y="${cy + 4}" text-anchor="middle" class="bldg-plaque-txt">RECEPTION · START HERE</text>
        </g>
      `);
    }
  }

  svgParts.push(`</svg>`);

  // Inspector bar directly underneath showing the currently selected Floor, Side-Room, or Newsroom Beat
  const sel = getMapNodeById(selectedNodeId);
  const isSideQuest = SIDE_QUESTS.some(sq => sq.id === sel.id) || SPECIALIST_BEATS.some(b => b.id === sel.id);
  const selBadge = isSideQuest ? sel.badge : `FLOOR ${sel.num} OF 5`;
  const selTitle = isSideQuest ? sel.name : sel.name;
  const selLocked = !isNodeUnlocked(sel, getSkill, progress);
  const bestStars = !isSideQuest ? (progress?.worldMedals?.[sel.id] || 0) : 0;
  const bestTier = SPEED_TIERS[bestStars] || SPEED_TIERS[0];
  const starMeter = (!isSideQuest && !selLocked)
    ? `<div class="speed-tier-bar" aria-label="Floor Reporter Rank">
        <span class="st-pill${bestStars > 0 ? ' earned' : ''}" title="Floor copy grade equals the lowest star earned across both Capstones — Corner Office (Writing WPM) &amp; Cold-Read Desk (Transcription DWPM)">${'★'.repeat(bestStars)}${'☆'.repeat(5 - bestStars)} · ${bestTier.rank}${bestStars > 0 ? ` (${bestTier.targetWpm} WPM)` : ''}</span>
      </div>`
    : '';

  const floor6Unlocked = hasFloorPassed('w5', getSkill, progress);
  const doneBeats = Array.isArray(progress?.completedBeats) ? progress.completedBeats : [];
  const beatsStrip = floor6Unlocked
    ? `
    <div class="beats-strip" role="group" aria-label="Floor 6 Specialist Desks">
      <span class="beats-lbl">FLOOR 6 · SPECIALIST DESKS (${doneBeats.length}/${SPECIALIST_BEATS.length}):</span>
      ${SPECIALIST_BEATS.map(b =>
        `<button type="button" class="beat-pill${selectedNodeId === b.id ? ' active' : ''}" data-node="${b.id}">${b.shortName}${doneBeats.includes(b.id) ? ' ✓' : ''}</button>`
      ).join('')}
    </div>
  `
    : '';

  containerEl.innerHTML = `
    ${svgParts.join('')}
    ${beatsStrip}
    <div class="map-inspector">
      <div class="mi-left">
        <span class="badge${isSideQuest ? ' gold' : ''}">${selBadge}</span>
        <strong class="mi-title">${selTitle}</strong>
        <span class="mi-sub">${sel.sub}</span>
      </div>
      ${selLocked ? '<span class="badge warn">LOCKED · PASS PREVIOUS FLOOR SIGN-OFF</span>' : starMeter}
    </div>
  `;

  containerEl.querySelectorAll('[data-node]').forEach(el => {
    const nid = el.getAttribute('data-node');
    const node = getMapNodeById(nid);
    const unlocked = isNodeUnlocked(node, getSkill, progress);
    if (!unlocked) return;
    el.addEventListener('click', () => onSelectNode(node));
    el.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelectNode(node); }
    });
  });
}

// Build a focused card queue for optional Floor Training Rooms & Specialist Desks
export function buildSideQuestQueue(sideQuestKind, unlockedSigns, getSkill) {
  if (sideQuestKind === 'distinguishing_pairs') {
    const pairs = [
      ['ACCEPT', 'EXCEPT'], ['ADAPT', 'ADOPT'], ['AFFECT', 'EFFECT'],
      ['FORM', 'FROM'], ['COUNCIL', 'COUNSEL'], ['QUIET', 'QUITE'], ['PERSONAL', 'PERSONNEL'],
    ];
    const ids = [];
    for (const [a, b] of pairs) {
      if (CURRICULUM.get(a) && CURRICULUM.get(b)) {
        ids.push({ id: a, phraseTag: 'PAIR' }, { id: b, phraseTag: 'PAIR' });
      }
    }
    return ids;
  }
  if (sideQuestKind === 'homograph_hunter') {
    const unlockedWords = CURRICULUM.getUnlockedWords(unlockedSigns);
    const families = new Map();
    for (const wid of unlockedWords) {
      const entry = CURRICULUM.get(wid);
      if (!entry || entry.disjoined) continue;
      const list = families.get(entry.equivKey) || [];
      list.push(wid);
      families.set(entry.equivKey, list);
    }
    const ids = [];
    for (const list of families.values()) {
      if (list.length >= 2) {
        for (const wid of list.slice(0, 4)) ids.push({ id: wid, phraseTag: 'HOMOGRAPH' });
      }
      if (ids.length >= 16) break;
    }
    return ids;
  }
  if (sideQuestKind && sideQuestKind.startsWith('beat_')) {
    const dom = sideQuestKind.slice(5);
    const domWords = CURRICULUM.getDomainWords(dom);
    const tag = dom.toUpperCase();
    return domWords.slice(0, 24).map(w => ({ id: w.id, phraseTag: `${tag} BEAT` }));
  }
  return [];
}
