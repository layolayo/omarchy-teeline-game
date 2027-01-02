// =============================================================================
// TEELINE PRESS — PROCEDURAL FLEET STREET SENTENCE GENERATOR
// Synthesises hundreds of grammatically sound British English pairs, clauses,
// and full newsroom sentences strictly from the player's unlocked Teeline signs.
// =============================================================================

import { CURRICULUM, OUTLINES } from './curriculum.js';

// Semantic word banks — each item is checked live against OUTLINES & unlockedSigns
const ADJ_THINGS = [
  { id: 'RED',    txt: 'red',    tags: ['hat', 'car', 'door', 'tape', 'tie', 'pot', 'tea'] },
  { id: 'TOP',    txt: 'top',    tags: ['hat', 'story', 'report', 'plan', 'tip', 'rate', 'part', 'paper'] },
  { id: 'HARD',   txt: 'hard',   tags: ['path', 'road', 'work', 'part', 'route', 'tour'] },
  { id: 'THIRD',  txt: 'third',  tags: ['report', 'paper', 'story', 'plan', 'part', 'door', 'hour'] },
  { id: 'HOT',    txt: 'hot',    tags: ['tea', 'story', 'pie', 'pot', 'air', 'tip'] },
  { id: 'RIGHT',  txt: 'right',  tags: ['route', 'door', 'idea', 'date', 'part', 'road', 'path', 'paper'] },
  { id: 'TIGHT',  txt: 'tight',  tags: ['hat', 'tie', 'date', 'rate'] },
  { id: 'DEEP',   txt: 'deep',   tags: ['road', 'area', 'heat', 'idea', 'heart'] },
  { id: 'POOR',   txt: 'poor',   tags: ['area', 'air', 'road', 'rate', 'report', 'paper'] },
  { id: 'TIRED',  txt: 'tired',  tags: ['head', 'heart', 'hero'] },
  { id: 'RARE',   txt: 'rare',   tags: ['tea', 'paper', 'idea', 'tour', 'pair', 'book', 'story'] },
  { id: 'PURE',   txt: 'pure',   tags: ['air', 'tea', 'heart', 'truth'] },
  { id: 'ODD',    txt: 'odd',    tags: ['idea', 'pair', 'hat', 'story', 'report'] },
  { id: 'DEAR',   txt: 'dear',   tags: ['heart', 'daughter', 'hero'] },
  { id: 'LOCAL',  txt: 'local',  tags: ['news', 'press', 'council', 'police', 'court', 'report', 'paper', 'story', 'office', 'street', 'area'] },
  { id: 'NEW',    txt: 'new',    tags: ['paper', 'report', 'story', 'plan', 'office', 'road', 'car', 'book', 'work', 'route', 'idea'] },
  { id: 'GOOD',   txt: 'good',   tags: ['news', 'plan', 'story', 'report', 'work', 'book', 'car', 'tea', 'idea', 'tip'] },
  { id: 'BAD',    txt: 'bad',    tags: ['news', 'road', 'plan', 'work', 'idea', 'air'] },
  { id: 'BIG',    txt: 'big',    tags: ['story', 'plan', 'city', 'office', 'car', 'area', 'door'] },
  { id: 'BLACK',  txt: 'black',  tags: ['hat', 'car', 'book', 'tie', 'tea'] },
  { id: 'BRIEF',  txt: 'brief',  tags: ['report', 'story', 'plan', 'tour'] },
  { id: 'GREAT',  txt: 'great',  tags: ['story', 'news', 'plan', 'work', 'city', 'idea', 'hero'] },
  { id: 'FIRST',  txt: 'first',  tags: ['report', 'paper', 'story', 'plan', 'part', 'date'] },
  { id: 'LAST',   txt: 'last',   tags: ['report', 'paper', 'story', 'plan', 'part', 'hour'] },
  { id: 'FULL',   txt: 'full',   tags: ['report', 'story', 'truth', 'plan', 'pot'] },
  { id: 'PUBLIC', txt: 'public', tags: ['report', 'plan', 'office', 'court', 'road', 'area'] },
  { id: 'NORTH',  txt: 'north',  tags: ['road', 'street', 'port', 'route', 'area'] },
  { id: 'WEST',   txt: 'west',   tags: ['road', 'street', 'port', 'route', 'area'] },
];

