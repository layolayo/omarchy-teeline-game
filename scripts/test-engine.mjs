#!/usr/bin/env node
// =============================================================================
// TEELINE PRESS — NODE.JS UNIT TEST SUITE FOR engine.js & curriculum.js (#26)
// Run anytime with: node scripts/test-engine.mjs
// =============================================================================

import assert from 'node:assert/strict';
import { OUTLINES, CURRICULUM, FULL_STOP_OUTLINE, isSameTeelineOutline, getHomographWords, SIGN_ORDER } from '../curriculum.js';
import { TOP10_WORD_GROUPINGS, TEEWORDS_DECK, getGroupingCoachingNote, C_FACTOR_IDS, NUMBERS_AND_TICKS_IDS } from '../curriculum/nctj-specials.js';
import { generateDynamicPassages } from '../sentence-generator.js';
import {
  WORLD_NODES,
  getWorldProgress,
  getWorldSubMap,
  checkStageReadiness,
  getMaxUnlockedSpeedTier,
  getNextRoomSpeedTier,
  recordSubLevelSpeedClear,
} from '../map-ui.js';
import {
  createMemoryNode,
  recordChannelReview,
  computeRetrievability,
  computeRetentionUrgency,
  accuracyToRating,
  diagnoseFailure,
  canServeBlind,
  canServeRead,
  getOfficeModality,
  computeReadTranscriptionSpeed,
  selectSubGameForItem,
  computeAdaptiveWpm,
  getConstructGroupsForWorld,
  buildBlindMasteryQueue,
  buildBossEncounterQueue,
  getBossSpec,
  recordWrittenColdNote,
  getDueColdNotes,
  markColdNoteTranscribed,
  pickPostSprintFormResetTarget,
  COLD_NOTES_MIN_AGE_MS,
  COLD_NOTES_MAX_ITEMS,
} from '../learning-engine.js';
import {
  gradeAttempt,
  PUNCTUATION_RED_PEN_PUZZLES,
  computeTargetReps,
  computeReadyWords,
  computeActiveWordPool,
  computeReadyPassages,
  computeReadyWritePhrases,
  REITERATE_WORD_STREAK,
  REITERATE_SIGN_STREAK,
  resolveDeskMode,
  evaluateReadChoice,
  computeReadHintStep,
  computeReadWpm,
  computeReadCardTimeLimit,
  shouldUseRemingtonMode,
  evaluateTypedTranscription,
  buildCutAndPastePuzzle,
  evaluateCutAndPaste,
  buildRedPenPuzzle,
  buildPunctuationRedPenPuzzle,
  evaluateRedPenPick,
  CHIEF_EXAMINER_CONFUSIONS,
  DISTINGUISHING_PAIRS,
  buildBluePencilPuzzle,
  shouldTriggerBluePencil,
  getDoubleTakeTwin,
  buildTypesetterTray,
  buildHeadlineCloze,
  pickStopPressBriefs,
} from '../engine.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

function makeSkillMap(init = {}) {
  const map = { ...init };
  return id => ({ reps: map[id] ?? 0, streak: 0, lastSeen: -99, dueAt: 0 });
}

console.log('Running Teeline Press Engine Unit Tests...');

// 1) Stroke Recogniser Tests
test('T drawn above baseline passes; T drawn on baseline fails with coaching', () => {
  const ok = gradeAttempt(OUTLINES.T.strokes, OUTLINES.T);
  assert.equal(ok.passed, true);
  assert.ok(ok.accuracy >= 90);

  const low = gradeAttempt(OUTLINES.D.strokes, OUTLINES.T);
  assert.equal(low.passed, false);
  assert.match(low.coaching, /ABOVE/i);
});

test('D drawn on baseline passes; D drawn high on T-line fails', () => {
  const ok = gradeAttempt(OUTLINES.D.strokes, OUTLINES.D);
  assert.equal(ok.passed, true);

  const high = gradeAttempt(OUTLINES.T.strokes, OUTLINES.D);
  assert.equal(high.passed, false);
  assert.match(high.coaching, /baseline/i);
});

test('H stops on baseline vs P cuts through baseline (and P must start high, not at baseline)', () => {
  assert.equal(gradeAttempt(OUTLINES.H.strokes, OUTLINES.H).passed, true);
  assert.equal(gradeAttempt(OUTLINES.P.strokes, OUTLINES.P).passed, true);
  assert.equal(gradeAttempt(OUTLINES.P.strokes, OUTLINES.H).passed, false);
  assert.equal(gradeAttempt(OUTLINES.H.strokes, OUTLINES.P).passed, false);
  // Starting P near the baseline (y=0.15 -> -0.50) must be penalised heavily, never 99%!
  const lowStartP = gradeAttempt([[[0, 0.15], [0, -0.50]]], OUTLINES.P);
  assert.ok(lowStartP.accuracy < 65 && !lowStartP.passed, `Low-start P must fail (got ${lowStartP.accuracy}%)`);
});

test('R must be drawn UPWARDS (reversed downward R fails)', () => {
  assert.equal(gradeAttempt(OUTLINES.R.strokes, OUTLINES.R).passed, true);
  const revR = [[...OUTLINES.R.strokes[0]].reverse()];
  const bad = gradeAttempt(revR, OUTLINES.R);
  assert.equal(bad.passed, false);
  assert.match(bad.coaching, /UPWARDS/i);
});

test('M (arch), W (bowl), and D (flat) never cross-pass each other; straight strokes never pass joined words like DARE', () => {
  assert.equal(gradeAttempt(OUTLINES.M.strokes, OUTLINES.M).passed, true);
  assert.equal(gradeAttempt(OUTLINES.W.strokes, OUTLINES.W).passed, true);
  assert.equal(gradeAttempt(OUTLINES.D.strokes, OUTLINES.D).passed, true);
  assert.equal(gradeAttempt(OUTLINES.M.strokes, OUTLINES.W).passed, false, 'M arch must fail when W (WE) is requested');
  assert.equal(gradeAttempt(OUTLINES.W.strokes, OUTLINES.M).passed, false, 'W bowl must fail when M (ME) is requested');
  assert.equal(gradeAttempt(OUTLINES.DARE.strokes, OUTLINES.DARE).passed, true);
  assert.equal(gradeAttempt(OUTLINES.R.strokes, OUTLINES.DARE).passed, false, 'Plain straight R must fail when joined DARE (D+R) is requested');
  assert.equal(gradeAttempt(OUTLINES.D.strokes, OUTLINES.DARE).passed, false, 'Plain flat D must fail when joined DARE (D+R) is requested');
  assert.equal(gradeAttempt(OUTLINES.H.strokes, OUTLINES.HAT).passed, false, 'Plain vertical H must fail when joined HAT (H+T) is requested');
  assert.equal(gradeAttempt(OUTLINES.D.strokes, OUTLINES.W).passed, false, 'Flat D must fail when W is requested');
  assert.equal(gradeAttempt(OUTLINES.D.strokes, OUTLINES.M).passed, false, 'Flat D must fail when M is requested');
  assert.equal(gradeAttempt(OUTLINES.M.strokes, OUTLINES.D).passed, false, 'Arched M must fail when flat D is requested');
  assert.equal(gradeAttempt(OUTLINES.W.strokes, OUTLINES.D).passed, false, 'Bowled W must fail when flat D is requested');
  // Plain straight lines must never falsely pass curved/looped/bent signs (G, CH, WH, TH, C, L, B, F, Q, N, Z)
  const straightProbes = [
    [[[0, -0.6], [0, 0.9]]],
    [[[0, 1.0], [0, -0.6]]],
    [[[-0.4, -0.5], [0.4, 0.7]]],
    [[[-0.4, 0.9], [0.4, -0.5]]],
    [[[-0.7, 0.2], [0.7, 0.2]]],
  ];
  for (const id of ['G', 'CH', 'WH', 'TH', 'C', 'L', 'B', 'F', 'Q', 'N', 'Z']) {
    for (const probe of straightProbes) {
      assert.equal(gradeAttempt(probe, OUTLINES[id]).passed, false, `Straight line must never pass as ${id}`);
    }
  }
});

test('Butler p. 12 TO-DO (TD), TODAY (stepped T/D), and full-stop slash (/) grade cleanly', () => {
  assert.equal(gradeAttempt(OUTLINES['TO-DO'].strokes, OUTLINES['TO-DO']).passed, true);
  assert.equal(OUTLINES.TODAY.strokes.length, 2, 'TODAY must be 2 stepped horizontal strokes (T high + D stepped down), never one flat line');
  assert.ok(OUTLINES.TODAY.strokes[0][0][1] > OUTLINES.TODAY.strokes[1][0][1] + 0.25, 'TODAY stroke 1 (T) must sit higher than stroke 2 (D)');
  assert.equal(gradeAttempt(OUTLINES.TODAY.strokes, OUTLINES.TODAY).passed, true);
  assert.equal(gradeAttempt(OUTLINES.WANTED.strokes, OUTLINES.WANTED).passed, true);
  assert.equal(OUTLINES.WANTED.strokes.length, 2, 'WANTED (W+N+T+D) must step down for final D');
  assert.equal(OUTLINES.HOPE.strokes.length, 2, 'HOPE (H+P) must step right as 2 vertical strokes, never one long line');
  assert.equal(gradeAttempt(OUTLINES.HOPE.strokes, OUTLINES.HOPE).passed, true);
  assert.equal(OUTLINES.HAPPY.strokes.length, 2, 'HAPPY (H+P+Y) must step right between H and P');
  assert.equal(gradeAttempt(OUTLINES.HAPPY.strokes, OUTLINES.HAPPY).passed, true);
  assert.equal(gradeAttempt(FULL_STOP_OUTLINE.strokes, FULL_STOP_OUTLINE).passed, true);
});

// 2) Dynamic Mastery Target Tests (#25)
test('Base signs & words follow unified 4-stage PROGRESSION_MATRIX (signs 9★, simple 6-7★, complex 8-10★, twins 4★)', () => {
  assert.equal(computeTargetReps('T', makeSkillMap()), 9);
  assert.equal(computeTargetReps('HAT', makeSkillMap({ H: 5, T: 5 })), 7);
  assert.equal(computeTargetReps('HAT', makeSkillMap({ H: 9, T: 9 })), 6);
  assert.equal(computeTargetReps('HIT', makeSkillMap({ H: 5, T: 5, HAT: 4 })), 4);
  assert.equal(computeTargetReps('TO-DO', makeSkillMap({ T: 9, D: 9 })), 8);
  assert.equal(REITERATE_WORD_STREAK, 1);
  assert.equal(REITERATE_SIGN_STREAK, 2);
});

