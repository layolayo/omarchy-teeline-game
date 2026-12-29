// =============================================================================
// TEELINE PRESS — PROCEDURAL FLEET STREET SENTENCE GENERATOR
// Synthesises hundreds of grammatically sound British English pairs, clauses,
// and full newsroom sentences strictly from the player's unlocked Teeline signs.
// =============================================================================

import { CURRICULUM, OUTLINES } from './curriculum.js';

// Semantic word banks — each item is checked live against OUTLINES & unlockedSigns
const ADJ_THINGS = [
  { id: 'RED',    txt: 'red',    tags: ['hat', 'car'] },
  { id: 'TOP',    txt: 'top',    tags: ['hat', 'story', 'report', 'plan'] },
  { id: 'HARD',   txt: 'hard',   tags: ['path', 'road', 'work'] },
  { id: 'THIRD',  txt: 'third',  tags: ['report', 'paper', 'story', 'plan', 'part'] },
  { id: 'HOT',    txt: 'hot',    tags: ['tea', 'story'] },
  { id: 'LOCAL',  txt: 'local',  tags: ['news', 'press', 'council', 'police', 'court', 'report', 'paper', 'story', 'office', 'street'] },
  { id: 'NEW',    txt: 'new',    tags: ['paper', 'report', 'story', 'plan', 'office', 'road', 'car', 'book', 'work'] },
  { id: 'GOOD',   txt: 'good',   tags: ['news', 'plan', 'story', 'report', 'work', 'book', 'car', 'tea'] },
  { id: 'BAD',    txt: 'bad',    tags: ['news', 'road', 'plan', 'work'] },
  { id: 'BIG',    txt: 'big',    tags: ['story', 'plan', 'city', 'office', 'car'] },
  { id: 'BLACK',  txt: 'black',  tags: ['hat', 'car', 'book'] },
  { id: 'BRIEF',  txt: 'brief',  tags: ['report', 'story', 'plan'] },
  { id: 'GREAT',  txt: 'great',  tags: ['story', 'news', 'plan', 'work', 'city'] },
  { id: 'FIRST',  txt: 'first',  tags: ['report', 'paper', 'story', 'plan', 'part'] },
  { id: 'LAST',   txt: 'last',   tags: ['report', 'paper', 'story', 'plan', 'part'] },
  { id: 'FULL',   txt: 'full',   tags: ['report', 'story', 'truth', 'plan'] },
  { id: 'PUBLIC', txt: 'public', tags: ['report', 'plan', 'office', 'court', 'road'] },
  { id: 'NORTH',  txt: 'north',  tags: ['road', 'street', 'port'] },
  { id: 'WEST',   txt: 'west',   tags: ['road', 'street', 'port'] },
];

const NOUNS = [
  { id: 'HAT',     txt: 'hat',     tag: 'hat',     kinds: ['physical'] },
  { id: 'PAPER',   txt: 'paper',   tag: 'paper',   kinds: ['read_doc', 'physical'] },
  { id: 'REPORT',  txt: 'report',  tag: 'report',  kinds: ['read_doc', 'spoken', 'write_doc'] },
  { id: 'PATH',    txt: 'path',    tag: 'path',    kinds: ['route'] },
  { id: 'ROAD',    txt: 'road',    tag: 'road',    kinds: ['route'] },
  { id: 'PORT',    txt: 'port',    tag: 'port',    kinds: ['venue'] },
  { id: 'PART',    txt: 'part',    tag: 'part',    kinds: ['abstract'] },
  { id: 'NEWS',    txt: 'news',    tag: 'news',    kinds: ['read_doc', 'spoken'] },
  { id: 'STORY',   txt: 'story',   tag: 'story',   kinds: ['read_doc', 'spoken', 'write_doc'] },
  { id: 'PRESS',   txt: 'press',   tag: 'press',   kinds: ['org'] },
  { id: 'COUNCIL', txt: 'council', tag: 'council', kinds: ['org'] },
  { id: 'POLICE',  txt: 'police',  tag: 'police',  kinds: ['org'] },
  { id: 'COURT',   txt: 'court',   tag: 'court',   kinds: ['venue', 'org'] },
  { id: 'CITY',    txt: 'city',    tag: 'city',    kinds: ['venue'] },
  { id: 'STREET',  txt: 'street',  tag: 'street',  kinds: ['route'] },
  { id: 'CAR',     txt: 'car',     tag: 'car',     kinds: ['physical'] },
  { id: 'TRUTH',   txt: 'truth',   tag: 'truth',   kinds: ['spoken', 'truth'] },
  { id: 'PLAN',    txt: 'plan',    tag: 'plan',    kinds: ['spoken', 'abstract', 'write_doc'] },
  { id: 'OFFICE',  txt: 'office',  tag: 'office',  kinds: ['venue'] },
  { id: 'BOOK',    txt: 'book',    tag: 'book',    kinds: ['read_doc', 'physical', 'write_doc'] },
  { id: 'WORK',    txt: 'work',    tag: 'work',    kinds: ['abstract'] },
  { id: 'TEA',     txt: 'tea',     tag: 'tea',     kinds: ['physical'] },
  { id: 'CLASS',   txt: 'class',   tag: 'class',   kinds: ['org'] },
];

