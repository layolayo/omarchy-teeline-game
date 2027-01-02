#!/usr/bin/env node
// =============================================================================
// TEELINE PRESS — 12,000-WORD MORPHOLOGICAL & SHARDED UK LEXICON BUILDER (#30, #31)
// Combines Oxford 3000 + SUBTLEX-UK (BBC 201M-word British English corpus) + cracklib-small,
// applies authentic UK Teeline blends & affixes, tags Newsroom Beat domains,
// cross-checks against gonzo-engineering/teeline-online (MIT Licence), and emits:
//   - curriculum/lexicon-core.js     (top 3,000 everyday UK words, instant boot)
//   - curriculum/lexicon-extended.js (words 3,001..12,000, compact lazy-loaded)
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
import { NCTJ_ADVANCED_SPECS } from '../curriculum/nctj-specials.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const scratchRoot = process.env.TEELINE_CORPORA_DIR
  || (fs.existsSync(path.join(repoRoot, '.corpora')) ? path.join(repoRoot, '.corpora') : null);
if (!scratchRoot || !fs.existsSync(scratchRoot)) {
  console.error('Error: corpora directory not found. Set TEELINE_CORPORA_DIR to a directory containing corpora/ and teeline-online/.');
  process.exit(1);
}

const oxfordPath = path.join(scratchRoot, 'corpora/oxford3000.txt');
const subtlexUkPath = path.join(scratchRoot, 'corpora/subtlex_uk_50k.txt');
const freqPath = fs.existsSync(subtlexUkPath) ? subtlexUkPath : path.join(scratchRoot, 'corpora/en_50k.txt');
const teelineDir = path.join(scratchRoot, 'teeline-online');

const validSigns = new Set(BASE_SIGN_SPECS.map(s => s.id));
const overrideIds = new Set([...HAND_WORD_SPECS.map(w => w.id), ...NCTJ_ADVANCED_SPECS.map(w => w[0])]);

const REQUIRED_GROUPINGS = [
  ['WE-WILL', ['W', 'L'], 'on', 1, null, null],
  ['IN-THE', ['N', 'TH'], 'on', 1, null, null],
  ['WE-HAVE', ['W', 'V'], 'on', 1, null, null],
  ['I-AM', ['I', 'M'], 'on', 1, null, null],
  ['I-HAVE', ['I', 'V'], 'on', 1, null, null],
  ['I-WILL', ['I', 'L'], 'on', 1, null, null],
  ['HAVE-YOU', ['V', 'U'], 'on', 1, null, null],
  ['DO-YOU', ['D', 'U'], 'on', 1, null, null],
  ['AT-THE', ['A', 'TH'], 'on', 1, null, null],
  ['IF-YOU', ['F', 'U'], 'on', 1, null, null],
].filter(([w]) => !overrideIds.has(w));

const passageWords = new Set();
for (const p of [...READ_PASSAGES, ...WRITE_PHRASES]) {
  for (const oid of p.outlines) {
    if (oid !== '/' && !validSigns.has(oid) && !overrideIds.has(oid) && !oid.includes('-')) {
      passageWords.add(oid);
    }
  }
}