// 3) Beat 1 Continuous-Before-Disjoined & Homograph Twin Rotation (#1, #23)
test('Beat 1 gates disjoined pairs until 3 distinct continuous families are proven', () => {
  const beat1 = ['T', 'D', 'H', 'P', 'R', 'TH'];
  const readyEarly = computeReadyWords(beat1, {
    selectedStage: 0,
    getSkill: makeSkillMap({ T: 6, D: 6, H: 6, P: 6, R: 6, TH: 6 }),
  });
  assert.equal(readyEarly[0], 'HAT');
  assert.equal(readyEarly.includes('TO-DO'), false);

  const readyAfter3 = computeReadyWords(beat1, {
    selectedStage: 0,
    getSkill: makeSkillMap({ T: 6, D: 6, H: 6, P: 6, R: 6, TH: 6, HAT: 2, TOP: 2, HER: 2 }),
  });
  assert.equal(readyAfter3.includes('TO-DO'), true);
  assert.equal(readyAfter3.includes('DATE'), false); // Strictly 1-by-1!
});

test('Homograph twin rotation surfaces HAD/HIT/HOT once HAT has 2+ reps', () => {
  const pool = computeActiveWordPool(['T', 'D', 'H'], {
    selectedStage: 0,
    getSkill: makeSkillMap({ T: 6, D: 6, H: 6, HAT: 2 }),
  });
  assert.ok(pool.some(w => ['HAD', 'HIT', 'HOT', 'HEAD'].includes(w)), 'Expected homograph twin in pool: ' + pool.join(','));
});

// 4) Sliding Multi-Word Progression Window (1 -> 2 -> 3 -> 4+ with 2-word drop-off) (#9, #24, #39)
test('Read-Back escalates smoothly: singles (5+) -> 2-word (8+) -> 3-word (8+) -> 4+ sentences & 2-word drops away (#39)', () => {
  const beat1 = ['T', 'D', 'H', 'P', 'R', 'TH'];
  const skills = makeSkillMap({ T: 4, D: 4, H: 4, P: 4, R: 4, TH: 4, RED: 2, HAT: 2, HER: 2, HAD: 2 });

  assert.equal(computeReadyPassages(beat1, { readStats: { singles: 4 }, getSkill: skills }).length, 0);

  const pairsOnly = computeReadyPassages(beat1, { readStats: { singles: 5, pairs: 4, statements: 0 }, getSkill: skills });
  assert.ok(pairsOnly.length > 0 && pairsOnly.every(p => p.kind === 'pair'), 'Only 2-word pairs should appear until 8 pairs are solidified');

  const pairsAndStatements = computeReadyPassages(beat1, { readStats: { singles: 5, pairs: 8, statements: 4 }, getSkill: skills });
  assert.ok(pairsAndStatements.some(p => p.kind === 'pair'), '2-word pairs remain while 3-word statements are still building');
  assert.ok(pairsAndStatements.some(p => p.kind === 'statement'), '3-word statements should creep in once 8 pairs are solid');
  assert.equal(pairsAndStatements.some(p => p.kind === 'sentence'), false, '4+ word sentences must still be gated until 8 statements');

  const statementsAndSentences = computeReadyPassages(beat1, { readStats: { singles: 5, pairs: 8, statements: 8 }, getSkill: skills });
  assert.ok(statementsAndSentences.some(p => p.kind === 'sentence'), '4+ word sentences should creep in once 8 statements are solid');
  assert.ok(statementsAndSentences.some(p => p.kind === 'statement'), '3-word statements stay active alongside 4+ word sentences');
  assert.equal(statementsAndSentences.some(p => p.kind === 'pair'), false, '2-word pairs must drop away once 4+ word sentences unlock');
});

test('Multi-word writing escalates smoothly: 2-word (6+) -> 3-word (6+) -> 4+ sentences & 2-word drops away (#39)', () => {
  const beat1 = ['T', 'D', 'H', 'P', 'R', 'TH'];
  const skills = makeSkillMap({ T: 4, D: 4, H: 4, P: 4, R: 4, TH: 4, RED: 2, HAT: 2, HER: 2, HAD: 2 });

  const pairsOnly = computeReadyWritePhrases(beat1, { writePhraseStats: { pairs: 3, clauses: 0 }, getSkill: skills });
  assert.ok(pairsOnly.length > 0 && pairsOnly.every(p => p.kind === 'pair'));

  const withClauses = computeReadyWritePhrases(beat1, { writePhraseStats: { pairs: 6, clauses: 3 }, getSkill: skills });
  assert.ok(withClauses.some(p => p.kind === 'pair'));
  assert.ok(withClauses.some(p => p.kind === 'clause'));
  assert.equal(withClauses.some(p => p.kind === 'sentence'), false);

  const withSentences = computeReadyWritePhrases(beat1, { writePhraseStats: { pairs: 6, clauses: 6 }, getSkill: skills });
  assert.ok(withSentences.some(p => p.kind === 'sentence'));
  assert.ok(withSentences.some(p => p.kind === 'clause'));
  assert.equal(withSentences.some(p => p.kind === 'pair'), false, '2-word write phrases must drop away once 4+ word sentences unlock');
});

// 5) NCTJ Special Outlines (#14), Affixes (#13), & Core Blends (#17)
test('NCTJ Special Outlines & Word Groupings override longhand skeletons and grade cleanly (#14)', () => {
  assert.deepEqual(OUTLINES.PUBLIC.tokens, ['P', 'B']);
  assert.equal(OUTLINES.PUBLIC.verified, true);
  assert.deepEqual(OUTLINES.GENERAL.tokens, ['G', 'N']);
  assert.deepEqual(OUTLINES['TO-BE'].tokens, ['T', 'B']);
  assert.equal(gradeAttempt(OUTLINES.PUBLIC.strokes, OUTLINES.PUBLIC).passed, true);
  assert.equal(gradeAttempt(OUTLINES['TO-BE'].strokes, OUTLINES['TO-BE']).passed, true);
});

test('Teeline suffixes & prefixes (-ING, -TION, -MENT, -LY, COM-, CON-) synthesise and grade cleanly (#13, #66)', () => {
  assert.equal(OUTLINES.WORKING.strokes.length, 2, '-ING is disjoined downward I-indicator');
  assert.equal(OUTLINES.NATION.strokes.length, 2, '-TION is disjoined N in T-position');
  assert.equal(OUTLINES.CONTROL.strokes.length, 2, 'CON- is disjoined C prefix');
  assert.equal(OUTLINES.PAYMENT.strokes.length, 2, '-MENT is disjoined M arch in T-position');
  assert.equal(OUTLINES.QUICKLY.strokes.length, 1, '-LY is joined L');
  assert.equal(OUTLINES.COMMITTEE.strokes.length, 1, 'COM- is joined widened CM blend');
  assert.equal(gradeAttempt(OUTLINES.WORKING.strokes, OUTLINES.WORKING).passed, true);
  assert.equal(gradeAttempt(OUTLINES.NATION.strokes, OUTLINES.NATION).passed, true);
  assert.equal(gradeAttempt(OUTLINES.CONTROL.strokes, OUTLINES.CONTROL).passed, true);
  assert.equal(gradeAttempt(OUTLINES.PAYMENT.strokes, OUTLINES.PAYMENT).passed, true);
  assert.equal(gradeAttempt(OUTLINES.QUICKLY.strokes, OUTLINES.QUICKLY).passed, true);
  assert.equal(gradeAttempt(OUTLINES.COMMITTEE.strokes, OUTLINES.COMMITTEE).passed, true);
});

test('Below-the-line position (#69), NCTJ specials (#64), and lexicon generator fixes (#62)', () => {
  // #69: 'below' position grading (EVIDENCE = V below the line)
  assert.equal(OUTLINES.EVIDENCE.pos, 'below');
  assert.equal(gradeAttempt(OUTLINES.EVIDENCE.strokes, OUTLINES.EVIDENCE).passed, true);
  assert.equal(gradeAttempt(OUTLINES.V.strokes, OUTLINES.EVIDENCE).passed, false, 'On-line V must fail when below-line EVIDENCE is requested');

  // #64: Verified collision fixes (plate-verified against Teeline Word Groupings & Teeline Gold Word List)
  assert.deepEqual(OUTLINES['FOR-THE'].tokens, ['FR', 'TH']);
  assert.deepEqual(OUTLINES['FROM-THE'].tokens, ['F', 'TH']);
  assert.deepEqual(OUTLINES.SCHOOL.tokens, ['S', 'C', 'L']);
  assert.deepEqual(OUTLINES.OFFICE.tokens, ['O', 'F', 'S']);
  assert.deepEqual(OUTLINES.BECAUSE.tokens, ['B', 'C', 'S']);
  assert.deepEqual(OUTLINES.GOVERNMENT.tokens, ['G', 'V', '-MENT']);
  assert.deepEqual(OUTLINES.SUBJECT.tokens, ['S', 'J']);
  assert.equal(OUTLINES.SUBJECT.pos, 'through');
  assert.deepEqual(OUTLINES.DEFENDANT.tokens, ['D', 'F', 'N', 'D', 'N', 'T']);
  assert.deepEqual(OUTLINES.SPECIAL.tokens, ['S', 'P', '/', 'SH']);
  assert.equal(OUTLINES.SPECIAL.pos, 'through');

  // #62: Lexicon generator fixes & hygiene (updated to Phase 3 plate-verified Teeline Gold outlines)
  assert.deepEqual(OUTLINES.PAPER.tokens, ['P', 'P', 'R']);
  assert.deepEqual(OUTLINES.BABY.tokens, ['B', 'B', 'Y']);
  assert.deepEqual(OUTLINES.SEE.tokens, ['S', 'E']);
  assert.deepEqual(OUTLINES.IDEA.tokens, ['I', 'D', '/', 'A']);
  assert.deepEqual(OUTLINES.AGO.tokens, ['A', 'G', 'O']);
  assert.deepEqual(OUTLINES.ENOUGH.tokens, ['N', 'F']);
  assert.deepEqual(OUTLINES.WHOLE.tokens, ['H', 'L']);
  assert.equal(OUTLINES.MOMMY, undefined, 'US spelling MOMMY maps to British MUMMY');
});

