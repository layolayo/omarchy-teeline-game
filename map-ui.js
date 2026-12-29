// =============================================================================
// TEELINE PRESS — INK-TRAIL GAME WORLD MAP & SIDE-QUESTS UI (#27)
// Standalone UI module rendering the SVG fountain-pen ink trail, 5 Worlds,
// and 4 branching Side-Quests with full Omarchy live theme reactivity.
// =============================================================================

import { CURRICULUM, SIGN_ORDER, MINIMAL_PAIRS, MASTER_REPS, WORD_READY_REPS, UNLOCK_REPS } from './curriculum.js';
import { getConstructGroupsForWorld, getBossSpec, BLIND_EXAM_MIN_ACC } from './learning-engine.js';

export const SPEED_TIERS = [
  { id: 0, code: 'STUDIO', label: 'Studio',       short: 'Studio',     speedMult: 1.0,  timed: false, minAcc: 0,  stars: 0 },
  { id: 1, code: 'BRONZE', label: '★ 60 WPM',     short: '★ 60 WPM',   speedMult: 1.0,  timed: true,  minAcc: 85, stars: 1 },
  { id: 2, code: 'SILVER', label: '★★ 80 WPM',    short: '★★ 80 WPM',  speedMult: 1.35, timed: true,  minAcc: 90, stars: 2 },
  { id: 3, code: 'GOLD',   label: '★★★ 100 WPM',  short: '★★★ 100 WPM',speedMult: 1.75, timed: true,  minAcc: 95, stars: 3 },
];