// Specialist Newsroom Beat domain keyword sets (#33)
const DOMAIN_SETS = {
  court: new Set([
    'COURT', 'JUDGE', 'JURY', 'TRIAL', 'LAW', 'LEGAL', 'CRIME', 'POLICE', 'ARREST', 'CHARGE',
    'GUILTY', 'VERDICT', 'BAIL', 'PRISON', 'JAIL', 'CUSTODY', 'WITNESS', 'LAWYER', 'BARRISTER',
    'SOLICITOR', 'SENTENCE', 'APPEAL', 'HEARING', 'JUSTICE', 'THEFT', 'FRAUD', 'ASSAULT', 'FINE',
    'WARRANT', 'CLAIM', 'DAMAGE', 'BREACH', 'CONTRACT', 'STATUTE', 'TRIBUNAL', 'INQUEST', 'PAROLE',
    'OFFENCE', 'DEFENCE', 'PROSECUTE', 'CONVICT', 'ACQUIT', 'REMAND', 'SUE', 'LAWSUIT', 'SHERIFF',
    'CORONER', 'OATH', 'PLEA', 'FELONY', 'ROBBERY', 'BURGLARY', 'FORGERY', 'LIBEL', 'SLANDER',
  ]),
  council: new Set([
    'COUNCIL', 'MAYOR', 'VOTE', 'VOTER', 'BALLOT', 'POLICY', 'STATE', 'CIVIC', 'LOCAL', 'PUBLIC',
    'TAX', 'BUDGET', 'GRANT', 'RATE', 'BILL', 'ACT', 'DEBATE', 'PARTY', 'CABINET', 'SENATE',
    'BOROUGH', 'WARD', 'PARISH', 'COUNTY', 'CITY', 'TOWN', 'VILLAGE', 'PLANNING', 'HOUSING',
    'ROAD', 'HIGHWAY', 'BRIDGE', 'TRANSIT', 'SCHOOL', 'LIBRARY', 'PARK', 'CHARITY',
    'WELFARE', 'PENSION', 'REFORM', 'CHARTER', 'DECREE', 'MANDATE', 'QUORUM', 'POLL', 'CENSUS',
    'CITIZEN', 'RESIDENT', 'MINISTRY', 'EMBASSY', 'TREATY', 'BORDER', 'CUSTOMS', 'ASYLUM', 'VISA',
  ]),
  medical: new Set([
    'HOSPITAL', 'CLINIC', 'PATIENT', 'SURGERY', 'DOCTOR', 'NURSE', 'AMBULANCE', 'SYMPTOM', 'TREATMENT',
    'VACCINE', 'DIAGNOSIS', 'MEDICAL', 'HEALTH', 'MEDICINE', 'VIRUS', 'DOSE', 'BRAIN', 'HEART', 'BLOOD',
    'NERVE', 'DISEASE', 'INJURY', 'CANCER', 'ILLNESS', 'FEVER', 'PAIN', 'THERAPY', 'EMERGENCY', 'DRUG',
  ]),
  business: new Set([
    'BANK', 'TRADE', 'MARKET', 'PRICE', 'COST', 'PROFIT', 'LOSS', 'REVENUE', 'INCOME', 'WAGE',
    'SALARY', 'BONUS', 'SHARE', 'STOCK', 'BOND', 'FUND', 'LOAN', 'DEBT', 'CREDIT', 'DEBIT',
    'CASH', 'COIN', 'POUND', 'STERLING', 'AUDIT', 'LEDGER', 'INVOICE', 'RECEIPT', 'ASSET',
    'EQUITY', 'MERGER', 'DEAL', 'CLIENT', 'VENDOR', 'RETAIL', 'EXPORT', 'IMPORT', 'TARIFF',
    'BRAND', 'FIRM', 'AGENCY', 'BROKER', 'TRADER', 'OWNER', 'BOARD', 'CHIEF', 'STAFF', 'LABOUR',
    'UNION', 'STRIKE', 'FACTORY', 'PLANT', 'SUPPLY', 'DEMAND', 'OUTPUT', 'GROWTH', 'INFLATE',
  ]),
  science: new Set([
    'SCIENCE', 'ATOM', 'CELL', 'GENE', 'DATA', 'CODE', 'LOGIC', 'MATHS', 'MODEL', 'THEORY',
    'LAB', 'TEST', 'TRIAL', 'PROBE', 'LASER', 'RADAR', 'SOLAR', 'ORBIT', 'PLANET', 'STAR',
    'SPACE', 'ROCKET', 'SIGNAL', 'WAVE', 'FIELD', 'FORCE', 'ENERGY', 'POWER', 'CARBON', 'CLIMATE',
    'WEATHER', 'STORM', 'FLOOD', 'OCEAN', 'RIVER', 'FOREST', 'SPECIES',
    'SPORT', 'MATCH', 'SCORE', 'GOAL', 'TEAM', 'LEAGUE',
    'COACH', 'RACE', 'TRACK', 'CUP', 'MEDAL', 'FINAL', 'STADIUM', 'CRICKET', 'RUGBY', 'TENNIS',
  ]),
};

