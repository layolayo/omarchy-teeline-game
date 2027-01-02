// =============================================================================
// TEELINE PRESS — STANDALONE STROKE RECOGNISER & PROGRESSION ENGINE (#26)
// Zero DOM / zero Three.js dependencies (importable by index.html & Node tests)
// =============================================================================

import {
  polylineLength,
  resamplePolyline,
  CURRICULUM,
  OUTLINES,
  MINIMAL_PAIRS,
  isSameTeelineOutline,
  getUnlockedPassages,
  getUnlockedWritePhrases,
  PROGRESSION_MATRIX,
  getOutlineCategory,
  getWordOutlineKey,
  getSignPositionInWord,
  MASTER_REPS,
  BLIND_REPS,
  WORD_READY_REPS,
  DISJOIN_STEP_REPS,
} from './curriculum.js';
import { generateDynamicPassages } from './sentence-generator.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const REITERATE_WORD_STREAK = PROGRESSION_MATRIX.remediation.blindRecoveryRepsWord;
export const REITERATE_SIGN_STREAK = PROGRESSION_MATRIX.remediation.blindRecoveryRepsSign;

// =============================================================================
// STROKE MATH & UK TEELINE RECOGNISER
// =============================================================================
export function normalizePts(pts) {
  if (!Array.isArray(pts) || pts.length === 0) {
    return { pts: [], minX: 0, maxX: 0, minY: 0, maxY: 0, cx: 0, cy: 0, span: 0.55 };
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, cx = 0, cy = 0;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    cx += x; cy += y;
  }
  cx /= pts.length; cy /= pts.length;
  const span = Math.max(maxX - minX, maxY - minY, 0.55);
  return { pts: pts.map(([x, y]) => [(x - cx) / span, (y - cy) / span]), minX, maxX, minY, maxY, cx, cy, span };
}

export function compareResampled(pNorm, tNorm) {
  if (!Array.isArray(pNorm) || !Array.isArray(tNorm) || pNorm.length === 0 || pNorm.length !== tNorm.length) {
    return { dist: 2, dir: -1 };
  }
  const n = pNorm.length;
  let distSum = 0, dirSum = 0, dirCount = 0;
  for (let i = 0; i < n; i++) {
    distSum += Math.hypot(pNorm[i][0] - tNorm[i][0], pNorm[i][1] - tNorm[i][1]);
    if (i > 0) {
      const pdx = pNorm[i][0] - pNorm[i - 1][0], pdy = pNorm[i][1] - pNorm[i - 1][1];
      const tdx = tNorm[i][0] - tNorm[i - 1][0], tdy = tNorm[i][1] - tNorm[i - 1][1];
      const pl = Math.hypot(pdx, pdy), tl = Math.hypot(tdx, tdy);
      if (pl > 1e-4 && tl > 1e-4) { dirSum += (pdx * tdx + pdy * tdy) / (pl * tl); dirCount++; }
    }
  }
  return { dist: distSum / n, dir: dirCount > 0 ? dirSum / dirCount : 0 };
}

export function compareClosedLoop(pNorm, tNorm) {
  let bestScore = -1, best = { dist: 2, dir: -1 };
  const n = tNorm.length;
  for (const cand of [tNorm, [...tNorm].reverse()]) {
    for (let shift = 0; shift < n; shift += 2) {
      const rotated = cand.slice(shift).concat(cand.slice(0, shift));
      const res = compareResampled(pNorm, rotated);
      const sc = (1 - res.dist) * 0.7 + res.dir * 0.3;
      if (sc > bestScore) { bestScore = sc; best = res; }
    }
  }
  return best;
}

