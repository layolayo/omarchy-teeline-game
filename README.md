# Teeline Press (`omarchy-teeline-game`)

An interactive 3D UK Teeline shorthand learning game built for **Omarchy Game Vibes** (and playable directly in the browser on desktop, tablet, or mobile).

![Teeline Press Gameplay](screenshot.png)

## Play Live in Browser

- **3D Game (Fleet Street Desk)**: [layolayo.github.io/omarchy-teeline-game](https://layolayo.github.io/omarchy-teeline-game/) *(works with mouse, trackpad, touch, stylus, or keyboard; requires WebGL)*
- **2D Shorthand Dictionary (core hand-authored outlines + opt-in auto-previews, no WebGL required)**: [layolayo.github.io/omarchy-teeline-game/dictionary.html](https://layolayo.github.io/omarchy-teeline-game/dictionary.html)

Learn genuine UK Teeline shorthand through a 6-floor Fleet Street newsroom progression—combining stroke-direction & accuracy coaching, FSRS-4.5 dual-channel spaced repetition (writing + cold-reading), distinct join-configuration mastery, 1-minute Speed Runs & timed Blind Sign-Off exams (20 → 100 WPM), and authentic NCTJ journalist conventions.

## Install in Omarchy Game Vibes

```bash
omarchy games vibes install https://github.com/layolayo/omarchy-teeline-game
```

## Features & Files
- **`index.html`** — 3D Fleet Street desk, live WPM & Accuracy HUD, untimed **Studio** learning, **1-Minute Speed Runs** & **1-Minute Blind Sign-Offs** (with 60/50/40/30/20s pings and 10→1 auditory countdown), draggable/collapsible **Lesson Director**, **Wordbook**, and Fleet Street sub-games (**Remington Typewriter**, **Sub-Editor Cut & Paste**, **Proofreader's Red Pen** with `/` punctuation puzzles, **Sub's Blue Pencil** vowel-dropper, **Double-Take** duels, **Typesetter's Tray**, **Headline Cloze**, **STOP PRESS** golden briefs, and **Dictation Wire**).
- **`map-ui.js`** — Interactive **6-Floor Fleet Street Architectural Floor Plan** with per-Floor **1-part / 2-part / 3+part shape coverage**, **5-star WPM ladder (20 / 40 / 60 / 80 / 100 WPM)** with rising NCTJ accuracy floors (80% → 95%), Office vs Boss selector, 4 branching Training Rooms, and **7 Floor 6 Specialist Desks** (*Court & Law*, *Council & UK Geography*, *Business & Figures*, *The C Factor & Numbers*, *Health & Medical*, *Science & Tech*, *Sport*).
- **`learning-engine.js`** — FSRS-4.5 dual-channel memory model bound to stroke accuracy %, skill-graph error attribution, distinct-shape construct mastery, **24h+ Cold Notes** delayed read-back ring-buffer, **Post-Speed Ink Form-Reset**, and scoped Sign-Off exam builders.
- **`engine.js`** — Zero-DOM / zero-Three.js UK Teeline stroke recogniser (`gradeAttempt`), progression selectors, **Chief Examiner Confusion Matrix**, **24+ Distinguishing Pairs**, and all sub-game puzzle evaluators.
- **`sentence-generator.js`** — Procedural British English Fleet Street sentence & passage generator scaled to unlocked signs.
- **`curriculum.js`**, **`curriculum/nctj-specials.js`**, **`curriculum/lexicon-core.js`**, & **`curriculum/lexicon-extended.js`** — Hand-authored core UK Teeline syllabus (30 base signs + curated words, blends, affixes, single-letter Gold Briefs, Dawn Johnston distinguishing triplets/quads, Empirical Top-10 Word Groupings, **Teewords**, The C Factor, and Numbers/Currencies/UK Geography/Legal/Medical packs), backed by an experimental 12,000-word SUBTLEX-UK auto-composed lexicon (explicitly marked **unverified** and hidden by default in the dictionary while under active audit against Marie Cartwright's *Teeline Gold for Journalists*).
- **`dictionary.html`** — Clean search-first shorthand dictionary showing hand-authored core outlines by default (with an opt-in toggle for unverified auto-previews), animated stroke playback, optional start-point rings toggle, homograph links, and honest provenance badges.
- **`scripts/test-engine.mjs`**, **`scripts/build-lexicon.mjs`**, & **`scripts/audit-curriculum.mjs`** — **39 automated Node.js unit tests**, reproducible frequency-ranked lexicon builder, and curriculum audit (`curriculum/word-tree.md` & `curriculum/word-tree.json`).

## Screenshots

### 6-Floor Fleet Street Building Map
![Teeline Press Building Map](screenshot-map.png)

### Cold-Read Desk & Reporter's Notebook
![Teeline Press Cold-Read Desk](screenshot-coldread.png)

## Controls
- **Mouse / Trackpad / Touch / Stylus**: Click or touch and drag on the reporter's pad to draw strokes.
- **Keyboard**: Arrow keys to position nib, hold **Space** to draw.
- **Cold-Read / Sub-Games**: Click choices, press **1–4**, or type directly on the **Remington Typewriter**.
- **H**: Flash ghost guide hint (in learning mode).
- **I**: Open/pin the draggable Lesson Director stroke breakdown.
- **R**: Clear current ink.

## References & Attribution
Our curriculum and outline audit cross-check against and credit the following UK Teeline resources:
- **Marie Cartwright, *Teeline Gold for Journalists*** — Primary modern NCTJ course textbook used as our ground-truth reference for ongoing outline verification, anti-clockwise/inside-curve `S` rules, and authentic joining theory.
- **Harry Butler, *Teeline*** & ***Teeline Gold* (NCTJ)** — Foundational UK Teeline alphabet, disjoined T/D rules (p. 12), and upward `/` full-stop convention (p. 19).
- **Dawn Johnston, *Teeline for Journalists*** — Blends, affixes, numbers/currencies (Unit 20), and distinguishing outlines (App. 3).
- **George Hill, *Handbook for Teeline Teachers*** — Cold Notes delayed transcription & post-speed form recovery (Ch. 13), Chief Examiner Confusion Matrix & punctuation-in-context (Ch. 17).
- **I. C. Hill & Bowers, *Teeline Word Groupings*** — Empirical Top-10 journalist word groupings (Ch. 1 & 3) and Teewords portmanteaus (Ch. 5).
- **Ann Dix, *Teeline Fast*** — The C Factor (`CM`, `CN`, `CNV`, `-NCE`) and figure/proper-noun conventions.
- **[teeline.online](https://teeline.online)** / **[gonzo-engineering/teeline-online](https://github.com/gonzo-engineering/teeline-online)** (MIT Licence) — Open-source Teeline reference used to cross-check core outlines and disemvowelling rules.
- **SUBTLEX-UK** (van Heuven et al., 2014, University of Nottingham — 201.3M words of BBC broadcasts) & **[Oxford 3000](https://github.com/sapbmw/The-Oxford-3000)** — Native British English empirical frequency corpora ranking all 12,000+ words by real-world UK usage.
- **[Let's Love Teeline Together](https://www.letsloveteelinetogether.com)** — NCTJ shorthand theory, distinguishing outlines, and official UK word groupings.

## Roadmap
Completed pedagogical milestones and future enhancements are tracked in [GitHub Issues](https://github.com/layolayo/omarchy-teeline-game/issues).