test('Core NCTJ Teeline blends (PR, PL, TR, DR, ST, STR, CR, CL, BR, BL, FR, FL, GR, GL) render & grade (#17, #70)', () => {
  for (const w of ['PRICE', 'PLAN', 'TRAIN', 'DRIVE', 'START', 'STREET', 'STRONG', 'CRIME', 'CLEAR', 'BRIEF', 'FRONT', 'FLOOR', 'GROUP', 'GLASS', 'GLOBAL']) {
    const o = OUTLINES[w];
    assert.ok(o && o.verified && o.featureTag === 'blend', `Expected verified blend for ${w}`);
    assert.equal(gradeAttempt(o.strokes, o).passed, true, `Expected clean grade for blend ${w}`);
  }
  // #70: R-principle 2-stroke through-crossing on CRIME (M through C) & GROUP (P through G)
  assert.equal(OUTLINES.CRIME.strokes.length, 2, 'CRIME must use 2-stroke R-principle (M through C)');
  assert.equal(OUTLINES.GROUP.strokes.length, 2, 'GROUP must use 2-stroke R-principle (P through G)');
  assert.equal(OUTLINES.START.pos, 'above', 'START (STR + / + T) sits above the line');
  assert.equal(OUTLINES.STREET.strokes.length, 2, 'STREET (STR + / + T) uses disjoined T');

  // General Horizontal-to-Horizontal Disjoin Rule (Teeline Gold Word List pp. 165–166):
  // TRUTH (TR+TH), TRIED (TR+D), TREAT (TR+T), STATE (ST+T), TEETH (T+TH) must step cleanly as 2-stroke outlines!
  for (const hw of ['TRUTH', 'TRIED', 'TREAT', 'STATE', 'TEETH']) {
    const o = OUTLINES[hw];
    assert.ok(o, `Expected ${hw} in lexicon`);
    assert.equal(o.strokes.length, 2, `${hw} (${o.tokens.join('+')}) must be a 2-stroke stepped outline`);
    assert.equal(gradeAttempt(o.strokes, o).passed, true, `Clean trace of stepped ${hw} must pass`);
  }

  // Advanced Floor 5 blends & affixes (TRUTH, DROP, DOING, THING) must be tier 5 and NEVER leak into Floor 1!
  const f1Unlocked = new Set(CURRICULUM.getUnlockedWords(['T', 'D', 'H', 'P', 'R', 'TH']));
  for (const adv of ['TRUTH', 'DROP', 'DOING', 'THING']) {
    assert.equal(OUTLINES[adv].tier, 5, `${adv} uses an advanced blend/affix and must be tier 5`);
    assert.equal(f1Unlocked.has(adv), false, `${adv} must never ambush Floor 1 learners`);
  }
});

// 6) 12,000-Word Sharded Lexicon (#30, #31), Distinguishing Outlines (#32), & Newsroom Beats (#33)
test('Distinguishing outlines (ACCEPT/EXCEPT, ADAPT/ADOPT, AFFECT/EFFECT, FORM/FROM, COUNCIL/COUNSEL, QUIET/QUITE) are distinct (#32)', () => {
  assert.notEqual(OUTLINES.ACCEPT.equivKey, OUTLINES.EXCEPT.equivKey);
  assert.notEqual(OUTLINES.ADAPT.equivKey, OUTLINES.ADOPT.equivKey);
  assert.notEqual(OUTLINES.AFFECT.equivKey, OUTLINES.EFFECT.equivKey);
  assert.notEqual(OUTLINES.FORM.equivKey, OUTLINES.FROM.equivKey);
  assert.notEqual(OUTLINES.COUNCIL.equivKey, OUTLINES.COUNSEL.equivKey);
  assert.notEqual(OUTLINES.QUIET.equivKey, OUTLINES.QUITE.equivKey);
});

const totalAfterExt = await CURRICULUM.loadExtended();
test('Sharded extended lexicon hydrates cleanly to 12,000+ outlines with 5 domain beats (#30, #31, #33)', () => {
  assert.ok(totalAfterExt >= 12000, `Expected 12,000+ outlines, got ${totalAfterExt}`);
  for (const dom of ['court', 'council', 'business', 'science', 'sport']) {
    const list = CURRICULUM.getDomainWords(dom);
    assert.ok(list.length >= 15, `Expected 15+ words for ${dom} beat, got ${list.length}`);
  }
});

test('Lower-tier unfinished words always sort ahead of higher-tier words (#38)', () => {
  const sorted = CURRICULUM.sortWords(['CAT', 'CAR', 'HIT', 'HOT', 'HAD', 'PATH']);
  const firstTier2Idx = sorted.findIndex(w => CURRICULUM.get(w).tier === 2);
  const lastTier1Idx = sorted.reduce((acc, w, i) => (CURRICULUM.get(w).tier === 1 ? i : acc), -1);
  assert.ok(lastTier1Idx < firstTier2Idx, `Expected all Tier 1 words before Tier 2: ${sorted.join(', ')}`);
});

test('World 2 stays locked until World 1 constructs + fluency + All-Blind Boss pass with zero pending reviews (#40, #44, #45)', () => {
  const halfSigns = makeSkillMap({ T: 6, D: 6, H: 6, P: 6, R: 6, TH: 6 });
  const dummyProg = { unlockedCount: 6, completedStages: [1], readStats: { singles: 0, pairs: 0, statements: 0, sentences: 0 }, writePhraseStats: { pairs: 0, clauses: 0, sentences: 0 }, blindExams: {} };
  const w2 = WORLD_NODES.find(w => w.id === 'w2');
  assert.equal(getWorldProgress('w1', halfSigns, dummyProg).doneSigns, 0, 'Signs at 6/9 must not count as mastered yet (mastery is 9★)');
  const signsOnly = makeSkillMap({ T: 9, D: 9, H: 9, P: 9, R: 9, TH: 9 });
  assert.equal(getWorldProgress('w1', signsOnly, dummyProg).isComplete, false, 'World 1 must not pass on signs alone');
  assert.equal(w2.isUnlocked(signsOnly, dummyProg), false, 'World 2 must stay locked until World 1 Boss is defeated');

  // Prove just 2-3 representative words per World 1 Construct Group (not all 313 words!)
  const passedMap = { T: 9, D: 9, H: 9, P: 9, R: 9, TH: 9 };
  const w1Groups = getConstructGroupsForWorld(1, makeSkillMap({}));
  assert.equal(w1Groups.length, 5, 'World 1 should have 5 Construct Groups');
  for (const g of w1Groups) {
    for (const ex of g.examples.slice(0, g.target)) passedMap[ex] = 7;
  }
  const constructed = makeSkillMap(passedMap);
  const preBossProg = { unlockedCount: 6, readStats: { pairs: 8 }, writePhraseStats: { pairs: 3 }, reiterate: {}, miniBosses: { w1: [11, 1, 21, 2, 3] }, blindExams: {} };
  const wpPre = getWorldProgress('w1', constructed, preBossProg);
  assert.equal(wpPre.doneConstructs, 5, 'All 5 World 1 Construct Groups should be proven via representative words');
  assert.equal(wpPre.bossReady, true, 'Floor 1 Boss should unlock once Stages 1-3 and their Mini-Bosses are defeated');
  assert.equal(wpPre.isComplete, false, 'Floor 1 must stay locked until Floor Boss is actually defeated');

  // Scaled Sign-Off quote counts: Apprentice Setter (14) / Typesetter (18) / Sub-Editor (20) / Proofreader (16) / Corner Office (24 -> 40)
  assert.equal(buildBossEncounterQueue(1, 1, constructed).items.length, 18, 'Final Sign Batch Typesetter should have 18 quotes');
  assert.equal(buildBossEncounterQueue(1, 11, constructed).items.length, 14, 'First Sign Batch Apprentice Setter should have 14 quotes');
  assert.equal(buildBossEncounterQueue(1, 2, constructed).items.length, 20, 'Stage 2 Sub-Editor should have 20 quotes');
  assert.equal(buildBossEncounterQueue(1, 3, constructed).items.length, 16, 'Stage 3 Proofreader should have 16 quotes');
  assert.equal(buildBossEncounterQueue(1, 4, constructed).items.length, 24, 'Floor 1 Boss should have 24 quotes');
  const editor = getBossSpec(5, 4);
  assert.equal(editor.name, 'The Editor-in-Chief');
  assert.equal(editor.hp, 40);
  assert.equal(editor.lives, 4);

  // Defeating the Floor Boss clears Floor 1 and unlocks Floor 2!
  const postBossProg = { ...preBossProg, blindExams: { w1: { passed: true, bestAcc: 92 } } };
  assert.equal(getWorldProgress('w1', constructed, postBossProg).isComplete, true, 'Floor 1 passes once Boss is defeated');
  assert.equal(w2.isUnlocked(constructed, postBossProg), true, 'Floor 2 unlocks once Floor 1 Boss is defeated');

  // Stage Readiness review gate blocks completion while a World 1 sign is in reiterate!
  const withReview = { ...postBossProg, reiterate: { R: 3 } };
  assert.equal(checkStageReadiness('w1', constructed, withReview).needsReview, true, 'Pending lapse on R must trigger review needed');
  assert.equal(getWorldProgress('w1', constructed, withReview).isComplete, false, 'Floor 1 must stay held for review while R has active lapse');

  const sub = getWorldSubMap('w1', constructed, postBossProg);
  assert.equal(sub.steps.length, 6, 'Floor 1 should have 6 offices (2 sign batches + 2 construct rooms + Cold-Read + Corner Office)');
  assert.equal(sub.steps[5].title, 'Corner Office');
  assert.equal(getWorldSubMap('w2', constructed, postBossProg).steps.length, 7, 'Floors 2-4 should have 7 offices (3 sign batches + 2 construct rooms + Cold-Read + Corner Office)');
  assert.equal(sub.steps.every(s => s.status === 'done'), true);
});