const NOUNS = [
  { id: 'HAT',     txt: 'hat',     tag: 'hat',     kinds: ['physical'] },
  { id: 'PAPER',   txt: 'paper',   tag: 'paper',   kinds: ['read_doc', 'physical', 'write_doc'] },
  { id: 'REPORT',  txt: 'report',  tag: 'report',  kinds: ['read_doc', 'spoken', 'write_doc'] },
  { id: 'PATH',    txt: 'path',    tag: 'path',    kinds: ['route'] },
  { id: 'ROAD',    txt: 'road',    tag: 'road',    kinds: ['route'] },
  { id: 'ROUTE',   txt: 'route',   tag: 'route',   kinds: ['route'] },
  { id: 'PORT',    txt: 'port',    tag: 'port',    kinds: ['venue_at'] },
  { id: 'PART',    txt: 'part',    tag: 'part',    kinds: ['abstract'] },
  { id: 'DOOR',    txt: 'door',    tag: 'door',    kinds: ['physical'] },
  { id: 'IDEA',    txt: 'idea',    tag: 'idea',    kinds: ['abstract', 'spoken'] },
  { id: 'AREA',    txt: 'area',    tag: 'area',    kinds: ['venue_in'] },
  { id: 'AIR',     txt: 'air',     tag: 'air',     kinds: ['abstract', 'mass'] },
  { id: 'HAIR',    txt: 'hair',    tag: 'hair',    kinds: ['body'] },
  { id: 'HEAD',    txt: 'head',    tag: 'head',    kinds: ['body'] },
  { id: 'HEART',   txt: 'heart',   tag: 'heart',   kinds: ['body'] },
  { id: 'HEAT',    txt: 'heat',    tag: 'heat',    kinds: ['mass'] },
  { id: 'DATE',    txt: 'date',    tag: 'date',    kinds: ['abstract'] },
  { id: 'TAPE',    txt: 'tape',    tag: 'tape',    kinds: ['physical', 'spoken'] },
  { id: 'TIE',     txt: 'tie',     tag: 'tie',     kinds: ['physical'] },
  { id: 'PIE',     txt: 'pie',     tag: 'pie',     kinds: ['physical'] },
  { id: 'POT',     txt: 'pot',     tag: 'pot',     kinds: ['physical'] },
  { id: 'TIP',     txt: 'tip',     tag: 'tip',     kinds: ['spoken', 'read_doc'] },
  { id: 'RATE',    txt: 'rate',    tag: 'rate',    kinds: ['abstract'] },
  { id: 'TOUR',    txt: 'tour',    tag: 'tour',    kinds: ['abstract'] },
  { id: 'PAIR',    txt: 'pair',    tag: 'pair',    kinds: ['countable'] },
  { id: 'HOUR',    txt: 'hour',    tag: 'hour',    kinds: ['time'] },
  { id: 'HERO',    txt: 'hero',    tag: 'hero',    kinds: ['person'] },
  { id: 'DAUGHTER',txt: 'daughter',tag: 'daughter',kinds: ['person'] },
  { id: 'NEWS',    txt: 'news',    tag: 'news',    kinds: ['read_doc', 'spoken', 'mass'] },
  { id: 'STORY',   txt: 'story',   tag: 'story',   kinds: ['read_doc', 'spoken', 'write_doc'] },
  { id: 'PRESS',   txt: 'press',   tag: 'press',   kinds: ['org'] },
  { id: 'COUNCIL', txt: 'council', tag: 'council', kinds: ['org'] },
  { id: 'POLICE',  txt: 'police',  tag: 'police',  kinds: ['org'] },
  { id: 'COURT',   txt: 'court',   tag: 'court',   kinds: ['venue_in', 'venue_at', 'org'] },
  { id: 'CITY',    txt: 'city',    tag: 'city',    kinds: ['venue_in'] },
  { id: 'STREET',  txt: 'street',  tag: 'street',  kinds: ['route'] },
  { id: 'CAR',     txt: 'car',     tag: 'car',     kinds: ['physical'] },
  { id: 'TRUTH',   txt: 'truth',   tag: 'truth',   kinds: ['spoken', 'truth', 'mass'] },
  { id: 'PLAN',    txt: 'plan',    tag: 'plan',    kinds: ['spoken', 'abstract', 'write_doc'] },
  { id: 'OFFICE',  txt: 'office',  tag: 'office',  kinds: ['venue_in', 'venue_at'] },
  { id: 'BOOK',    txt: 'book',    tag: 'book',    kinds: ['read_doc', 'physical', 'write_doc'] },
  { id: 'WORK',    txt: 'work',    tag: 'work',    kinds: ['abstract', 'mass'] },
  { id: 'TEA',     txt: 'tea',     tag: 'tea',     kinds: ['physical', 'mass'] },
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
  { id: 'HEAR',  txt: 'hear',  kinds: ['spoken'] },
  { id: 'HIDE',  txt: 'hide',  kinds: ['physical', 'read_doc'] },
  { id: 'CALL',  txt: 'call',  kinds: ['org'] },
  { id: 'MEET',  txt: 'meet',  kinds: ['org'] },
  { id: 'FIND',  txt: 'find',  kinds: ['truth', 'physical', 'read_doc'] },
  { id: 'CHECK', txt: 'check', kinds: ['read_doc', 'abstract', 'physical'] },
  { id: 'TAKE',  txt: 'take',  kinds: ['physical', 'route'] },
  { id: 'START', txt: 'start', kinds: ['abstract'] },
  { id: 'KEEP',  txt: 'keep',  kinds: ['read_doc', 'physical'] },
  { id: 'SEE',   txt: 'see',   kinds: ['org', 'venue_in', 'venue_at', 'read_doc'] },
];