export function gradeAttempt(playerStrokes, outline) {
  const targetStrokes = outline?.strokes;
  if (!Array.isArray(targetStrokes) || targetStrokes.length === 0
      || !Array.isArray(playerStrokes) || playerStrokes.length < targetStrokes.length
      || playerStrokes.some(s => !Array.isArray(s) || s.length < 2)) {
    return {
      accuracy: 0,
      passed: false,
      gold: false,
      coaching: `Draw all ${targetStrokes?.length || 1} stroke${(targetStrokes?.length || 1) === 1 ? '' : 's'} clearly!`,
    };
  }
  const N = 40;
  const allP = playerStrokes.flat();
  let minY = Infinity, maxY = -Infinity, sumY = 0;
  for (const [, y] of allP) { if (y < minY) minY = y; if (y > maxY) maxY = y; sumY += y; }
  const midY = sumY / Math.max(1, allP.length);

  let bestMetrics = null, reversedBetter = false;
  let singlePN = null, singleTN = null;
  let multiPNorms = null, multiTNorms = null, bestPerm = null;

  if (targetStrokes.length === 1) {
    singlePN = normalizePts(resamplePolyline(playerStrokes[0], N));
    singleTN = normalizePts(resamplePolyline(targetStrokes[0], N));
    if (outline.anyDir) {
      bestMetrics = compareClosedLoop(singlePN.pts, singleTN.pts);
    } else {
      const fwd = compareResampled(singlePN.pts, singleTN.pts);
      const rev = compareResampled([...singlePN.pts].reverse(), singleTN.pts);
      bestMetrics = fwd;
      if (rev.dist < fwd.dist * 0.62 && rev.dir > fwd.dir + 0.35) reversedBetter = true;
    }
  } else {
    const k = targetStrokes.length;
    const identity = Array.from({ length: k }, (_, i) => i);
    let perms = [identity];
    if (!outline.orderedStrokes) {
      if (k === 2) perms = [[0, 1], [1, 0]];
      else if (k === 3) perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    }
    multiPNorms = identity.map(j => normalizePts(resamplePolyline(playerStrokes[j], N)));
    multiTNorms = identity.map(j => normalizePts(resamplePolyline(targetStrokes[j], N)));
    let bestCombined = -Infinity, worstDist = 0, worstDir = 1;
    for (const perm of perms) {
      let distSum = 0, dirSum = 0, curWorstDist = 0, curWorstDir = 1;
      for (let j = 0; j < k; j++) {
        const pPts = multiPNorms[j].pts;
        const tPts = multiTNorms[perm[j]].pts;
        const mf = compareResampled(pPts, tPts);
        const mr = compareResampled([...pPts].reverse(), tPts);
        const m = outline.orderedStrokes ? mf : (mf.dist <= mr.dist ? mf : mr);
        distSum += m.dist;
        dirSum += m.dir;
        if (m.dist > curWorstDist) curWorstDist = m.dist;
        if (m.dir < curWorstDir) curWorstDir = m.dir;
      }
      const dist = distSum / k, dir = dirSum / k;
      const val = (1 - dist) * 0.7 + dir * 0.3;
      if (val > bestCombined) {
        bestCombined = val;
        bestMetrics = { dist, dir };
        bestPerm = perm;
        worstDist = curWorstDist;
        worstDir = curWorstDir;
      }
    }
    if (worstDist > 0.42 || worstDir < 0.15) {
      bestMetrics.dist = Math.max(bestMetrics.dist, worstDist * 0.85);
      bestMetrics.dir = Math.min(bestMetrics.dir, worstDir);
    }
  }

  let coaching = '', posPenalty = 0;

  // Inter-stroke relative-position check for multi-stroke outlines (prevents wildly detached 2nd/3rd strokes passing)
  if (multiPNorms && multiTNorms && bestPerm && !outline.tdPair) {
    const allT = targetStrokes.flat();
    let pMinX = Infinity, pMaxX = -Infinity, tMinX = Infinity, tMaxX = -Infinity, tMinY2 = Infinity, tMaxY2 = -Infinity;
    for (const [x] of allP) { if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x; }
    for (const [x, y] of allT) { if (x < tMinX) tMinX = x; if (x > tMaxX) tMaxX = x; if (y < tMinY2) tMinY2 = y; if (y > tMaxY2) tMaxY2 = y; }
    const pSpan = Math.max(0.85, pMaxX - pMinX, maxY - minY);
    const refSpan = Math.max(0.85, multiPNorms[0].span, multiTNorms[bestPerm[0]].span);
    const tSpan = Math.max(0.85, tMaxX - tMinX, tMaxY2 - tMinY2);
    const normSpan = Math.max(0.85, Math.min(pSpan, Math.max(tSpan, refSpan) * 1.35));
    let maxOffsetErr = 0;
    for (let j = 1; j < multiPNorms.length; j++) {
      const pdx = (multiPNorms[j].cx - multiPNorms[0].cx) / normSpan;
      const pdy = (multiPNorms[j].cy - multiPNorms[0].cy) / normSpan;
      const tdx = (multiTNorms[bestPerm[j]].cx - multiTNorms[bestPerm[0]].cx) / tSpan;
      const tdy = (multiTNorms[bestPerm[j]].cy - multiTNorms[bestPerm[0]].cy) / tSpan;
      const err = Math.hypot(pdx - tdx, pdy - tdy);
      if (err > maxOffsetErr) maxOffsetErr = err;
    }
    if (maxOffsetErr > 0.72) {
      posPenalty += Math.min(44, Math.round((maxOffsetErr - 0.55) * 55));
      coaching = coaching || 'Keep disjoined strokes positioned close together in their proper places!';
    }
  }

  // Scale & aspect guard for single-stroke base signs (separates wide W/M from small vowel indicators O/U/A/I/V)
  if (singlePN && singleTN && !CURRICULUM.isWord(outline.id)) {
    const scaleRatio = singlePN.span / Math.max(0.25, singleTN.span);
    if (scaleRatio < 0.50 || scaleRatio > 1.95) {
      posPenalty += 38;
      coaching = coaching || `Watch the size of ${outline.label} — vowels are compact, consonants are fuller!`;
    }
    const pW = Math.max(0.12, singlePN.maxX - singlePN.minX);
    const pH = Math.max(0.12, singlePN.maxY - singlePN.minY);
    const tW = Math.max(0.12, singleTN.maxX - singleTN.minX);
    const tH = Math.max(0.12, singleTN.maxY - singleTN.minY);
    const aspectDiff = Math.abs(Math.log((pW / pH) / (tW / tH)));
    if (aspectDiff > 0.72) {
      posPenalty += 36;
      coaching = coaching || `Check the width-to-height proportions of ${outline.label}!`;
    }
  }

  if (outline.mustRise || outline.mustRiseFirst) {
    const s0 = playerStrokes[0];
    const t0 = targetStrokes[0];
    const tokN = Math.max(2, outline.tokens ? outline.tokens.filter(t => t !== '/').length : 2);
    const frac = outline.mustRiseFirst && targetStrokes.length === 1 ? Math.min(0.5, 1 / tokN) : 1.0;
    const pIdx = Math.min(s0.length - 1, Math.max(1, Math.floor((s0.length - 1) * frac)));
    const tIdx = Math.min(t0.length - 1, Math.max(1, Math.floor((t0.length - 1) * frac)));
    // Only enforce upward rise when the reference outline's own initial segment rises!
    if (t0[tIdx][1] >= t0[0][1] + 0.14 && s0[pIdx][1] < s0[0][1] + 0.12) {
      posPenalty += 48;
      coaching = 'Always draw R UPWARDS from the baseline!';
    }
  }

  if ((outline.disjoinHighT || outline.label === 'RIGHT' || outline.label === 'PART' || outline.label === 'COURT') && playerStrokes.length >= 2 && targetStrokes.length >= 2) {
    const s2MidY = playerStrokes[1].reduce((a, p) => a + p[1], 0) / playerStrokes[1].length;
    const t2MidY = targetStrokes[1].reduce((a, p) => a + p[1], 0) / targetStrokes[1].length;
    const minY = Math.min(0.72, t2MidY - 0.32);
    if (s2MidY < minY) { posPenalty += 38; coaching = coaching || 'Put the disjoined T HIGH after R!'; }
  } else if ((outline.disjoinLowD || outline.label === 'RED') && playerStrokes.length >= 2 && targetStrokes.length >= 2) {
    const s2MidY = playerStrokes[1].reduce((a, p) => a + p[1], 0) / playerStrokes[1].length;
    const t2MidY = targetStrokes[1].reduce((a, p) => a + p[1], 0) / targetStrokes[1].length;
    const maxY = Math.max(0.85, t2MidY + 0.32);
    if (s2MidY > maxY) { posPenalty += 38; coaching = coaching || 'Put the disjoined D LOWER after R!'; }
  } else if (outline.tdPair && playerStrokes.length === 2) {
    const s1 = playerStrokes[0], s2 = playerStrokes[1];
    const s1MidY = s1.reduce((a, p) => a + p[1], 0) / s1.length;
    const s2MidY = s2.reduce((a, p) => a + p[1], 0) / s2.length;
    const s1EndX = s1[s1.length - 1][0], s2EndX = s2[s2.length - 1][0];
    if (outline.tdPair === 'TD') {
      if (s1MidY < 0.65) { posPenalty += 36; coaching = coaching || 'Start TD (TO-DO) with T high on the T-line!'; }
      else if (s2MidY > s1MidY - 0.14) { posPenalty += 36; coaching = coaching || 'Step D slightly DOWN below T!'; }
      else if (s2MidY < 0.18) { posPenalty += 22; coaching = coaching || 'Keep D tucked closer just below T (above the baseline)!'; }
      else if (s2EndX < s1EndX + 0.06) { posPenalty += 16; coaching = coaching || 'Stagger D slightly to the right under T!'; }
    } else if (outline.tdPair === 'DT') {
      if (s1MidY > 0.55 || s1MidY < -0.35) { posPenalty += 36; coaching = coaching || 'Start DT (DATE) with D on the baseline!'; }
      else if (s2MidY < s1MidY + 0.14) { posPenalty += 36; coaching = coaching || 'Step T slightly UP above D!'; }
      else if (s2EndX < s1EndX + 0.06) { posPenalty += 16; coaching = coaching || 'Stagger T slightly to the right above D!'; }
    } else if (outline.tdPair === 'DD') {
      if (s1MidY > 0.55 || s1MidY < -0.35) { posPenalty += 36; coaching = coaching || 'Start DD (DID) with D on the baseline!'; }
      else if (s2MidY > s1MidY - 0.14) { posPenalty += 36; coaching = coaching || 'Tuck the second D closely BELOW the baseline!'; }
      else if (s2EndX < s1EndX + 0.06) { posPenalty += 16; coaching = coaching || 'Stagger the second D slightly to the right!'; }
    } else if (outline.tdPair === 'TT') {
      if (s1MidY < 0.50) { posPenalty += 36; coaching = coaching || 'Start TT (TIGHT) with T above the baseline!'; }
      else if (s2MidY < s1MidY + 0.14) { posPenalty += 36; coaching = coaching || 'Tuck the second T closely ABOVE the first T!'; }
      else if (s2EndX < s1EndX + 0.06) { posPenalty += 16; coaching = coaching || 'Stagger the second T slightly to the right!'; }
    }
  }

  const allTargetPts = targetStrokes.flat();
  const targetMinY = Math.min(...allTargetPts.map(p => p[1]));
  const targetMidY = allTargetPts.reduce((a, p) => a + p[1], 0) / Math.max(1, allTargetPts.length);
  if (outline.pos === 'above') {
    if (targetMinY < -0.15) {
      // Words starting ABOVE the line with a trailing descender (e.g. TOP, TAP, TIP, TAPE, TRIP):
      // check that the top starts above the line AND the descender plunges cleanly through the baseline!
      if (maxY < 0.55) { posPenalty += 38; coaching = coaching || `Start ${outline.label} ABOVE the line!`; }
      else if (minY > -0.12) { posPenalty += 34; coaching = coaching || `Drop the descender THROUGH the baseline for ${outline.label}!`; }
    } else if (midY < 0.42) {
      posPenalty += 42; coaching = coaching || `Write ${outline.label} ABOVE the line!`;
    }
  } else if (outline.pos === 'through') {
    if (minY > -0.18) { posPenalty += 42; coaching = coaching || `Cut THROUGH the baseline for ${outline.label}!`; }
    else if (maxY < 0.08) { posPenalty += 30; coaching = coaching || `Start ${outline.label} above the line, then cut through!`; }
  } else if (outline.pos === 'below') {
    if (maxY > 0.16) { posPenalty += 42; coaching = coaching || `Write ${outline.label} cleanly BELOW the baseline!`; }
    else if (midY > -0.14) { posPenalty += 32; coaching = coaching || `Keep ${outline.label} tucked BELOW the baseline!`; }
  } else if (outline.pos === 'on') {
    if (outline.label === 'D' && midY > 0.62) { posPenalty += 42; coaching = coaching || 'Write D ON the baseline (above is T)!'; }
    else if (targetMinY >= -0.15 && minY < -0.38) {
      posPenalty += 40;
      coaching = coaching || (outline.label === 'H' ? 'Stop H ON the baseline (through is P)!' : `Keep ${outline.label} ON the baseline (do not cut through below)!`);
    }
    else if (midY > Math.max(0.75, targetMidY + 0.52) || maxY < -0.15) {
      posPenalty += 38; coaching = coaching || `Rest ${outline.label} on the baseline!`;
    }
  }

  if (outline.anyDir) {
    const p = playerStrokes[0];
    const closeDist = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]);
    const span = Math.max(0.25, polylineLength(p) / Math.PI);
    if (closeDist > span * 0.85) { posPenalty += 22; coaching = coaching || `Close the loop for ${outline.label}!`; }
  } else if (targetStrokes.length === 1) {
    // Signed chord bulge: distinguishes upward arch (M ∩), downward bowl (W ∪), flat bar (D/T —),
    // and joined-word elbows (D+R = DARE, H+T = HAT, T+P = TOP) from single straight strokes!
    const signedBulge = pts => {
      const a = pts[0], b = pts[pts.length - 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const chord = Math.hypot(dx, dy);
      if (chord < 0.25) return 0;
      const i0 = Math.floor(pts.length * 0.35), i1 = Math.max(i0 + 1, Math.floor(pts.length * 0.65));
      let sum = 0, cnt = 0;
      for (let i = i0; i <= Math.min(pts.length - 1, i1); i++) {
        sum += (dx * (pts[i][1] - a[1]) - dy * (pts[i][0] - a[0])) / (chord * chord);
        cnt++;
      }
      return cnt ? sum / cnt : 0;
    };
    const tRes = resamplePolyline(targetStrokes[0], N);
    const pRes = resamplePolyline(playerStrokes[0], N);
    const tBulge = signedBulge(tRes);
    const pBulge = signedBulge(pRes);
    const tPts = targetStrokes[0], pPts = playerStrokes[0];
    const tDx = tPts[tPts.length - 1][0] - tPts[0][0], tDy = tPts[tPts.length - 1][1] - tPts[0][1];
    const tChord = Math.hypot(tDx, tDy);
    const pChord = Math.hypot(pPts[pPts.length - 1][0] - pPts[0][0], pPts[pPts.length - 1][1] - pPts[0][1]);
    const tRatio = tChord > 0.05 ? polylineLength(tPts) / tChord : 9.9;
    const pRatio = pChord > 0.05 ? polylineLength(pPts) / pChord : 9.9;

    if (!CURRICULUM.isWord(outline.id)) {
      if (tRatio >= 1.35 && pRatio < 1.14) {
        posPenalty += 46;
        coaching = coaching || `Curve/bend clearly for ${outline.label} — ${outline.dirHint}`;
      } else if (tRatio < 2.0 && Math.abs(tBulge) >= 0.14) {
        if (pBulge * tBulge <= 0 || Math.abs(pBulge) < 0.08) {
          posPenalty += 48;
          const isHoriz = Math.abs(tDx) > Math.abs(tDy);
          coaching = coaching || (isHoriz
            ? (tBulge > 0
                ? `Arch UPWARDS cleanly for ${outline.label} (∩) — not flat or dipping like W!`
                : `Dip DOWNWARDS into a bowl for ${outline.label} (∪) — not an upward M arch or flat line!`)
            : `Curve in the right direction for ${outline.label} — ${outline.dirHint}`);
        }
      } else if (Math.abs(tBulge) < 0.04 && Math.abs(pBulge) > 0.17) {
        posPenalty += 42;
        coaching = coaching || `Keep ${outline.label} straight and flat — not curved like M or W!`;
      }

      // Vertical start/end placement check for single-stroke base signs (e.g. starting P near baseline instead of T-line!)
      const startErr = Math.abs(pPts[0][1] - tPts[0][1]);
      const endErr = Math.abs(pPts[pPts.length - 1][1] - tPts[tPts.length - 1][1]);
      if (startErr > 0.34) {
        const sPen = Math.min(48, Math.round((startErr - 0.34) * 72));
        posPenalty += sPen;
        if (!coaching && sPen >= 16) {
          coaching = pPts[0][1] < tPts[0][1]
            ? `Start ${outline.label} HIGHER (near the T-line)!`
            : `Start ${outline.label} LOWER (closer to the baseline)!`;
        }
      }
      if (endErr > 0.38) {
        const ePen = Math.min(38, Math.round((endErr - 0.38) * 56));
        posPenalty += ePen;
        if (!coaching && ePen >= 16) {
          coaching = pPts[pPts.length - 1][1] > tPts[tPts.length - 1][1]
            ? `Extend ${outline.label} further DOWN!`
            : `Stop ${outline.label} higher up!`;
        }
      }
    } else if (CURRICULUM.getTokenCount(outline.id) >= 2) {
      // Multi-letter 1-stroke joined word guard: a single straight line (e.g. plain R or D)
      // must NEVER falsely pass a bent/angled joined word (e.g. DARE = D+R, HAT = H+T, TOP = T+P)!
      const segTurnCos = pts => {
        const k = Math.max(2, Math.floor(pts.length * 0.35));
        const ax = pts[k][0] - pts[0][0], ay = pts[k][1] - pts[0][1];
        const bx = pts[pts.length - 1][0] - pts[pts.length - 1 - k][0], by = pts[pts.length - 1][1] - pts[pts.length - 1 - k][1];
        const al = Math.hypot(ax, ay), bl = Math.hypot(bx, by);
        return (al > 1e-4 && bl > 1e-4) ? (ax * bx + ay * by) / (al * bl) : 1;
      };
      const tTurn = segTurnCos(tRes);
      const pTurn = segTurnCos(pRes);
      const targetHasCorner = Math.abs(tBulge) >= 0.09 || tRatio >= 1.12 || tTurn < 0.80;
      const playerIsStraight = Math.abs(pBulge) < 0.045 && pRatio < 1.05 && pTurn > 0.94;
      if (targetHasCorner && playerIsStraight) {
        posPenalty += 46;
        coaching = coaching || `Draw the full join for ${outline.label} (${outline.rule}) — not a single straight stroke!`;
      } else if (tRatio < 1.9 && Math.abs(tBulge) >= 0.13 && pBulge * tBulge < -0.008) {
        posPenalty += 40;
        coaching = coaching || `Check the join angle for ${outline.label} — ${outline.rule}`;
      }

      // Per-segment guard on 1-stroke joined words (2, 3, or 4 segments matching tokenCount):
      // prevents clean earlier letters from carrying an inverted or sloppy letter in 2-, 3-, or 4-part words.
      const tokCount = CURRICULUM.getTokenCount(outline.id);
      const segCount = Math.min(4, Math.max(2, tokCount));
      let worstSegDir = 1, worstSegDist = 0, worstSegIdx = 0, invertedSeg = false;
      for (let s = 0; s < segCount; s++) {
        const i0 = Math.floor((s * N) / segCount);
        const i1 = s === segCount - 1 ? N : Math.floor(((s + 1) * N) / segCount);
        const pSeg = singlePN.pts.slice(i0, i1);
        const tSeg = singleTN.pts.slice(i0, i1);
        const sm = compareResampled(pSeg, tSeg);
        if (sm.dir < worstSegDir) { worstSegDir = sm.dir; worstSegIdx = s; }
        if (sm.dist > worstSegDist) worstSegDist = sm.dist;
        const bt = signedBulge(tRes.slice(i0, i1));
        const bp = signedBulge(pRes.slice(i0, i1));
        if (Math.abs(bt) >= 0.13 && bp * bt < -0.015) invertedSeg = true;
      }
      const dirFloor = segCount >= 3 ? 0.26 : 0.32;
      const distCeil = segCount >= 3 ? 0.38 : 0.34;
      if (worstSegDir < dirFloor) {
        posPenalty += Math.min(40, Math.round((dirFloor + 0.06 - worstSegDir) * 75));
        const partLabel = worstSegIdx === 0 ? 'opening' : (worstSegIdx === segCount - 1 ? 'ending' : 'middle');
        coaching = coaching || `Check the ${partLabel} of ${outline.label} (${outline.rule})!`;
      } else if (worstSegDist > distCeil) {
        posPenalty += Math.min(36, Math.round((worstSegDist - (distCeil - 0.04)) * 90));
        coaching = coaching || `Shape every letter cleanly in ${outline.label} (${outline.rule})!`;
      }
      if (invertedSeg) {
        posPenalty += 38;
        coaching = coaching || `Check the curve direction in ${outline.label} (${outline.rule}) — arch (M) vs bowl (W)!`;
      }
    }
  }

  if (!coaching && reversedBetter) { posPenalty += 26; coaching = `Direction: ${outline.dirHint}`; }

  const shapeScore = clamp(1 - bestMetrics.dist / 0.56, 0, 1);
  const dirScore = clamp((bestMetrics.dir + 0.35) / 1.35, 0, 1);
  const accuracy = Math.round(clamp((shapeScore * 0.66 + dirScore * 0.34) * 100 - posPenalty, 0, 100));
  if (!coaching && accuracy < 65) coaching = `Try again — ${outline.dirHint}`;

  return { accuracy, passed: accuracy >= 65, gold: accuracy >= 85, coaching };
}