const ROLES = [
  { id: 'PRESS',      txt: 'press' },
  { id: 'POLICE',     txt: 'police' },
  { id: 'COUNCIL',    txt: 'council' },
  { id: 'JUDGE',      txt: 'judge' },
  { id: 'COURT',      txt: 'court' },
  { id: 'GOVERNMENT', txt: 'government' },
  { id: 'PEOPLE',     txt: 'people' },
  { id: 'MAN',        txt: 'man' },
];

const VERBS_IMP = [
  { id: 'READ',  txt: 'read',  kinds: ['read_doc'] },
  { id: 'WRITE', txt: 'write', kinds: ['write_doc'] },
  { id: 'CALL',  txt: 'call',  kinds: ['org'] },
  { id: 'MEET',  txt: 'meet',  kinds: ['org'] },
  { id: 'FIND',  txt: 'find',  kinds: ['truth', 'physical', 'read_doc'] },
  { id: 'CHECK', txt: 'check', kinds: ['read_doc', 'abstract', 'physical'] },
  { id: 'TAKE',  txt: 'take',  kinds: ['physical', 'route'] },
  { id: 'START', txt: 'start', kinds: ['abstract'] },
  { id: 'KEEP',  txt: 'keep',  kinds: ['read_doc', 'physical'] },
  { id: 'SEE',   txt: 'see',   kinds: ['org', 'venue', 'read_doc'] },
];

const VERBS_PAST = [
  { id: 'HAD',   txt: 'had',   kinds: ['physical', 'read_doc', 'abstract'] },
  { id: 'READ',  txt: 'read',  kinds: ['read_doc'] },
  { id: 'HEARD', txt: 'heard', kinds: ['spoken'] },
  { id: 'FOUND', txt: 'found', kinds: ['truth', 'physical', 'read_doc'] },
  { id: 'TOLD',  txt: 'told',  kinds: ['org'] },
  { id: 'MADE',  txt: 'made',  kinds: ['abstract'] },
  { id: 'LEFT',  txt: 'left',  kinds: ['venue', 'physical'] },
];

const PREPS = [
  { id: 'IN-THE',   txt: 'in the',   kinds: ['venue'] },
  { id: 'AT-THE',   txt: 'at the',   kinds: ['venue'] },
  { id: 'ON-THE',   txt: 'on the',   kinds: ['route'] },
  { id: 'TO-THE',   txt: 'to the',   kinds: ['venue', 'route'] },
  { id: 'FROM-THE', txt: 'from the', kinds: ['venue', 'route', 'org'] },
];

function nounMatchesKinds(noun, kinds) {
  return noun.kinds.some(k => kinds.includes(k));
}

function isOutlineUnlocked(id, signSet) {
  if (!OUTLINES[id]?.strokes?.length) return false;
  if (CURRICULUM.isSign(id)) return signSet.has(id);
  const reqs = CURRICULUM.getReqs(id);
  return reqs.length > 0 && reqs.every(r => signSet.has(r));
}

function capFirst(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : str;
}

function uniqueReqs(outlines) {
  const reqs = new Set();
  for (const oid of outlines) {
    if (oid === '/') continue;
    if (CURRICULUM.isSign(oid)) reqs.add(oid);
    else CURRICULUM.getReqs(oid).forEach(r => reqs.add(r));
  }
  return [...reqs];
}