test('Learning Engine FSRS memory, skill-graph error attribution, blind gating, and adaptive WPM (#41)', () => {
  const mem = createMemoryNode();
  recordChannelReview(mem.write, { rating: 3, nowTurn: 1, wasGuided: true });
  const s1 = mem.write.stability;
  recordChannelReview(mem.write, { rating: 4, nowTurn: 4, wasGuided: false });
  assert.ok(mem.write.stability > s1, 'Good/Easy reviews should grow FSRS stability');
  const retNow = computeRetrievability(mem.write, 4);
  const retLater = computeRetrievability(mem.write, 20);
  assert.ok(retNow > retLater && retLater > 0, 'Retrievability should decay smoothly over elapsed turns');

  // Lapse pulls stability down and increases difficulty
  const prevDiff = mem.write.difficulty;
  recordChannelReview(mem.write, { rating: 1, nowTurn: 21 });
  assert.ok(mem.write.difficulty > prevDiff, 'Lapse should increase difficulty');
  assert.equal(mem.write.lapses, 1);

  // Blind gating: never allow blind card without guided exposure
  const fresh = createMemoryNode();
  assert.equal(canServeBlind('P', { mem: fresh, reps: 15, seenBriefs: [] }), false, 'Unseen guided item must not be served blind');
  fresh.write.seenGuided = 1;
  assert.equal(canServeBlind('P', { mem: fresh, reps: 15, seenBriefs: [] }), true, 'Guided + grooved item may be served blind');

  // Root-cause failure attribution identifies weakest prerequisite sign
  const diag = diagnoseFailure('PART', {
    getMemory: id => {
      const n = createMemoryNode();
      n.write.stability = id === 'R' ? 1.2 : 12.0;
      return n;
    },
    getSkill: id => ({ reps: id === 'R' ? 2 : 12 }),
  });
  assert.equal(diag.weakestPrereq, 'R', 'Failure on PART with weak R should attribute to R');

  // Adaptive WPM ramps up on high accuracy and backs off on low accuracy
  assert.ok(computeAdaptiveWpm({ rollingAccuracy: 0.94, avgStrokeMs: 1100, currentWpm: 60 }) > 60);
  assert.ok(computeAdaptiveWpm({ rollingAccuracy: 0.65, avgStrokeMs: 1800, currentWpm: 60 }) < 60);
});

test('5-star WPM ladder (20/40/60/80/100) unlocks sequentially and supports auto skip-ahead credit (#43, #49, #52)', () => {
  const prog = { unlockedCount: 6, worldMedals: {}, subLevelMedals: {}, readStats: { pairs: 8 }, writePhraseStats: { pairs: 3 }, reiterate: {}, miniBosses: { w1: [11, 1, 21, 2, 3] }, blindExams: { w1: { passed: true, bestAcc: 91 } } };
  const incomplete = makeSkillMap({ T: 4, D: 4, H: 4 });
  assert.equal(getMaxUnlockedSpeedTier('w1', incomplete, { ...prog, blindExams: {} }), 0, 'Incomplete Floor 1 must stay in Studio only');

  const passedMap = { T: 9, D: 9, H: 9, P: 9, R: 9, TH: 9 };
  for (const g of getConstructGroupsForWorld(1, makeSkillMap({}))) {
    for (const ex of g.examples.slice(0, g.target)) passedMap[ex] = 7;
  }
  const passedW1 = makeSkillMap(passedMap);
  assert.equal(getMaxUnlockedSpeedTier('w1', passedW1, prog), 1, 'Passing Floor 1 Boss in Studio unlocks ★ 20 WPM');

  recordSubLevelSpeedClear(prog, 'w1', 1, 1);
  recordSubLevelSpeedClear(prog, 'w1', 1, 2);
  const after3 = recordSubLevelSpeedClear(prog, 'w1', 1, 3);
  assert.equal(after3.allCleared, false);
  assert.equal(getMaxUnlockedSpeedTier('w1', passedW1, prog), 1, '★★ 40 WPM stays locked until all 4 rooms pass 20 WPM');

  const after4 = recordSubLevelSpeedClear(prog, 'w1', 1, 4);
  assert.equal(after4.allCleared, true);
  assert.equal(after4.newWorldMedal, true);
  assert.equal(getMaxUnlockedSpeedTier('w1', passedW1, prog), 2, 'Clearing 4/4 rooms at 20 WPM unlocks ★★ 40 WPM');

  // Auto skip-ahead credit (#52): hitting 62 WPM at 88% on Room 1 awards ★20, ★★40, AND ★★★60 in one go!
  const rProg = { subLevelMedals: {} };
  assert.equal(getNextRoomSpeedTier('w1', 1, false, rProg), 0);
  assert.equal(getNextRoomSpeedTier('w1', 1, true, rProg), 1, 'Completed Room 1 auto-upgrades to ★ 20 WPM');
  const skipRes = recordSubLevelSpeedClear(rProg, 'w1', 1, 1, { achievedWpm: 62, avgAcc: 88 });
  assert.equal(skipRes.highestCredited, 3, 'Averaging 62 WPM at 88% should credit up to ★★★ 60 WPM immediately');
  assert.equal(getNextRoomSpeedTier('w1', 1, true, rProg), 4, 'Room 1 should jump straight to ★★★★ 80 WPM next');
});

test('Reading Desk modality separation, DWPM scoring, homograph-safe choices, and progressive hints', () => {
  assert.equal(getOfficeModality(1), 'write');
  assert.equal(getOfficeModality(2), 'write');
  assert.equal(getOfficeModality(3), 'read');
  assert.equal(getOfficeModality(4), 'write');

  assert.equal(resolveDeskMode({ cardMode: 'learn', readModeOnly: false, roomNum: 1 }), 'write');
  assert.equal(resolveDeskMode({ cardMode: 'learn', readModeOnly: false, roomNum: 3 }), 'read');
  assert.equal(resolveDeskMode({ cardMode: 'read', readModeOnly: false, roomNum: 1 }), 'read');
  assert.equal(resolveDeskMode({ cardMode: 'learn', readModeOnly: true, roomNum: null }), 'read');

  // Writing-first reading gate (driven by PROGRESSION_MATRIX.reading.minWriteReps = 6)
  assert.equal(canServeRead('T', { writeReps: 5 }), false, 'Outlines below 6 write reps (1st blind write) must not be served for reading');
  assert.equal(canServeRead('T', { writeReps: 6 }), true, 'Outlines with 6+ write reps are eligible for reading');

  // Homograph-safe read evaluation & attempt-degraded accuracy
  const wordCard = { id: 'HAT', choices: ['HAD', 'CAT', 'RED', 'TOP'], missCount: 0 };
  const homographRes = evaluateReadChoice(wordCard, 0, isSameTeelineOutline);
  assert.equal(homographRes.isCorrect, true, 'Homograph HAD shares HAT outline and must be accepted');
  assert.equal(homographRes.isHomographMatch, true);
  assert.equal(homographRes.accuracyScore, 100);

  const secondTryRes = evaluateReadChoice({ id: 'HAT', choices: ['HAT', 'CAT'], missCount: 1 }, 0, isSameTeelineOutline);
  assert.equal(secondTryRes.accuracyScore, 60, 'Second-try read pick should score 60% accuracy, not 100%');

  const passageCard = { id: 'p1', passage: { text: 'Read the local news', outlines: ['READ', 'THE', 'LOCAL', 'NEWS'] }, choices: ['Read the local news', 'Other'], missCount: 0 };
  const pRes = evaluateReadChoice(passageCard, 0);
  assert.equal(pRes.wordCount, 4, '4-word passage must credit 4 decoded words');

  // Progressive hint steps & blind sign-off protection
  const h1 = computeReadHintStep(wordCard, 0);
  assert.equal(h1.nextLevel, 1);
  assert.equal(h1.shouldReplayStrokes, true);
  assert.equal(h1.shouldEliminateDistractor, false);
  const h2 = computeReadHintStep(wordCard, 1);
  assert.equal(h2.nextLevel, 2);
  assert.equal(h2.shouldEliminateDistractor, true);
  assert.equal(computeReadHintStep({ ...wordCard, blindBoss: true }, 0).allowed, false, 'Blind sign-off must block hints');

  // DWPM & time limit scaling
  assert.equal(computeReadWpm(20, 30), 40, '20 decoded words in 30s = 40 DWPM');
  assert.equal(computeReadCardTimeLimit(4, 0), 0, 'Draft mode has no card time limit');
  assert.ok(computeReadCardTimeLimit(4, 60) > computeReadCardTimeLimit(1, 60), '4-word passage must get more time than 1-word card');

  const readStats = computeReadTranscriptionSpeed({ decodedWords: 25, elapsedReadSec: 30, firstTryHits: 9, totalCards: 10 });
  assert.equal(readStats.dwpm, 50);
  assert.equal(readStats.cleanAcc, 90);
});

test('TOP / TAP / TIP / TAPE and all audited homograph families share equivKeys and rotate cleanly (#58)', () => {
  const fam = getHomographWords('TOP');
  assert.ok(fam.includes('TOP'), 'TOP must be in its own family');
  assert.ok(fam.includes('TAP'), 'TAP must be registered and in TOP homograph family');
  assert.ok(fam.includes('TIP'), 'TIP must share pos and equivKey with TOP');
  assert.equal(isSameTeelineOutline('TOP', 'TAP'), true);
  assert.equal(isSameTeelineOutline('TOP', 'TIP'), true);

  // Additional families caught by the lexicon audit
  assert.equal(isSameTeelineOutline('TO-DO', 'TODAY'), true, 'TO-DO and TODAY share above:T+/+D');
  assert.equal(isSameTeelineOutline('TO-THE', 'TEETH'), true, 'TO-THE and TEETH share above:T+TH');
  assert.equal(isSameTeelineOutline('DOG', 'DIG'), true, 'DOG and DIG share on:D+G');
  assert.equal(isSameTeelineOutline('F', 'FROM'), true, 'Base sign F and 1-token brief FROM share SIGN:F');
  assert.equal(isSameTeelineOutline('PUT', 'PAT'), true, 'PAT must exist and match PUT/PET');
  assert.equal(isSameTeelineOutline('DEEP', 'DIP'), true, 'DIP must exist and match DEEP');
  assert.equal(isSameTeelineOutline('DROP', 'DRIP'), true, 'DRIP must exist and match DROP');

  // Authentic descender anchoring: trailing P/G must plunge cleanly BELOW the baseline (minY < -0.3)
  // AND tracing TOP / TAP / TIP / DIP / DEEP accurately must pass with Gold (no false midY above-line penalty!)
  for (const w of ['TOP', 'TAP', 'DIP', 'DEEP', 'TIP', 'TAPE', 'DROP', 'DRIP', 'STOP']) {
    const ys = OUTLINES[w].strokes.flat().map(p => p[1]);
    assert.ok(Math.min(...ys) < -0.3, `${w} has trailing descender P and must drop below the baseline (got minY=${Math.min(...ys).toFixed(2)})`);
    const g = gradeAttempt(OUTLINES[w].strokes, OUTLINES[w]);
    assert.equal(g.passed, true, `Clean trace of ${w} must pass (got ${g.accuracy}%, coaching="${g.coaching}")`);
    assert.ok(g.accuracy >= 85, `Clean trace of ${w} should score Gold 85%+ (got ${g.accuracy}%)`);
  }

  // Round-robin twin rotation: once HAT already has a sibling (HAD), TOP should get its sibling (TAP/TIP) next!
  const rrPool = computeActiveWordPool(['T', 'D', 'H', 'P'], {
    selectedStage: 0,
    getSkill: makeSkillMap({ T: 6, D: 6, H: 6, P: 6, HAT: 4, HAD: 2, TOP: 4 }),
  });
  assert.ok(rrPool.includes('TAP') || rrPool.includes('TIP') || rrPool.includes('TAPE'), 'Round-robin twin rotation should surface a TOP sibling once HAT already has HAD');
});

