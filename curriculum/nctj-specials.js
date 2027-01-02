// =============================================================================
// TEELINE PRESS — VERIFIED NCTJ SPECIAL OUTLINES, DISTINGUISHING PAIRS,
// WORD GROUPINGS, AFFIX SHOWCASE & CORE BLENDS (#13, #14, #17, #32)
// Registered before lexicon-core.js and lexicon-extended.js so every 1-line
// manual override here always takes precedence over auto-generated outlines!
// Format: [word, tokens, pos, note, featureTag, source, domain]
// =============================================================================

export const NCTJ_ADVANCED_SPECS = [
  // --- NCTJ High-Frequency Special Outlines (#14, #32) ---
  ['PUBLIC',     ['P', 'B'],      'through', 'NCTJ Special Outline: P + B',            'special',  'teeline.online / Teeline Gold', 'council'],
  ['GENERAL',    ['G', 'N'],      'through', 'NCTJ Special Outline: G + N',            'special',  'teeline.online / Teeline Gold', 'council'],
  ['ACCOUNT',    ['A', 'C'],      'on',      'NCTJ Special Outline: A + C',            'special',  'teeline.online / Teeline Gold', 'business'],
  ['COMPANY',    ['C', 'O'],      'on',      'NCTJ Special Outline: C + O',            'special',  'teeline.online / Teeline Gold', 'business'],
  ['BUSINESS',   ['B', 'S'],      'on',      'NCTJ Special Outline: B + S',            'special',  'teeline.online / Teeline Gold', 'business'],
  ['CLUB',       ['C', 'B'],      'on',      'NCTJ Special Outline: C + B',            'special',  'teeline.online / Teeline Gold', 'science'],
  ['ABOUT',      ['B', 'T'],      'above',   'NCTJ Special Outline: B + T above line', 'special',  'Teeline Gold Word List p. 1',   null],
  ['BEFORE',     ['B', 'F'],      'on',      'NCTJ Special Outline: B + F',            'special',  'Teeline Gold / LLTT',           null],
  ['BECAUSE',    ['B', 'C', 'S'], 'on',      'NCTJ Special Outline: B + C + S (distinct from BACK)', 'special', 'Teeline for Journalists App. 2', null],
  ['SHOULD',     ['SH', 'D'],     'on',      'NCTJ Special Outline: SH + D',           'special',  'Teeline Gold Word List p. 143', null],
  ['WOULD',      ['W', 'D'],      'on',      'NCTJ Special Outline: W + D',            'special',  'Teeline Gold / LLTT',           null],
  ['COULD',      ['C', 'D'],      'on',      'NCTJ Special Outline: C + D',            'special',  'teeline.online / Teeline Gold', null],
  ['BETWEEN',    ['B', 'T', 'W'], 'on',      'NCTJ Special Outline: B + T + W',        'special',  'Teeline Gold Word List p. 17',  null],
  ['DIFFERENT',  ['D', 'F', 'R'], 'on',      'NCTJ Special Outline: D + F + R (distinct from DIFFICULT)', 'special', 'Teeline for Journalists App. 2', null],
  ['IMPORTANT',  ['M', 'P'],      'on',      'NCTJ Special Outline: M + P',            'special',  'Teeline Gold / LLTT',           null],
  ['GOVERNMENT', ['G', 'V', '-MENT'], 'through', 'NCTJ Special Outline: G + V + -MENT (distinct from GIVE)', 'special', 'Teeline for Journalists App. 2', 'council'],
  ['MEMBER',     ['M', 'M'],      'on',      'NCTJ Special Outline: M + M',            'special',  'teeline.online / Teeline Gold', 'council'],
  ['COUNCIL',    ['C', 'N'],      'on',      'NCTJ Special Outline: C + N (distinguished from COUNSEL)', 'special', 'teeline.online / Teeline Gold', 'council'],
  ['NUMBER',     ['N', 'U'],      'on',      'NCTJ Special Outline: N + U',            'special',  'Teeline for Journalists App. 2', 'business'],
  ['OFFICE',     ['O', 'F', 'S'], 'on',      'NCTJ Special Outline: O + F + S (distinct from OFF)', 'special', 'Teeline Gold Word List p. 105', 'business'],
  ['POSSIBLE',   ['P', 'S', 'L'], 'through', 'NCTJ Special Outline: P + S + L',        'special',  'Teeline Gold Word List p. 119', null],
  ['QUESTION',   ['Q'],           'through', 'NCTJ Special Outline: Q through line',   'special',  'Teeline for Journalists App. 2', 'council'],
  ['REMEMBER',   ['R', 'M', 'M'], 'on',      'NCTJ Special Outline: R + M + M',        'special',  'Teeline for Journalists App. 2', null],
  ['SCHOOL',     ['S', 'C', 'L'], 'on',      'NCTJ Special Outline: S + C + L (distinct from SICK)', 'special', 'Teeline Gold Word List p. 138', 'council'],
  ['SUBJECT',    ['S', 'B', 'J'], 'on',      'NCTJ Special Outline: S + B + J through line', 'special', 'Teeline Gold Word List p. 153', null],
  ['TOGETHER',   ['T', 'G'],      'above',   'NCTJ Special Outline: T + G',            'special',  'Teeline Gold / LLTT',           null],
  ['WITHOUT',    ['W', 'T'],      'on',      'NCTJ Special Outline: W + T (distinct from WITH-THE)', 'special', 'Teeline for Journalists App. 2', null],
  ['YESTERDAY',  ['Y', 'D'],      'on',      'NCTJ Special Outline: Y + D',            'special',  'Teeline for Journalists App. 2', null],
  ['TOMORROW',   ['T', 'M'],      'above',   'NCTJ Special Outline: T + M',            'special',  'Teeline Gold / LLTT',           null],
  ['TODAY',      ['T', '/', 'D'], 'above',   'Butler p. 12: high T + step closely DOWN for D (2 strokes)', 'special', 'Butler p. 12 / Teeline Gold', null],
  ['HOSPITAL',   ['H', 'S', 'P'], 'on',      'NCTJ Special Outline: H + S + P',        'special',  'Teeline Gold Word List p. 71',  'council'],
  ['NATIONAL',   ['N', 'L'],      'on',      'NCTJ Special Outline: N + L',            'special',  'Teeline Gold Word List p. 100', 'council'],
  ['SPECIAL',    ['S', 'P', '/', 'SH'], 'through', 'NCTJ Special Outline: S + P through + disjoined SH', 'special', 'Teeline Gold Word List p. 148', null],
  ['EVIDENCE',   ['V'],           'below',   'NCTJ Special Outline: V below the line', 'special',  'Teeline for Journalists App. 2', 'court'],
  ['DEFENDANT',  ['D', 'F', 'N', 'T'], 'on', 'NCTJ Special Outline: D + F + N + T',    'special',  'Teeline Gold Word List p. 37',  'court'],
  ['MAGISTRATE', ['M', 'G', 'S', 'TR', 'T'], 'on', 'NCTJ Special Outline: M + G + S + TR + T', 'special', 'Teeline Gold Word List p. 91', 'court'],
  ['PARLIAMENT', ['P', 'L', '-MENT'], 'through', 'NCTJ Special Outline: P + L + -MENT','special',  'Teeline Gold / LLTT',           'council'],
  ['MINISTER',   ['M', 'N', 'S', 'TR'], 'on', 'NCTJ Special Outline: M + N + S + TR',  'special',  'Teeline Gold Word List p. 96',  'council'],
  ['COMMITTEE',  ['COM-', 'T'],   'on',      'NCTJ Special Outline: CM blend + T',     'special',  'Teeline Gold Word List p. 28',  'council'],

  // --- NCTJ Distinguishing Outlines (#32 — intentionally differentiated pairs!) ---
  ['ACCEPT',     ['A', 'C', 'P', 'T'], 'on', 'Distinguishing Outline: keep A (vs EXCEPT = XC+P+T)', 'distinguishing', 'Teeline for Journalists App. 3', 'court'],
  ['EXCEPT',     ['X', 'C', 'P', 'T'], 'on', 'Distinguishing Outline: XC + P + T (vs ACCEPT)',      'distinguishing', 'Teeline for Journalists App. 3', 'court'],
  ['ADAPT',      ['A', 'D', 'A', 'P', 'T'], 'on', 'Distinguishing Outline: keep medial A (vs ADOPT)','distinguishing', 'Teeline Gold / LLTT', 'science'],
  ['ADOPT',      ['A', 'D', 'O', 'P', 'T'], 'on', 'Distinguishing Outline: keep medial O (vs ADAPT)','distinguishing', 'Teeline Gold / LLTT', 'council'],
  ['AFFECT',     ['A', 'F', 'C', 'T'], 'on', 'Distinguishing Outline: initial A (vs EFFECT)',        'distinguishing', 'Teeline Gold / LLTT', null],
  ['EFFECT',     ['E', 'F', 'C', 'T'], 'on', 'Distinguishing Outline: initial E (vs AFFECT)',        'distinguishing', 'Teeline Gold / LLTT', null],
  ['FORM',       ['F', 'R', 'M'],      'on', 'Distinguishing Outline: full F+R+M (vs FROM = F)',     'distinguishing', 'Teeline Gold / LLTT', 'business'],
  ['FROM',       ['F'],                'on', 'Distinguishing Outline: F (vs FORM = F+R+M)',          'distinguishing', 'Teeline for Journalists App. 1', null],
  ['COUNSEL',    ['C', 'N', 'S', 'L'], 'on', 'Distinguishing Outline: full C+N+S+L (vs COUNCIL=CN)', 'distinguishing', 'Teeline Gold / LLTT', 'court'],
  ['QUIET',      ['Q', 'I', 'T'],      'through', 'Distinguishing Outline: keep I (vs QUITE = Q+T)', 'distinguishing', 'Teeline Gold / LLTT', null],
  ['PERSONAL',   ['PR', 'S', 'N', 'L'],'through', 'Distinguishing Outline: PR+S+N+L (vs PERSONNEL)', 'distinguishing', 'Teeline Gold / LLTT', 'business'],
  ['PERSONNEL',  ['PR', 'S', 'N', 'E', 'L'], 'through', 'Distinguishing Outline: keep E (vs PERSONAL)', 'distinguishing', 'Teeline Gold / LLTT', 'business'],
  // Dawn Johnston, Teeline for Journalists App. 3 (pp. 234-235) — Distinguishing Triplets & Quads (#68)
  ['FIRM',       ['F', 'I', 'R', 'M'], 'on',      'Distinguishing Outline: keep I (vs FORM = F+R+M, FARM = F+A+R+M)', 'distinguishing', 'Teeline for Journalists App. 3', 'business'],
  ['FARM',       ['F', 'A', 'R', 'M'], 'on',      'Distinguishing Outline: keep A (vs FORM = F+R+M, FIRM = F+I+R+M)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['WATER',      ['W', 'T', 'R'],      'on',      'Distinguishing Outline: W+T+R (vs WEATHER = W+TH+R, WHETHER = WH+TH+R)', 'distinguishing', 'Teeline for Journalists App. 3', 'science'],
  ['WEATHER',    ['W', 'TH', 'R'],     'on',      'Distinguishing Outline: W+TH+R (vs WATER = W+T+R, WHETHER = WH+TH+R)', 'distinguishing', 'Teeline for Journalists App. 3', 'science'],
  ['WHETHER',    ['WH', 'TH', 'R'],    'on',      'Distinguishing Outline: WH+TH+R (vs WEATHER = W+TH+R)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['COUNTY',     ['C', 'N', 'T', 'Y'], 'on',      'Distinguishing Outline: C+N+T+Y (vs COUNTRY = C+N+TR, CENTURY = S+N+T+R+Y)', 'distinguishing', 'Teeline for Journalists App. 3', 'council'],
  ['COUNTRY',    ['C', 'N', 'TR'],     'on',      'Distinguishing Outline: C+N+TR blend (vs COUNTY = C+N+T+Y)', 'distinguishing', 'Teeline for Journalists App. 3', 'council'],
  ['CENTURY',    ['S', 'N', 'T', 'R', 'Y'], 'on', 'Distinguishing Outline: S+N+T+R+Y (vs COUNTY / COUNTRY)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['EXPECT',     ['X', 'P', 'C', 'T'], 'on',      'Distinguishing Outline: X+P+C+T (vs EXCEPT = X+C+P+T, ACCEPT = A+C+P+T)', 'distinguishing', 'Teeline for Journalists App. 3', 'business'],
  ['EXCEED',     ['X', 'C', 'D'],      'on',      'Distinguishing Outline: X+C+D (vs EXCEPT / EXPECT / EXACT)', 'distinguishing', 'Teeline for Journalists App. 3', 'business'],
  ['EXACT',      ['X', 'A', 'C', 'T'], 'on',      'Distinguishing Outline: keep A (vs EXCEPT / EXPECT)', 'distinguishing', 'Teeline for Journalists App. 3', 'science'],
  ['COME',       ['C', 'M'],           'on',      'Distinguishing Outline: C+M (vs CAME = C+A+M)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['CAME',       ['C', 'A', 'M'],      'on',      'Distinguishing Outline: keep A indicator (vs COME = C+M)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['BECOME',     ['B', 'C', 'M'],      'on',      'Distinguishing Outline: B+C+M (vs BECAME = B+C+A+M)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['BECAME',     ['B', 'C', 'A', 'M'], 'on',      'Distinguishing Outline: keep A indicator (vs BECOME = B+C+M)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['CASE',       ['C', 'A', 'S'],      'on',      'Distinguishing Outline: keep A (vs CAUSE = C+S, COST = C+S+T)', 'distinguishing', 'Teeline for Journalists App. 3', 'court'],
  ['CAUSE',      ['C', 'S'],           'on',      'Distinguishing Outline: C+S (vs CASE = C+A+S, COST = C+S+T)', 'distinguishing', 'Teeline for Journalists App. 3', 'court'],
  ['COST',       ['C', 'S', 'T'],      'on',      'Distinguishing Outline: C+S+T (vs CAUSE = C+S, CASE = C+A+S)', 'distinguishing', 'Teeline for Journalists App. 3', 'business'],
  ['TRIAL',      ['TR', 'L'],          'above',   'Distinguishing Outline: TR+L (vs TRAIL = TR+A+L)', 'distinguishing', 'Teeline for Journalists App. 3', 'court'],
  ['TRAIL',      ['TR', 'A', 'L'],     'above',   'Distinguishing Outline: keep A indicator (vs TRIAL = TR+L)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['LOSE',       ['L', 'S'],           'on',      'Distinguishing Outline: L+S (vs LOOSE = L+O+S)', 'distinguishing', 'Teeline for Journalists App. 3', 'sport'],
  ['LOOSE',      ['L', 'O', 'S'],      'on',      'Distinguishing Outline: keep O indicator (vs LOSE = L+S)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['LATER',      ['L', 'T', 'R'],      'on',      'Distinguishing Outline: L+T+R (vs LATTER = L+A+T+R)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['LATTER',     ['L', 'A', 'T', 'R'], 'on',      'Distinguishing Outline: keep A indicator (vs LATER = L+T+R)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['PRINCIPAL',  ['PR', 'N', 'S', 'P', 'L'], 'through', 'Distinguishing Outline: full PR+N+S+P+L (vs PRINCIPLE = PR+N+S+P)', 'distinguishing', 'Teeline for Journalists App. 3', 'council'],
  ['PRINCIPLE',  ['PR', 'N', 'S', 'P'],      'through', 'Distinguishing Outline: drops final L (vs PRINCIPAL)', 'distinguishing', 'Teeline for Journalists App. 3', 'court'],
  ['STATIONARY', ['ST', '-TION', 'R', 'Y'],  'on',      'Distinguishing Outline: ST+-TION+R+Y (vs STATIONERY = +E+)', 'distinguishing', 'Teeline for Journalists App. 3', null],
  ['STATIONERY', ['ST', '-TION', 'E', 'R', 'Y'], 'on',  'Distinguishing Outline: keep E indicator (vs STATIONARY)', 'distinguishing', 'Teeline for Journalists App. 3', 'business'],

  // --- NCTJ High-Frequency Word Groupings (#14) ---
  ['TO-BE',      ['T', 'B'],      'above',   'NCTJ Word Grouping: to + be',            'grouping', 'Teeline Gold / LLTT', null],
  ['TO-HAVE',    ['T', 'V'],      'above',   'NCTJ Word Grouping: to + have',          'grouping', 'Teeline Gold / LLTT', null],
  ['IN-A',       ['N', 'A'],      'on',      'NCTJ Word Grouping: in + a',             'grouping', 'Teeline Gold / LLTT', null],
  ['ON-A',       ['O', 'N', 'A'], 'on',      'NCTJ Word Grouping: on + a',             'grouping', 'Teeline Gold / LLTT', null],
  ['OF-A',       ['O', 'A'],      'above',   'NCTJ Word Grouping: of + a',             'grouping', 'Teeline Gold / LLTT', null],
  ['FOR-THE',    ['F', 'R', 'TH'], 'on',     'NCTJ Word Grouping: for + the (F+R+TH)',  'grouping', 'Teeline Word Groupings pp. 60-61', null],
  ['FROM-THE',   ['F', 'TH'],      'on',     'NCTJ Word Grouping: from + the (F+TH)',   'grouping', 'Teeline Word Groupings pp. 60-61', null],
  ['WITH-THE',   ['W', 'TH'],     'on',      'NCTJ Word Grouping: with + the',         'grouping', 'Teeline Gold / LLTT', null],
  ['BY-THE',     ['B', 'TH'],     'on',      'NCTJ Word Grouping: by + the',           'grouping', 'Teeline Gold / LLTT', null],
  ['IT-IS',      ['T', 'S'],      'above',   'NCTJ Word Grouping: it + is',            'grouping', 'Teeline Gold / LLTT', null],
  ['HE-IS',      ['H', 'S'],      'on',      'NCTJ Word Grouping: he + is',            'grouping', 'Teeline Gold / LLTT', null],
  ['WE-ARE',     ['W', 'R'],      'on',      'NCTJ Word Grouping: we + are',           'grouping', 'Teeline Gold / LLTT', null],
  ['YOU-ARE',    ['U', 'R'],      'on',      'NCTJ Word Grouping: you + are',          'grouping', 'Teeline Gold / LLTT', null],
  // Empirical Journalist Top-10 Word Groupings & -ING + UP/DOWN (#63 — Hill & Bowers, Ch. 1 p. 6 & Ch. 3)
  ['OF-THE',       ['O', 'TH'],         'above', 'Top-10 Grouping: of + the (~0.60 s saved at 100 WPM)',       'grouping', 'Teeline Word Groupings p. 6', null],
  ['ON-THE',       ['O', 'N', 'TH'],    'on',    'Top-10 Grouping: on + the (~0.55 s saved at 100 WPM)',       'grouping', 'Teeline Word Groupings p. 6', null],
  ['THAT-THE',     ['TH', 'T', 'TH'],   'above', 'Top-10 Grouping: that + the (~0.58 s saved at 100 WPM)',     'grouping', 'Teeline Word Groupings p. 6', null],
  ['OVER-THE',     ['O', 'V', 'R', 'TH'], 'on',  'Top-10 Grouping: over + the (~0.62 s saved at 100 WPM)',     'grouping', 'Teeline Word Groupings p. 6', null],
  ['COMING-UP',    ['C', 'M', '-ING', 'U', 'P'], 'on', 'Grouping (-ING + UP): coming up (~0.65 s saved)',      'grouping', 'Teeline Word Groupings Ch. 3', null],
  ['RUNNING-DOWN', ['R', 'N', '-ING', 'D', 'N'], 'on', 'Grouping (-ING + DOWN): running down (~0.70 s saved)', 'grouping', 'Teeline Word Groupings Ch. 3', null],
  ['GOING-UP',     ['G', '-ING', 'U', 'P'], 'through', 'Grouping (-ING + UP): going up (~0.62 s saved)',       'grouping', 'Teeline Word Groupings Ch. 3', 'business'],
  // "Teewords" Mnemonic Portmanteau Speed Deck (#63 — Teeline Word Groupings, Ch. 5 pp. 19-28)
  ['LAW-AND-ORDER',       ['L', 'D', 'R'],                'on', 'Teeword "lawder": law and order (~1.10 s saved at 100 WPM)',             'grouping', 'Teeline Word Groupings Ch. 5', 'court'],
  ['MAJORITY-VERDICT',    ['M', 'J', 'V', 'R', 'D'],      'on', 'Teeword "majverd": majority verdict (~1.25 s saved at 100 WPM)',         'grouping', 'Teeline Word Groupings Ch. 5', 'court'],
  ['FATAL-ACCIDENT',      ['F', 'T', 'L', 'X'],           'on', 'Teeword "fatalaxe": fatal accident (~1.15 s saved at 100 WPM)',          'grouping', 'Teeline Word Groupings Ch. 5', 'court'],
  ['GOVERNMENT-MINISTER', ['G', 'V', 'M', 'N', 'S', 'TR'], 'through', 'Teeword "govinister": government minister (~1.30 s saved at 100 WPM)', 'grouping', 'Teeline Word Groupings Ch. 5', 'council'],
  ['AS-A-MATTER-OF-FACT', ['A', 'S', 'M', 'TR', 'F', 'C'], 'on', 'Teeword "asmatteract": as a matter of fact (~1.40 s saved at 100 WPM)',   'grouping', 'Teeline Word Groupings Ch. 5', 'court'],
  ['BOUND-OVER',          ['B', 'N', 'D', 'V', 'R'],      'on', 'Teeword "boverpeace": bound over to keep the peace (~1.45 s saved)',     'grouping', 'Teeline Word Groupings Ch. 5', 'court'],

  // --- Authentic Teeline Suffixes & Prefixes (#13, #66) ---
  ['REPORTING',  ['R', 'P', 'R', '/', 'T', '-ING'], 'on',      'Root REPORT + downward disjoined -ING',     'affix', 'Teeline for Journalists Unit 10', 'council'],
  ['WORKING',    ['W', 'R', 'K', '-ING'],           'on',      'Root WORK + downward disjoined -ING',       'affix', 'Teeline for Journalists Unit 10', 'business'],
  ['MEETING',    ['M', 'T', '-ING'],                'on',      'Root MEET + downward disjoined -ING',       'affix', 'Teeline for Journalists Unit 10', 'council'],
  ['READING',    ['R', '/', 'D', '-ING'],           'on',      'Root READ + downward disjoined -ING',       'affix', 'Teeline for Journalists Unit 10', null],
  ['WRITING',    ['R', '/', 'T', '-ING'],           'on',      'Root WRITE + downward disjoined -ING',      'affix', 'Teeline for Journalists Unit 10', null],
  ['CALLING',    ['C', 'L', '-ING'],                'on',      'Root CALL + downward disjoined -ING',       'affix', 'Teeline for Journalists Unit 10', null],
  ['BUILDING',   ['B', 'L', 'D', '-ING'],           'on',      'Root BUILD + downward disjoined -ING',      'affix', 'Teeline for Journalists Unit 10', 'council'],
  ['ACTION',     ['A', 'C', '-TION'],               'on',      'Root ACT + disjoined N in T-position',      'affix', 'Teeline for Journalists Unit 16', 'court'],
  ['NATION',     ['N', '-TION'],                    'on',      'Root N + disjoined N in T-position',        'affix', 'Teeline for Journalists Unit 16', 'council'],
  ['STATION',    ['ST', '-TION'],                   'on',      'Blend ST + disjoined N in T-position',      'affix', 'Teeline for Journalists Unit 16', null],
  ['MOTION',     ['M', '-TION'],                    'on',      'Root M + disjoined N in T-position',        'affix', 'Teeline for Journalists Unit 16', 'council'],
  ['SECTION',    ['S', 'C', '-TION'],               'on',      'Root SEC + disjoined N in T-position',      'affix', 'Teeline for Journalists Unit 16', 'court'],
  ['ELECTION',   ['E', 'L', 'C', '-TION'],          'on',      'Root ELEC + disjoined N in T-position',     'affix', 'Teeline for Journalists Unit 16', 'council'],
  ['PAYMENT',    ['P', '-MENT'],                    'through', 'Root PAY + disjoined M in T-position',      'affix', 'Teeline for Journalists Unit 15', 'business'],
  ['MOVEMENT',   ['M', 'V', '-MENT'],               'on',      'Root MOVE + disjoined M in T-position',     'affix', 'Teeline for Journalists Unit 15', null],
  ['STATEMENT',  ['ST', 'T', '-MENT'],              'on',      'Root STATE + disjoined M in T-position',    'affix', 'Teeline for Journalists Unit 15', 'court'],
  ['AGREEMENT',  ['A', 'GR', '-MENT'],              'on',      'Root AGREE + disjoined M in T-position',    'affix', 'Teeline for Journalists Unit 15', 'business'],
  ['QUICKLY',    ['Q', 'C', '-LY'],                 'through', 'Root QUICK + joined -LY (L)',               'affix', 'Teeline Gold Word List pp. 15-16', null],
  ['CLEARLY',    ['CL', 'R', '-LY'],                'on',      'Root CLEAR + joined -LY (L)',               'affix', 'Teeline Gold Word List pp. 15-16', null],
  ['CONTROL',    ['CON-', 'T', 'R', 'L'],           'on',      'Disjoined CON- prefix + TRL',               'affix', 'Teeline Gold / LLTT', 'science'],
  ['CONFIRM',    ['CON-', 'F', 'R', 'M'],           'on',      'Disjoined CON- prefix + FRM',               'affix', 'Teeline Gold / LLTT', 'court'],

  // --- Core NCTJ Teeline Blends (#17, #70: PR, PL, TR, DR, ST, STR, CR, CL, BR, BL, FR, FL, GR, GL) ---
  ['PRICE',      ['PR', 'S'],           'through', 'Joined PR + S circle',                                  'blend', 'Teeline for Journalists Unit 29', 'business'],
  ['PLAN',       ['PL', 'N'],           'through', 'PL (L through line) + N hook',                          'blend', 'Teeline for Journalists Unit 25', 'council'],
  ['PLACE',      ['PL', 'S'],           'through', 'PL (L through line) + S circle',                        'blend', 'Teeline for Journalists Unit 25', null],
  ['TRAIN',      ['TR', 'N'],           'above',   'Double-length TR bar above line + N hook',              'blend', 'Teeline for Journalists Unit 17', null],
  ['DRIVE',      ['DR', 'V'],           'on',      'Double-length DR bar on baseline + V',                  'blend', 'Teeline for Journalists Unit 17', null],
  ['START',      ['STR', '/', 'T'],     'above',   'STR (S tangent on double T above) + disjoined T',       'blend', 'Teeline Gold Word List p. 152',   'science'],
  ['STREET',     ['STR', '/', 'T'],     'above',   'STR (S tangent on double T above) + disjoined T',       'blend', 'Teeline Gold Word List p. 152',   'council'],
  ['STRONG',     ['STR', '/', 'G'],     'above',   'STR above line + disjoined G (-ng)',                    'blend', 'Teeline Gold Word List p. 152',   null],
  ['CRIME',      ['CR', 'M'],           'on',      'R-principle: M written through C',                      'blend', 'Teeline for Journalists Unit 29', 'court'],
  ['CLEAR',      ['CL'],                'through', 'C + long downward L through the line',                  'blend', 'Teeline Gold Word List p. 26',    null],
  ['BRIEF',      ['B', 'RF'],           'on',      'B loop + upward RF blend',                              'blend', 'Teeline for Journalists Unit 14', 'court'],
  ['FRONT',      ['FR', 'N', 'T'],      'on',      'Compact teardrop FR blend + N + T',                     'blend', 'Teeline for Journalists Unit 14', null],
  ['FLOOR',      ['FL'],                'through', 'Long FL loop plunging through the line',                'blend', 'Teeline Gold Word List p. 57',    null],
  ['GROUP',      ['GR', 'P'],           'through', 'R-principle: P written through G',                      'blend', 'Teeline Gold Word List p. 65',    'business'],
  ['GLASS',      ['GL', 'S'],           'through', 'GL (G through line into upward L) + S circle',          'blend', 'Teeline Gold Word List p. 63',    'science'],
  ['GLOBAL',     ['GL', 'B', 'L'],      'through', 'GL (G through line into upward L) + B + L',             'blend', 'Teeline Gold Word List p. 64',    'business'],
];

// Empirical Journalist Top-10 Word Groupings & Time-Saved Coaching Metadata (#63 — Hill & Bowers, Ch. 1 p. 6)
export const TOP10_WORD_GROUPINGS = [
  { id: 'OF-THE',   phrase: 'of the',   savedSec: 0.60 },
  { id: 'IN-THE',   phrase: 'in the',   savedSec: 0.56 },
  { id: 'ON-THE',   phrase: 'on the',   savedSec: 0.55 },
  { id: 'FROM-THE', phrase: 'from the', savedSec: 0.64 },
  { id: 'FOR-THE',  phrase: 'for the',  savedSec: 0.58 },
  { id: 'TO-THE',   phrase: 'to the',   savedSec: 0.52 },
  { id: 'WITH-THE', phrase: 'with the', savedSec: 0.60 },
  { id: 'THAT-THE', phrase: 'that the', savedSec: 0.58 },
  { id: 'AT-THE',   phrase: 'at the',   savedSec: 0.54 },
  { id: 'OVER-THE', phrase: 'over the', savedSec: 0.62 },
];

// "Teewords" Mnemonic Portmanteau Speed Deck (#63 — Teeline Word Groupings, Ch. 5 pp. 19-28)
export const TEEWORDS_DECK = [
  { id: 'LAW-AND-ORDER',       mnemonic: 'lawder',      phrase: 'law and order',                 savedSec: 1.10 },
  { id: 'MAJORITY-VERDICT',    mnemonic: 'majverd',     phrase: 'majority verdict',              savedSec: 1.25 },
  { id: 'FATAL-ACCIDENT',      mnemonic: 'fatalaxe',    phrase: 'fatal accident',                savedSec: 1.15 },
  { id: 'GOVERNMENT-MINISTER', mnemonic: 'govinister',  phrase: 'government minister',           savedSec: 1.30 },
  { id: 'AS-A-MATTER-OF-FACT', mnemonic: 'asmatteract', phrase: 'as a matter of fact',           savedSec: 1.40 },
  { id: 'BOUND-OVER',          mnemonic: 'boverpeace',  phrase: 'bound over to keep the peace',  savedSec: 1.45 },
];

const _groupingMetaMap = new Map([
  ...TOP10_WORD_GROUPINGS.map(g => [g.id, { kind: 'top10', ...g }]),
  ...TEEWORDS_DECK.map(t => [t.id, { kind: 'teeword', ...t }]),
]);

export function getGroupingCoachingNote(id) {
  const m = _groupingMetaMap.get(id);
  if (!m) return null;
  return m.kind === 'teeword'
    ? `⚡ TEEWORD "${m.mnemonic}" = ${m.phrase} (~${m.savedSec.toFixed(2)}s saved at 100 WPM)`
    : `⚡ TOP-10 GROUPING "${m.phrase}" (~${m.savedSec.toFixed(2)}s saved at 100 WPM)`;
}
