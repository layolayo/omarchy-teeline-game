#!/usr/bin/env node
// =============================================================================
// TEELINE PRESS — FREQUENCY-RANKED UK ENGLISH LEXICON BUILDER (#16)
// Combines Oxford 3000 + hermitdave/FrequencyWords (en_50k.txt), normalises to
// British English, cross-checks against gonzo-engineering/teeline-online (MIT),
// and emits compact curriculum/lexicon.js sorted by real empirical frequency.
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BASE_SIGN_SPECS,
  HAND_WORD_SPECS,
  READ_PASSAGES,
  WRITE_PHRASES,
} from '../curriculum.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const scratchRoot = process.env.TEELINE_CORPORA_DIR
  || '/home/matthew/.gemini/antigravity-cli/brain/487896f6-e1e4-4ef8-8f6b-965bb30228ae/scratch';

const oxfordPath = path.join(scratchRoot, 'corpora/oxford3000.txt');
const freqPath = path.join(scratchRoot, 'corpora/en_50k.txt');
const teelineDir = path.join(scratchRoot, 'teeline-online');

const validSigns = new Set(BASE_SIGN_SPECS.map(s => s.id));
const handIds = new Set(HAND_WORD_SPECS.map(w => w.id));

// Essential Beat 1-4 words & word groupings referenced by READ_PASSAGES / WRITE_PHRASES
const REQUIRED_GROUPINGS = [
  ['WE-WILL', ['W', 'L'], 'on', 'Butler Ch. 6 word group: we + will', 1],
  ['IN-THE', ['N', 'TH'], 'on', 'Butler Ch. 6 word group: in + the', 1],
  ['FROM-THE', ['F', 'TH'], 'on', 'Butler Ch. 6 word group: from + the', 1],
  ['WE-HAVE', ['W', 'V'], 'on', 'Butler Ch. 6 word group: we + have', 1],
  ['I-AM', ['I', 'M'], 'on', 'Butler Ch. 6 word group: I + am', 1],
  ['I-HAVE', ['I', 'V'], 'on', 'Butler Ch. 6 word group: I + have', 1],
  ['I-WILL', ['I', 'L'], 'on', 'Butler Ch. 6 word group: I + will', 1],
  ['HAVE-YOU', ['V', 'U'], 'on', 'Butler Ch. 6 word group: have + you', 1],
  ['DO-YOU', ['D', 'U'], 'on', 'Butler Ch. 6 word group: do + you', 1],
  ['ON-THE', ['O', 'N', 'TH'], 'on', 'Butler Ch. 6 word group: on + the', 1],
  ['OF-THE', ['O', 'TH'], 'above', 'Butler Ch. 6 word group: of (above line) + the', 1],
  ['AT-THE', ['A', 'TH'], 'on', 'Butler Ch. 6 word group: at + the', 1],
  ['IF-YOU', ['F', 'U'], 'on', 'Butler Ch. 6 word group: if + you', 1],
];

// Collect every single-word outline referenced by READ_PASSAGES & WRITE_PHRASES
const passageWords = new Set();
for (const p of [...READ_PASSAGES, ...WRITE_PHRASES]) {
  for (const oid of p.outlines) {
    if (oid !== '/' && !validSigns.has(oid) && !handIds.has(oid) && !oid.includes('-')) {
      passageWords.add(oid);
    }
  }
}

// 1) Load teeline.online reference datasets (MIT Licence)
const outlines = JSON.parse(fs.readFileSync(path.join(teelineDir, 'outlines.json'), 'utf8'));
const specials = JSON.parse(fs.readFileSync(path.join(teelineDir, 'special-outlines.json'), 'utf8'));
const specialMap = new Map();
for (const o of outlines) {
  for (const m of (o.specialOutlineMeanings || [])) {
    specialMap.set(m.toUpperCase(), (o.letterGroupings || []).join('').toUpperCase() || 'custom');
  }
}
for (const sp of specials) {
  for (const m of (sp.meanings || [])) {
    specialMap.set(m.toUpperCase(), sp.letterGrouping.toUpperCase());
  }
}
const curatedGroupings = new Set();
for (const o of outlines) {
  for (const lg of (o.letterGroupings || [])) curatedGroupings.add(lg.toUpperCase());
}