// =============================================================================
// DYNAMIC MASTERY TARGETS & PROGRESSION SELECTORS
// =============================================================================
export function computeTargetReps(id, getSkill) {
  const catKey = getOutlineCategory(id, getSkill);
  const cfg = PROGRESSION_MATRIX.categories[catKey] || PROGRESSION_MATRIX.categories.sign;
  if (catKey === 'sign') return cfg.masteryReps;
  const entry = CURRICULUM.get(id);
  if (entry && cfg.groovedMasteryReps) {
    const allMastered = entry.reqs.every(r => getSkill(r).reps >= PROGRESSION_MATRIX.categories.sign.masteryReps);
    if (allMastered) return cfg.groovedMasteryReps;
  }
  return cfg.masteryReps;
}

export function computeWordLengthCap(getSkill) {
  const provenWords = CURRICULUM.wordIds.filter(w => getSkill(w).reps >= 2).length;
  if (provenWords < 3) return 2;
  if (provenWords < 7) return 3;
  return 6;
}

export function computeReadyWords(signs, { selectedStage = 0, getSkill }) {
  const minReps = selectedStage === 0 ? WORD_READY_REPS : 2;
  return CURRICULUM.sortWords(
    CURRICULUM.getUnlockedWords(signs).filter(w =>
      CURRICULUM.getReqs(w).every(req => getSkill(req).reps >= minReps) &&
      CURRICULUM.isDisjoinedEligible(w, signs, getSkill)
    )
  );
}