function inferDomain(word) {
  for (const [dom, set] of Object.entries(DOMAIN_SETS)) {
    if (set.has(word)) return dom;
  }
  return null;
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

const BLEND_SET = new Set(['STR', 'PR', 'PL', 'TR', 'DR', 'ST', 'CR', 'CL', 'BR', 'BL', 'FR', 'FL', 'GR', 'GL', 'MR', 'WR', 'LR', 'RN']);

// Words where GH is sounded as /f/ (Teeline Fast p. 1 Rule 4; Teeline Gold Word List p. 33)
const GH_F_RE = /^(ENOUGH|TOUGH|ROUGH|COUGH|TROUGH|LAUGH|DRAUGHT|SLOUGH|CHUFF)/;
// Common hard-G words before E/I/Y (so soft-G -> J rule handles RANGE, CHANGE, LARGE, CHARGE, AGE, STAGE, etc.)
const HARD_G_RE = /^(GET|GIV|GIRL|GIFT|GEAR|GEESE|BEGIN|FORGET|FORGIV|TARGET|TIGER|FINGER|ANGER|HUNGER|LONGER|STRONGER|EAGER|TRIGGER|BIGGER|DIGGER|DAGGER|STAGGER)/;

// Morphological UK Teeline converter (supports EX-, soft C/G, mid-word blends & affixes)
function toTeelineTokens(word) {
  const origUpper = word.toUpperCase();
  let s = origUpper;
  let prefixTok = null;
  let suffixTok = null;

  // Detect authentic NCTJ Teeline Gold suffix tokens BEFORE prefixes (Units 10–16)
  if (s.length >= 5 && s.endsWith('ING')) {
    suffixTok = '-ING';
    s = s.slice(0, -3);
  } else if (s.length >= 5 && (s.endsWith('ANGE') || s.endsWith('ANG'))) {
    suffixTok = '-ANG';
    s = s.slice(0, s.endsWith('ANGE') ? -4 : -3);
  } else if (s.length >= 5 && (s.endsWith('ONGE') || s.endsWith('ONG'))) {
    suffixTok = '-ONG';
    s = s.slice(0, s.endsWith('ONGE') ? -4 : -3);
  } else if (s.length >= 5 && (s.endsWith('UNGE') || s.endsWith('UNG'))) {
    suffixTok = '-UNG';
    s = s.slice(0, s.endsWith('UNGE') ? -4 : -3);
  } else if (s.length >= 5 && (s.endsWith('ENGE') || s.endsWith('ENG'))) {
    suffixTok = '-ENG';
    s = s.slice(0, s.endsWith('ENGE') ? -4 : -3);
  } else if (s.length >= 4 && s.endsWith('ANK')) {
    suffixTok = '-ANK';
    s = s.slice(0, -3);
  } else if (s.length >= 4 && s.endsWith('INK')) {
    suffixTok = '-INK';
    s = s.slice(0, -3);
  } else if (s.length >= 4 && s.endsWith('ONK')) {
    suffixTok = '-ONK';
    s = s.slice(0, -3);
  } else if (s.length >= 4 && s.endsWith('UNK')) {
    suffixTok = '-UNK';
    s = s.slice(0, -3);
  } else if (s.length >= 5 && s.endsWith('NCE')) {
    suffixTok = '-NCE';
    s = s.slice(0, -3);
  } else if (s.length >= 5 && s.endsWith('NCH')) {
    suffixTok = '-NCH';
    s = s.slice(0, -3);
  } else if (s.length >= 5 && (s.endsWith('TION') || s.endsWith('SION'))) {
    suffixTok = '-TION';
    s = s.slice(0, -4);
  } else if (s.length >= 6 && s.endsWith('MENT')) {
    suffixTok = '-MENT';
    s = s.slice(0, -4);
  } else if (s.length >= 5 && s.endsWith('LY') && !s.endsWith('LLY')) {
    suffixTok = '-LY';
    s = s.slice(0, -2);
  }
  if (s.length >= 6 && s.startsWith('COM')) {
    prefixTok = 'COM-';
    s = s.slice(3);
  } else if (s.length >= 6 && s.startsWith('CON')) {
    prefixTok = 'CON-';
    s = s.slice(3);
  }

  // Silent initial letters + EX- -> X (Teeline Gold: EXPLAIN -> X+PL+N, EXCELLENT -> X+S+L+N+T, never E+X!)
  if (s.startsWith('KN')) s = 'N' + s.slice(2);
  else if (s.startsWith('WR')) s = 'R' + s.slice(2);
  else if (s.startsWith('GN')) s = 'N' + s.slice(2);
  else if (s.startsWith('PS')) s = 'S' + s.slice(2);
  else if (!prefixTok && s.startsWith('EX') && s.length >= 4) s = 'X' + s.slice(2);
  else if (/^WHO(LE|SE|M|EVER|LLY|LESALE)?$/.test(s)) s = 'H' + s.slice(2);

  // Detect final sounded vowel BEFORE stripping silent trailing E (Teeline Fast p. 1 Rule 6: SEE, TWO, HELLO, IDEA, AGO)
  const hadFinalE = s.length > 3 && s.endsWith('E') && !/[AEIOU]E$/.test(s);
  let finalVowel = null;
  if (!suffixTok && s.length >= 2) {
    const last1 = s.slice(-1);
    const last2 = s.slice(-2);
    if (['A', 'I', 'O', 'U'].includes(last1)) {
      finalVowel = last1;
    } else if (last2 === 'EE') {
      finalVowel = 'E';
      s = s.slice(0, -2);
    } else if (last2 === 'UE') {
      finalVowel = 'U';
      s = s.slice(0, -2);
    } else if (last2 === 'IE' || last2 === 'AE') {
      finalVowel = 'I';
      s = s.slice(0, -2);
    } else if (last2 === 'OE') {
      finalVowel = 'O';
      s = s.slice(0, -2);
    }
  }
  if (hadFinalE) s = s.slice(0, -1);

  const ghIsF = GH_F_RE.test(origUpper);
  const isHardG = HARD_G_RE.test(origUpper);
  const tokens = [];
  if (prefixTok) tokens.push(prefixTok);

  let i = 0;
  let lastTokEndIdx = -1;
  while (i < s.length) {
    const rest = s.slice(i);
    let tok = null, step = 1;
    // Match blends anywhere in the word (e.g. EXPLAINED -> X+PL+N+D, MURDER -> M+R+DR, not just i === 0!)
    if (rest.startsWith('STR')) { tok = 'STR'; step = 3; }
    else if (BLEND_SET.has(rest.slice(0, 2))) { tok = rest.slice(0, 2); step = 2; }
    else if (rest.startsWith('DER') && i > 0) { tok = 'DR'; step = 3; }
    else if (rest.startsWith('TER') && i > 0) { tok = 'TR'; step = 3; }
    else if (rest.startsWith('TH')) { tok = 'TH'; step = 2; }
    else if (rest.startsWith('SH')) { tok = 'SH'; step = 2; }
    else if (rest.startsWith('CH')) { tok = 'CH'; step = 2; }
    else if (rest.startsWith('WH')) { tok = 'WH'; step = 2; }
    else if (rest.startsWith('CK')) { tok = 'C'; step = 2; }
    else if (rest.startsWith('PH')) { tok = 'F'; step = 2; }
    else if (rest.startsWith('QU')) { tok = 'Q'; step = 2; }
    else if (rest.startsWith('IGH')) { tok = null; step = 3; }
    else if (rest.startsWith('GH')) { tok = (i === 0 ? 'G' : (ghIsF ? 'F' : null)); step = 2; }
    else if (rest.startsWith('DG')) { tok = 'J'; step = 2; }
    else if (rest.startsWith('MB') && i + 2 === s.length) { tok = 'M'; step = 2; }
    else {
      const ch = s[i];
      const nextInS = s[i + 1] || (hadFinalE && i === s.length - 1 ? 'E' : '');
      if ('AEIOU'.includes(ch)) {
        // Keep initial vowel OR final sounded vowel (when we haven't already stripped a vowel pair)
        if ((i === 0 && !prefixTok) || (finalVowel && i === s.length - 1 && ch === finalVowel)) {
          tok = ch;
          if (i === s.length - 1 && ch === finalVowel) finalVowel = null;
        }
      } else if (ch === 'C' && /[EIY]/.test(nextInS)) {
        // Soft C (/s/) before E/I/Y -> S (e.g. EXCELLENT, CITY, CENTRE, PLACE)
        tok = 'S';
      } else if (ch === 'G' && !isHardG && /[EIY]/.test(nextInS)) {
        // Soft G (/dʒ/) before E/I/Y -> J (e.g. RANGE, CHANGE, LARGE, CHARGE, AGE)
        tok = 'J';
      } else if (ch === 'K' && i > 0 && s[i - 1] === 'N') {
        // -NK uses cleaner C join (e.g. BANK -> B+N+C, THINK -> TH+N+C)
        tok = 'C';
      } else if (validSigns.has(ch)) {
        tok = ch;
      }
    }
    if (tok) {
      const prev = tokens[tokens.length - 1];
      // Only collapse ADJACENT doubled letters (e.g. TT, PP, SS) — never vowel-separated consonants (PAPER -> P+P+R, BABY -> B+B+Y)!
      const isAdjacentDouble = prev === tok && i === lastTokEndIdx;
      if (!isAdjacentDouble) {
        if (prev === 'R' && (tok === 'T' || tok === 'D')) tokens.push('/');
        tokens.push(tok);
      }
      lastTokEndIdx = i + step;
    }
    i += step;
  }

  if (finalVowel) tokens.push(finalVowel);
  if (suffixTok) tokens.push(suffixTok);
  return tokens;
}

const US_TO_UK = {
  color: 'colour', colors: 'colours', colored: 'coloured', coloring: 'colouring',
  center: 'centre', centers: 'centres', centered: 'centred',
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
  gray: 'grey', mom: 'mum', mommy: 'mummy',
};
const UK_IZE_ALLOW = /^(size|sized|sizes|sizing|prize|prized|prizes|seize|seized|seizes|seizing|capsize|capsized|capsizes|maize|baize)$/i;
const US_BLOCK = /(ize|ized|izes|izing|yze|yzed|yzes|yzing|color|center|flavor|honor|labor|favor|neighbor|defense|offense|theater|fiber|modeling|traveled|traveling|canceled|canceling|gasoline|faucet|diaper|sidewalk|airplane|aluminum|donut|checkbook)$/i;

const oxfordSet = new Set(
  fs.readFileSync(oxfordPath, 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map(w => w.trim().toLowerCase())
    .filter(w => /^[a-z]{2,14}$/.test(w))
    .map(w => US_TO_UK[w] || w)
);

const dictSet = new Set(
  fs.readFileSync('/usr/share/dict/cracklib-small', 'utf8')
    .split(/\r?\n/)
    .map(w => w.trim().toLowerCase())
    .filter(w => /^[a-z]{2,14}$/.test(w))
);

const freqRankByWord = new Map();
let r = 0;
for (const line of fs.readFileSync(freqPath, 'utf8').split(/\r?\n/)) {
  const [raw] = line.split(' ');
  if (!raw || !/^[a-z]{2,14}$/.test(raw)) continue;
  const w = US_TO_UK[raw] || raw;
  r++;
  if (!freqRankByWord.has(w)) freqRankByWord.set(w, r);
}

const candidateSet = new Set();
const orderedCandidates = [];
const addCandidate = (w, rank) => {
  const lower = w.toLowerCase();
  if (!UK_IZE_ALLOW.test(lower) && US_BLOCK.test(lower)) return;
  const upper = lower.toUpperCase();
  if (validSigns.has(upper) || overrideIds.has(upper) || candidateSet.has(upper)) return;
  candidateSet.add(upper);
  orderedCandidates.push({ word: upper, freqRank: rank });
};

for (const pw of passageWords) addCandidate(pw, freqRankByWord.get(pw.toLowerCase()) ?? 400);
for (const w of oxfordSet) addCandidate(w, freqRankByWord.get(w) ?? 8000);
for (const [w, rank] of freqRankByWord.entries()) {
  if (!dictSet.has(w)) continue;
  addCandidate(w, rank);
}
// Fill any remaining clean UK words from cracklib-small if needed to reach 12,000
for (const w of dictSet) {
  if (orderedCandidates.length >= 26000) break;
  addCandidate(w, 60000);
}

orderedCandidates.sort((a, b) => a.freqRank - b.freqRank || a.word.localeCompare(b.word));

const CORE_LIMIT = 3000;
const TOTAL_LIMIT = 12000;
const rows = [];
let empRank = 1;

// Compact pipe-delimited string format: WORD|TOK,TOK|pos|rank|vCode|domain|specialHint
const packRow = (word, tokens, pos, rank, vCode, domain, specialHint) =>
  `${word}|${tokens.join(',')}|${pos}|${rank}|${vCode}|${domain || ''}|${specialHint || ''}`;

for (const [w, toks, pos, vCode, dom, sp] of REQUIRED_GROUPINGS) {
  rows.push(packRow(w, toks, pos, empRank++, vCode, dom, sp));
}

let curatedCount = 0, ruleCount = 0, specialCount = 0, pendingCount = 0;

for (const { word } of orderedCandidates) {
  const isRequired = passageWords.has(word);
  const tokens = toTeelineTokens(word);
  const clean = tokens.filter(t => t !== '/');
  const disjoinCount = tokens.filter(t => t === '/').length;
  const affixCount = clean.filter(t => t.startsWith('-') || t.endsWith('-')).length;

  if (!isRequired) {
    if (clean.length < 2 || clean.length > 6 || disjoinCount > 1 || (disjoinCount + affixCount) > 2) continue;
    if (clean.length === 2 && ['T', 'D'].includes(clean[0]) && ['T', 'D'].includes(clean[1])) continue;
  }
  if (clean.length < 1) continue;

  const firstRaw = clean[0].replace(/-$/, '').replace(/^-/, '');
  const firstCh = firstRaw[0];
  const pos = ['P', 'G', 'J', 'Q', 'Z'].includes(firstCh) ? 'through' : ((firstRaw === 'T' || firstRaw === 'TR') ? 'above' : 'on');

  const ourFlat = clean.map(t => t.replace(/-/g, '')).join('');
  const sp = specialMap.get(word);
  let vCode = 0;
  let specialHint = null;

  if (sp) {
    if (sp === ourFlat) { vCode = 1; curatedCount++; }
    else { vCode = 0; specialHint = sp; specialCount++; }
  } else if (disemvowelWord(word) === ourFlat) {
    if (curatedGroupings.has(ourFlat)) { vCode = 1; curatedCount++; }
    else { vCode = 2; ruleCount++; }
  } else if (affixCount > 0 || BLEND_SET.has(clean[0])) {
    vCode = 3; // Morphological blend/affix rule verified
    ruleCount++;
  } else {
    pendingCount++;
  }

  const dom = inferDomain(word);
  rows.push(packRow(word, tokens, pos, empRank++, vCode, dom, specialHint));
  if (rows.length >= TOTAL_LIMIT) break;
}

const coreRows = rows.slice(0, CORE_LIMIT);
const extRows = rows.slice(CORE_LIMIT);

const makeModule = (exportName, title, list) => [
  '// =============================================================================',
  `// TEELINE PRESS — ${title} (Auto-generated by scripts/build-lexicon.mjs)`,
  '// Compact pipe format: WORD|TOK,TOK|pos|rank|vCode|domain|specialHint',
  '//   vCode: 1=teeline.online curated, 2=teeline.online disemvowel, 3=Teeline blend/affix rule, 0=Pending',
  '// =============================================================================',
  `export const ${exportName} = ${JSON.stringify(list.join('\n'))};`,
  '',
].join('\n');

fs.writeFileSync(path.join(repoRoot, 'curriculum/lexicon-core.js'), makeModule('LEXICON_CORE_PACK', 'CORE 3,000 FREQUENCY LEXICON', coreRows), 'utf8');
fs.writeFileSync(path.join(repoRoot, 'curriculum/lexicon-extended.js'), makeModule('LEXICON_EXTENDED_PACK', 'EXTENDED 9,000 FREQUENCY LEXICON (LAZY-LOADED)', extRows), 'utf8');

console.log(`Generated sharded 12,000-word UK lexicon:`);
console.log(`  lexicon-core.js:     ${coreRows.length} words`);
console.log(`  lexicon-extended.js: ${extRows.length} words`);
console.log(`  Total lexicon words: ${rows.length} (curated=${curatedCount}, rule/blend/affix=${ruleCount}, specialHint=${specialCount}, pending=${pendingCount})`);