// teeline.online disemvowel.ts exact reference rule
function disemvowelWord(word) {
  if (word.length === 1) return word;
  const firstLetter = word.slice(0, 1);
  const isVowel = l => ['a', 'e', 'i', 'o', 'u'].includes(l.toLowerCase());
  const start = isVowel(firstLetter) ? firstLetter : '';
  const wordNoVowelsOrDoubles = word.toLowerCase()
    .replace('bb', 'b').replace('cc', 'c').replace('dd', 'd').replace('ff', 'f')
    .replace('gg', 'g').replace('ll', 'l').replace('mm', 'm').replace('nn', 'n')
    .replace('pp', 'p').replace('rr', 'r').replace('ss', 's').replace('tt', 't')
    .replace('vv', 'v').replace('zz', 'z')
    .replace('wh', 'w').replace('ck', 'c').replace('ght', 't')
    .replace(/[aeiou]/gi, '');
  const lastLetter = word.slice(-1).toLowerCase();
  const lastTwo = word.slice(-2).toLowerCase();
  let end = ['a', 'i', 'o', 'u'].includes(lastLetter) ? lastLetter : '';
  if (!end) {
    if (lastTwo === 'ue') end = 'u';
    else if (lastTwo === 'ee') end = 'e';
    else if (lastTwo === 'ae' || lastTwo === 'ie') end = 'i';
    else if (lastTwo === 'oe') end = 'o';
  }
  return (start + wordNoVowelsOrDoubles + end).toUpperCase();
}

// Authentic UK Teeline consonant-skeleton converter
function toTeelineTokens(word) {
  let s = word.toUpperCase();
  const tokens = [];
  if (s.startsWith('KN')) s = 'N' + s.slice(2);
  else if (s.startsWith('WR')) s = 'R' + s.slice(2);
  else if (s.startsWith('GN')) s = 'N' + s.slice(2);
  else if (s.startsWith('PS')) s = 'S' + s.slice(2);
  if (s.length > 3 && s.endsWith('E') && !/[AEIOU]E$/.test(s)) s = s.slice(0, -1);

  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    let tok = null, step = 1;
    if (rest.startsWith('TH')) { tok = 'TH'; step = 2; }
    else if (rest.startsWith('SH')) { tok = 'SH'; step = 2; }
    else if (rest.startsWith('CH')) { tok = 'CH'; step = 2; }
    else if (rest.startsWith('WH')) { tok = 'WH'; step = 2; }
    else if (rest.startsWith('CK')) { tok = 'C'; step = 2; }
    else if (rest.startsWith('PH')) { tok = 'F'; step = 2; }
    else if (rest.startsWith('QU')) { tok = 'Q'; step = 2; }
    else if (rest.startsWith('IGH')) { tok = null; step = 3; }
    else if (rest.startsWith('GH')) { tok = (i === 0 ? 'G' : null); step = 2; }
    else if (rest.startsWith('DG')) { tok = 'G'; step = 2; }
    else if (rest.startsWith('MB') && i + 2 === s.length) { tok = 'M'; step = 2; }
    else {
      const ch = s[i];
      if ('AEIOU'.includes(ch)) { if (i === 0) tok = ch; }
      else if (validSigns.has(ch)) tok = ch;
    }
    if (tok) {
      const prev = tokens[tokens.length - 1];
      if (prev !== tok) {
        if (prev === 'R' && (tok === 'T' || tok === 'D')) tokens.push('/');
        tokens.push(tok);
      }
    }
    i += step;
  }
  return tokens;
}

