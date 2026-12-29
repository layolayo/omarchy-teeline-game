// =============================================================================
// TEELINE PRESS — INK-TRAIL GAME WORLD MAP & SIDE-QUESTS UI (#27)
// Standalone UI module rendering the SVG fountain-pen ink trail, 5 Worlds,
// and 4 branching Side-Quests with full Omarchy live theme reactivity.
// =============================================================================

import { CURRICULUM, SIGN_ORDER, MINIMAL_PAIRS, MASTER_REPS, WORD_READY_REPS } from './curriculum.js';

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
    name: 'The Core Desk',
    shortName: 'Core Desk',
    sub: 'T · D · H · P · R · TH — 1-stroke joins, disjoined pairs & first sentences',
    signs: SIGN_ORDER.slice(0, 6),
    stageIdx: 0, // Cumulative Course (starts with Beat 1)
    x: 84, y: 158,
    isUnlocked: () => true,
    isComplete: (getSkill, progress) =>
      SIGN_ORDER.slice(0, 6).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 5
      || progress.completedStages.includes(1),
  },
  {
    id: 'w2',
    num: 2,
    name: 'Curves & Arches',
    shortName: 'Curves',
    sub: '+ C · S · M · N · W · SH · L — sweeping arches & newsroom statements',
    signs: SIGN_ORDER.slice(6, 13),
    stageIdx: 2,
    x: 222, y: 92,
    isUnlocked: (getSkill, progress) =>
      progress.unlockedCount >= 6
      || SIGN_ORDER.slice(0, 6).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 4
      || progress.completedStages.includes(1),
    isComplete: (getSkill, progress) =>
      SIGN_ORDER.slice(6, 13).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 5
      || progress.completedStages.includes(2),
  },
  {
    id: 'w3',
    num: 3,
    name: 'Loops & Through-Lines',
    shortName: 'Loops',
    sub: '+ B · F · G · J · Q · Z · CH · WH — descenders & H-digraphs',
    signs: SIGN_ORDER.slice(13, 21),
    stageIdx: 3,
    x: 372, y: 162,
    isUnlocked: (getSkill, progress) =>
      progress.unlockedCount >= 13
      || SIGN_ORDER.slice(6, 13).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 4
      || progress.completedStages.includes(2),
    isComplete: (getSkill, progress) =>
      SIGN_ORDER.slice(13, 21).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 5
      || progress.completedStages.includes(3),
  },
  {
    id: 'w4',
    num: 4,
    name: 'Vowels & Rare Signs',
    shortName: 'Vowels',
    sub: '+ A · E · I · O · U · K · V · X · Y — full 30-sign alphabet mastery',
    signs: SIGN_ORDER.slice(21, 30),
    stageIdx: 0,
    x: 516, y: 94,
    isUnlocked: (getSkill, progress) =>
      progress.unlockedCount >= 21
      || SIGN_ORDER.slice(13, 21).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 4
      || progress.completedStages.includes(3),
    isComplete: (getSkill) =>
      SIGN_ORDER.slice(21, 30).filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 6,
  },
  {
    id: 'w5',
    num: 5,
    name: 'Fleet Street Press Room',
    shortName: 'Press Room',
    sub: 'Blends, Suffixes/Prefixes & NCTJ Special Outlines across 4,057 words',
    signs: SIGN_ORDER,
    stageIdx: 0,
    x: 642, y: 156,
    isUnlocked: (getSkill, progress) =>
      progress.unlockedCount >= 26
      || SIGN_ORDER.filter(s => getSkill(s).reps >= WORD_READY_REPS).length >= 20,
    isComplete: (getSkill) =>
      SIGN_ORDER.filter(s => getSkill(s).reps >= MASTER_REPS).length >= 24,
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
    sub: 'Endless timed speed-run across all 30 signs & 12,000+ outlines',
    stageIdx: 5,
    x: 618, y: 46,
    colourVar: '--red',
    isUnlocked: () => true,
  },
];

// Specialist Newsroom Beat Side-Quests branching off World 5 (#33)
export const SPECIALIST_BEATS = [
  { id: 'beat_court',    domain: 'court',    kind: 'beat_court',    badge: 'NEWSROOM BEAT · COURT',    name: 'Court & Law Beat',        shortName: 'Court & Law',    sub: 'Magistrate, defendant, verdict, prosecution, custody & distinguishing pairs', stageIdx: 5 },
  { id: 'beat_council',  domain: 'council',  kind: 'beat_council',  badge: 'NEWSROOM BEAT · COUNCIL',  name: 'Council & Parliament',    shortName: 'Council',        sub: 'Committee, parliament, minister, budget, election & civic reporting',        stageIdx: 5 },
  { id: 'beat_business', domain: 'business', kind: 'beat_business', badge: 'NEWSROOM BEAT · BUSINESS', name: 'Business & Finance',      shortName: 'Business',       sub: 'Account, company, profit, revenue, merger, audit & corporate briefs',        stageIdx: 5 },
  { id: 'beat_science',  domain: 'science',  kind: 'beat_science',  badge: 'NEWSROOM BEAT · SCIENCE',  name: 'Science, Tech & Sport',   shortName: 'Science & Sport',sub: 'Climate, energy, virus, radar, stadium, league & championship vocabulary',   stageIdx: 5 },
];