test('The Remington Desk typewriter cold-transcribe grading & Floor progression (#54)', () => {
  assert.equal(shouldUseRemingtonMode({ worldNum: 1, speedTierId: 0 }), false, 'Floor 1 Draft starts on 4-choice cards');
  assert.equal(shouldUseRemingtonMode({ worldNum: 2, speedTierId: 0 }), true, 'Floor 2+ unlocks Remington Typewriter mode');
  assert.equal(shouldUseRemingtonMode({ worldNum: 1, speedTierId: 2 }), true, '★★ Column+ unlocks Remington Typewriter mode');
  assert.equal(shouldUseRemingtonMode({ worldNum: 1, speedTierId: 0, userToggle: 'type' }), true, 'Manual toggle enables Remington early');

  // Homograph-fair single-word typing
  const hatCard = { id: 'HAT', missCount: 0 };
  const typedHot = evaluateTypedTranscription(hatCard, '  hot. ', { getFamilyFn: getHomographWords });
  assert.equal(typedHot.isCorrect, true, 'Typing valid homograph HOT for HAT must pass');
  assert.equal(typedHot.isHomographMatch, true);
  assert.equal(typedHot.accuracyScore, 100);

  // Brief-fair single-sign typing
  const thCard = { id: 'TH', missCount: 0 };
  const typedThe = evaluateTypedTranscription(thCard, 'the', { briefPromptFn: id => CURRICULUM.getBriefPrompt(id) });
  assert.equal(typedThe.isCorrect, true, 'Typing brief meaning "the" for TH must pass');

  // Multi-word passage grading with word-by-word diagnostics
  const pCard = { id: 'p1', passage: { text: 'Read the local news', outlines: ['READ', 'THE', 'LOCAL', 'NEWS'] }, missCount: 0 };
  const pGood = evaluateTypedTranscription(pCard, 'read the local news.');
  assert.equal(pGood.isCorrect, true);
  assert.equal(pGood.wordCount, 4);

  const pTypo = evaluateTypedTranscription(pCard, 'read the wrong news');
  assert.equal(pTypo.isCorrect, false);
  assert.equal(pTypo.wordResults[2].ok, false, 'Word-level feedback should pinpoint the 3rd word');
  assert.equal(pTypo.wordResults[3].ok, true);
});

test('Sub-Editor Cut & Paste puzzle builder & slot evaluator (#59)', () => {
  const pCard = {
    id: 'P_LOCAL_NEWS',
    passage: {
      text: 'Read the local news.',
      outlines: ['READ', 'TH', 'LOCAL', 'NEWS'],
      distractors: ['Call the local press', 'Write the court report'],
    },
  };
  const puzzle = buildCutAndPastePuzzle(pCard, { rng: () => 0.42 });
  assert.equal(puzzle.expectedWords.length, 4);
  assert.equal(puzzle.tiles.length, 6, '4 sentence words + 2 distractor clippings = 6 tiles');
  assert.ok(puzzle.tiles.every(t => t.text === t.text.toLowerCase()), 'Lowercase clippings avoid giving away word 1 via capitalisation');

  const okRes = evaluateCutAndPaste(puzzle.expectedWords, ['read', 'the', 'local', 'news'], 0);
  assert.equal(okRes.isCorrect, true);
  assert.equal(okRes.wordCount, 4);
  assert.equal(okRes.accuracyScore, 100);

  const badRes = evaluateCutAndPaste(puzzle.expectedWords, ['read', 'the', 'press', 'news'], 1);
  assert.equal(badRes.isCorrect, false);
  assert.equal(badRes.wordResults[2].ok, false, 'Should pinpoint the wrong slot');
  assert.equal(badRes.wordResults[3].ok, true);
});

test('Proofreader Red Pen blunder generator & evaluator (#57)', () => {
  const pCard = {
    id: 'P_LOCAL_NEWS',
    passage: {
      text: 'Read the local news.',
      outlines: ['READ', 'TH', 'LOCAL', 'NEWS'],
    },
  };
  const puzzle = buildRedPenPuzzle(pCard, { rng: () => 0.55 }); // picks index 2 ('LOCAL')
  assert.equal(puzzle.items.length, 4);
  assert.equal(puzzle.faultIdx, 2);
  assert.equal(puzzle.items[2].isFault, true);
  assert.ok(puzzle.ruleNote.length > 10, 'Must provide a clear Teeline rule explanation');

  const wrongPick = evaluateRedPenPick(puzzle, 0, 0);
  assert.equal(wrongPick.isCorrect, false);
  assert.equal(wrongPick.accuracyScore, 0);

  const rightPick = evaluateRedPenPick(puzzle, 2, 0);
  assert.equal(rightPick.isCorrect, true);
  assert.equal(rightPick.wordCount, 4);
  assert.equal(rightPick.accuracyScore, 100);
});

test('Sub Blue Pencil skeleton stripper & Double-Take pair resolver (#61)', () => {
  const bp = buildBluePencilPuzzle('REPORT');
  assert.ok(bp, 'REPORT should produce a Blue Pencil vowel-drop puzzle');
  assert.ok(bp.totalDrops >= 2, 'REPORT has medial vowels E and O to slash');
  assert.equal(bp.tiles.filter(t => !t.kept).map(t => t.ch).join(''), 'EO');

  assert.equal(shouldTriggerBluePencil({ card: { id: 'REPORT', mode: 'learn' }, speedTierId: 0, reps: 0 }), true);
  assert.equal(shouldTriggerBluePencil({ card: { id: 'REPORT', mode: 'learn' }, speedTierId: 0, reps: 3 }), false, 'Auto-retires once word is grooved');
  assert.equal(shouldTriggerBluePencil({ card: { id: 'REPORT', mode: 'learn' }, speedTierId: 1, reps: 0 }), false, 'Never interrupts timed WPM star runs');

  const tdTwin = getDoubleTakeTwin('T');
  assert.equal(tdTwin.twin, 'D');
  const qTwin = getDoubleTakeTwin('QUIET');
  assert.equal(qTwin.twin, 'QUITE');
  assert.ok(qTwin.tip.includes('I indicator'));
});

test('Typesetter Tray, Headline Cloze, STOP PRESS briefs & FSRS Sub-Game Selector (#55, #56, #60)', () => {
  // Typesetter's Tray: 4 pairs, guaranteed zero homograph collisions on the same tray
  const tray = buildTypesetterTray(['HAT', 'HAD', 'TOP', 'TAP', 'HER', 'PUT', 'RED'], { rng: () => 0.35 });
  assert.equal(tray.totalPairs, 4);
  for (let i = 0; i < tray.left.length; i++) {
    for (let j = i + 1; j < tray.left.length; j++) {
      assert.equal(isSameTeelineOutline(tray.left[i].id, tray.left[j].id), false, 'Tray must never pit two homographs against each other');
    }
  }

  // Headline Cloze: context disambiguates homograph siblings
  const cloze = buildHeadlineCloze({ unlockedSigns: ['T', 'D', 'H', 'P', 'R', 'TH'], rng: () => 0.1 });
  assert.ok(cloze && cloze.options.includes(cloze.target) && cloze.options.length >= 2);

  // STOP PRESS Golden Telegrams
  const briefs = pickStopPressBriefs(['T', 'D', 'H', 'P', 'R', 'TH'], { count: 3, rng: () => 0.25 });
  assert.equal(briefs.length, 3);

  // FSRS Sub-Game Selector & 3-Act Pacing (#55)
  assert.equal(selectSubGameForItem('T', { officeNum: 3, worldNum: 1, speedTierId: 2 }).subGame, 'remington', 'Timed ★★+ runs stay clock-honest on Remington');
  assert.equal(selectSubGameForItem('P1', { officeNum: 3, worldNum: 3, speedTierId: 0, isPassage: true, mem: { read: { reps: 2, stability: 4 } }, shiftIndex: 8, shiftTotal: 18 }).subGame, 'red_pen');
  assert.equal(selectSubGameForItem('HAT', { officeNum: 3, worldNum: 3, speedTierId: 0, isPassage: false, hasHomographFamily: true, mem: { read: { reps: 2, stability: 4 } }, shiftIndex: 8, shiftTotal: 18 }).subGame, 'headline_cloze');
  assert.equal(selectSubGameForItem('REPORT', { officeNum: 2, worldNum: 2, speedTierId: 0, reps: 0 }).subGame, 'blue_pencil');
});

test('Procedural Fleet Street sentence generator scales cleanly from Floor 1 to full 30 signs', () => {
  const f1 = generateDynamicPassages(SIGN_ORDER.slice(0, 6), { maxPerKind: 25, seed: 42 });
  assert.ok(f1.readPassages.length >= 15, `Floor 1 should generate 15+ fresh passages (got ${f1.readPassages.length})`);
  assert.ok(f1.writePhrases.length >= 15, `Floor 1 should generate 15+ fresh write phrases (got ${f1.writePhrases.length})`);

  const full = generateDynamicPassages(SIGN_ORDER, { maxPerKind: 36, seed: 42 });
  assert.ok(full.readPassages.length >= 90, `Full 30 signs should generate 90+ distinct passages (got ${full.readPassages.length})`);
  // Every single generated outline must exist in OUTLINES and have valid distractors
  for (const p of full.readPassages) {
    assert.ok(p.outlines.every(id => !!OUTLINES[id]?.strokes?.length), `Missing outline in generated passage "${p.text}"`);
    assert.ok(Array.isArray(p.distractors) && p.distractors.length >= 3, `Generated passage "${p.text}" must have 3 distractors`);
  }
  for (const wp of full.writePhrases) {
    assert.ok(wp.outlines.every(id => id === '/' || !!OUTLINES[id]?.strokes?.length), `Missing outline in generated write phrase "${wp.text}"`);
  }
});