// 2) British English normalisation map (US -> UK)
const US_TO_UK = {
  color: 'colour', colors: 'colours', colored: 'coloured',
  center: 'centre', centers: 'centres',
  flavor: 'flavour', honor: 'honour', labor: 'labour', favor: 'favour',
  neighbor: 'neighbour', humor: 'humour', rumor: 'rumour', behavior: 'behaviour',
  defense: 'defence', offense: 'offence', license: 'licence',
  theater: 'theatre', fiber: 'fibre', meter: 'metre', liter: 'litre',
  catalog: 'catalogue', dialog: 'dialogue', program: 'programme',
  analyze: 'analyse', organize: 'organise', realize: 'realise', recognize: 'recognise',
  memorize: 'memorise', apologize: 'apologise', criticize: 'criticise',
  emphasize: 'emphasise', utilize: 'utilise', minimize: 'minimise',
  traveling: 'travelling', traveled: 'travelled', modeling: 'modelling',
  canceled: 'cancelled', canceling: 'cancelling',
  gray: 'grey', mom: 'mum',
};
const US_BLOCK = /(ize|ized|izes|izing|yze|yzed|yzes|yzing|color|center|flavor|honor|labor|favor|neighbor|defense|offense|theater|fiber|modeling|traveled|traveling|canceled|canceling|gasoline|faucet|diaper|sidewalk|airplane|aluminum|donut|checkbook)$/i;
const PROFANITY_BLOCK = new Set([
  'fuck', 'shit', 'bitch', 'damn', 'crap', 'hell', 'ass', 'bastard', 'slut', 'whore',
  'dick', 'cock', 'piss', 'cunt', 'nigger', 'fag', 'rape', 'porn', 'nazi', 'sexy',
  'penis', 'vagina', 'boobs', 'tits', 'horny', 'orgasm', 'prostitute', 'suck',
]);

