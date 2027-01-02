#!/usr/bin/env node
// =============================================================================
// TEELINE PRESS — CURRICULUM AUDIT & CUMULATIVE WORD-TREE GENERATOR (#4)
// Imports ../curriculum.js directly (zero external dependencies).
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CURRICULUM,
  OUTLINES,
  SIGN_ORDER,
  MINIMAL_PAIRS,
  READ_PASSAGES,
  WRITE_PHRASES,
} from '../curriculum.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const outDir = path.join(repoRoot, 'curriculum');

const noWrite = process.argv.includes('--check') || process.argv.includes('--no-write');

// Hydrate extended 9,000-word shard so the audit validates all 12,000+ outlines (#31)
await CURRICULUM.loadExtended();

const errors = [];
const warnings = [];

// 1) Schema & stroke integrity audit
const seenIds = new Set();
for (const entry of CURRICULUM.entries) {
  if (seenIds.has(entry.id)) errors.push(`Duplicate ID: ${entry.id}`);
  seenIds.add(entry.id);

  for (const field of ['id', 'word', 'tokens', 'pos', 'tier', 'frequencyRank', 'familyRoot', 'skeletonHint', 'source']) {
    if (entry[field] === undefined || entry[field] === null || entry[field] === '') {
      errors.push(`Missing field "${field}" on ${entry.id}`);
    }
  }
  if (typeof entry.verified !== 'boolean') errors.push(`Non-boolean "verified" on ${entry.id}`);
  if (!['above', 'on', 'through', 'below'].includes(entry.pos)) errors.push(`Invalid pos "${entry.pos}" on ${entry.id}`);
  if (!Array.isArray(entry.strokes) || entry.strokes.length === 0) {
    errors.push(`No stroke geometry on ${entry.id}`);
  } else {
    if (entry.kind === 'word' && (entry.strokes.length >= 2) !== !!entry.disjoined) {
      errors.push(`Stroke count (${entry.strokes.length}) mismatches disjoined=${entry.disjoined} on ${entry.id}`);
    }
    if (entry.kind === 'word' && entry.tokens.length === 1 && OUTLINES[entry.tokens[0]]?.kind === 'sign' && entry.pos !== OUTLINES[entry.tokens[0]].pos && entry.equivKey === `SIGN:${entry.tokens[0]}`) {
      errors.push(`Below/off-line single-token outline ${entry.id} (${entry.pos}) collides in equivKey with sign ${entry.tokens[0]}`);
    }
    let minY = Infinity, maxY = -Infinity;
    for (const st of entry.strokes) {
      if (!Array.isArray(st) || st.length < 2) errors.push(`Degenerate stroke on ${entry.id}`);
      for (const [x, y] of st) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          errors.push(`Non-finite coordinate on ${entry.id}`);
          break;
        }
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (maxY > 2.05 || minY < -1.45) {
      errors.push(`Vertical bounds out of range on ${entry.id}: minY=${minY.toFixed(2)}, maxY=${maxY.toFixed(2)}`);
    }
  }
  for (const req of entry.reqs) {
    if (!OUTLINES[req]) errors.push(`Unknown required sign "${req}" on ${entry.id}`);
  }
}

// 1b) Floor 1 leak check: no Tier 5 blends/affixes/groupings in Beat 1 unlocked words
const beat1Unlocked = CURRICULUM.getUnlockedWords(SIGN_ORDER.slice(0, 6));
for (const id of beat1Unlocked) {
  const e = OUTLINES[id];
  if (e.tier >= 5 || e.featureTag === 'blend' || e.featureTag === 'affix' || e.featureTag === 'grouping') {
    errors.push(`Floor 5/6 outline leaked into Beat 1: ${id} (tier=${e.tier}, featureTag=${e.featureTag})`);
  }
}