export function getAllMapNodes() {
  return [...WORLD_NODES, ...SIDE_QUESTS, ...SPECIALIST_BEATS];
}

export function getMapNodeById(id) {
  return getAllMapNodes().find(n => n.id === id) || WORLD_NODES[0];
}

export function getWorldProgress(worldId, getSkill, progress) {
  const idx = WORLD_NODES.findIndex(w => w.id === worldId);
  const w = idx >= 0 ? WORLD_NODES[idx] : WORLD_NODES[0];
  const nextW = idx >= 0 && idx + 1 < WORLD_NODES.length ? WORLD_NODES[idx + 1] : null;
  const reqReps = w.num === 5 ? MASTER_REPS : WORD_READY_REPS;
  const needed = w.num === 1 ? 6 : w.num === 2 ? 6 : w.num === 3 ? 6 : w.num === 4 ? 7 : 24;
  const signStates = w.signs.map(s => ({ id: s, done: getSkill(s).reps >= reqReps, reps: getSkill(s).reps }));
  const doneSigns = signStates.filter(s => s.done).length;

  // Core words belonging to this World's tier (#38)
  const tierWords = CURRICULUM.words.filter(word => word.tier === w.num);
  const coreWordTarget = Math.min(tierWords.length, w.num === 1 ? 12 : w.num === 2 ? 18 : w.num === 3 ? 20 : 24);
  const doneWords = tierWords.filter(word => getSkill(word.id).reps >= 2).length;

  const complete = (doneSigns >= needed && doneWords >= coreWordTarget) || w.isComplete(getSkill, progress);
  const signPct = Math.min(1, doneSigns / Math.max(1, needed));
  const wordPct = Math.min(1, doneWords / Math.max(1, coreWordTarget));
  const pct = complete ? 100 : Math.min(99, Math.round((signPct * 0.5 + wordPct * 0.5) * 100));
  return {
    worldNum: w.num,
    name: w.shortName,
    doneSigns,
    neededSigns: needed,
    totalSigns: w.signs.length,
    doneWords: Math.min(doneWords, coreWordTarget),
    neededWords: coreWordTarget,
    pct,
    signStates,
    nextWorldName: nextW ? `World ${nextW.num}: ${nextW.shortName}` : 'Full Mastery',
    isComplete: complete,
  };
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
    const grooved = w.signs.filter(s => getSkill(s).reps >= WORD_READY_REPS).length;
    const earnedStars = progress.worldMedals?.[w.id] || 0;
    const starText = earnedStars > 0 ? '★'.repeat(earnedStars) : '';
    const badgeText = complete ? '✓' : unlocked ? `${w.num}` : '🔒';
    svgParts.push(`
      <g class="${cls}" data-node="${w.id}" tabindex="${unlocked ? '0' : '-1'}" role="button" aria-label="World ${w.num}: ${w.name}">
        ${selected || isFrontier ? `<circle class="node-pulse" cx="${w.x}" cy="${w.y}" r="26" />` : ''}
        <circle class="node-ring" cx="${w.x}" cy="${w.y}" r="21" />
        <text class="node-num" x="${w.x}" y="${w.y + 5}" text-anchor="middle">${badgeText}</text>
        <text class="node-lbl" x="${w.x}" y="${w.y + 36}" text-anchor="middle">${w.shortName}</text>
        <text class="node-sub" x="${w.x}" y="${w.y + 49}" text-anchor="middle">${grooved}/${w.signs.length} signs</text>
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

  const speedButtons = (!isSideQuest && !selLocked)
    ? `<div class="speed-tier-bar" role="group" aria-label="Speed Tier">
        ${SPEED_TIERS.map(t => {
          const earned = t.stars > 0 && bestStars >= t.stars;
          const active = selectedSpeedTier === t.id;
          return `<button type="button" class="st-pill${active ? ' active' : ''}${earned ? ' earned' : ''}" data-speed="${t.id}" title="${t.timed ? `Timed ${t.speedMult}× wire · Need ${t.minAcc}%+ accuracy` : 'Untimed form practice'}">${t.short}${earned ? ' ✓' : ''}</button>`;
        }).join('')}
      </div>`
    : '';

  const beatsStrip = `
    <div class="beats-strip" role="group" aria-label="Specialist Newsroom Beats">
      <span class="beats-lbl">NEWSROOM BEATS (12K):</span>
      ${SPECIALIST_BEATS.map(b =>
        `<button type="button" class="beat-pill${selectedNodeId === b.id ? ' active' : ''}" data-node="${b.id}">${b.shortName}</button>`
      ).join('')}
    </div>
  `;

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
      if (onSelectSpeedTier) onSelectSpeedTier(Number(btn.getAttribute('data-speed')));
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