// 3) Load Oxford 3000 + FrequencyWords en_50k + cracklib-small validator
const oxfordSet = new Set(
  fs.readFileSync(oxfordPath, 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map(w => w.trim().toLowerCase())
    .filter(w => /^[a-z]{2,12}$/.test(w))
    .map(w => US_TO_UK[w] || w)
);

const dictSet = new Set(
  fs.readFileSync('/usr/share/dict/cracklib-small', 'utf8')
    .split(/\r?\n/)
    .map(w => w.trim().toLowerCase())
    .filter(w => /^[a-z]{2,12}$/.test(w))
);

const freqRankByWord = new Map();
const freqLines = fs.readFileSync(freqPath, 'utf8').split(/\r?\n/);
let r = 0;
for (const line of freqLines) {
  const [raw] = line.split(' ');
  if (!raw || !/^[a-z]{2,12}$/.test(raw)) continue;
  const w = US_TO_UK[raw] || raw;
  r++;
  if (!freqRankByWord.has(w)) freqRankByWord.set(w, r);
}

// 4) Assemble frequency-ranked candidate list:
//    Priority 1: Passage/Phrase required words
//    Priority 2: Oxford 3000 words sorted by empirical en_50k frequency
//    Priority 3: Top empirical en_50k words validated in cracklib-small
const candidateSet = new Set();
const orderedCandidates = [];

const addCandidate = (w, rank) => {
  const lower = w.toLowerCase();
  if (US_BLOCK.test(lower) || PROFANITY_BLOCK.has(lower)) return;
  const upper = lower.toUpperCase();
  if (validSigns.has(upper) || handIds.has(upper) || candidateSet.has(upper)) return;
  candidateSet.add(upper);
  orderedCandidates.push({ word: upper, freqRank: rank });
};

for (const pw of passageWords) {
  addCandidate(pw, freqRankByWord.get(pw.toLowerCase()) ?? 500);
}

const oxfordRanked = [...oxfordSet]
  .map(w => ({ w, rank: freqRankByWord.get(w) ?? 9000 }))
  .sort((a, b) => a.rank - b.rank || a.w.localeCompare(b.w));
for (const { w, rank } of oxfordRanked) addCandidate(w, rank);

for (const [w, rank] of freqRankByWord.entries()) {
  if (rank > 18000) break;
  if (!dictSet.has(w)) continue;
  addCandidate(w, rank);
}

// Sort strictly by empirical frequencyRank
orderedCandidates.sort((a, b) => a.freqRank - b.freqRank || a.word.localeCompare(b.word));

// 5) Convert to Teeline lexicon tuples up to TARGET_WORDS (4,000)
const TARGET_WORDS = 4000;
const lexiconRows = [];
let empiricalRank = 1;

// Include curated word groupings first (compact tuple: [word, tokens, pos, rule, freqRank, verifyCode, specialHint])
for (const [w, toks, pos, rule, vCode] of REQUIRED_GROUPINGS) {
  lexiconRows.push([w, toks, pos, rule, empiricalRank++, vCode, null]);
}

let curatedCount = 0, ruleCount = 0, specialCount = 0, pendingCount = 0;

for (const { word } of orderedCandidates) {
  const isRequired = passageWords.has(word);
  const tokens = toTeelineTokens(word);
  const clean = tokens.filter(t => t !== '/');
  const disjoinCount = tokens.filter(t => t === '/').length;

  if (!isRequired) {
    if (clean.length < 2 || clean.length > 5 || disjoinCount > 1) continue;
    if (clean.length === 2 && ['T', 'D'].includes(clean[0]) && ['T', 'D'].includes(clean[1])) continue;
  }
  if (clean.length < 1 || !clean.every(t => validSigns.has(t))) continue;

  const first = clean[0];
  const pos = ['P', 'G', 'J', 'Q', 'Z'].includes(first) ? 'through' : (first === 'T' ? 'above' : 'on');
  const formula = tokens.reduce((acc, tok) => {
    if (tok === '/') return acc ? `${acc} / ` : '/';
    if (!acc) return tok;
    return acc.endsWith('/ ') ? `${acc}${tok}` : `${acc} + ${tok}`;
  }, '');

  const ourFlat = clean.join('');
  const sp = specialMap.get(word);
  let verifyCode = 0; // 0 = pending, 1 = teeline.online curated, 2 = teeline.online disemvowel rule
  let specialHint = null;

  if (sp) {
    if (sp === ourFlat) { verifyCode = 1; curatedCount++; }
    else { verifyCode = 0; specialHint = sp; specialCount++; }
  } else if (disemvowelWord(word) === ourFlat) {
    if (curatedGroupings.has(ourFlat)) { verifyCode = 1; curatedCount++; }
    else { verifyCode = 2; ruleCount++; }
  } else {
    pendingCount++;
  }

  lexiconRows.push([word, tokens, pos, formula, empiricalRank++, verifyCode, specialHint]);
  if (lexiconRows.length >= TARGET_WORDS) break;
}

// 6) Emit compact curriculum/lexicon.js
const outPath = path.join(repoRoot, 'curriculum/lexicon.js');
const lines = [
  '// =============================================================================',
  '// TEELINE PRESS — FREQUENCY-RANKED UK ENGLISH LEXICON (Auto-generated by #16)',
  '// Sources: Oxford 3000 (BNC/OEC), hermitdave/FrequencyWords (en_50k.txt),',
  '//          cross-checked against gonzo-engineering/teeline-online (MIT Licence)',
  '// Tuple format: [word, tokens, pos, rule, freqRank, verifyCode, specialHint]',
  '//   verifyCode: 1 = teeline.online (curated outline), 2 = teeline.online (disemvowel rule), 0 = Pending',
  '// =============================================================================',
  'export const LEXICON_WORDS = [',
  ...lexiconRows.map(row => `  ${JSON.stringify(row)},`),
  '];',
  '',
];

fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated curriculum/lexicon.js with ${lexiconRows.length} frequency-ranked UK English words!`);
console.log(`  Verified (curated): ${curatedCount} | Verified (disemvowel rule): ${ruleCount} | NCTJ special hints: ${specialCount} | Other pending: ${pendingCount}`);
console.log(`  Spot-check roots present:`, ['CAST', 'CASE', 'CARD', 'CARE', 'CASH', 'CELL', 'CODE', 'COST', 'NIGHT', 'WATER', 'SCHOOL', 'WORLD'].map(w => `${w}:${lexiconRows.some(r => r[0] === w) ? '✓' : '✗'}`).join(' '));
