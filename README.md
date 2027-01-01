# Teeline Press (`omarchy-teeline-game`)

An interactive 3D UK Teeline shorthand learning game built for **Omarchy Game Vibes** (and playable directly in the browser).

## Play Live in Browser

- **3D Game (Fleet Street Desk)**: [layolayo.github.io/omarchy-teeline-game](https://layolayo.github.io/omarchy-teeline-game/) *(works with mouse, trackpad, touch, stylus, or keyboard; requires WebGL)*
- **2D Shorthand Dictionary (12,000+ outlines, no WebGL required)**: [layolayo.github.io/omarchy-teeline-game/dictionary.html](https://layolayo.github.io/omarchy-teeline-game/dictionary.html)

Learn genuine UK Teeline shorthand through a structured, form-before-speed curriculum—combining stroke-direction feedback, minimal-pair contrast drills, fading word-skeleton previews, 20-rep guide fading, known-only Read-Back waves, and progressive multi-word writing up to full sentences ending with Butler's `/` full stop.

## Install in Omarchy Game Vibes

```bash
omarchy games vibes install https://github.com/layolayo/omarchy-teeline-game
```

## Features & Files
- **`index.html`** — 3D Fleet Street desk, conveyor, audio, untimed **Studio** vs timed **Press Wire** modes, and Lesson Director.
- **`map-ui.js`** — Interactive **Ink-Trail Game World Map** with 5 connected progression Worlds, 3-star NCTJ speed-tier replays (60 / 80 / 100 WPM), 4 branching Side-Quests, and 4 **Specialist Newsroom Beats** (*Court & Law*, *Council*, *Business*, *Science & Sport*).
- **`engine.js`** — Zero-DOM / zero-Three.js stroke recogniser (`gradeAttempt`) and progression/spaced-repetition rules (`computeTargetReps`, `computeActiveWordPool`, `computeReadyPassages`, `computeReadyWritePhrases`).
- **`curriculum.js`**, **`curriculum/nctj-specials.js`**, **`curriculum/lexicon-core.js`** (3,000 core words, 83 KB), & **`curriculum/lexicon-extended.js`** (9,000 lazy-loaded words, 268 KB) — **12,171 frequency-ranked outlines** (30 base signs + 12,141 UK English words, 10,782 verified), 7 minimal pairs, 33 Read-Back passages, and 19 multi-word write phrases.
- **`dictionary.html`** — Clean search-first shorthand dictionary with instant lookup, live "Type Any Word" rule-generated outline previews, animated stroke playback, homograph links, and per-outline provenance badges.
- **`scripts/test-engine.mjs`**, **`scripts/build-lexicon.mjs`**, & **`scripts/audit-curriculum.mjs`** — Automated Node.js unit tests, reproducible frequency-ranked lexicon builder, and curriculum audit (`curriculum/word-tree.md` & `curriculum/word-tree.json`).

## Controls
- **Mouse / Trackpad / Touch / Stylus**: Click or touch and drag on the reporter's pad to draw strokes.
- **Keyboard**: Arrow keys to position nib, hold **Space** to draw.
- **Read-Back Cards**: Click an answer or press **1–4**.
- **H**: Flash ghost guide hint.
- **I**: Open/pin the Lesson Director stroke breakdown.
- **R**: Clear current ink.

## References & Attribution
Our curriculum and outline verification pipeline cross-check against and credit the following UK Teeline resources:
- **[teeline.online](https://teeline.online)** / **[gonzo-engineering/teeline-online](https://github.com/gonzo-engineering/teeline-online)** (MIT Licence) — Open-source Teeline reference whose curated `outlines.json`, `special-outlines.json`, and `disemvowel.ts` rules were used to digitally cross-check 3,448+ lexicon outlines and annotate 159 NCTJ short-forms.
- **[Oxford 3000](https://github.com/sapbmw/The-Oxford-3000)** & **[hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)** — Empirical English frequency corpora (BNC / OpenSubtitles) normalised to British English to rank all 4,041 words by real-world usage.
- **[Let's Love Teeline Together](https://www.letsloveteelinetogether.com)** — NCTJ shorthand theory, distinguishing outlines, and official UK word groupings.
- **Harry Butler, *Teeline*** & ***Teeline Gold* (NCTJ)** — Foundational UK Teeline alphabet, disjoined T/D rules (p. 12), and upward `/` full-stop convention (p. 19).

## Roadmap
Completed pedagogical milestones and future enhancements are tracked in [GitHub Issues](https://github.com/layolayo/omarchy-teeline-game/issues).