// 2) Verify READ_PASSAGES & MINIMAL_PAIRS references
for (const mp of MINIMAL_PAIRS) {
  for (const s of mp.pair) {
    if (!CURRICULUM.isSign(s)) errors.push(`Minimal pair ${mp.id} references non-sign "${s}"`);
  }
}
for (const p of READ_PASSAGES) {
  for (const oid of p.outlines) {
    if (!OUTLINES[oid]) errors.push(`Passage ${p.id} references unknown outline "${oid}"`);
  }
}
for (const wp of WRITE_PHRASES) {
  for (const oid of wp.outlines) {
    if (oid !== '/' && !OUTLINES[oid]) errors.push(`Write phrase ${wp.id} references unknown outline "${oid}"`);
  }
}

// 3) Homograph (equivKey) family analysis
const familiesByKey = new Map();
for (const w of CURRICULUM.words) {
  const list = familiesByKey.get(w.equivKey) || [];
  list.push(w);
  familiesByKey.set(w.equivKey, list);
}
const homographFamilies = [...familiesByKey.entries()]
  .filter(([, list]) => list.length >= 2)
  .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

// 4) Build cumulative frequency-ordered word-tree step-by-step along SIGN_ORDER
const signIndexMap = Object.fromEntries(SIGN_ORDER.map((s, i) => [s, i]));
const unlockedByStep = SIGN_ORDER.map((sign, idx) => ({
  step: idx + 1,
  sign,
  briefPrompt: CURRICULUM.getBriefPrompt(sign),
  pos: OUTLINES[sign].pos,
  tier: OUTLINES[sign].tier,
  unlockedWords: [],
}));

for (const w of CURRICULUM.words) {
  const maxIdx = Math.max(...w.reqs.map(r => signIndexMap[r] ?? 0));
  const skel = CURRICULUM.getSkeletonBreakdown(w.id);
  unlockedByStep[maxIdx].unlockedWords.push({
    id: w.id,
    word: w.word,
    formula: skel ? skel.formula : w.tokens.join(' + '),
    tier: w.tier,
    tokenCount: w.tokenCount,
    disjoined: w.disjoined,
    frequencyRank: w.frequencyRank,
    familyRoot: w.familyRoot,
    verified: w.verified,
    source: w.source,
  });
}

for (const step of unlockedByStep) {
  step.unlockedWords.sort((a, b) => a.tokenCount - b.tokenCount || a.frequencyRank - b.frequencyRank || a.id.localeCompare(b.id));
}

// 5) Verification coverage statistics
const verifiedSigns = CURRICULUM.signs.filter(s => s.verified).length;
const verifiedWords = CURRICULUM.words.filter(w => w.verified).length;
const unverifiedWords = CURRICULUM.words
  .filter(w => !w.verified)
  .sort((a, b) => a.frequencyRank - b.frequencyRank);

if (unverifiedWords.length > 0) {
  warnings.push(`${unverifiedWords.length}/${CURRICULUM.words.length} composed words are currently marked verified=false (pending manual cross-check against teeline.online / Teeline Gold Word List / LLTT).`);
}

// 6) Write curriculum/word-tree.json & curriculum/word-tree.md
fs.mkdirSync(outDir, { recursive: true });

const jsonOut = {
  generatedAt: new Date().toISOString().slice(0, 10),
  summary: {
    totalEntries: CURRICULUM.entries.length,
    signs: CURRICULUM.signs.length,
    verifiedSigns,
    words: CURRICULUM.words.length,
    verifiedWords,
    unverifiedWords: unverifiedWords.length,
    homographFamilies: homographFamilies.length,
    passages: READ_PASSAGES.length,
  },
  verificationSources: [
    'teeline.online — Interactive stroke-animated UK Teeline dictionary',
    'Let\'s Love Teeline Together (letsloveteelinetogether.com) — NCTJ theory, distinguishing outlines & word groupings',
    'Teeline Gold Word List & Professional Teeline Dictionary — NCTJ 12,000+ outline standard reference',
    'Harry Butler, Teeline (original UK reference)',
  ],
  steps: unlockedByStep,
  homographFamilies: homographFamilies.map(([equivKey, list]) => ({
    equivKey,
    words: list.map(w => w.id),
  })),
};

if (!noWrite) {
  fs.writeFileSync(path.join(outDir, 'word-tree.json'), JSON.stringify(jsonOut, null, 2) + '\n', 'utf8');
}