// Deterministic lightweight PRNG so pools are stable for a given sign set + seed
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickDistractors(targetText, candidateTexts, rng) {
  const out = [];
  const seen = new Set([targetText.toLowerCase()]);
  const shuffled = [...candidateTexts];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  for (const c of shuffled) {
    const k = c.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
    if (out.length >= 3) break;
  }
  return out;
}

/**
 * Generate a rich, grammatically sound set of Teeline pairs, 3-word statements/clauses,
 * and 4-6 word full sentences strictly using `unlockedSigns`.
 *
 * Returns `{ readPassages, writePhrases }` matching the exact shapes of `READ_PASSAGES` and `WRITE_PHRASES`.
 */
export function generateDynamicPassages(unlockedSigns = [], { maxPerKind = 28, seed = 1337 } = {}) {
  const signSet = new Set(unlockedSigns);
  const rng = mulberry32(seed + signSet.size * 97);

  const adjs = ADJ_THINGS.filter(a => isOutlineUnlocked(a.id, signSet));
  const nouns = NOUNS.filter(n => isOutlineUnlocked(n.id, signSet));
  const roles = ROLES.filter(r => isOutlineUnlocked(r.id, signSet));
  const vImp = VERBS_IMP.filter(v => isOutlineUnlocked(v.id, signSet));
  const vPast = VERBS_PAST.filter(v => isOutlineUnlocked(v.id, signSet));
  const preps = PREPS.filter(p => isOutlineUnlocked(p.id, signSet));
  const hasTH = isOutlineUnlocked('TH', signSet);
  const hasH = isOutlineUnlocked('H', signSet);
  const hasHER = isOutlineUnlocked('HER', signSet);
  const hasTHEIR = isOutlineUnlocked('THEIR', signSet);
  const hasWEWILL = isOutlineUnlocked('WE-WILL', signSet);
  const hasIWILL = isOutlineUnlocked('I-WILL', signSet);

  const pairs = [];
  const statements = [];
  const sentences = [];
  const seenText = new Set();

  const pushUnique = (arr, item) => {
    const key = item.text.toLowerCase();
    if (seenText.has(key)) return;
    seenText.add(key);
    arr.push(item);
  };

  // 1) 2-WORD PAIRS (Adj + Noun, Possessive + Noun)
  for (const a of adjs) {
    for (const n of nouns) {
      if (!a.tags.includes(n.tag)) continue;
      const outlines = [a.id, n.id];
      const text = capFirst(`${a.txt} ${n.txt}`);
      pushUnique(pairs, { id: `GEN_P_${a.id}_${n.id}`, kind: 'pair', outlines, text, reqs: uniqueReqs(outlines) });
    }
  }
  if (hasHER) {
    for (const n of nouns.filter(x => nounMatchesKinds(x, ['read_doc', 'physical', 'abstract']))) {
      const outlines = ['HER', n.id];
      pushUnique(pairs, { id: `GEN_P_HER_${n.id}`, kind: 'pair', outlines, text: capFirst(`her ${n.txt}`), reqs: uniqueReqs(outlines) });
    }
  }
  if (hasTHEIR) {
    for (const n of nouns.filter(x => nounMatchesKinds(x, ['read_doc', 'abstract', 'venue']))) {
      const outlines = ['THEIR', n.id];
      pushUnique(pairs, { id: `GEN_P_THEIR_${n.id}`, kind: 'pair', outlines, text: capFirst(`their ${n.txt}`), reqs: uniqueReqs(outlines) });
    }
  }

  // 2) 3-WORD STATEMENTS / CLAUSES (Verb + the + Noun, Prep + Adj + Place)
  if (hasTH) {
    for (const v of vImp) {
      for (const n of nouns) {
        if (!nounMatchesKinds(n, v.kinds)) continue;
        const outlines = [v.id, 'TH', n.id];
        const text = capFirst(`${v.txt} the ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_${v.id}_TH_${n.id}`, kind: 'statement', outlines, text, reqs: uniqueReqs(outlines) });
      }
    }
  }
  for (const p of preps) {
    for (const a of adjs) {
      for (const n of nouns) {
        if (!nounMatchesKinds(n, p.kinds) || !a.tags.includes(n.tag)) continue;
        const outlines = [p.id, a.id, n.id];
        const text = capFirst(`${p.txt} ${a.txt} ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_${p.id}_${a.id}_${n.id}`, kind: 'statement', outlines, text, reqs: uniqueReqs(outlines) });
      }
    }
  }

  // 3) FULL 4-6 WORD SENTENCES (+ Butler's / full stop!)
  // Pattern A: He + VerbPast + the + Adj + Noun. (works from Floor 1!)
  if (hasH && hasTH) {
    for (const v of vPast) {
      for (const a of adjs) {
        for (const n of nouns) {
          if (!nounMatchesKinds(n, v.kinds) || !a.tags.includes(n.tag)) continue;
          const outlines = ['H', v.id, 'TH', a.id, n.id];
          const text = capFirst(`he ${v.txt} the ${a.txt} ${n.txt}.`);
          pushUnique(sentences, { id: `GEN_F_H_${v.id}_${a.id}_${n.id}`, kind: 'sentence', fullStop: true, outlines, text, reqs: uniqueReqs(outlines) });
        }
      }
    }
  }
  // Pattern B: The + Role + VerbPast + the + [Adj] + Noun.
  if (hasTH) {
    for (const r of roles) {
      for (const v of vPast) {
        for (const n of nouns) {
          if (!nounMatchesKinds(n, v.kinds) || n.id === r.id) continue;
          const matchingAdj = adjs.find(a => a.tags.includes(n.tag) && a.id !== r.id && a.id !== n.id);
          const outlines = matchingAdj ? ['TH', r.id, v.id, 'TH', matchingAdj.id, n.id] : ['TH', r.id, v.id, 'TH', n.id];
          const text = matchingAdj
            ? capFirst(`the ${r.txt} ${v.txt} the ${matchingAdj.txt} ${n.txt}.`)
            : capFirst(`the ${r.txt} ${v.txt} the ${n.txt}.`);
          pushUnique(sentences, { id: `GEN_F_${r.id}_${v.id}_${n.id}`, kind: 'sentence', fullStop: true, outlines, text, reqs: uniqueReqs(outlines) });
        }
      }
    }
  }
  // Pattern C: We will / I will + VerbImp + the + [Adj] + Noun.
  if (hasTH && (hasWEWILL || hasIWILL)) {
    const proList = [
      ...(hasWEWILL ? [{ id: 'WE-WILL', txt: 'we will' }] : []),
      ...(hasIWILL ? [{ id: 'I-WILL', txt: 'i will' }] : []),
    ];
    for (const pro of proList) {
      for (const v of vImp) {
        for (const n of nouns) {
          if (!nounMatchesKinds(n, v.kinds)) continue;
          const matchingAdj = adjs.find(a => a.tags.includes(n.tag));
          const outlines = matchingAdj ? [pro.id, v.id, 'TH', matchingAdj.id, n.id] : [pro.id, v.id, 'TH', n.id];
          const text = matchingAdj
            ? capFirst(`${pro.txt} ${v.txt} the ${matchingAdj.txt} ${n.txt}.`)
            : capFirst(`${pro.txt} ${v.txt} the ${n.txt}.`);
          pushUnique(sentences, { id: `GEN_F_${pro.id}_${v.id}_${n.id}`, kind: 'sentence', fullStop: true, outlines, text, reqs: uniqueReqs(outlines) });
        }
      }
    }
  }

  const sampleCap = (arr, limit) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, limit);
  };

  const sampledPairs = sampleCap(pairs, maxPerKind);
  const sampledStatements = sampleCap(statements, maxPerKind);
  const sampledSentences = sampleCap(sentences, maxPerKind);

  const attachDistractors = list => {
    const texts = list.map(x => x.text);
    return list.map(item => ({
      ...item,
      distractors: pickDistractors(item.text, texts, rng),
    }));
  };

  const readPassages = [
    ...attachDistractors(sampledPairs),
    ...attachDistractors(sampledStatements),
    ...attachDistractors(sampledSentences),
  ];

  const writePhrases = [
    ...sampledPairs.map(p => ({ id: p.id.replace('GEN_P_', 'GW_P_'), kind: 'pair', outlines: p.outlines, text: p.text, reqs: p.reqs })),
    ...sampledStatements.map(s => ({ id: s.id.replace('GEN_S_', 'GW_C_'), kind: 'clause', outlines: s.outlines, text: s.text, reqs: s.reqs })),
    ...sampledSentences.map(f => ({ id: f.id.replace('GEN_F_', 'GW_S_'), kind: 'sentence', outlines: [...f.outlines, '/'], text: f.text, reqs: f.reqs })),
  ];

  return { readPassages, writePhrases };
}