test('Whole-building invariants: Floor stageIdx, scoped Sign-Offs, Floor 5 non-auto-complete, FSRS implicit review, & sub-game guards', () => {
  // 1) All 5 Floors use stageIdx 0 (no Floor 2/3 sign dumps!)
  for (const w of WORLD_NODES) {
    assert.equal(w.stageIdx, 0, `${w.id} must use stageIdx 0 so Sign Office caps apply`);
  }

  // 2) Scoped Multi-Aspect Sign Batch Sign-Offs (letters, briefs & prior-batch contrasts — NEVER joined words in Sign Offices!)
  const sk0 = makeSkillMap();
  const q11 = buildBossEncounterQueue(1, 11, sk0);
  const f1b1Set = new Set(['T', 'D', 'H']);
  assert.ok(q11.items.length >= 14, `Floor 1 Office 11 Sign-Off should have >= 14 items (got ${q11.items.length})`);
  assert.ok(q11.items.every(i => f1b1Set.has(i.id)), 'Floor 1 Office 11 Sign-Off must only test single signs T, D, H (no joined words)');
  assert.ok(q11.items.some(i => i.aspect === 'brief'), 'Floor 1 Office 11 Sign-Off must test Gold Briefs');

  const q1 = buildBossEncounterQueue(1, 1, sk0);
  const f1AllSet = new Set(['T', 'D', 'H', 'P', 'R', 'TH']);
  assert.ok(q1.items.length >= 18, `Floor 1 Office 1 Typesetter Sign-Off should have >= 18 items (got ${q1.items.length})`);
  assert.ok(q1.items.every(i => f1AllSet.has(i.id)), 'Floor 1 Office 1 Typesetter must only test Floor 1 single signs (T..TH)');
  assert.ok(q1.items.some(i => i.aspect === 'brief'), 'Floor 1 Typesetter must test Gold Briefs');
  assert.ok(q1.items.some(i => i.aspect === 'contrast'), 'Floor 1 Typesetter must include prior-batch contrast checks (T, D, H)');

  // 3) Core Joins (21), Mixed Joins (2), Cold-Read (3), and Corner Office (4) are all multi-aspect
  const q21 = buildBossEncounterQueue(1, 21, sk0);
  assert.ok(q21.items.filter(i => i.aspect === 'word').every(i => !CURRICULUM.isDisjoined(i.id) && CURRICULUM.getTokenCount(i.id) <= 2), 'Floor 1 Core Joins (21) words must be <=2-symbol continuous joins');
  assert.ok(q21.items.some(i => i.aspect === 'brief') && q21.items.some(i => i.aspect === 'contrast'), 'Core Joins Sign-Off must cover briefs & contrasts too');
  const q2 = buildBossEncounterQueue(1, 2, sk0);
  assert.ok(q2.items.some(i => i.aspect === 'word') && q2.items.some(i => i.aspect === 'brief'), 'Mixed Joins Sign-Off must cover words & briefs');
  const q4 = buildBossEncounterQueue(1, 4, sk0);
  assert.ok(q4.items.some(i => i.aspect === 'word') && q4.items.some(i => i.aspect === 'brief') && q4.items.some(i => i.aspect === 'contrast'), 'Corner Office Final Boss must cover construct words, Gold Briefs, and sign contrasts');

  // 4) Floor 1 Cold-Read (3) Sign-Off serves pair passages + isolated cold-read outlines
  const q3 = buildBossEncounterQueue(1, 3, sk0);
  assert.ok(q3.items.some(i => i.passage) && q3.items.some(i => !i.passage), 'Cold-Read Sign-Off must test both passages and isolated outlines');
  assert.ok(q3.items.filter(i => i.passage).every(i => i.passage.kind === 'pair'), 'Floor 1 Cold-Read Sign-Off must serve pair passages only');

  // 5) Floor 5 Office 1 never auto-completes on arrival; completes at 15 reviewed briefs
  const allMastered = makeSkillMap(Object.fromEntries(SIGN_ORDER.map(s => [s, 9])));
  const f5Empty = getWorldProgress('w5', allMastered, { f5BriefReviewIds: [] });
  assert.equal(f5Empty.signBatches[0].ready, false, 'Floor 5 Office 1 must not auto-complete with 0 reviewed briefs');
  const f5Ready = getWorldProgress('w5', allMastered, { f5BriefReviewIds: SIGN_ORDER.slice(0, 15) });
  assert.equal(f5Ready.signBatches[0].ready, true, 'Floor 5 Office 1 completes once 15 briefs/signs are reviewed');

  // 6) Sub-game guards: Proofreader Sign-Off is never hijacked; Blue Pencil never fires in Sign Offices or Floor 5
  assert.equal(selectSubGameForItem('HAT', { officeNum: 3, worldNum: 1, isBoss: true, isPassage: false }).subGame, 'read_cards');
  assert.equal(selectSubGameForItem('HAT', { officeNum: 3, worldNum: 3, isBoss: true, isPassage: false, hasHomographFamily: true, shiftIndex: 8, shiftTotal: 18 }).subGame, 'remington');
  assert.equal(shouldTriggerBluePencil({ card: { id: 'REPORT', mode: 'learn' }, officeNum: 11, worldNum: 1, reps: 0 }), false, 'Blue Pencil must never fire in Sign Offices');
  assert.equal(shouldTriggerBluePencil({ card: { id: 'REPORT', mode: 'learn' }, officeNum: 21, worldNum: 5, reps: 0 }), false, 'Blue Pencil must never fire in Floor 5 Blends & Affixes');

  // 7) FSRS implicit component review refreshes lastTurn and caps stability at 60
  const mem = createMemoryNode();
  mem.write.stability = 59.5;
  recordChannelReview(mem.write, { rating: 4, nowTurn: 42, implicit: true });
  assert.equal(mem.write.lastTurn, 42);
  assert.ok(mem.write.stability <= 60, 'Implicit FSRS stability must stay capped at 60');
});

test('Accuracy % binding drives FSRS rating, stability scaling, near-miss retention, and shaky-form urgency', () => {
  // 1) Continuous accuracy bands -> FSRS 1..4 ratings
  assert.equal(accuracyToRating({ passed: false, accuracy: 58 }), 1);
  assert.equal(accuracyToRating({ passed: true, accuracy: 64 }), 1);
  assert.equal(accuracyToRating({ passed: true, accuracy: 68 }), 2);
  assert.equal(accuracyToRating({ passed: true, accuracy: 82 }), 3);
  assert.equal(accuracyToRating({ passed: true, accuracy: 96 }), 4);

  // 2) Spot On (96%) grows stability & spacing far more than borderline Hard (69%)
  const crisp = createMemoryNode().write;
  const shaky = createMemoryNode().write;
  for (let t = 1; t <= 3; t++) {
    recordChannelReview(crisp, { rating: accuracyToRating({ passed: true, accuracy: 96 }), accuracy: 96, nowTurn: t * 3 });
    recordChannelReview(shaky, { rating: accuracyToRating({ passed: true, accuracy: 69 }), accuracy: 69, nowTurn: t * 3 });
  }
  assert.ok(crisp.stability > shaky.stability * 2, `96% stability (${crisp.stability}) must greatly exceed 69% (${shaky.stability})`);
  assert.ok(crisp.dueTurn > shaky.dueTurn, '96% outline must space further ahead than 69% outline');
  assert.equal(crisp.avgAcc, 96);
  assert.equal(shaky.avgAcc, 69);

  // 3) Near-miss (58%) retains more stability than a total blank (15%)
  const nearMiss = createMemoryNode().write;
  const totalBlank = createMemoryNode().write;
  nearMiss.stability = 10; totalBlank.stability = 10;
  recordChannelReview(nearMiss, { rating: 1, accuracy: 58, nowTurn: 20 });
  recordChannelReview(totalBlank, { rating: 1, accuracy: 15, nowTurn: 20 });
  assert.ok(nearMiss.stability > totalBlank.stability, 'Near-miss (58%) must retain more stability than total blank (15%)');

  // 4) Shaky-form urgency bubbles low-avgAcc items ahead of crisp items at equal stability/age
  const a = { ...crisp, stability: 10, lastTurn: 10, reps: 4, avgAcc: 95 };
  const b = { ...crisp, stability: 10, lastTurn: 10, reps: 4, avgAcc: 69 };
  assert.ok(computeRetentionUrgency(b, 20) < computeRetentionUrgency(a, 20), 'Shaky-form outline (69% avg) must have higher retention urgency (lower effective R) than crisp 95% outline');
});

test('Cold Notes 24h+ ring-buffer and Post-Speed Ink Form-Reset selector (#65)', () => {
  const prog = { coldNotes: [] };
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < COLD_NOTES_MAX_ITEMS + 5; i++) {
    recordWrittenColdNote(prog, { id: `P_${i}`, text: `Red hat ${i}`, outlines: ['RED', 'HAT'], kind: 'pair' }, t0 + i * 1000);
  }
  assert.equal(prog.coldNotes.length, COLD_NOTES_MAX_ITEMS, 'Cold Notes ring-buffer must cap at 40 items');
  assert.equal(getDueColdNotes(prog, { nowMs: t0 + 12 * 3600 * 1000 }).length, 0, 'Notes < 24h old must not surface as Cold Notes');
  const due = getDueColdNotes(prog, { nowMs: t0 + COLD_NOTES_MIN_AGE_MS + 100_000, unlockedSigns: ['T', 'D', 'H', 'P', 'R', 'TH'] });
  assert.ok(due.length > 0, '24h+ Cold Notes must surface once aged');
  assert.equal(due[0].id, 'P_5', 'Oldest retained note in ring-buffer surfaces first');
  markColdNoteTranscribed(prog, 'P_5', t0 + COLD_NOTES_MIN_AGE_MS + 200_000);
  const dueAfter = getDueColdNotes(prog, { nowMs: t0 + COLD_NOTES_MIN_AGE_MS + 200_000 });
  assert.ok(!dueAfter.some(n => n.id === 'P_5'), 'Transcribed Cold Note must not immediately re-surface');

  const cleanTarget = pickPostSprintFormResetTarget([
    { id: 'HAT', accuracy: 91 },
    { id: 'RED', accuracy: 84 },
  ]);
  assert.equal(cleanTarget, null, 'No Form Reset needed when all sprint outlines >= 78%');
  const shakyTarget = pickPostSprintFormResetTarget([
    { id: 'HAT', accuracy: 92 },
    { id: 'PART', accuracy: 70 },
    { id: 'PART', accuracy: 74 },
    { id: 'RED', accuracy: 76 },
  ]);
  assert.equal(shakyTarget.id, 'PART', 'Form Reset must target lowest-accuracy outline from sprint');
  assert.equal(shakyTarget.avgAcc, 72);
  assert.equal(shakyTarget.targetAcc, 85);
});