const VERBS_PAST = [
  { id: 'HAD',   txt: 'had',   kinds: ['physical', 'read_doc', 'abstract'] },
  { id: 'READ',  txt: 'read',  kinds: ['read_doc'] },
  { id: 'WROTE', txt: 'wrote', kinds: ['write_doc'] },
  { id: 'HEARD', txt: 'heard', kinds: ['spoken'] },
  { id: 'PAID',  txt: 'paid',  kinds: ['person'] },
  { id: 'FOUND', txt: 'found', kinds: ['truth', 'physical', 'read_doc'] },
  { id: 'TOLD',  txt: 'told',  kinds: ['org'] },
  { id: 'MADE',  txt: 'made',  kinds: ['write_doc'] },
  { id: 'LEFT',  txt: 'left',  kinds: ['venue_in', 'venue_at', 'physical'] },
];

const PREPS = [
  { id: 'IN-THE',   txt: 'in the',   kinds: ['venue_in'] },
  { id: 'AT-THE',   txt: 'at the',   kinds: ['venue_at'] },
  { id: 'ON-THE',   txt: 'on the',   kinds: ['route'] },
  { id: 'TO-THE',   txt: 'to the',   kinds: ['venue_in', 'venue_at', 'route'] },
  { id: 'FROM-THE', txt: 'from the', kinds: ['venue_in', 'venue_at', 'route', 'org'] },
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

function isSameOutlineSequence(aOutlines, bOutlines) {
  if (!Array.isArray(aOutlines) || !Array.isArray(bOutlines) || aOutlines.length !== bOutlines.length) return false;
  for (let i = 0; i < aOutlines.length; i++) {
    const a = aOutlines[i], b = bOutlines[i];
    if (a === b) continue;
    const ka = OUTLINES[a]?.equivKey, kb = OUTLINES[b]?.equivKey;
    if (!ka || !kb || ka !== kb) return false;
  }
  return true;
}

function pickDistractors(targetItem, candidateItems, rng) {
  const out = [];
  const seenText = new Set([targetItem.text.toLowerCase()]);
  const pickedItems = [targetItem];
  const shuffled = [...candidateItems];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  for (const c of shuffled) {
    const k = c.text.toLowerCase();
    if (seenText.has(k)) continue;
    if (pickedItems.some(p => isSameOutlineSequence(p.outlines, c.outlines))) continue;
    seenText.add(k);
    pickedItems.push(c);
    out.push(c.text);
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
  const hasOUR = isOutlineUnlocked('OUR', signSet);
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

  // 1) 2-WORD PAIRS (Adj + Noun, Possessive + Noun, Verb + Mass Noun)
  for (const a of adjs) {
    for (const n of nouns) {
      if (!a.tags.includes(n.tag)) continue;
      const outlines = [a.id, n.id];
      const text = capFirst(`${a.txt} ${n.txt}`);
      pushUnique(pairs, { id: `GEN_P_${a.id}_${n.id}`, kind: 'pair', outlines, text });
    }
  }
  if (hasHER) {
    for (const n of nouns.filter(x => nounMatchesKinds(x, ['read_doc', 'physical', 'body', 'abstract', 'person']))) {
      const outlines = ['HER', n.id];
      pushUnique(pairs, { id: `GEN_P_HER_${n.id}`, kind: 'pair', outlines, text: capFirst(`her ${n.txt}`) });
    }
  }
  if (hasOUR) {
    for (const n of nouns.filter(x => nounMatchesKinds(x, ['read_doc', 'route', 'venue_in', 'venue_at', 'abstract', 'person']))) {
      const outlines = ['OUR', n.id];
      pushUnique(pairs, { id: `GEN_P_OUR_${n.id}`, kind: 'pair', outlines, text: capFirst(`our ${n.txt}`) });
    }
  }
  if (hasTHEIR) {
    for (const n of nouns.filter(x => nounMatchesKinds(x, ['read_doc', 'abstract', 'venue_in', 'venue_at']))) {
      const outlines = ['THEIR', n.id];
      pushUnique(pairs, { id: `GEN_P_THEIR_${n.id}`, kind: 'pair', outlines, text: capFirst(`their ${n.txt}`) });
    }
  }
  for (const v of vImp) {
    for (const n of nouns) {
      if (!nounMatchesKinds(n, v.kinds) || !nounMatchesKinds(n, ['mass', 'org'])) continue;
      const outlines = [v.id, n.id];
      pushUnique(pairs, { id: `GEN_P_${v.id}_${n.id}`, kind: 'pair', outlines, text: capFirst(`${v.txt} ${n.txt}`) });
    }
  }

  // 2) 3-WORD STATEMENTS / CLAUSES (Possessive + Adj + Noun, Verb + Possessive/the + Noun, He + VerbPast + Mass Noun, Prep + Adj + Place)
  const possList = [
    ...(hasHER ? [{ id: 'HER', txt: 'her' }] : []),
    ...(hasOUR ? [{ id: 'OUR', txt: 'our' }] : []),
  ];
  for (const pos of possList) {
    for (const a of adjs) {
      for (const n of nouns) {
        if (!a.tags.includes(n.tag)) continue;
        const outlines = [pos.id, a.id, n.id];
        const text = capFirst(`${pos.txt} ${a.txt} ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_${pos.id}_${a.id}_${n.id}`, kind: 'statement', outlines, text });
      }
    }
    for (const v of vImp) {
      for (const n of nouns) {
        if (!nounMatchesKinds(n, v.kinds)) continue;
        const outlines = [v.id, pos.id, n.id];
        const text = capFirst(`${v.txt} ${pos.txt} ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_${v.id}_${pos.id}_${n.id}`, kind: 'statement', outlines, text });
      }
    }
  }
  if (hasH) {
    for (const v of vPast) {
      for (const n of nouns) {
        if (!nounMatchesKinds(n, v.kinds)) continue;
        if (!nounMatchesKinds(n, ['mass'])) continue;
        const outlines = ['H', v.id, n.id];
        const text = capFirst(`he ${v.txt} ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_H_${v.id}_${n.id}`, kind: 'statement', outlines, text });
      }
    }
  }
  if (hasTH) {
    for (const v of vImp) {
      for (const n of nouns) {
        if (!nounMatchesKinds(n, v.kinds)) continue;
        const outlines = [v.id, 'TH', n.id];
        const text = capFirst(`${v.txt} the ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_${v.id}_TH_${n.id}`, kind: 'statement', outlines, text });
      }
    }
  }
  for (const p of preps) {
    for (const a of adjs) {
      for (const n of nouns) {
        if (!nounMatchesKinds(n, p.kinds) || !a.tags.includes(n.tag)) continue;
        const outlines = [p.id, a.id, n.id];
        const text = capFirst(`${p.txt} ${a.txt} ${n.txt}`);
        pushUnique(statements, { id: `GEN_S_${p.id}_${a.id}_${n.id}`, kind: 'statement', outlines, text });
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
          pushUnique(sentences, { id: `GEN_F_H_${v.id}_${a.id}_${n.id}`, kind: 'sentence', fullStop: true, outlines, text });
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
          const adjMatches = adjs.filter(a => a.tags.includes(n.tag) && a.id !== r.id && a.id !== n.id);
          const matchingAdj = adjMatches.length ? adjMatches[Math.floor(rng() * adjMatches.length)] : null;
          const outlines = matchingAdj ? ['TH', r.id, v.id, 'TH', matchingAdj.id, n.id] : ['TH', r.id, v.id, 'TH', n.id];
          const text = matchingAdj
            ? capFirst(`the ${r.txt} ${v.txt} the ${matchingAdj.txt} ${n.txt}.`)
            : capFirst(`the ${r.txt} ${v.txt} the ${n.txt}.`);
          pushUnique(sentences, { id: `GEN_F_${r.id}_${v.id}_${n.id}`, kind: 'sentence', fullStop: true, outlines, text });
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
          const adjMatches = adjs.filter(a => a.tags.includes(n.tag));
          const matchingAdj = adjMatches.length ? adjMatches[Math.floor(rng() * adjMatches.length)] : null;
          const outlines = matchingAdj ? [pro.id, v.id, 'TH', matchingAdj.id, n.id] : [pro.id, v.id, 'TH', n.id];
          const text = matchingAdj
            ? capFirst(`${pro.txt} ${v.txt} the ${matchingAdj.txt} ${n.txt}.`)
            : capFirst(`${pro.txt} ${v.txt} the ${n.txt}.`);
          pushUnique(sentences, { id: `GEN_F_${pro.id}_${v.id}_${n.id}`, kind: 'sentence', fullStop: true, outlines, text });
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
    return copy.slice(0, limit).map(item => ({ ...item, reqs: uniqueReqs(item.outlines) }));
  };

  const sampledPairs = sampleCap(pairs, maxPerKind);
  const sampledStatements = sampleCap(statements, maxPerKind);
  const sampledSentences = sampleCap(sentences, maxPerKind);
  const allSampled = [...sampledPairs, ...sampledStatements, ...sampledSentences];

  const attachDistractors = list => {
    return list.map(item => {
      let distractors = pickDistractors(item, list, rng);
      if (distractors.length < 3 && allSampled.length > list.length) {
        const extra = pickDistractors(item, allSampled, rng);
        const seen = new Set([item.text.toLowerCase(), ...distractors.map(d => d.toLowerCase())]);
        for (const e of extra) {
          if (seen.has(e.toLowerCase())) continue;
          seen.add(e.toLowerCase());
          distractors.push(e);
          if (distractors.length >= 3) break;
        }
      }
      return { ...item, distractors };
    }).filter(item => item.distractors.length >= 1);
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