export function computeActiveWordPool(signs, { selectedStage = 0, getSkill, reiterateIds = new Set() }) {
  const ready = computeReadyWords(signs, { selectedStage, getSkill });
  const known = ready.filter(w => getSkill(w).reps >= 1);
  const stillGrooving = known.filter(w => {
    const blindAt = PROGRESSION_MATRIX.categories[getOutlineCategory(w, getSkill)]?.blindAtRep || 4;
    return getSkill(w).reps < Math.min(blindAt, computeTargetReps(w, getSkill));
  });
  if (reiterateIds.size > 0 || stillGrooving.length >= 2) return known;
  const maxLen = computeWordLengthCap(getSkill);
  const groovingDisjoined = stillGrooving.some(w => CURRICULUM.isDisjoined(w));
  const nextNew = [];
  let addedDisjoined = false;

  // Reserve slot 1 for an unseen distinct-family word exercising the newest unlocked letter
  // (preferring an unproven join position: initial vs medial/final) so solidification never starves!
  const newestSign = signs[signs.length - 1];
  if (newestSign && getSkill(newestSign).reps >= WORD_READY_REPS) {
    const provenFams = new Set();
    const provenPos = new Set();
    for (const kw of known) {
      if (!CURRICULUM.getReqs(kw).includes(newestSign)) continue;
      const blindAt = PROGRESSION_MATRIX.categories[getOutlineCategory(kw, getSkill)]?.blindAtRep || 4;
      if (getSkill(kw).reps >= blindAt + PROGRESSION_MATRIX.unlockGate.blindRecallsPerWord) {
        provenFams.add(getWordOutlineKey(kw));
        provenPos.add(getSignPositionInWord(kw, newestSign));
      }
    }
    const newestCands = ready.filter(w =>
      getSkill(w).reps === 0 &&
      CURRICULUM.getTokenCount(w) <= maxLen &&
      CURRICULUM.getReqs(w).includes(newestSign) &&
      !provenFams.has(getWordOutlineKey(w)) &&
      (!CURRICULUM.isDisjoined(w) || !groovingDisjoined)
    );
    if (newestCands.length > 0) {
      const pick = newestCands.find(w => !provenPos.has(getSignPositionInWord(w, newestSign))) || newestCands[0];
      nextNew.push(pick);
      if (CURRICULUM.isDisjoined(pick)) addedDisjoined = true;
    }
  }

  // Round-robin homograph twin introduction: favour families with the fewest known siblings
  // so TOP/TAP/TIP, HER/HERE/HEAR, and PUT/PAT/PET all rotate instead of HAT starving them!
  const knownByFewestSibs = [...known]
    .filter(kw => getSkill(kw).reps >= 2)
    .sort((a, b) => {
      const aKnownSibs = CURRICULUM.getFamily(a).filter(m => getSkill(m.id).reps >= 1).length;
      const bKnownSibs = CURRICULUM.getFamily(b).filter(m => getSkill(m.id).reps >= 1).length;
      if (aKnownSibs !== bKnownSibs) return aKnownSibs - bKnownSibs;
      return (getSkill(a).lastSeen || 0) - (getSkill(b).lastSeen || 0);
    });

  for (const kw of knownByFewestSibs) {
    const twin = ready.find(w =>
      w !== kw && getSkill(w).reps === 0 && !nextNew.includes(w)
      && CURRICULUM.getTokenCount(w) <= maxLen
      && isSameTeelineOutline(w, kw)
    );
    if (twin) {
      nextNew.push(twin);
      break;
    }
  }

  for (const w of ready) {
    if (getSkill(w).reps !== 0 || nextNew.includes(w)) continue;
    if (CURRICULUM.getTokenCount(w) > maxLen) continue;
    const isDisj = CURRICULUM.isDisjoined(w);
    if (isDisj && (groovingDisjoined || addedDisjoined)) continue;
    nextNew.push(w);
    if (isDisj) addedDisjoined = true;
    if (nextNew.length >= 2) break;
  }
  return [...known, ...nextNew];
}

export const READ_PAIR_UNLOCK_SINGLES = 5;
export const READ_STATEMENT_UNLOCK_PAIRS = 8;
export const READ_SENTENCE_UNLOCK_STATEMENTS = 8;
export const WRITE_PAIR_UNLOCK_WORDS = 4;
export const WRITE_CLAUSE_UNLOCK_PAIRS = 6;
export const WRITE_SENTENCE_UNLOCK_CLAUSES = 6;

const _dynPassageCache = new Map();
function getCachedDynamicPassages(signs) {
  const key = [...signs].sort().join(',');
  if (!_dynPassageCache.has(key)) {
    _dynPassageCache.set(key, generateDynamicPassages(signs, { maxPerKind: 48, seed: 1337 }));
  }
  return _dynPassageCache.get(key);
}

export function computeReadyPassages(signs, { readModeOnly = false, readStats = {}, getSkill }) {
  const minOutlineReps = readModeOnly ? 1 : 2;
  const rs = { singles: 0, pairs: 0, statements: 0, sentences: 0, ...readStats };
  const curated = getUnlockedPassages(signs);
  const dynamic = getCachedDynamicPassages(signs).readPassages;
  const seenTxt = new Set(curated.map(p => p.text.toLowerCase()));
  const combined = [...curated, ...dynamic.filter(p => !seenTxt.has(p.text.toLowerCase()))];
  const signSet = new Set(signs);
  const isFloor1Only = signs.length <= 10;
  const outlineReadable = oid => {
    if (getSkill(oid).reps >= minOutlineReps) return true;
    // In Cold-Read mode, any unlocked word built purely from already-practised signs is readable!
    // (Prevents Office 5 from collapsing to 4 repeated pairs when a player hasn't written every noun yet.)
    if (readModeOnly && CURRICULUM.isWord(oid)) {
      const reqs = CURRICULUM.getReqs(oid);
      if (isFloor1Only && CURRICULUM.getTokenCount(oid) > 3) return false;
      return reqs.length > 0 && reqs.every(r => signSet.has(r) && getSkill(r).reps >= 2);
    }
    return false;
  };
  const ready = combined.filter(p => {
    if (!p.outlines.every(outlineReadable)) return false;
    if (p.kind === 'pair' && rs.singles < READ_PAIR_UNLOCK_SINGLES) return false;
    if (p.kind === 'statement' && (rs.singles < READ_PAIR_UNLOCK_SINGLES || rs.pairs < READ_STATEMENT_UNLOCK_PAIRS)) return false;
    if (p.kind === 'sentence' && (rs.singles < READ_PAIR_UNLOCK_SINGLES || rs.pairs < READ_STATEMENT_UNLOCK_PAIRS || rs.statements < READ_SENTENCE_UNLOCK_STATEMENTS)) return false;
    return true;
  });
  // Sliding window (#39): once 3-word statements are solid and 4+ word sentences creep in, drop 2-word pairs
  if (ready.some(p => p.kind === 'sentence')) {
    return ready.filter(p => p.kind !== 'pair');
  }
  return ready;
}

export function computeReadyWritePhrases(signs, { readModeOnly = false, writePhraseStats = {}, getSkill }) {
  if (readModeOnly) return [];
  const ws = { pairs: 0, clauses: 0, sentences: 0, ...writePhraseStats };
  const provenWords = CURRICULUM.wordIds.filter(w => getSkill(w).reps >= 2).length;
  if (provenWords < WRITE_PAIR_UNLOCK_WORDS) return [];
  const curated = getUnlockedWritePhrases(signs);
  const dynamic = getCachedDynamicPassages(signs).writePhrases;
  const seenTxt = new Set(curated.map(p => p.text.toLowerCase()));
  const combined = [...curated, ...dynamic.filter(p => !seenTxt.has(p.text.toLowerCase()))];
  const ready = combined.filter(p => {
    if (!p.outlines.every(oid => oid === '/' || getSkill(oid).reps >= 2)) return false;
    if (p.kind === 'clause' && ws.pairs < WRITE_CLAUSE_UNLOCK_PAIRS) return false;
    if (p.kind === 'sentence' && (ws.pairs < WRITE_CLAUSE_UNLOCK_PAIRS || ws.clauses < WRITE_SENTENCE_UNLOCK_CLAUSES)) return false;
    return true;
  });
  // Sliding window (#39): once 3-word clauses are solid and 4+ word sentences creep in, drop 2-word pairs
  if (ready.some(p => p.kind === 'sentence')) {
    return ready.filter(p => p.kind !== 'pair');
  }
  return ready;
}