test('Chief Examiner Confusion Matrix, Dawn Johnston distinguishing triplets & Punctuation Red Pen (#68)', () => {
  assert.ok(CHIEF_EXAMINER_CONFUSIONS.length >= 7, 'All 7 Chief Examiner confusion hotspots seeded');
  assert.ok(DISTINGUISHING_PAIRS.length >= 20, 'Expanded Dawn Johnston distinguishing pairs seeded');
  // Every distinguishing triplet/quad must have distinct outline equivKeys!
  const triplets = [
    ['FORM', 'FIRM', 'FARM'],
    ['WATER', 'WEATHER', 'WHETHER'],
    ['COUNTY', 'COUNTRY', 'CENTURY'],
    ['ACCEPT', 'EXCEPT', 'EXPECT', 'EXCEED', 'EXACT'],
    ['COME', 'CAME'],
    ['BECOME', 'BECAME'],
    ['CASE', 'CAUSE', 'COST'],
    ['TRIAL', 'TRAIL'],
    ['LOSE', 'LOOSE'],
    ['LATER', 'LATTER'],
    ['PRINCIPAL', 'PRINCIPLE'],
    ['STATIONARY', 'STATIONERY'],
  ];
  for (const grp of triplets) {
    const keys = new Set(grp.map(w => OUTLINES[w]?.equivKey));
    assert.equal(keys.size, grp.length, `Distinguishing set ${grp.join('/')} must have unique equivKeys`);
    for (const w of grp) {
      const r = gradeAttempt(OUTLINES[w].strokes, OUTLINES[w]);
      assert.equal(r.passed, true, `Distinguishing outline ${w} must pass exact-trace grading`);
    }
  }
  // Punctuation-in-Context Red Pen puzzle builds & evaluates cleanly
  const puz = buildPunctuationRedPenPuzzle({ rng: () => 0 });
  assert.equal(puz.variant, 'punctuation');
  assert.equal(puz.items.length, 4);
  const wrongEval = evaluateRedPenPick(puz, 0, 0);
  assert.equal(wrongEval.isCorrect, false);
  const rightEval = evaluateRedPenPick(puz, puz.faultIdx, 0);
  assert.equal(rightEval.isCorrect, true);
  assert.ok(rightEval.ruleNote.includes('/'));
});

test('Teewords portmanteau speed deck & Empirical Top-10 Word Groupings (#63)', () => {
  assert.equal(TOP10_WORD_GROUPINGS.length, 10, 'All 10 empirical journalist word groupings exported');
  for (const g of TOP10_WORD_GROUPINGS) {
    assert.ok(OUTLINES[g.id]?.strokes?.length, `Top-10 grouping ${g.id} must exist with strokes`);
    assert.equal(gradeAttempt(OUTLINES[g.id].strokes, OUTLINES[g.id]).passed, true, `Top-10 grouping ${g.id} must pass exact-trace grading`);
    assert.ok(getGroupingCoachingNote(g.id).includes('saved at 100 WPM'), `Top-10 grouping ${g.id} must expose time-saved coaching note`);
  }
  for (const ingId of ['COMING-UP', 'RUNNING-DOWN', 'GOING-UP']) {
    assert.ok(OUTLINES[ingId]?.strokes?.length, `-ING + UP/DOWN grouping ${ingId} must exist`);
    assert.equal(gradeAttempt(OUTLINES[ingId].strokes, OUTLINES[ingId]).passed, true, `${ingId} must pass exact-trace grading`);
  }
  assert.equal(TEEWORDS_DECK.length, 6, 'All 6 Teewords mnemonics exported');
  for (const tw of TEEWORDS_DECK) {
    assert.ok(OUTLINES[tw.id]?.strokes?.length, `Teeword ${tw.id} (${tw.mnemonic}) must exist with strokes`);
    assert.equal(gradeAttempt(OUTLINES[tw.id].strokes, OUTLINES[tw.id]).passed, true, `Teeword ${tw.id} must pass exact-trace grading`);
    assert.ok(getGroupingCoachingNote(tw.id).includes(tw.mnemonic), `Teeword ${tw.id} must show mnemonic "${tw.mnemonic}"`);
  }
});

test('Floor 6 Specialist Desks: The C Factor, Numbers/Currencies/Proper-Noun Ticks & Geography/Legal/Medical packs (#67)', () => {
  const mustExist = [
    ...C_FACTOR_IDS,
    ...NUMBERS_AND_TICKS_IDS,
    'MANCHESTER', 'EDINBURGH', 'CARDIFF', 'BELFAST', 'GLASGOW',
    'SOLICITOR', 'BARRISTER', 'PROSECUTION', 'INQUEST', 'CORONER', 'TRIBUNAL',
    'PATIENT', 'SURGERY', 'DOCTOR', 'NURSE', 'AMBULANCE', 'TREATMENT', 'VACCINE', 'DIAGNOSIS',
  ];
  for (const id of mustExist) {
    assert.ok(OUTLINES[id]?.strokes?.length, `Specialist outline ${id} must exist with strokes`);
    assert.equal(gradeAttempt(OUTLINES[id].strokes, OUTLINES[id]).passed, true, `Specialist outline ${id} must pass exact-trace grading`);
  }
  assert.equal(OUTLINES.HUNDRED.pos, 'below', 'HUNDRED (DR) sits below the line');
  assert.equal(OUTLINES.THOUSAND.pos, 'above', 'THOUSAND (T) sits above the line');
  assert.equal(OUTLINES.MILLION.pos, 'below', 'MILLION (M) sits below the line');
});

test('Audit Batch 1: equivKey pos isolation, Floor 1 leak guard, R-principle disjoin, TH baseline & UK -ize roots (#74)', () => {
  assert.equal(isSameTeelineOutline('EVIDENCE', 'HAVE'), false, 'Below-line EVIDENCE must not collide with on-line HAVE');
  assert.equal(isSameTeelineOutline('MILLION', 'ME'), false, 'Below-line MILLION must not collide with on-line M');
  const beat1 = CURRICULUM.getUnlockedWords(SIGN_ORDER.slice(0, 6));
  for (const leak of ['REPORTING', 'READING', 'WRITING', 'HUNDRED', 'THOUSAND', 'THAT-THE']) {
    assert.equal(beat1.includes(leak), false, `${leak} must not leak into Beat 1`);
  }
  assert.equal(OUTLINES.CRIME.disjoined, true, 'CRIME (R-principle 2 strokes) must be marked disjoined');
  assert.equal(OUTLINES.GROUP.disjoined, true, 'GROUP (R-principle 2 strokes) must be marked disjoined');
  assert.equal(OUTLINES.THAT.pos, 'on', 'TH-initial THAT must sit on the baseline');
  assert.equal(OUTLINES.THERE.pos, 'on', 'TH-initial THERE must sit on the baseline');
  assert.equal(OUTLINES['THAT-THE'].pos, 'on', 'THAT-THE must sit on the baseline');
  assert.deepEqual(OUTLINES.COMING.tokens, ['C', 'M', '-ING'], 'COMING must tokenise as C+M+-ING');
  for (const ukWord of ['SIZE', 'PRIZE', 'SEIZE']) {
    assert.ok(OUTLINES[ukWord]?.strokes?.length, `Valid British -ize root ${ukWord} must exist in lexicon`);
  }
  const cfactorWords = CURRICULUM.getDomainWords('cfactor').map(w => w.id);
  const medicalWords = CURRICULUM.getDomainWords('medical').map(w => w.id);
  assert.ok(cfactorWords.length >= 20, `Floor 6 cfactor desk should have >= 20 words (got ${cfactorWords.length})`);
  assert.ok(cfactorWords.includes('COMPANY') && cfactorWords.includes('MILLION'), 'cfactor desk includes C_FACTOR & NUMBERS');
  assert.ok(medicalWords.length >= 15, `Floor 6 medical desk should have >= 15 words (got ${medicalWords.length})`);
  assert.ok(medicalWords.includes('HOSPITAL') && medicalWords.includes('PATIENT'), 'medical desk includes HOSPITAL & PATIENT');
  const skel = CURRICULUM.getSkeletonBreakdown('COMMENT');
  assert.ok(skel.segments.some(seg => seg.kept), 'buildSkeletonBreakdown must match affix tokens in COMMENT');
});

