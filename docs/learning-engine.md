# Teeline Press — Learning Engine Research & Architecture (#41)

## 1. Why Shorthand Needs a Dedicated Learning Engine

Traditional Teeline shorthand textbooks (Harry Butler's *Teeline*, *Teeline Gold*) present rules chapter-by-chapter in reference order rather than acquisition order. A learner is shown 6–10 new outlines, given a dense paragraph of 40 words, and expected to retain both motor strokes and cold-reading fluency simultaneously.

Teeline shorthand is not simple flashcard memorisation; it is a **coupled motor-cognitive skill** with four simultaneous constraints:

1. **Hierarchical Prerequisite Graph (DAG)**: Every multi-letter word (`PART`, `REPORT`, `WORKING`) depends on component base signs (`P`, `R`, `T`), stroke-direction invariants (upward `R`, downward `L`), positional contrasts (`T` above line vs `D` on line; `H` on line vs `P` through line), and joining mechanics (continuous joins → `R/T` disjoins → blends → affixes).
2. **Asymmetric Dual Channels (Write vs Read-Back)**: Being able to *trace* `HAT` does not mean you can *cold-read* the same `H + T` outline as `HAD`, `HIT`, or `HOT` in context. Writing (motor production) and Read-Back (visual decoding) decay at different rates and must be tracked separately.
3. **Homograph Collision Families**: Because Teeline drops medial vowels, one outline maps to a sibling family (`H + T` → `HAT`, `HAD`, `HIT`, `HOT`, `HEAT`). Introducing siblings too early causes interference; introducing them *after* the anchor word is grooved turns one motor pattern into 4–5 words for near-zero extra effort.
4. **Form Before Speed (Motor Automaticity)**: Timing a learner before stroke geometry is grooved creates panic habits (wrong heights, reversed `R`, sloppy loops). Speed pressure (60 → 80 → 100 WPM) must only ramp once form stability is high.

---

## 2. Prior Art & Research Foundations

Our architecture synthesises proven ideas from four domains:

- **FSRS (Free Spaced Repetition Scheduler, Jarrett Ye)**: Models every memory trace using **Stability (`S`)**, **Difficulty (`D`)**, and **Retrievability (`R`)** with a power-law forgetting curve:
  `R(t, S) = (1 + t / (9 · S))⁻¹`
  where `t` is elapsed turns since last review and `S` is the interval (in turns) at which retrievability drops to 90%. Unlike flat rep counters, FSRS naturally schedules shaky items sooner, spaces grooved items further apart, and handles lapses cleanly without wiping all progress.
- **Knowledge Tracing & Skill-Graph Attribution (BKT / Deep Knowledge Tracing)**: When a learner misses a compound outline like `PART` (`P + R / T`), the error is rarely random — it usually traces to a specific weak prerequisite (`R` upward direction, `P` through-line depth, or the disjoined `T` lift). Traversing the prerequisite DAG identifies the weakest sub-skill for targeted reiteration.
- **Typing & Stenography Engines (Keybr, Typey Typey / Plover)**: Introduce one new character/chord at a time inside a bounded active working set, enforce confidence thresholds per key before unlocking the next, and separate accuracy-building from WPM bursts.
- **Sliding Mastery Windows**: As learners solidify a band (1-word → 2-word → 3-word → 4+ word), the next band creeps in smoothly and lower bands retire automatically once the higher band is established — while any lapse pulls the specific failed item back into the reiteration queue until nailed consecutively.

---

## 3. Architecture of `learning-engine.js`

The Learning Engine lives in [learning-engine.js](file:///home/matthew/Games/vibes/teeline/learning-engine.js) as a pure, zero-DOM, zero-Three.js ES module so it can be unit-tested and stress-tested via headless Monte Carlo learner simulations in Node.js.

### 3.1 Dual-Channel FSRS Memory State
Each outline (`T`, `HAT`, `R2_RED_HAT`, `W2_RED_HAT`, etc.) stores two independent FSRS channels:

- `write`: `{ stability, difficulty, reps, lapses, lastTurn, dueTurn, seenGuided }`
- `read`: `{ stability, difficulty, reps, lapses, lastTurn, dueTurn }`

Ratings map directly from gameplay outcomes:
- `1` (**Again / Lapse**): accuracy < 65% or wrong Read-Back choice → difficulty increases, stability resets to a short re-grooving window, `lapses++`, item enters persistent `reiterate` queue.
- `2` (**Hard**): passed with accuracy 65–74% or after a hint peek → modest stability growth.
- `3` (**Good**): clean pass 75–84% → standard FSRS stability multiplier.
- `4` (**Easy / Gold**): clean pass ≥ 85% without hint → accelerated stability growth.

### 3.2 Skill-Graph Prerequisite DAG & Root-Cause Diagnosis
`buildSkillGraph()` constructs a directed acyclic graph from `CURRICULUM`:
- `prerequisites`: component base signs (`CURRICULUM.getReqs(id)`)
- `siblings`: homograph family members sharing `equivKey`
- `mechanics`: `disjoined`, `blend`, `affix`, `special`
- `tier`: World 1–5 curriculum tier

When a learner fails `id`, `diagnoseFailure(id, getMemory, getSkill)` inspects all prerequisites and returns:
- `failedId`: the item itself
- `weakestPrereq`: the prerequisite sign with the lowest `write` stability (if below threshold)
- `reason`: human-readable coaching explanation (e.g. `Reinforce upward R before retrying PART`)

### 3.3 Dual-Channel Blind-Card Gating
`canServeBlind(id, mem, reps)` enforces a hard invariant:
1. Must have been seen at least once with a guided intro (`seenGuided >= 1`).
2. Must have solid motor stability (`write.reps >= 14` or `write.stability >= 10`).
3. Must have zero active reiteration lock (`!reiterateIds.has(id)`).

Result: **Zero blind-card ambushes** across any session or career length.

### 3.4 Sliding Mastery Windows & World Gates
- **Word Priority**: Lower-tier unfinished words always sort ahead of higher-tier words.
- **World Gates**: World `N + 1` unlocks only when World `N` has passed **both** its base signs and its core tier words (visualised by the 4-step World Sub-Map).
- **Multi-Word Window**:
  - Read-Back: Singles (`5+`) → 2-Word Pairs (`8+`) → 3-Word Statements (`8+`) → 4+ Word Sentences (2-Word drops away).
  - Multi-Word Writing: Proven Words (`4+`) → 2-Word Pairs (`6+`) → 3-Word Clauses (`6+`) → 4+ Word Sentences (2-Word drops away).

### 3.5 Adaptive WPM Envelope
`computeAdaptiveWpm({ rollingAccuracy, avgStrokeMs, baseWpm })` computes a smooth target WPM (`40–110 WPM`) from the player's last 10 attempts:
- Accuracy ≥ 90% and fast stroke latency → ramps up smoothly towards 60 / 80 / 100 WPM.
- Accuracy < 78% → backs off immediately so form recovers before speed resumes.

---

## 4. Verification via Headless Learner Simulator

[scripts/simulate-learner.mjs](file:///home/matthew/Games/vibes/teeline/scripts/simulate-learner.mjs) runs three synthetic learner personas across 400+ simulated turns each:

1. **Complete Beginner** (starts at 72% accuracy, improves gradually as stability grows)
2. **Forgetful / High-Lapse Learner** (frequent lapses on `R` and `P` to stress-test root-cause diagnosis & reiteration recovery)
3. **Fast Improver** (high accuracy, tests smooth progression through 2-word → 3-word → 4+ word windows and World 1 → 2 unlocking)

Every simulation asserts five hard pedagogical invariants:
- `0` blind-card ambushes
- `0` premature 3-word or 4-word introductions
- `100%` 2-word retirement once 4+ word sentences unlock
- `100%` lapse recovery through reiteration
- Monotonic World & WPM progression without deadlocks
