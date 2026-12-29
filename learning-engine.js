// =============================================================================
// TEELINE PRESS — STANDALONE LEARNING ENGINE (FSRS + SKILL-GRAPH DAG) (#41)
// Pure zero-DOM, zero-Three.js ES module for dual-channel motor/read memory,
// prerequisite error attribution, blind-card gating, and adaptive WPM.
// =============================================================================

import { CURRICULUM, OUTLINES, BRIEF_MIN_REPS, UNLOCK_REPS } from './curriculum.js';

// FSRS-4.5 power-law forgetting curve: R(t, S) = (1 + t / (9 * S))^-1
export const FSRS_DECAY_FACTOR = 9;
export const DEFAULT_DIFFICULTY = 5.0; // 1.0 (easiest) .. 10.0 (hardest)
export const MIN_BLIND_STABILITY = 10.0;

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
    return { failedId: id, weakestPrereq: null, reason: `Re-groove ${id} cleanly before advancing` };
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
  return { failedId: id, weakestPrereq: null, reason: `Re-groove ${id} cleanly before advancing` };
}

// =============================================================================
// DUAL-CHANNEL BLIND-CARD GATING (Zero Blind-Card Ambushes)
// =============================================================================
export function canServeBlind(id, { mem, reps = 0, seenBriefs = [], reiterateIds = new Set() }) {
  if (!id || reiterateIds.has(id)) return false;
  const seenBefore = (mem?.write?.seenGuided || 0) > 0 || seenBriefs.includes(id);
  if (!seenBefore) return false;
  const writeStable = (mem?.write?.stability || 0) >= MIN_BLIND_STABILITY;
  const repReady = reps >= BRIEF_MIN_REPS;
  return repReady || (writeStable && reps >= Math.floor(BRIEF_MIN_REPS * 0.7));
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