export const WORLD_NODES = [
  {
    id: 'w1',
    num: 1,
    name: 'Floor 1 · Copy Desk',
    shortName: 'Floor 1',
    sub: 'T · D · H · P · R · TH — Basement Copy Desk · Boss: Arthur "Red-Pen" Pendelton',
    signs: SIGN_ORDER.slice(0, 6),
    stageIdx: 0, // Cumulative Course (starts with Beat 1)
    x: 84, y: 158,
    isUnlocked: () => true,
    isComplete: (getSkill, progress) => getWorldProgress('w1', getSkill, progress).isComplete,
  },
  {
    id: 'w2',
    num: 2,
    name: 'Floor 2 · Newsroom Bullpen',
    shortName: 'Floor 2',
    sub: '+ C · S · M · N · W · SH · L — Bullpen · Boss: Evelyn Vance',
    signs: SIGN_ORDER.slice(6, 13),
    stageIdx: 2,
    x: 222, y: 92,
    isUnlocked: (getSkill, progress) => getWorldProgress('w1', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w2', getSkill, progress).isComplete,
  },
  {
    id: 'w3',
    num: 3,
    name: 'Floor 3 · Courts & Crime',
    shortName: 'Floor 3',
    sub: '+ B · F · G · J · Q · Z · CH · WH — Courts Desk · Boss: H. Grimshaw',
    signs: SIGN_ORDER.slice(13, 21),
    stageIdx: 3,
    x: 372, y: 162,
    isUnlocked: (getSkill, progress) => getWorldProgress('w2', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w3', getSkill, progress).isComplete,
  },
  {
    id: 'w4',
    num: 4,
    name: 'Floor 4 · Westminster',
    shortName: 'Floor 4',
    sub: '+ A · E · I · O · U · K · V · X · Y — Managing Floor · Boss: Sir Nigel Sterling',
    signs: SIGN_ORDER.slice(21, 30),
    stageIdx: 0,
    x: 516, y: 94,
    isUnlocked: (getSkill, progress) => getWorldProgress('w3', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w4', getSkill, progress).isComplete,
  },
  {
    id: 'w5',
    num: 5,
    name: 'Floor 5 · Editor’s Office',
    shortName: 'Top Floor',
    sub: 'Blends, Affixes & Specials — Penthouse Corner Office · Boss: The Editor-in-Chief',
    signs: SIGN_ORDER,
    stageIdx: 0,
    x: 642, y: 156,
    isUnlocked: (getSkill, progress) => getWorldProgress('w4', getSkill, progress).isComplete,
    isComplete: (getSkill, progress) => getWorldProgress('w5', getSkill, progress).isComplete,
  },
];

export const SIDE_QUESTS = [
  {
    id: 'sq_contrast',
    parentId: 'w1',
    kind: 'contrast_dojo',
    badge: 'SIDE-QUEST · CONTRAST',
    name: 'Contrast Dojo',
    shortName: 'Contrast Dojo',
    sub: 'Focused near-twin drills: T↔D, H↔P, M↔W, C↔L, O↔U',
    stageIdx: 0,
    x: 118, y: 54,
    colourVar: '--yellow',
    isUnlocked: () => true,
  },
  {
    id: 'sq_readback',
    parentId: 'w2',
    kind: 'readback',
    badge: 'SIDE-QUEST · READING',
    name: 'Sub-Editor Read-Back',
    shortName: 'Read-Back',
    sub: 'Pure cold-reading: single outlines → 2-word pairs → statements → sentences',
    stageIdx: 4,
    x: 256, y: 214,
    colourVar: '--green',
    isUnlocked: () => true,
  },
  {
    id: 'sq_homograph',
    parentId: 'w3',
    kind: 'homograph_hunter',
    badge: 'SIDE-QUEST · HOMOGRAPHS',
    name: 'Homograph Hunter',
    shortName: 'Homographs',
    sub: 'Practise sibling words sharing one outline (HAT · HAD · HIT · HOT)',
    stageIdx: 0,
    x: 418, y: 52,
    colourVar: '--cyan',
    isUnlocked: (getSkill) => getSkill('HAT').reps >= 1 || getSkill('H').reps >= 2,
  },
  {
    id: 'sq_wire',
    parentId: 'w5',
    kind: 'press_wire',
    badge: 'SIDE-QUEST · ARCADE',
    name: '100 WPM Press Wire',
    shortName: '100 WPM Wire',
    sub: 'Endless timed speed-run across all 30 signs & full vocabulary',
    stageIdx: 5,
    x: 618, y: 46,
    colourVar: '--red',
    isUnlocked: () => true,
  },
];

// Specialist Newsroom Beat Side-Quests branching off World 5 (#33, unlocked only once World 5 is reached)
export const SPECIALIST_BEATS = [
  { id: 'beat_court',    parentId: 'w5', domain: 'court',    kind: 'beat_court',    badge: 'NEWSROOM BEAT · COURT',    name: 'Court & Law Beat',        shortName: 'Court & Law',    sub: 'Magistrate, defendant, verdict, prosecution, custody & distinguishing pairs', stageIdx: 5 },
  { id: 'beat_council',  parentId: 'w5', domain: 'council',  kind: 'beat_council',  badge: 'NEWSROOM BEAT · COUNCIL',  name: 'Council & Parliament',    shortName: 'Council',        sub: 'Committee, parliament, minister, budget, election & civic reporting',        stageIdx: 5 },
  { id: 'beat_business', parentId: 'w5', domain: 'business', kind: 'beat_business', badge: 'NEWSROOM BEAT · BUSINESS', name: 'Business & Finance',      shortName: 'Business',       sub: 'Account, company, profit, revenue, merger, audit & corporate briefs',        stageIdx: 5 },
  { id: 'beat_science',  parentId: 'w5', domain: 'science',  kind: 'beat_science',  badge: 'NEWSROOM BEAT · SCIENCE',  name: 'Science & Tech Beat',     shortName: 'Science & Tech', sub: 'Climate, energy, virus, radar, software, research & digital reporting',      stageIdx: 5 },
  { id: 'beat_sport',    parentId: 'w5', domain: 'sport',    kind: 'beat_sport',    badge: 'NEWSROOM BEAT · SPORT',    name: 'Sport Desk Beat',         shortName: 'Sport',          sub: 'Match, league, stadium, tournament, captain, trophy & championship copy',    stageIdx: 5 },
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
  const ws = progress?.writePhraseStats || { pairs: 0, clauses: 0, sentences: 0 };
  if (worldNum === 1) return { short: '2-Word', full: 'Two-Word Pairs', done: (rs.pairs || 0) + (ws.pairs || 0), target: 8, sub: 'Red hat · Her hat', detail: 'Red hat, Her hat, He had, Hard path (Read-Back & Write)', passReq: 'Complete 8 two-word pairs cleanly' };
  if (worldNum === 2) return { short: '3-Word', full: 'Three-Word Statements', done: (rs.statements || 0) + (ws.clauses || 0), target: 10, sub: 'Read the news', detail: 'Read the news, Call the press, The local council', passReq: 'Complete 10 three-word statements or clauses' };
  if (worldNum === 3) return { short: 'Clauses', full: 'Three-Word Clauses', done: (rs.statements || 0) + (ws.clauses || 0), target: 16, sub: 'In the city court', detail: 'In the city court, Write the report, We will meet later', passReq: 'Complete 16 three-word statements or clauses' };
  if (worldNum === 4) return { short: 'Sentences', full: 'Full Sentences', done: (rs.sentences || 0) + (ws.sentences || 0), target: 8, sub: '4+ words + / stop', detail: 'Full 4–6 word sentences ending with Butler’s upward / full stop', passReq: 'Complete 8 full sentences cleanly' };
  return { short: 'Copy', full: 'Press Room Copy', done: (rs.sentences || 0) + (ws.sentences || 0), target: 15, sub: 'Full copy at speed', detail: 'Full newsroom sentences combining blends, affixes & specials', passReq: 'Complete 15 full newsroom sentences' };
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
  const reqSignReps = w.num === 5 ? MASTER_REPS : UNLOCK_REPS;
  const neededSigns = w.num === 1 ? 6 : w.num === 2 ? 7 : w.num === 3 ? 8 : w.num === 4 ? 9 : 24;
  const signStates = w.signs.map(s => ({ id: s, done: getSkill(s).reps >= reqSignReps, reps: getSkill(s).reps }));
  const doneSigns = signStates.filter(s => s.done).length;

  // Stage 2: Construct Group Mastery (#45 — prove 2-3 words per construct instead of grinding 4,421 words!)
  const constructs = getConstructGroupsForWorld(w.num, getSkill, WORD_READY_REPS);
  const doneConstructs = constructs.filter(c => c.done).length;
  const neededConstructs = constructs.length;

  // Stage 3: Multi-Word Fluency (#44)
  const fluency = getWorldFluencySpec(w.num, progress);

  // Stage Mini-Bosses (1-3) & Floor Boss (4 -> up to The Editor-in-Chief!) (#45, #46)
  const readiness = checkStageReadiness(w.id, getSkill, progress);
  const miniCleared = Array.isArray(progress?.miniBosses?.[w.id]) ? progress.miniBosses[w.id] : [];
  const stage1Done = doneSigns >= neededSigns;
  const stage2Done = doneConstructs >= neededConstructs;
  const stage3Done = fluency.done >= fluency.target;
  const bossDefeated = !!progress?.blindExams?.[w.id]?.passed;
  const bossBestAcc = progress?.blindExams?.[w.id]?.bestAcc || 0;

  let nextBoss = null;
  if (readiness.ready && !bossDefeated) {
    if (stage1Done && !miniCleared.includes(1)) nextBoss = { ...getBossSpec(w.num, 1), worldId: w.id };
    else if (stage2Done && !miniCleared.includes(2)) nextBoss = { ...getBossSpec(w.num, 2), worldId: w.id };
    else if (stage3Done && !miniCleared.includes(3)) nextBoss = { ...getBossSpec(w.num, 3), worldId: w.id };
    else if (stage1Done && stage2Done && stage3Done && miniCleared.includes(1) && miniCleared.includes(2) && miniCleared.includes(3)) {
      nextBoss = { ...getBossSpec(w.num, 4), worldId: w.id };
    }
  }
  const bossReady = !!(nextBoss && nextBoss.isWorldBoss);
  const complete = stage1Done && stage2Done && stage3Done && readiness.ready && bossDefeated;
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
    constructs,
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
  const mb1 = getBossSpec(w.num, 1);
  const mb2 = getBossSpec(w.num, 2);
  const mb3 = getBossSpec(w.num, 3);

  const constructSummary = wp.constructs
    .map(c => `${c.done ? '✓' : '·'} ${c.name} (${c.proven}/${c.target})`)
    .join(' · ');
  const constructShort = wp.constructs.slice(0, 2).map(c => c.name.split(' ')[0]).join(' · ') + (wp.constructs.length > 2 ? ' …' : '');

  const step1Done = wp.doneSigns >= wp.neededSigns && wp.miniCleared.includes(1);
  const step2Done = wp.doneConstructs >= wp.neededConstructs && wp.miniCleared.includes(2);
  const step3Done = wp.doneFluency >= wp.neededFluency && wp.miniCleared.includes(3);
  const step4Done = wp.bossDefeated;

  const steps = [
    {
      num: 1,
      title: 'Signs',
      fullTitle: `Base Signs + ${mb1.name} (${mb1.hp} HP)`,
      done: wp.doneSigns,
      target: wp.neededSigns,
      sub: wp.doneSigns >= wp.neededSigns && !wp.miniCleared.includes(1) ? `⚔ ${mb1.name} ready!` : w.signs.slice(0, 6).join(' · ') + (w.signs.length > 6 ? ' …' : ''),
      learns: w.signs.join(', '),
      passReq: `Draw ${wp.neededSigns} signs (${wp.reqSignReps}+ reps), then defeat ${mb1.name} (${mb1.hp} HP blind)`,
      status: step1Done ? 'done' : 'active',
      required: true,
    },
    {
      num: 2,
      title: 'Constructs',
      fullTitle: `Constructs + ${mb2.name} (${mb2.hp} HP)`,
      done: wp.doneConstructs,
      target: wp.neededConstructs,
      sub: wp.doneConstructs >= wp.neededConstructs && !wp.miniCleared.includes(2) ? `⚔ ${mb2.name} ready!` : constructShort,
      learns: constructSummary,
      passReq: `Prove all ${wp.neededConstructs} construct groups, then defeat ${mb2.name} (${mb2.hp} HP blind)`,
      status: step2Done ? 'done' : (wp.doneSigns >= 3 ? 'active' : 'locked'),
      required: true,
    },
    {
      num: 3,
      title: fluency.short,
      fullTitle: `${fluency.full} + ${mb3.name} (${mb3.hp} HP)`,
      done: wp.doneFluency,
      target: wp.neededFluency,
      sub: wp.doneFluency >= wp.neededFluency && !wp.miniCleared.includes(3) ? `⚔ ${mb3.name} ready!` : fluency.sub,
      learns: fluency.detail,
      passReq: `${fluency.passReq}, then defeat ${mb3.name} (${mb3.hp} HP cold-read)`,
      status: step3Done ? 'done' : (wp.doneConstructs >= 2 ? 'active' : 'locked'),
      required: true,
    },
    {
      num: 4,
      title: w.num === 5 ? '⚔ Editor' : '⚔ Boss',
      fullTitle: `${fb.name} (${fb.hp} HP · ${fb.lives} ♥)`,
      done: step4Done ? 1 : 0,
      target: 1,
      sub: step4Done ? `Defeated (${wp.bossBestAcc}%)` : (wp.bossReady ? 'Ready to challenge!' : `${fb.hp} HP blind`),
      learns: `${fb.role} — novel words from all Floor ${w.num} constructs, zero guide lines!`,
      passReq: `Defeat ${fb.name} (${fb.hp} HP, ${BLIND_EXAM_MIN_ACC}%+ accuracy) to take the lift to ${wp.nextWorldName}`,
      status: step4Done ? 'done' : (wp.bossReady ? 'active' : 'locked'),
      required: true,
    },
  ];
  return { wp, steps };
}

export function getSubLevelEarnedStars(worldId, subLevelNum, progress) {
  const rec = progress?.subLevelMedals?.[worldId];
  if (!rec) return 0;
  let best = 0;
  for (const tierId of [1, 2, 3]) {
    if (Array.isArray(rec[tierId]) && rec[tierId].includes(subLevelNum)) best = tierId;
  }
  return best;
}

export function getClearedSubLevelsForSpeed(worldId, speedTierId, progress) {
  const arr = progress?.subLevelMedals?.[worldId]?.[speedTierId];
  return Array.isArray(arr) ? arr : [];
}

export function getNextSubLevelForSpeed(worldId, speedTierId, progress) {
  const cleared = getClearedSubLevelsForSpeed(worldId, speedTierId, progress);
  for (const n of [1, 2, 3, 4]) {
    if (!cleared.includes(n)) return n;
  }
  return 1;
}

// Speed tiers must be earned sequentially (#43):
// Studio (0) -> Pass World in Studio -> ★ 60 WPM (1) -> All 4 sub-levels at 60 WPM -> ★★ 80 WPM (2) -> All 4 at 80 WPM -> ★★★ 100 WPM (3)
export function getMaxUnlockedSpeedTier(worldId, getSkill, progress) {
  const wp = getWorldProgress(worldId, getSkill, progress);
  if (!wp.isComplete) return 0;
  const earnedMedal = progress?.worldMedals?.[worldId] || 0;
  return Math.min(3, earnedMedal + 1);
}

export function recordSubLevelSpeedClear(progress, worldId, speedTierId, subLevelNum) {
  if (!progress.subLevelMedals || typeof progress.subLevelMedals !== 'object') progress.subLevelMedals = {};
  if (!progress.subLevelMedals[worldId] || typeof progress.subLevelMedals[worldId] !== 'object') progress.subLevelMedals[worldId] = {};
  const existing = Array.isArray(progress.subLevelMedals[worldId][speedTierId]) ? progress.subLevelMedals[worldId][speedTierId] : [];
  if (!existing.includes(subLevelNum)) existing.push(subLevelNum);
  existing.sort((a, b) => a - b);
  progress.subLevelMedals[worldId][speedTierId] = existing;
  const allCleared = [1, 2, 3, 4].every(n => existing.includes(n));
  let newWorldMedal = false;
  if (allCleared) {
    if (!progress.worldMedals || typeof progress.worldMedals !== 'object') progress.worldMedals = {};
    if ((progress.worldMedals[worldId] || 0) < speedTierId) {
      progress.worldMedals[worldId] = speedTierId;
      newWorldMedal = true;
    }
  }
  return { clearedCount: existing.length, allCleared, newWorldMedal };
}

export function renderWorldSubMap(containerEl, worldId, { getSkill, progress }) {
  if (!containerEl) return;
  const { wp, steps } = getWorldSubMap(worldId, getSkill, progress);
  const speedId = Math.min(progress?.selectedSpeedTier || 0, getMaxUnlockedSpeedTier(worldId, getSkill, progress));
  const tierObj = SPEED_TIERS[speedId] || SPEED_TIERS[0];
  const clearedAtSpeed = speedId > 0 ? getClearedSubLevelsForSpeed(worldId, speedId, progress) : [];
  const nextSub = speedId > 0 ? getNextSubLevelForSpeed(worldId, speedId, progress) : null;

  const cards = steps.map((s, idx) => {
    const pct = Math.min(100, Math.round((s.done / Math.max(1, s.target)) * 100));
    const badge = s.status === 'done' ? '✓' : s.status === 'active' ? `${s.num}` : '🔒';
    const subStars = getSubLevelEarnedStars(worldId, s.num, progress);
    const starBadge = subStars > 0 ? `<span class="submap-stars">${'★'.repeat(subStars)}</span>` : '';
    const isSpeedTarget = speedId > 0 && nextSub === s.num && !clearedAtSpeed.includes(s.num);
    const conn = idx < steps.length - 1
      ? `<div class="submap-conn ${s.status === 'done' ? 'done' : s.status === 'active' ? 'active' : ''}"></div>`
      : '';
    return `
      <div class="submap-step ${s.status}${isSpeedTarget ? ' speed-next' : ''}" tabindex="0">
        <div class="submap-head">
          <span class="submap-dot">${badge}</span>
          <span class="submap-title">${s.title}</span>
          ${starBadge}
          <span class="submap-count">${s.done}/${s.target}</span>
        </div>
        <div class="submap-bar"><i style="width:${pct}%"></i></div>
        <div class="submap-sub">${s.sub}</div>
        <div class="submap-tip" role="tooltip">
          <div class="submap-tip-title">Stage ${s.num} · ${s.fullTitle} (${s.done}/${s.target})</div>
          <div class="submap-tip-row"><strong>Learns:</strong> ${s.learns}</div>
          <div class="submap-tip-row"><strong>To pass this stage:</strong> ${s.passReq}</div>
        </div>
      </div>${conn}`;
  }).join('');

  const gateMsg = wp.readiness?.needsReview
    ? `⚠ Review needed before advancing: re-groove <strong>${wp.readiness.reviewItems.join(', ')}</strong> until solid!`
    : speedId > 0
      ? `${tierObj.label} Challenge: <strong>${clearedAtSpeed.length}/4 stages</strong> cleared${clearedAtSpeed.length < 4 ? ` · Next target: <strong>Stage ${nextSub}</strong> (${tierObj.minAcc}%+ accuracy)` : ' · Medal earned!'}`
      : wp.isComplete
        ? `✓ Floor ${wp.worldNum} Cleared (${wp.bossBestAcc}%) — <strong>${wp.nextWorldName}</strong> &amp; timed speed medals unlocked!`
        : wp.nextBoss
          ? `⚔ <strong>${wp.nextBoss.isWorldBoss ? 'FLOOR BOSS' : `STAGE ${wp.nextBoss.stageNum} MINI-BOSS`} READY:</strong> ${wp.nextBoss.icon} <strong>${wp.nextBoss.name}</strong> (${wp.nextBoss.hp} HP · ${wp.nextBoss.lives} ♥)`
          : `Clear Stages 1–3 &amp; their Mini-Bosses to face the <strong>Floor ${wp.worldNum} Boss</strong>`;

  containerEl.innerHTML = `
    <div class="submap-label">WORLD ${wp.worldNum} · ${wp.pct}%</div>
    <div class="submap-track">${cards}</div>
    <div class="submap-gate ${wp.readiness?.needsReview ? 'warn' : wp.isComplete ? 'done' : ''}">${gateMsg}</div>
  `;
}

export function isNodeUnlocked(node, getSkill, progress) {
  if (!node) return false;
  if (node.parentId) {
    const parent = WORLD_NODES.find(w => w.id === node.parentId);
    if (parent && !parent.isUnlocked(getSkill, progress)) return false;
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

  const worldStates = WORLD_NODES.map(w => ({
    node: w,
    unlocked: w.isUnlocked(getSkill, progress),
    complete: w.isComplete(getSkill, progress),
  }));

  // Determine the highest unlocked incomplete world (active frontier)
  const activeWorldIdx = Math.max(0, worldStates.findIndex(ws => ws.unlocked && !ws.complete));

  const svgParts = [];
  svgParts.push(`<svg class="ink-map-svg" viewBox="0 0 720 250" role="img" aria-label="Teeline Press Ink Trail World Map">`);

  // Subtle notebook ruling lines behind the ink trail
  svgParts.push(`<g class="map-rules">`);
  for (let y = 34; y <= 226; y += 32) {
    svgParts.push(`<line x1="18" y1="${y}" x2="702" y2="${y}" />`);
  }
  svgParts.push(`</g>`);

  // 1) Side-quest ink tributaries (curved gold/emerald branches — strictly gated by parent World! #34)
  for (const sq of SIDE_QUESTS) {
    const parent = WORLD_NODES.find(w => w.id === sq.parentId);
    const unlocked = isNodeUnlocked(sq, getSkill, progress);
    const cls = `trail-branch ${unlocked ? 'unlocked' : 'locked'}`;
    svgParts.push(`<path class="${cls}" style="stroke: var(${sq.colourVar})" d="${branchPath(parent, sq)}" />`);
  }

  // 2) Main fountain-pen ink trail segments between Worlds 1 -> 5
  for (let i = 0; i < worldStates.length - 1; i++) {
    const a = worldStates[i];
    const b = worldStates[i + 1];
    const d = cubicPath(a.node, b.node);
    const segClass = a.complete && b.unlocked
      ? 'trail-seg done'
      : (a.unlocked && (b.unlocked || i === activeWorldIdx))
        ? 'trail-seg active'
        : 'trail-seg locked';
    svgParts.push(`<path class="${segClass}" d="${d}" />`);
  }

  // 3) Side-quest diamond nodes
  for (const sq of SIDE_QUESTS) {
    const unlocked = isNodeUnlocked(sq, getSkill, progress);
    const selected = selectedNodeId === sq.id;
    const cls = `map-sq ${unlocked ? 'unlocked' : 'locked'}${selected ? ' selected' : ''}`;
    svgParts.push(`
      <g class="${cls}" data-node="${sq.id}" tabindex="${unlocked ? '0' : '-1'}" role="button" aria-label="${sq.name}">
        <rect x="${sq.x - 13}" y="${sq.y - 13}" width="26" height="26" rx="5"
          transform="rotate(45 ${sq.x} ${sq.y})"
          style="--node-col: var(${sq.colourVar})" />
        <text class="sq-icon" x="${sq.x}" y="${sq.y + 4}" text-anchor="middle">${unlocked ? '✦' : '🔒'}</text>
        <text class="node-lbl sq-lbl" x="${sq.x}" y="${sq.y + 27}" text-anchor="middle">${sq.shortName}</text>
      </g>
    `);
  }

  // 4) Main World circular ink-stamp nodes
  for (let i = 0; i < worldStates.length; i++) {
    const { node: w, unlocked, complete } = worldStates[i];
    const selected = selectedNodeId === w.id;
    const isFrontier = i === activeWorldIdx && !complete;
    const cls = `map-world ${complete ? 'done' : unlocked ? 'unlocked' : 'locked'}${selected ? ' selected' : ''}${isFrontier ? ' frontier' : ''}`;
    const wp = getWorldProgress(w.id, getSkill, progress);
    const earnedStars = progress.worldMedals?.[w.id] || 0;
    const starText = earnedStars > 0 ? '★'.repeat(earnedStars) : '';
    const badgeText = complete ? '✓' : unlocked ? `${w.num}` : '🔒';
    svgParts.push(`
      <g class="${cls}" data-node="${w.id}" tabindex="${unlocked ? '0' : '-1'}" role="button" aria-label="World ${w.num}: ${w.name}">
        ${selected || isFrontier ? `<circle class="node-pulse" cx="${w.x}" cy="${w.y}" r="26" />` : ''}
        <circle class="node-ring" cx="${w.x}" cy="${w.y}" r="21" />
        <text class="node-num" x="${w.x}" y="${w.y + 5}" text-anchor="middle">${badgeText}</text>
        <text class="node-lbl" x="${w.x}" y="${w.y + 36}" text-anchor="middle">${w.shortName}</text>
        <text class="node-sub" x="${w.x}" y="${w.y + 49}" text-anchor="middle">${wp.doneSigns}S · ${wp.doneWords}W</text>
        ${starText ? `<text class="node-stars" x="${w.x}" y="${w.y - 26}" text-anchor="middle">${starText}</text>` : ''}
      </g>
    `);
  }

  svgParts.push(`</svg>`);

  // Inspector bar directly underneath showing the currently selected World, Side-Quest, or Newsroom Beat (#29, #33)
  const sel = getMapNodeById(selectedNodeId);
  const isSideQuest = SIDE_QUESTS.some(sq => sq.id === sel.id) || SPECIALIST_BEATS.some(b => b.id === sel.id);
  const selBadge = isSideQuest ? sel.badge : `WORLD ${sel.num} OF 5`;
  const selTitle = isSideQuest ? sel.name : `World ${sel.num}: ${sel.name}`;
  const selLocked = !isNodeUnlocked(sel, getSkill, progress);
  const bestStars = !isSideQuest ? (progress.worldMedals?.[sel.id] || 0) : 0;
  const maxUnlockedSpeed = !isSideQuest ? getMaxUnlockedSpeedTier(sel.id, getSkill, progress) : 0;
  const effectiveSpeedTier = Math.min(selectedSpeedTier, maxUnlockedSpeed);

  const speedButtons = (!isSideQuest && !selLocked)
    ? `<div class="speed-tier-bar" role="group" aria-label="Speed Tier">
        ${SPEED_TIERS.map(t => {
          const unlockedSpeed = t.id <= maxUnlockedSpeed;
          const earned = t.stars > 0 && bestStars >= t.stars;
          const clearedCount = t.stars > 0 ? getClearedSubLevelsForSpeed(sel.id, t.id, progress).length : 0;
          const active = effectiveSpeedTier === t.id;
          const prevTier = t.id > 0 ? SPEED_TIERS[t.id - 1] : null;
          const lockHint = t.id <= 1
            ? `Pass World ${sel.num} in Studio first to unlock ${t.short}`
            : `Clear all 4 stages of World ${sel.num} at ${prevTier ? prevTier.short : 'previous tier'} first`;
          const tip = unlockedSpeed
            ? (t.timed ? `Timed ${t.speedMult}× wire · Clear all 4 stages at ${t.minAcc}%+ accuracy (${clearedCount}/4 done)` : 'Untimed form practice')
            : lockHint;
          const suffix = earned ? ' ✓' : (unlockedSpeed && t.stars > 0 && clearedCount > 0 ? ` ${clearedCount}/4` : '');
          return `<button type="button" class="st-pill${active ? ' active' : ''}${earned ? ' earned' : ''}${unlockedSpeed ? '' : ' locked'}" data-speed="${t.id}"${unlockedSpeed ? '' : ' disabled'} title="${tip}">${unlockedSpeed ? '' : '🔒 '}${t.short}${suffix}</button>`;
        }).join('')}
      </div>`
    : '';

  const w5Unlocked = WORLD_NODES[4].isUnlocked(getSkill, progress);
  const beatsStrip = w5Unlocked
    ? `
    <div class="beats-strip" role="group" aria-label="Specialist Newsroom Beats">
      <span class="beats-lbl">NEWSROOM BEATS:</span>
      ${SPECIALIST_BEATS.map(b =>
        `<button type="button" class="beat-pill${selectedNodeId === b.id ? ' active' : ''}" data-node="${b.id}">${b.shortName}</button>`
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
      ${selLocked ? '<span class="badge warn">LOCKED · FINISH PREVIOUS WORLD</span>' : speedButtons}
    </div>
  `;

  containerEl.querySelectorAll('[data-speed]').forEach(btn => {
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      if (btn.disabled) return;
      const tid = Number(btn.getAttribute('data-speed'));
      if (tid <= maxUnlockedSpeed && onSelectSpeedTier) onSelectSpeedTier(tid);
    });
  });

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

// Build a focused card queue for optional Side-Quests (Contrast Dojo / Homograph Hunter)
export function buildSideQuestQueue(sideQuestKind, unlockedSigns, getSkill) {
  const unlockedSet = new Set(unlockedSigns);
  if (sideQuestKind === 'contrast_dojo') {
    const ids = [];
    for (const mp of MINIMAL_PAIRS) {
      if (mp.pair.every(s => unlockedSet.has(s))) {
        const [a, b] = mp.pair;
        ids.push({ id: a, contrastPair: mp }, { id: b, contrastPair: mp }, { id: a, contrastPair: mp }, { id: b, contrastPair: mp });
      }
    }
    if (ids.length === 0) {
      const mp = MINIMAL_PAIRS[0];
      ids.push({ id: 'T', contrastPair: mp }, { id: 'D', contrastPair: mp }, { id: 'T', contrastPair: mp }, { id: 'D', contrastPair: mp });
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