test('Audit Batch 2: 3-stroke grading, inter-stroke position, cross-sign scale/pos guards & homograph-safe sentences (#75)', () => {
  // 1) 3-stroke outline REPORTING must reject a garbage 3rd stroke
  const rep = OUTLINES.REPORTING;
  assert.equal(rep.strokes.length, 3, 'REPORTING has 3 strokes');
  const bad3 = [rep.strokes[0], rep.strokes[1], [[-1.5, 1.5], [1.5, 1.5]]];
  assert.equal(gradeAttempt(bad3, rep).passed, false, 'Garbage 3rd stroke must fail REPORTING');
  assert.equal(gradeAttempt(rep.strokes, rep).passed, true, 'Exact 3-stroke REPORTING must pass');

  // 2) Inter-stroke relative-position check: shifting stroke 2 by +4.0 fails
  const nation = OUTLINES.NATION;
  const shifted = [nation.strokes[0], nation.strokes[1].map(([x, y]) => [x + 4.0, y])];
  assert.equal(gradeAttempt(shifted, nation).passed, false, 'Detached 2nd stroke on NATION must fail');

  // 3) Cross-sign minimal pairs & deep descender / high-S rejections
  assert.equal(gradeAttempt(OUTLINES.W.strokes, OUTLINES.O).passed, false, 'Wide W must not pass small O');
  assert.equal(gradeAttempt(OUTLINES.M.strokes, OUTLINES.A).passed, false, 'Wide M must not pass small A');
  assert.equal(gradeAttempt(OUTLINES.O.strokes, OUTLINES.U).passed, false, 'Shallow O must not pass narrow U');
  assert.equal(gradeAttempt(OUTLINES.Q.strokes, OUTLINES.V).passed, false, 'Through-line Q must not pass on-line V');
  const highS = OUTLINES.S.strokes.map(st => st.map(([x, y]) => [x, y + 0.85]));
  assert.equal(gradeAttempt(highS, OUTLINES.S).passed, false, 'S drawn high above baseline must fail');

  // 4) Empty / truncated strokes never throw NaN or TypeError
  assert.equal(gradeAttempt([], OUTLINES.T).passed, false);
  assert.equal(gradeAttempt([[]], OUTLINES.T).passed, false);
  assert.equal(gradeAttempt([OUTLINES.RIGHT.strokes[0]], OUTLINES.RIGHT).passed, false);

  // 5) Punctuation Red Pen varies correctSlotIdx across 0, 1, 2
  const slotSet = new Set(PUNCTUATION_RED_PEN_PUZZLES.map(p => p.correctSlotIdx));
  assert.ok(slotSet.has(0) && slotSet.has(1) && slotSet.has(2), 'Punctuation Red Pen must vary correctSlotIdx across 0, 1, 2');

  // 6) Extra trailing typed words are flagged in wordResults
  const typedRes = evaluateTypedTranscription({ passage: { text: 'The red hat.', outlines: ['TH', 'RED', 'HAT'] } }, 'The red hat extra');
  assert.equal(typedRes.isCorrect, false);
  assert.ok(typedRes.wordResults.some(w => !w.ok && w.got === 'EXTRA'), 'Extra trailing word must appear as ok:false');

  // 7) Sentence generator never emits homograph-identical distractors
  const dyn = generateDynamicPassages(SIGN_ORDER.slice(0, 6), { maxPerKind: 40, seed: 42 });
  const byText = new Map(dyn.readPassages.map(p => [p.text, p]));
  for (const p of dyn.readPassages) {
    assert.ok(p.distractors.length >= 1, `Passage ${p.id} must have >= 1 distractor`);
    for (const d of p.distractors) {
      const other = byText.get(d);
      if (other && other.outlines.length === p.outlines.length) {
        const allSame = p.outlines.every((oid, i) => oid === other.outlines[i] || isSameTeelineOutline(oid, other.outlines[i]));
        assert.equal(allSame, false, `Homograph-identical distractor "${d}" for "${p.text}"`);
      }
    }
  }
});

test('Audit Batch 3: permanent floor unlocks, Floor 5 Gold Briefs, Cold Notes eviction & round-robin mastery (#76)', () => {
  const zeroSkill = () => ({ reps: 0, tries: 0, streak: 0 });
  // 1) Completed floor never re-locks Speed Tiers or Floor 6 on a later reiterate lapse
  const passedProg = {
    unlockedCount: 30,
    blindExams: { w1: { passed: true, bestAcc: 92 }, w5: { passed: true, bestAcc: 90 } },
    reiterate: { R: 2 },
    worldMedals: {},
  };
  assert.equal(getMaxUnlockedSpeedTier('w1', zeroSkill, passedProg), 1, 'Speed Tier 1 must stay unlocked after w1 Boss pass despite active reiterate');
  assert.equal(getMaxUnlockedSpeedTier('w5', zeroSkill, passedProg), 1, 'Floor 5 Speed Tier must stay unlocked after w5 Boss pass');

  // 2) Floor 5 Office 1 Sign-Off includes Gold Briefs (not 100% plain letters)
  const f5q = buildBossEncounterQueue(5, 1, zeroSkill);
  assert.ok(f5q.items.some(it => it.aspect === 'brief'), 'Floor 5 Office 1 Sign-Off must include Gold Briefs');

  // 3) Cold Notes ring-buffer evicts already-transcribed entries before unread due entries
  const cnProg = { coldNotes: [] };
  const t0 = 1_000_000_000;
  recordWrittenColdNote(cnProg, { id: 'UNREAD_OLD', text: 'Red hat', outlines: ['RED', 'HAT'] }, t0);
  recordWrittenColdNote(cnProg, { id: 'READ_DONE', text: 'Top tip', outlines: ['TOP', 'TIP'] }, t0 + 1000);
  markColdNoteTranscribed(cnProg, 'READ_DONE', t0 + 2000);
  for (let i = 0; i < COLD_NOTES_MAX_ITEMS - 1; i++) {
    recordWrittenColdNote(cnProg, { id: `FILL_${i}`, text: `Word ${i}`, outlines: ['HAT'] }, t0 + 3000 + i * 10);
  }
  assert.ok(cnProg.coldNotes.some(n => n.id === 'UNREAD_OLD'), 'Unread oldest Cold Note must survive eviction while transcribed notes exist');
  assert.equal(cnProg.coldNotes.some(n => n.id === 'READ_DONE'), false, 'Transcribed Cold Note should be evicted first');

  // 4) diagnoseFailure works safely with default 2nd arg
  assert.equal(diagnoseFailure('HAT').failedId, 'HAT');
});

test('Joined-word per-half curve & tail guard: N+M fails NEW (N+W) and sloppy SH tail fails CASH (C+SH)', () => {
  assert.equal(gradeAttempt(OUTLINES.NAME.strokes, OUTLINES.NEW).passed, false, 'N+M (NAME) must fail NEW (N+W)');
  assert.equal(gradeAttempt(OUTLINES.NEW.strokes, OUTLINES.NAME).passed, false, 'N+W (NEW) must fail NAME (N+M)');
  assert.equal(gradeAttempt(OUTLINES.NEW.strokes, OUTLINES.NEW).passed, true, 'Exact NEW must pass');
  assert.equal(gradeAttempt(OUTLINES.NOW.strokes, OUTLINES.NOW).passed, true, 'Exact NOW (O+W) must pass');
  // Simulate clean C first half + flat/straight sloppy tail instead of S-wave SH on CASH
  const cashSt = OUTLINES.CASH.strokes[0];
  const mid = Math.floor(cashSt.length / 2);
  const endC = cashSt[mid];
  const sloppyCash = [
    ...cashSt.slice(0, mid + 1),
    [endC[0] + 0.4, endC[1] - 0.1],
    [endC[0] + 0.9, endC[1] - 0.15],
  ];
  assert.equal(gradeAttempt([sloppyCash], OUTLINES.CASH).passed, false, 'Clean C + sloppy flat tail must fail CASH (C+SH)');
  assert.equal(gradeAttempt(OUTLINES.CASH.strokes, OUTLINES.CASH).passed, true, 'Exact CASH must pass');

  // 3-part word (CAST = C+S+T): clean C+S + wrong downward tail instead of horizontal T must fail
  const castSt = OUTLINES.CAST.strokes[0];
  const cut3 = Math.floor(castSt.length * 0.68);
  const pCut = castSt[cut3];
  const badCast = [...castSt.slice(0, cut3 + 1), [pCut[0] - 0.1, pCut[1] - 0.6], [pCut[0] - 0.2, pCut[1] - 1.1]];
  assert.equal(gradeAttempt([badCast], OUTLINES.CAST).passed, false, '3-part CAST with wrong 3rd segment must fail');
  assert.equal(gradeAttempt(OUTLINES.CAST.strokes, OUTLINES.CAST).passed, true, 'Exact CAST must pass');
});

test('Phase 1 Teeline Gold plate-verified rules: ARGUE, RANGE, BANK, MURDER, EXCELLENT, EXPLAINED & -NCE', () => {
  for (const id of ['ARGUE', 'RANGE', 'BANK', 'MURDER', 'EXCELLENT', 'EXPLAINED', 'CHANCE', 'BALANCE']) {
    const o = OUTLINES[id];
    assert.ok(o && o.verified && o.strokes?.length, `${id} must exist as a verified Teeline Gold outline`);
    assert.equal(gradeAttempt(o.strokes, o).passed, true, `${id} must pass exact-trace grading`);
  }
  assert.deepEqual(OUTLINES.ARGUE.tokens, ['AR', 'G']);
  assert.deepEqual(OUTLINES.RANGE.tokens, ['R', '-ANG']);
  assert.deepEqual(OUTLINES.BANK.tokens, ['B', '-ANK']);
  assert.deepEqual(OUTLINES.MURDER.tokens, ['MR', 'DR']);
  assert.deepEqual(OUTLINES.EXCELLENT.tokens, ['LX', 'N', 'T']);
  assert.deepEqual(OUTLINES.EXPLAINED.tokens, ['PLX', 'N', 'D']);
  assert.equal(OUTLINES.EXCELLENT.strokes.length, 2, 'EXCELLENT uses X-through blend (2 strokes)');
  assert.equal(OUTLINES.EXPLAINED.strokes.length, 2, 'EXPLAINED uses X-through blend (2 strokes)');
  assert.equal(OUTLINES.ARGUE.strokes.length, 2, 'ARGUE uses AR R-principle through-cross (2 strokes)');
});

test('Phase 3 plate-verified everyday UK words & Teeline Word Groupings', () => {
  const sample = [
    'AFTER', 'ALL', 'ALSO', 'ALWAYS', 'AM', 'AT', 'EVERY', 'EVERYTHING', 'HAVING', 'HIS',
    'IT', 'LONG', 'MIGHT', 'MORE', 'MUCH', 'NOTHING', 'NOW', 'OF', 'PROBABLY', 'SECOND',
    'SOMETHING', 'THIS', 'THOSE', 'THESE', 'THEY', 'THROUGH', 'UNDER', 'WERE', 'WHICH',
    'WITH', 'WORLD', 'YOUR', 'FOR-THE', 'WITH-THE', 'OVER-THE', 'AS-A-MATTER-OF-FACT',
  ];
  for (const id of sample) {
    const o = OUTLINES[id];
    assert.ok(o && o.verified && String(o.source).includes('plate-verified'), `${id} must be plate-verified`);
    assert.equal(gradeAttempt(o.strokes, o).passed, true, `Plate-verified ${id} must pass exact-trace grading`);
  }
  assert.equal(OUTLINES.THIS.pos, 'above');
  assert.equal(OUTLINES.THOSE.pos, 'on');
  assert.deepEqual(OUTLINES.THESE.tokens, ['TH', 'E', 'S']);
  assert.equal(OUTLINES.WHICH.pos, 'above');
  assert.equal(OUTLINES.WITH.pos, 'above');
});

console.log(`\nENGINE UNIT TESTS: ${passed}/${passed} PASSED`);