export function computePlayerGradientTier(signs, { readModeOnly = false, readStats = {}, getSkill }) {
  const rs = { singles: 0, pairs: 0, statements: 0, sentences: 0, ...readStats };
  const passages = computeReadyPassages(signs, { readModeOnly, readStats: rs, getSkill });
  const provenWords = CURRICULUM.wordIds.filter(w => getSkill(w).reps >= 2).length;
  const provenDisjoined = CURRICULUM.words.filter(w => w.disjoined && getSkill(w.id).reps >= DISJOIN_STEP_REPS).length;
  const continuousReady = CURRICULUM.isContinuousJoiningEstablished(getSkill);
  const groovedSigns = signs.filter(s => getSkill(s).reps >= WORD_READY_REPS).length;
  if (passages.some(p => p.kind === 'sentence')) return { tier: 6, label: 'TIER 6 · SENTENCES' };
  if (passages.some(p => p.kind === 'statement')) return { tier: 5, label: 'TIER 5 · STATEMENTS' };
  if (provenWords >= 4 && provenDisjoined >= 1) return { tier: 4, label: 'TIER 4 · 3-LETTER WORDS' };
  if (continuousReady) return { tier: 3, label: 'TIER 3 · DISJOINED PAIRS' };
  if (rs.singles >= 1 || provenWords >= 1 || groovedSigns >= 3) return { tier: 2, label: 'TIER 2 · CONTINUOUS JOINS' };
  return { tier: 1, label: 'TIER 1 · CORE LETTERS' };
}

// =============================================================================
// READING / TRANSCRIPTION DESK PURE ENGINE HELPERS
// =============================================================================
export function resolveDeskMode({ cardMode = 'learn', readModeOnly = false, roomNum = null } = {}) {
  if (readModeOnly || cardMode === 'read' || Number(roomNum) === 3) return 'read';
  return 'write';
}

export function evaluateReadChoice(card, choiceIdx, isSameOutlineFn = null) {
  const choices = Array.isArray(card?.choices) ? card.choices : [];
  if (choiceIdx < 0 || choiceIdx >= choices.length) {
    return { valid: false, isCorrect: false, isHomographMatch: false, wordCount: 1, accuracyScore: 0 };
  }
  const picked = choices[choiceIdx];
  const isPassage = !!card.passage;
  const wordCount = isPassage ? Math.max(1, card.passage.outlines.length) : 1;
  const exactMatch = isPassage ? picked === card.passage.text : picked === card.id;
  const homographMatch = !exactMatch && !isPassage && typeof isSameOutlineFn === 'function'
    ? !!isSameOutlineFn(picked, card.id)
    : false;
  const isCorrect = exactMatch || homographMatch;
  const priorMisses = Number(card.missCount || 0);
  const accuracyScore = isCorrect
    ? (priorMisses <= 0 ? 100 : priorMisses === 1 ? 60 : priorMisses === 2 ? 25 : 0)
    : 0;
  return { valid: true, isCorrect, isHomographMatch: homographMatch, wordCount, accuracyScore };
}

export function computeReadHintStep(card, currentLevel = 0) {
  if (!card || card.blindBoss) {
    return { allowed: false, nextLevel: currentLevel, shouldReplayStrokes: false, shouldEliminateDistractor: false };
  }
  const lvl = Math.min(2, Math.max(0, Number(currentLevel) || 0) + 1);
  return {
    allowed: true,
    nextLevel: lvl,
    shouldReplayStrokes: lvl >= 1,
    shouldEliminateDistractor: lvl >= 2,
  };
}

export function computeReadWpm(wordCount, elapsedSec) {
  const mins = Math.max(0.08, (Number(elapsedSec) || 0) / 60);
  return Math.round(Math.max(0, Number(wordCount) || 0) / mins);
}

export function computeReadCardTimeLimit(wordCount, targetWpm) {
  const wpm = Number(targetWpm) || 0;
  if (wpm <= 0) return 0; // untimed Draft mode
  const words = Math.max(1, Number(wordCount) || 1);
  // Generous reading envelope: base seconds per word + 2.2s recognition buffer
  return Math.max(3.5, Math.min(24, (words / wpm) * 60 + 2.2));
}

// =============================================================================
// THE REMINGTON DESK — TYPEWRITER COLD-TRANSCRIBE GRADER (#54)
// Unlocks naturally as you climb the Floors (Floor 2+ / ★★ Column+ / toggleable)
// =============================================================================
export function shouldUseRemingtonMode({ worldNum = 1, speedTierId = 0, userToggle = null } = {}) {
  if (userToggle === 'type') return true;
  if (userToggle === 'cards') return false;
  if (Number(speedTierId) >= 2) return true;
  if (Number(worldNum) >= 2) return true;
  return false;
}