const md = [];
md.push('# Teeline Press — Cumulative Frequency Word-Tree & Verification Audit');
md.push('');
md.push('> Auto-generated by `scripts/audit-curriculum.mjs` directly from `curriculum.js`.');
md.push('');
md.push('## Summary');
md.push(`- **Total Outlines:** ${CURRICULUM.entries.length} (${CURRICULUM.signs.length} base signs, ${CURRICULUM.words.length} words)`);
md.push(`- **Verified Base Signs:** ${verifiedSigns}/${CURRICULUM.signs.length}`);
md.push(`- **Verified Words:** ${verifiedWords}/${CURRICULUM.words.length} (${unverifiedWords.length} composed words queued for manual NCTJ cross-check)`);
md.push(`- **Homograph Outline Families:** ${homographFamilies.length}`);
md.push(`- **Read-Back Passages:** ${READ_PASSAGES.length}`);
md.push('');
md.push('## Authoritative Verification Sources & Attribution');
md.push('1. **[teeline.online](https://teeline.online)** ([gonzo-engineering/teeline-online](https://github.com/gonzo-engineering/teeline-online), MIT Licence) — Open-source UK Teeline dictionary (`outlines.json`, `special-outlines.json`, `disemvowel.ts`) used for automated cross-checking');
md.push('2. **[Let\'s Love Teeline Together](https://www.letsloveteelinetogether.com)** — NCTJ theory, distinguishing outlines, and official UK word groupings');
md.push('3. ***Teeline Gold Word List* & *Professional Teeline Dictionary*** — 12,000+ NCTJ standard outlines');
md.push('4. **Harry Butler, *Teeline*** — Original foundational rules (including p. 12 disjoined T/D pairs and p. 19 `/` full stop)');
md.push('');
md.push('## Cumulative Learning Word-Tree (Mapped to `SIGN_ORDER`)');
md.push('');

for (const st of unlockedByStep) {
  const briefTxt = st.briefPrompt ? ` · Brief: "${st.briefPrompt}"` : '';
  md.push(`### Step ${st.step}: \`${st.sign}\` (${st.pos}${briefTxt}) — Unlocks ${st.unlockedWords.length} word${st.unlockedWords.length === 1 ? '' : 's'}`);
  if (st.unlockedWords.length === 0) {
    md.push('_Foundational sign — builds toward upcoming joins._');
    md.push('');
    continue;
  }
  md.push('| Word | Teeline Formula | Type | Tier | Verified | Source |');
  md.push('|---|---|---|---|---|---|');
  for (const w of st.unlockedWords) {
    const type = w.disjoined ? 'Disjoined (2-stroke)' : 'Continuous';
    const ver = w.verified ? '✓' : 'Pending';
    md.push(`| **${w.word}** | \`${w.formula}\` | ${type} | ${w.tier} | ${ver} | ${w.source} |`);
  }
  md.push('');
}

md.push('## Homograph Outline Families (Context-Disambiguated)');
md.push('These English words intentionally share one UK Teeline outline because middle vowels are omitted:');
md.push('');
md.push('| Outline Key | Shared Words |');
md.push('|---|---|');
for (const [key, list] of homographFamilies) {
  md.push(`| \`${key}\` | ${list.map(w => w.word).join(', ')} |`);
}
md.push('');

if (!noWrite) {
  fs.writeFileSync(path.join(outDir, 'word-tree.md'), md.join('\n'), 'utf8');
}

// Console report
console.log(`Curriculum Audit Report:`);
console.log(`  Entries: ${CURRICULUM.entries.length} (${CURRICULUM.signs.length} signs, ${CURRICULUM.words.length} words)`);
console.log(`  Verified: ${verifiedSigns}/${CURRICULUM.signs.length} signs, ${verifiedWords}/${CURRICULUM.words.length} words`);
console.log(`  Homograph families: ${homographFamilies.length}`);
console.log(`  Generated: curriculum/word-tree.json & curriculum/word-tree.md`);
for (const w of warnings) console.log(`  WARN: ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`  ERROR: ${e}`);
  process.exit(1);
}
console.log('AUDIT STATUS: PASS (0 errors)');