function normaliseTranscript(str) {
  return String(str || '')
    .trim()
    .toUpperCase()
    .replace(/[.,!?;:'"“”‘’/]+/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateTypedTranscription(card, rawInput, { getFamilyFn = null, briefPromptFn = null } = {}) {
  const gotNorm = normaliseTranscript(rawInput);
  if (!card || !gotNorm) {
    return { valid: false, isCorrect: false, isHomographMatch: false, matchedLabel: '', wordCount: 1, accuracyScore: 0, wordResults: [] };
  }
  const priorMisses = Number(card.missCount || 0);
  const accFor = ok => ok ? (priorMisses <= 0 ? 100 : priorMisses === 1 ? 65 : priorMisses === 2 ? 30 : 0) : 0;

  if (card.passage) {
    const targetNorm = normaliseTranscript(card.passage.text);
    const wordCount = Math.max(1, card.passage.outlines.length);
    const expWords = targetNorm.split(' ').filter(Boolean);
    const gotWords = gotNorm.split(' ').filter(Boolean);
    const wordResults = expWords.map((ew, i) => ({
      expected: ew,
      got: gotWords[i] || '',
      ok: gotWords[i] === ew,
    }));
    for (let i = expWords.length; i < gotWords.length; i++) {
      wordResults.push({ expected: '', got: gotWords[i], ok: false });
    }
    const isCorrect = gotNorm === targetNorm || (gotWords.length === expWords.length && wordResults.every(w => w.ok));
    return {
      valid: true,
      isCorrect,
      isHomographMatch: false,
      matchedLabel: card.passage.text,
      wordCount,
      accuracyScore: accFor(isCorrect),
      wordResults,
    };
  }

  // Single sign or word: accept exact ID, spaced hyphenated ID, brief meaning(s), or any valid homograph sibling!
  const targetNorm = normaliseTranscript(card.id);
  const accepted = new Set([targetNorm]);
  const sibs = typeof getFamilyFn === 'function' ? (getFamilyFn(card.id) || []) : [];
  for (const s of sibs) accepted.add(normaliseTranscript(s));
  const brief = typeof briefPromptFn === 'function' ? briefPromptFn(card.id) : null;
  if (brief) {
    for (const part of String(brief).split(/[\/,]/)) {
      const n = normaliseTranscript(part);
      if (n) accepted.add(n);
    }
  }
  const isCorrect = accepted.has(gotNorm);
  const isHomographMatch = isCorrect && gotNorm !== targetNorm && sibs.some(s => normaliseTranscript(s) === gotNorm);
  return {
    valid: true,
    isCorrect,
    isHomographMatch,
    matchedLabel: gotNorm,
    wordCount: 1,
    accuracyScore: accFor(isCorrect),
    wordResults: [{ expected: targetNorm, got: gotNorm, ok: isCorrect }],
  };
}

// =============================================================================
// SUB-EDITOR'S CUT & PASTE — SENTENCE SLOT ASSEMBLY (#59)
// =============================================================================
export function buildCutAndPastePuzzle(card, { extraDistractors = [], rng = Math.random } = {}) {
  if (!card?.passage?.text) return null;
  const expectedWords = card.passage.text
    .replace(/[.,!?;:]+$/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (expectedWords.length < 2) return null;

  const expectedNormSet = new Set(expectedWords.map(w => normaliseTranscript(w)));
  const distractorCandidates = [];
  const addCandidate = raw => {
    const clean = String(raw || '').replace(/[.,!?;:'"“”‘’/]+/g, '').trim();
    if (!clean) return;
    const norm = normaliseTranscript(clean);
    if (!norm || expectedNormSet.has(norm)) return;
    if (!distractorCandidates.some(x => normaliseTranscript(x) === norm)) {
      distractorCandidates.push(clean.toLowerCase());
    }
  };

  for (const d of (card.passage.distractors || [])) {
    for (const tok of String(d).split(/\s+/)) addCandidate(tok);
  }
  for (const tok of extraDistractors) addCandidate(tok);

  // Shuffle distractor candidates and pick up to 2 plausible red herrings
  for (let i = distractorCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [distractorCandidates[i], distractorCandidates[j]] = [distractorCandidates[j], distractorCandidates[i]];
  }
  const pickedDistractors = distractorCandidates.slice(0, 2);

  // Match casing cleanly (all lowercase except first word if desired — keep lowercase tiles so position isn't given away!)
  const tileTexts = [...expectedWords.map(w => w.toLowerCase()), ...pickedDistractors];
  for (let i = tileTexts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tileTexts[i], tileTexts[j]] = [tileTexts[j], tileTexts[i]];
  }

  return {
    expectedWords,
    tiles: tileTexts.map((text, idx) => ({ id: idx, text })),
  };
}

export function evaluateCutAndPaste(expectedWords, placedTexts, missCount = 0) {
  const exp = Array.isArray(expectedWords) ? expectedWords : [];
  const got = Array.isArray(placedTexts) ? placedTexts : [];
  if (!exp.length) return { valid: false, isCorrect: false, wordCount: 0, accuracyScore: 0, wordResults: [] };
  const wordResults = exp.map((ew, i) => ({
    expected: ew,
    got: got[i] || '',
    ok: normaliseTranscript(got[i] || '') === normaliseTranscript(ew),
  }));
  const isCorrect = got.length === exp.length && wordResults.every(w => w.ok);
  const prior = Number(missCount || 0);
  const accuracyScore = isCorrect ? (prior <= 0 ? 100 : prior === 1 ? 65 : prior === 2 ? 30 : 0) : 0;
  return {
    valid: true,
    isCorrect,
    wordCount: exp.length,
    accuracyScore,
    wordResults,
  };
}

// =============================================================================
// PROOFREADER'S RED PEN — SPOT & FIX THE SHORTHAND BLUNDER (#57)
// Unlocks naturally on Floor 3+ (and cycleable in Reading Desk mode switcher)
// =============================================================================
export function buildRedPenPuzzle(card, { outlines = OUTLINES, minimalPairs = MINIMAL_PAIRS, rng = Math.random } = {}) {
  if (!card?.passage?.outlines || card.passage.outlines.length < 2) return null;
  const oids = card.passage.outlines.filter(id => outlines[id]?.strokes?.length);
  if (oids.length < 2) return null;

  const faultIdx = Math.floor(rng() * oids.length);
  const targetId = oids[faultIdx];
  const targetOutline = outlines[targetId];

  // Pick an authentic Teeline blunder: minimal-pair swap if available, otherwise vertical height shift!
  let faultStrokes = null;
  let ruleNote = '';
  const mp = minimalPairs.find(m => m.pair.includes(targetId));
  if (mp) {
    const twinId = mp.pair[0] === targetId ? mp.pair[1] : mp.pair[0];
    if (outlines[twinId]?.strokes?.length) {
      faultStrokes = outlines[twinId].strokes;
      ruleNote = `Minimal-pair blunder: that outline is ${twinId}, not ${targetId} (${mp.tip || targetOutline.rule}).`;
    }
  }
  if (!faultStrokes) {
    const pos = targetOutline.pos || 'on';
    const dy = pos === 'above' ? -0.92 : 0.92;
    faultStrokes = targetOutline.strokes.map(st => st.map(([x, y]) => [x, y + dy]));
    const posDesc = pos === 'above' ? 'ABOVE the line' : pos === 'through' ? 'THROUGH the line' : pos === 'below' ? 'BELOW the line' : 'ON the baseline';
    ruleNote = `Height blunder: "${targetId}" belongs ${posDesc} — shifted outlines change meaning in Teeline!`;
  }

  const items = oids.map((id, idx) => ({
    id,
    label: CURRICULUM.getBriefPrompt(id) || outlines[id]?.label || id,
    strokes: idx === faultIdx ? faultStrokes : outlines[id].strokes,
    correctStrokes: outlines[id].strokes,
    isFault: idx === faultIdx,
  }));

  return {
    variant: 'blunder',
    text: card.passage.text,
    faultIdx,
    faultId: targetId,
    ruleNote,
    items,
  };
}

// Punctuation-in-Context Red Pen Puzzles (#68 — Handbook for Teeline Teachers, Ch. 17 pp. 98-99)
export const PUNCTUATION_RED_PEN_PUZZLES = [
  {
    id: 'RP_PUNCT_COURT',
    rawText: 'The court heard the plea the judge set bail',
    fixedText: 'The court heard the plea / The judge set bail.',
    words: ['The court', 'heard the plea', 'the judge', 'set bail'],
    correctSlotIdx: 1,
    ruleNote: 'Insert Teeline / full stop after "plea" to separate the two independent clauses!',
  },
  {
    id: 'RP_PUNCT_ROAD',
    rawText: 'Police closed the road traffic moved west quickly',
    fixedText: 'Police closed the road / Traffic moved west quickly.',
    words: ['Police closed the road', 'traffic', 'moved west', 'quickly'],
    correctSlotIdx: 0,
    ruleNote: 'Insert Teeline / full stop after "road" — without it, "road traffic" misreads as one noun phrase!',
  },
  {
    id: 'RP_PUNCT_COUNCIL',
    rawText: 'The local council cut the rate press asked why',
    fixedText: 'The local council cut the rate / Press asked why.',
    words: ['The local', 'council', 'cut the rate', 'press asked why'],
    correctSlotIdx: 2,
    ruleNote: 'Insert Teeline / full stop after "rate" before the new subject "press".',
  },
  {
    id: 'RP_PUNCT_REPORT',
    rawText: 'She filed the report the paper ran it first',
    fixedText: 'She filed the report / The paper ran it first.',
    words: ['She filed', 'the report', 'the paper', 'ran it first'],
    correctSlotIdx: 1,
    ruleNote: 'Insert Teeline / full stop after "report" to prevent run-on copy.',
  },
  {
    id: 'RP_PUNCT_BRIEF',
    rawText: 'He read the brief we heard the local news',
    fixedText: 'He read the brief / We heard the local news.',
    words: ['He read the brief', 'we heard', 'the local', 'news'],
    correctSlotIdx: 0,
    ruleNote: 'Insert Teeline / full stop after "brief" before starting the second clause "we heard".',
  },
  {
    id: 'RP_PUNCT_OFFICE',
    rawText: 'The local press called the office no one answered',
    fixedText: 'The local press called the office / No one answered.',
    words: ['The local', 'press called', 'the office', 'no one answered'],
    correctSlotIdx: 2,
    ruleNote: 'Insert Teeline / full stop after "office" to keep Fleet Street copy crisp and unambiguous.',
  },
];

export function buildPunctuationRedPenPuzzle({ rng = Math.random } = {}) {
  const p = PUNCTUATION_RED_PEN_PUZZLES[Math.floor(rng() * PUNCTUATION_RED_PEN_PUZZLES.length)];
  const items = p.words.map((chunk, idx) => ({
    id: `${p.id}_SLOT_${idx}`,
    label: `After “${chunk}” /`,
    chunk,
    strokes: OUTLINES['/']?.strokes || [[[-0.5, -0.7], [0.5, 0.7]]],
    correctStrokes: OUTLINES['/']?.strokes || [[[-0.5, -0.7], [0.5, 0.7]]],
    isFault: idx === p.correctSlotIdx,
    isPunctuationSlot: true,
  }));
  return {
    variant: 'punctuation',
    id: p.id,
    text: p.rawText,
    fixedText: p.fixedText,
    faultIdx: p.correctSlotIdx,
    faultId: '/',
    ruleNote: p.ruleNote,
    items,
  };
}

export function evaluateRedPenPick(puzzle, pickedIdx, missCount = 0) {
  if (!puzzle || !Array.isArray(puzzle.items) || pickedIdx < 0 || pickedIdx >= puzzle.items.length) {
    return { valid: false, isCorrect: false, wordCount: 0, accuracyScore: 0, ruleNote: '' };
  }
  const isCorrect = pickedIdx === puzzle.faultIdx;
  const prior = Number(missCount || 0);
  const accuracyScore = isCorrect ? (prior <= 0 ? 100 : prior === 1 ? 65 : prior === 2 ? 30 : 0) : 0;
  return {
    valid: true,
    isCorrect,
    wordCount: puzzle.items.length,
    accuracyScore,
    ruleNote: puzzle.ruleNote,
  };
}

// =============================================================================
// WRITING CONVEYOR TWISTS: SUB'S BLUE PENCIL & DOUBLE-TAKE DUELS (#61)
// =============================================================================
// Chief Examiner Confusion Matrix (#68 — Handbook for Teeline Teachers, George Hill, Ch. 17 pp. 96-97)
export const CHIEF_EXAMINER_CONFUSIONS = [
  { id: 'EX_I_IF_YOU',     set: ['I', 'IF', 'YOU'],       tip: 'Chief Examiner hotspot: I (small tick) vs IF (F-stroke) vs YOU (narrow U cup)' },
  { id: 'EX_AS_IS_US',     set: ['AS', 'IS', 'US'],       tip: 'Chief Examiner hotspot: AS (A+S) vs IS (S brief) vs US (U+S)' },
  { id: 'EX_THIS_THESE',   set: ['THIS', 'THESE', 'THOSE'], tip: 'Chief Examiner hotspot: distinguish THIS / THESE / THOSE by medial vowel indicator' },
  { id: 'EX_IN_AN_ON',     set: ['IN', 'AN', 'ON'],       tip: 'Chief Examiner hotspot: IN (N brief) vs AN (A+N) vs ON (O+N)' },
  { id: 'EX_ON_WITH_YOUR', set: ['ON', 'WITH', 'YOUR'],   tip: 'Chief Examiner hotspot: keep ON (O+N), WITH (W), and YOUR (Y+R) distinct' },
  { id: 'EX_SHALL_SHOULD', set: ['SHALL', 'SHOULD'],      tip: 'Chief Examiner hotspot: SHALL (SH) vs SHOULD (SH+D)' },
  { id: 'EX_FROM_FOR',     set: ['FROM', 'FOR'],          tip: 'Chief Examiner hotspot: FROM (F) vs FOR (F+R)' },
];

export const DISTINGUISHING_PAIRS = [
  { id: 'ACCEPT_EXCEPT',     pair: ['ACCEPT', 'EXCEPT'],       tip: 'ACCEPT keeps initial A (A+C+P+T); EXCEPT uses X (X+C+P+T)' },
  { id: 'EXPECT_EXCEPT',     pair: ['EXPECT', 'EXCEPT'],       tip: 'EXPECT is X+P+C+T; EXCEPT is X+C+P+T' },
  { id: 'EXCEED_EXACT',      pair: ['EXCEED', 'EXACT'],        tip: 'EXCEED is X+C+D; EXACT keeps A (X+A+C+T)' },
  { id: 'ADAPT_ADOPT',       pair: ['ADAPT', 'ADOPT'],         tip: 'ADAPT inserts A indicator; ADOPT inserts O indicator' },
  { id: 'AFFECT_EFFECT',     pair: ['AFFECT', 'EFFECT'],       tip: 'AFFECT starts with A; EFFECT starts with E' },
  { id: 'FORM_FROM',         pair: ['FORM', 'FROM'],           tip: 'FORM keeps R (F+R+M); FROM is single F' },
  { id: 'FIRM_FARM',         pair: ['FIRM', 'FARM'],           tip: 'FIRM keeps I (F+I+R+M); FARM keeps A (F+A+R+M)' },
  { id: 'WATER_WEATHER',     pair: ['WATER', 'WEATHER'],       tip: 'WATER is W+T+R; WEATHER is W+TH+R; WHETHER is WH+TH+R' },
  { id: 'WEATHER_WHETHER',   pair: ['WEATHER', 'WHETHER'],     tip: 'WEATHER starts with W (W+TH+R); WHETHER uses WH (WH+TH+R)' },
  { id: 'COUNTY_COUNTRY',    pair: ['COUNTY', 'COUNTRY'],      tip: 'COUNTY is C+N+T+Y; COUNTRY uses TR blend (C+N+TR)' },
  { id: 'COUNTRY_CENTURY',   pair: ['COUNTRY', 'CENTURY'],     tip: 'COUNTRY is C+N+TR; CENTURY starts with S (S+N+T+R+Y)' },
  { id: 'COME_CAME',         pair: ['COME', 'CAME'],           tip: 'COME is C+M; CAME inserts A indicator (C+A+M)' },
  { id: 'BECOME_BECAME',     pair: ['BECOME', 'BECAME'],       tip: 'BECOME is B+C+M; BECAME inserts A indicator (B+C+A+M)' },
  { id: 'CASE_CAUSE',        pair: ['CASE', 'CAUSE'],          tip: 'CASE keeps A (C+A+S); CAUSE is C+S; COST is C+S+T' },
  { id: 'TRIAL_TRAIL',       pair: ['TRIAL', 'TRAIL'],         tip: 'TRIAL is TR+L; TRAIL inserts A indicator (TR+A+L)' },
  { id: 'LOSE_LOOSE',        pair: ['LOSE', 'LOOSE'],          tip: 'LOSE is L+S; LOOSE inserts O indicator (L+O+S)' },
  { id: 'LATER_LATTER',      pair: ['LATER', 'LATTER'],        tip: 'LATER is L+T+R; LATTER inserts A indicator (L+A+T+R)' },
  { id: 'PRINCIPAL_PRINCIPLE', pair: ['PRINCIPAL', 'PRINCIPLE'], tip: 'PRINCIPAL keeps final L (PR+N+S+P+L); PRINCIPLE drops L' },
  { id: 'STATIONARY_STATIONERY', pair: ['STATIONARY', 'STATIONERY'], tip: 'STATIONERY inserts E before R+Y' },
  { id: 'COUNCIL_COUNSEL',   pair: ['COUNCIL', 'COUNSEL'],     tip: 'COUNCIL is brief C+N; COUNSEL writes C+N+S+L in full' },
  { id: 'QUIET_QUITE',       pair: ['QUIET', 'QUITE'],         tip: 'QUIET inserts I indicator (Q+I+T); QUITE is Q+T' },
  { id: 'PERSONAL_PERSONNEL', pair: ['PERSONAL', 'PERSONNEL'], tip: 'PERSONNEL adds E indicator before L' },
  { id: 'SHALL_SHOULD',      pair: ['SHALL', 'SHOULD'],        tip: 'Chief Examiner hotspot: SHALL (SH) vs SHOULD (SH+D)' },
  { id: 'FROM_FOR',          pair: ['FROM', 'FOR'],            tip: 'Chief Examiner hotspot: FROM (F) vs FOR (F+R)' },
];

export function buildBluePencilPuzzle(id, { getSkeletonBreakdownFn = (w) => CURRICULUM.getSkeletonBreakdown(w) } = {}) {
  if (!id || !CURRICULUM.isWord(id)) return null;
  const sk = typeof getSkeletonBreakdownFn === 'function' ? getSkeletonBreakdownFn(id) : null;
  if (!sk || !Array.isArray(sk.segments) || sk.segments.length < 2) return null;
  const tiles = [];
  for (const seg of sk.segments) {
    // Split multi-character chunks into individual tappable letters, preserving word gaps on hyphens (e.g. TO-THE -> TO  THE)
    for (const ch of String(seg.text || '')) {
      if (ch === '-' || ch === ' ') {
        if (tiles.length > 0 && !tiles[tiles.length - 1].isSpacer) {
          tiles.push({ idx: tiles.length, ch: ' ', isSpacer: true, kept: true, dropped: false });
        }
        continue;
      }
      if (!/[A-Z]/i.test(ch)) continue;
      tiles.push({ idx: tiles.length, ch: ch.toUpperCase(), kept: !!seg.kept, dropped: false });
    }
  }
  const totalDrops = tiles.filter(t => !t.isSpacer && !t.kept).length;
  const totalKept = tiles.filter(t => !t.isSpacer && t.kept).length;
  if (tiles.filter(t => !t.isSpacer).length < 3 || totalDrops < 1 || totalKept < 2) return null;
  return { id, formula: sk.formula || id, tiles, totalDrops };
}

export function shouldTriggerBluePencil({ card, speedTierId = 0, reps = 0, officeNum = 2, worldNum = 1 } = {}) {
  if (!card || speedTierId > 0 || card.blindBoss || card.mode === 'read' || card.writePhrase || card.contrastPair) return false;
  if (reps >= 2 || !CURRICULUM.isWord(card.id)) return false;
  const entry = CURRICULUM.get(card.id);
  if (entry && (entry.featureTag === 'blend' || entry.featureTag === 'affix' || entry.featureTag === 'special' || entry.specialHint)) return false;
  const sg = PROGRESSION_MATRIX.subGames;
  const group = sg.officeGroupOf(officeNum);
  const allowed = sg.byFloor[Math.max(1, Math.min(5, worldNum))]?.[group] || [];
  if (!allowed.includes('blue_pencil')) return false;
  return !!buildBluePencilPuzzle(card.id);
}

export function getDoubleTakeTwin(id, { minimalPairs = MINIMAL_PAIRS, distinguishingPairs = DISTINGUISHING_PAIRS } = {}) {
  if (!id) return null;
  for (const mp of minimalPairs) {
    if (mp.pair.includes(id)) {
      const twin = mp.pair[0] === id ? mp.pair[1] : mp.pair[0];
      return { id: mp.id, pair: mp.pair, twin, tip: mp.tip || `${mp.pair[0]} vs ${mp.pair[1]}` };
    }
  }
  for (const dp of distinguishingPairs) {
    if (dp.pair.includes(id)) {
      const twin = dp.pair[0] === id ? dp.pair[1] : dp.pair[0];
      return { id: dp.id, pair: dp.pair, twin, tip: dp.tip };
    }
  }
  return null;
}

// =============================================================================
// TYPESETTER'S TRAY (4x2 VISUAL PAIRS MATCH) & HEADLINE CLOZE (#60)
// =============================================================================
export function buildTypesetterTray(candidateIds, { outlines = OUTLINES, rng = Math.random } = {}) {
  const pool = [...new Set(candidateIds || [])].filter(id => outlines[id]?.strokes?.length);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Pick 4 items with guaranteed distinct Teeline outlines (zero homograph ambiguity on the same tray!)
  const chosen = [];
  for (const id of pool) {
    if (chosen.some(c => isSameTeelineOutline(c, id))) continue;
    chosen.push(id);
    if (chosen.length >= 4) break;
  }
  if (chosen.length < 3) return null;

  const left = chosen.map((id, idx) => ({
    slot: idx,
    id,
    strokes: outlines[id].strokes,
    matched: false,
  }));
  const rightOrder = [...chosen];
  for (let i = rightOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rightOrder[i], rightOrder[j]] = [rightOrder[j], rightOrder[i]];
  }
  const right = rightOrder.map((id, idx) => {
    const brief = CURRICULUM.getBriefPrompt(id);
    return {
      slot: idx,
      id,
      label: outlines[id]?.label || id,
      sub: brief ? `"${brief.toLowerCase()}"` : '',
      matched: false,
    };
  });
  return { left, right, totalPairs: chosen.length, matchedCount: 0 };
}

export const HEADLINE_CLOZE_TEMPLATES = [
  // Floor 1 families (T, D, H, P, R, TH)
  { target: 'HAT',   headline: 'THE MAYOR PUT ON HIS [ ___ ] BEFORE THE PARADE',     options: ['HAT', 'HAD', 'HIT', 'HOT'] },
  { target: 'HAD',   headline: 'THE COUNCIL [ ___ ] NO COMMENT ON THE LEAK',          options: ['HAD', 'HAT', 'HIT', 'HOT'] },
  { target: 'HIT',   headline: 'HEAVY RAIN [ ___ ] COMMUTERS ACROSS THE CITY',        options: ['HIT', 'HAT', 'HAD', 'HOT'] },
  { target: 'HOT',   headline: 'REPORTERS BRAVE [ ___ ] SUMMER WEATHER AT COURT',     options: ['HOT', 'HAT', 'HAD', 'HIT'] },
  { target: 'TOP',   headline: 'THE PAPER RAN THE SCOOP ON THE [ ___ ] PAGE',         options: ['TOP', 'TAP', 'TIP', 'TAPE'] },
  { target: 'TIP',   headline: 'POLICE ACTED ON AN ANONYMOUS [ ___ ] LAST NIGHT',     options: ['TIP', 'TOP', 'TAP', 'TAPE'] },
  { target: 'TAP',   headline: 'ENGINEERS FIXED THE BROKEN [ ___ ] IN THE HALL',      options: ['TAP', 'TOP', 'TIP', 'TAPE'] },
  { target: 'TAPE',  headline: 'OFFICERS SEALED THE STREET WITH POLICE [ ___ ]',      options: ['TAPE', 'TOP', 'TAP', 'TIP'] },
  { target: 'HER',   headline: 'THE EDITOR READ [ ___ ] REPORT BEFORE PRESS',         options: ['HER', 'HERE', 'HEAR'] },
  { target: 'HERE',  headline: 'THE PRIME MINISTER WILL SPEAK [ ___ ] AT NOON',       options: ['HERE', 'HER', 'HEAR'] },
  { target: 'HEAR',  headline: 'MAGISTRATES WILL [ ___ ] THE APPEAL TOMORROW',        options: ['HEAR', 'HER', 'HERE'] },
  { target: 'PUT',   headline: 'THE SUB-EDITOR [ ___ ] THE STORY ON PAGE ONE',        options: ['PUT', 'PAT', 'PET'] },
  { target: 'PET',   headline: 'RESCUERS SAVED A MISSING [ ___ ] FROM THE CANAL',     options: ['PET', 'PUT', 'PAT'] },
  { target: 'DEEP',  headline: 'DIVERS REACHED [ ___ ] WATER OFF THE COAST',          options: ['DEEP', 'DIP'] },
  { target: 'DIP',   headline: 'SHARES SUFFERED A BRIEF [ ___ ] AT MARKET OPEN',      options: ['DIP', 'DEEP'] },
  { target: 'DROP',  headline: 'MARKETS SAW A SHARP [ ___ ] IN OIL PRICES',           options: ['DROP', 'DRIP'] },
  { target: 'RED',   headline: 'FIRE CREWS HALTED AT THE [ ___ ] SIGNAL',             options: ['RED', 'READ', 'ROAD'] },
  { target: 'READ',  headline: 'MILLIONS [ ___ ] THE MORNING EDITION ON TRAINS',      options: ['READ', 'RED', 'ROAD'] },
  { target: 'ROAD',  headline: 'FLOODING CLOSED THE MAIN [ ___ ] INTO TOWN',          options: ['ROAD', 'RED', 'READ'] },
  { target: 'PART',  headline: 'WITNESSES RECALLED EVERY [ ___ ] OF THE DEBATE',      options: ['PART', 'PORT'] },
  { target: 'PORT',  headline: 'FERRIES REMAINED DOCKED AT THE [ ___ ] OVERNIGHT',    options: ['PORT', 'PART'] },
  { target: 'DATE',  headline: 'MINISTERS SET A FIRM [ ___ ] FOR THE VOTE',           options: ['DATE', 'DEBT', 'DOT'] },
  { target: 'HARD',  headline: 'UNIONS FACED [ ___ ] TALKS OVER PAY RISES',           options: ['HARD', 'HEARD'] },
  { target: 'HEARD', headline: 'THE JURY [ ___ ] EVIDENCE FOR THREE HOURS',           options: ['HEARD', 'HARD'] },
  // Floor 2-4 families
  { target: 'SAME',  headline: 'BOTH PARTIES BACKED THE [ ___ ] BUDGET PLAN',         options: ['SAME', 'SOME', 'SEEM'] },
  { target: 'SOME',  headline: '[ ___ ] RESIDENTS OPPOSED THE NEW BYPASS',            options: ['SOME', 'SAME', 'SEEM'] },
  { target: 'MAN',   headline: 'A LOCAL [ ___ ] WON THE PRESS PHOTOGRAPHY PRIZE',     options: ['MAN', 'MEN', 'MAIN'] },
  { target: 'POST',  headline: 'ROYAL MAIL DELAYED [ ___ ] ACROSS THE NORTH',         options: ['POST', 'PAST', 'POSED'] },
  { target: 'STORY', headline: 'THE REPORTER FILED HER [ ___ ] BEFORE DEADLINE',      options: ['STORY', 'STAR', 'STORE'] },
  { target: 'BAD',   headline: '[ ___ ] WEATHER FORCED THE MATCH TO BE CANCELLED',    options: ['BAD', 'BED', 'BID'] },
  { target: 'BLACK', headline: 'SMOKE TURNED THE SKY [ ___ ] ABOVE THE DOCKS',        options: ['BLACK', 'BLOCK'] },
  { target: 'WHAT',  headline: 'VOTERS ASKED [ ___ ] THE BILL WOULD COST',            options: ['WHAT', 'WHITE', 'WHEAT'] },
];

export function buildHeadlineCloze({ unlockedSigns = [], outlines = OUTLINES, excludeHeadlines = [], rng = Math.random } = {}) {
  const signSet = new Set(unlockedSigns);
  const excl = new Set(excludeHeadlines || []);
  const eligible = HEADLINE_CLOZE_TEMPLATES.filter(t => {
    const o = outlines[t.target];
    if (!o?.strokes?.length) return false;
    if (!signSet.size) return true;
    const reqs = CURRICULUM.getReqs(t.target);
    return reqs.every(r => signSet.has(r));
  });
  const basePool = eligible.length ? eligible : HEADLINE_CLOZE_TEMPLATES.filter(t => outlines[t.target]?.strokes?.length);
  if (!basePool.length) return null;
  const freshPool = basePool.filter(t => !excl.has(t.headline));
  const pool = freshPool.length ? freshPool : basePool;
  const tpl = pool[Math.floor(rng() * pool.length)];
  const opts = [...tpl.options];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return {
    target: tpl.target,
    headline: tpl.headline,
    strokes: outlines[tpl.target].strokes,
    options: opts,
  };
}

// =============================================================================
// STOP PRESS! GOLDEN TELEGRAMS (BRIEF LIGHTNING ROUND) (#56)
// =============================================================================
export function pickStopPressBriefs(unlockedSigns = [], { count = 3, rng = Math.random } = {}) {
  const signSet = new Set(unlockedSigns);
  const briefSigns = CURRICULUM.signs
    .filter(s => signSet.has(s.id) && s.briefPrompt)
    .map(s => ({ id: s.id, prompt: s.briefPrompt, isSpecial: false }));
  const specials = CURRICULUM.words
    .filter(w => !!w.specialHint && w.reqs.every(r => signSet.has(r)))
    .map(w => ({ id: w.id, prompt: w.word, isSpecial: true }));
  const pool = [...specials, ...briefSigns];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
