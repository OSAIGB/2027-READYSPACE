import type {
  CheatSheetSection,
  ClearanceItem,
  ExamTrack,
  LeaderboardEntry,
  SubjectCourseRule,
  SubjectName,
  VerifiedUpdate,
} from '../types/readyspace';

export const ALL_SUBJECTS: SubjectName[] = [
  'Use of English',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Economics',
  'Government',
  'Literature-in-English',
];

export const EXAM_TRACKS: {
  id: ExamTrack;
  label: string;
  short: string;
  defaultExamDate: string;
  description: string;
}[] = [
  {
    id: 'JAMB_UTME',
    label: 'JAMB UTME',
    short: 'UTME',
    defaultExamDate: '2027-04-17T08:00:00Z',
    description: '4-subject national CBT exam (scored out of 400).',
  },
  {
    id: 'POST_UTME',
    label: 'Post-UTME',
    short: 'Post-UTME',
    defaultExamDate: '2027-07-15T09:00:00Z',
    description: 'University screening CBT (UNIBEN, UI, UNILAG, OAU).',
  },
  {
    id: 'DIRECT_ENTRY',
    label: 'Direct Entry',
    short: 'DE',
    defaultExamDate: '2027-05-20T09:00:00Z',
    description: '200-level admission pathway via A-Level, ND, or JUPEB.',
  },
  {
    id: 'JUPEB',
    label: 'JUPEB',
    short: 'JUPEB',
    defaultExamDate: '2027-08-10T09:00:00Z',
    description: '3-subject A-level foundation programme for Direct Entry.',
  },
];

export const NIGERIAN_SCHOOLS = [
  'University of Benin (UNIBEN)',
  'University of Ibadan (UI)',
  'University of Lagos (UNILAG)',
  'Obafemi Awolowo University (OAU)',
  'University of Nigeria, Nsukka (UNN)',
  'Ahmadu Bello University (ABU)',
  'Lagos State University (LASU)',
  'Federal University of Tech, Akure (FUTA)',
  'Bayero University, Kano (BUK)',
  'Covenant University',
];

export const COURSE_RULES: SubjectCourseRule[] = [
  {
    course: 'Medicine & Surgery',
    faculty: 'Basic Medical Sciences',
    required: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    cutOffHint: '280+ UTME · 70+ Post-UTME aggregate',
    note: 'Mathematics is NOT accepted in place of Biology or Physics for Medicine.',
  },
  {
    course: 'Nursing Science',
    faculty: 'Clinical Sciences',
    required: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    cutOffHint: '260+ UTME',
    note: 'Requires exact trio: Biology, Chemistry, Physics.',
  },
  {
    course: 'Pharmacy',
    faculty: 'Pharmaceutical Sciences',
    required: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
    cutOffHint: '265+ UTME',
    note: 'Physics, Chemistry, and Biology are compulsory.',
  },
  {
    course: 'Computer Science',
    faculty: 'Physical Sciences',
    required: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
    alternatives: [['Use of English', 'Mathematics', 'Physics', 'Economics']],
    cutOffHint: '250+ UTME',
    note: 'Most federal schools accept Chemistry or Economics as 4th subject; check UNIBEN brochure (Physics + Maths + Chem/Bio/Econ).',
  },
  {
    course: 'Mechanical / Electrical Engineering',
    faculty: 'Engineering',
    required: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'],
    cutOffHint: '245+ UTME',
    note: 'Biology cannot replace Chemistry for Engineering.',
  },
  {
    course: 'Law (LL.B)',
    faculty: 'Law',
    required: ['Use of English', 'Literature-in-English', 'Government', 'Economics'],
    cutOffHint: '270+ UTME',
    note: 'Literature-in-English is strictly mandatory at UNIBEN, UI, UNILAG, and OAU.',
  },
  {
    course: 'Economics',
    faculty: 'Social Sciences',
    required: ['Use of English', 'Mathematics', 'Economics', 'Government'],
    cutOffHint: '235+ UTME',
    note: 'Mathematics and Economics are both mandatory.',
  },
  {
    course: 'Accounting',
    faculty: 'Management Sciences',
    required: ['Use of English', 'Mathematics', 'Economics', 'Government'],
    cutOffHint: '240+ UTME',
    note: 'Mathematics + Economics required across all federal universities.',
  },
  {
    course: 'Mass Communication',
    faculty: 'Arts / Social Sciences',
    required: ['Use of English', 'Literature-in-English', 'Government', 'Economics'],
    cutOffHint: '240+ UTME',
    note: 'Literature-in-English strongly recommended for UNIBEN and UNILAG.',
  },
];

export interface ComboCheckResult {
  isValid: boolean;
  missing: SubjectName[];
  unexpected: SubjectName[];
  recommended: SubjectName[];
  message: string;
}

export function validateSubjectCombination(
  courseName: string,
  selected: SubjectName[],
): ComboCheckResult {
  const rule = COURSE_RULES.find((r) => r.course === courseName);
  if (!rule) {
    return {
      isValid: selected.length === 4,
      missing: [],
      unexpected: [],
      recommended: selected,
      message: selected.length === 4 ? '4 subjects selected.' : 'Select exactly 4 subjects.',
    };
  }

  const candidateSets = [rule.required, ...(rule.alternatives ?? [])];
  // Choose closest matching set
  let bestSet = rule.required;
  let bestOverlap = -1;
  for (const set of candidateSets) {
    const overlap = set.filter((s) => selected.includes(s)).length;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestSet = set;
    }
  }

  const missing = bestSet.filter((s) => !selected.includes(s));
  const unexpected = selected.filter((s) => !bestSet.includes(s));
  const isValid = missing.length === 0 && unexpected.length === 0 && selected.length === 4;

  let message = `Valid combination for ${courseName}.`;
  if (!isValid) {
    if (missing.length > 0 && unexpected.length > 0) {
      message = `Mismatch for ${courseName}: replace ${unexpected.join(', ')} with ${missing.join(', ')}.`;
    } else if (missing.length > 0) {
      message = `Missing required subject${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`;
    } else if (selected.length !== 4) {
      message = `Pick exactly 4 subjects (currently ${selected.length}).`;
    }
  }

  return {
    isValid,
    missing,
    unexpected,
    recommended: bestSet,
    message,
  };
}

export const VERIFIED_UPDATES: VerifiedUpdate[] = [
  {
    id: 'upd-1',
    track: 'JAMB_UTME',
    title: 'JAMB Profile Code & NIN Verification Open',
    dateLabel: 'Pinned · Verified',
    source: 'JAMB Portal',
    summary: 'Confirm your NIN surname matches your O’Level result before generating your e-PIN via 55019 or 66019.',
    pinned: true,
  },
  {
    id: 'upd-2',
    track: 'POST_UTME',
    title: 'UNIBEN Post-UTME Screening Format Reminder',
    dateLabel: '2 days ago',
    source: 'UNIBEN Admissions',
    summary: 'UNIBEN uses 50–60 objective questions in 35–45 mins across your UTME combination. No negative marking.',
    pinned: true,
  },
  {
    id: 'upd-3',
    track: 'DIRECT_ENTRY',
    title: 'Direct Entry O’Level Upload Mandatory on CAPS',
    dateLabel: '5 days ago',
    source: 'JAMB CAPS',
    summary: 'Even awaiting JUPEB candidates must upload O’Level results at an accredited CBT centre before screening.',
  },
  {
    id: 'upd-4',
    track: 'JUPEB',
    title: 'JUPEB Practical Timetable Draft Published',
    dateLabel: '1 week ago',
    source: 'JUPEB Secretariat',
    summary: 'Verify your centre’s lab schedule for Physics, Chemistry, and Biology practical mock rounds.',
  },
];

export const SYLLABUS_TOPICS: Record<SubjectName, string[]> = {
  'Use of English': [
    'Concord & Subject-Verb Agreement',
    'Lexis, Antonyms & Synonyms',
    'Prepositions & Phrasal Verbs',
    'Oral English: Stress & Intonation',
    'Vowel & Consonant Contrasts',
    'Question Tags & Tenses',
    'Comprehension & Summary',
  ],
  Mathematics: [
    'Indices, Surds & Logarithms',
    'Quadratic & Polynomial Equations',
    'Variation & Percentages',
    'Trigonometry & Bearings',
    'Differentiation & Integration',
    'Permutation, Combination & Probability',
    'Matrices & Determinants',
  ],
  Physics: [
    'Scalars, Vectors & Kinematics',
    'Laws of Motion & Momentum',
    'Work, Energy, Power & Units',
    'Gas Laws & Thermal Physics',
    'Waves, Sound & Optics',
    'Electricity & Circuit Laws',
    'Modern Physics & Radioactivity',
  ],
  Chemistry: [
    'Mole Concept & Stoichiometry',
    'Atomic Structure & Bonding',
    'Acids, Bases, Salts & pH',
    'Chemical Equilibrium & Kinetics',
    'Redox Reactions & Electrolysis',
    'Organic Chemistry & Hydrocarbons',
    'Metals, Non-Metals & Air',
  ],
  Biology: [
    'Cell Structure & Organization',
    'Transport & Circulatory Systems',
    'Genetics, Variation & Heredity',
    'Ecology, Food Chains & Biomes',
    'Plant Physiology (Xylem & Phloem)',
    'Homeostasis & Endocrine System',
    'Evolution & Adaptation',
  ],
  Economics: [
    'Scarcity, Choice & Opportunity Cost',
    'Demand, Supply & Elasticity',
    'Production & Cost Curves',
    'Market Structures',
    'Money, Inflation & CBN Policy',
    'National Income (GDP vs GNP)',
    'International Trade & Balance',
  ],
  Government: [
    'Arms of Government & Separation',
    'Rule of Law & Human Rights',
    'Nigerian Constitutional History (1922–1999)',
    'Federalism & Local Gov Reforms',
    'Electoral Systems & Political Parties',
    'ECOWAS, AU & United Nations',
    'Pre-Colonial Nigerian Administration',
  ],
  'Literature-in-English': [
    'Figures of Speech (Metonymy, Synecdoche)',
    'Drama Terms (Soliloquy, Aside, Foil)',
    'Poetic Meter, Rhyme & Sound Devices',
    'Narrative Point of View',
    'African & Non-African Prose Set Texts',
    'African & Non-African Poetry Set Texts',
    'Unseen Passage Analysis',
  ],
};

export const CHEAT_SHEETS: CheatSheetSection[] = [
  {
    id: 'cs-eng',
    subject: 'Use of English',
    title: 'High-Frequency Grammar Traps',
    points: [
      {
        label: 'Proximity Concord',
        formulaOrRule: 'Neither A nor B + verb matches B',
        trapNote: 'Ignore A completely; match singular/plural to the noun right after nor/or.',
      },
      {
        label: 'Parenthetical Subjects',
        formulaOrRule: 'X, along with / as well as Y + verb matches X',
        trapNote: 'Words inside commas never change the main subject number.',
      },
      {
        label: 'Two-Syllable Stress',
        formulaOrRule: 'NOUN → 1st syllable · VERB → 2nd syllable',
        trapNote: 'RE-cord (n) vs re-CORD (v); PER-mit (n) vs per-MIT (v).',
      },
    ],
  },
  {
    id: 'cs-mth',
    subject: 'Mathematics',
    title: 'Core Exam Formulas',
    points: [
      {
        label: 'Quadratic Roots',
        formulaOrRule: 'α + β = -b/a  ·  αβ = c/a',
        trapNote: 'Watch the minus sign when b is already negative.',
      },
      {
        label: 'Successive % Change',
        formulaOrRule: '+x% then -x% = -(x²/100)%',
        trapNote: 'Equal percentage up then down ALWAYS produces a net decrease.',
      },
      {
        label: 'Pythagorean Triples',
        formulaOrRule: '3-4-5 · 5-12-13 · 8-15-17 · 7-24-25',
        trapNote: 'Check multiples too (6-8-10, 9-12-15) to avoid long square roots.',
      },
    ],
  },
  {
    id: 'cs-phy',
    subject: 'Physics',
    title: 'Laws, Shortcuts & Units',
    points: [
      {
        label: 'Two Parallel Resistors',
        formulaOrRule: 'R_eq = (R₁ × R₂) / (R₁ + R₂)',
        trapNote: 'If using 1/R formula, do not forget to flip your final fraction.',
      },
      {
        label: 'Gas Laws Temperature',
        formulaOrRule: 'T(K) = θ(°C) + 273',
        trapNote: 'Never substitute °C into Boyle/Charles/General gas laws.',
      },
      {
        label: 'Power Units',
        formulaOrRule: '1 Watt = 1 J/s = 1 N·m/s',
        trapNote: 'kWh is ENERGY, not power.',
      },
    ],
  },
  {
    id: 'cs-chm',
    subject: 'Chemistry',
    title: 'Mole, pH & Bonding Rules',
    points: [
      {
        label: 'Strong Diprotic pH',
        formulaOrRule: 'pH = -log(2 × [H₂SO₄])',
        trapNote: '1 mole of H₂SO₄ produces 2 moles of H⁺.',
      },
      {
        label: 'Hydrogen Bonding Rule',
        formulaOrRule: 'H bonded to F, O, or N only',
        trapNote: 'Explains high boiling points of HF, H₂O, and NH₃.',
      },
      {
        label: 'Catalyst & Equilibrium',
        formulaOrRule: 'ΔEa ↓ equally forward & reverse',
        trapNote: 'Speeds up reaching equilibrium; does NOT increase final yield.',
      },
    ],
  },
  {
    id: 'cs-bio',
    subject: 'Biology',
    title: 'Frequently Flipped Definitions',
    points: [
      {
        label: 'Pulmonary Circuit',
        formulaOrRule: 'Pulmonary Artery (deox.) → Lungs → Pulmonary Vein (ox.)',
        trapNote: 'Arteries go AWAY from heart; veins go TO heart.',
      },
      {
        label: 'Monohybrid Cross (Tt × Tt)',
        formulaOrRule: 'Phenotype 3:1 · Genotype 1:2:1',
        trapNote: 'Read whether the stem asks for phenotype (tall/short) or genotype.',
      },
      {
        label: 'Energy Pyramid',
        formulaOrRule: '10% transferred · 90% lost as heat',
        trapNote: 'Lindeman’s rule moves only ~10% up to the next trophic level.',
      },
    ],
  },
  {
    id: 'cs-eco',
    subject: 'Economics',
    title: 'Policy & Elasticity Matrix',
    points: [
      {
        label: 'Price Elasticity (PED)',
        formulaOrRule: 'PED = %ΔQ / %ΔP',
        trapNote: 'Percentage change in Quantity is ALWAYS on top.',
      },
      {
        label: 'Anti-Inflation CBN Tools',
        formulaOrRule: '↑ MPR · ↑ CRR · Sell Treasury Bills',
        trapNote: 'Buying securities injects cash and worsens inflation.',
      },
      {
        label: 'GDP → GNP',
        formulaOrRule: 'GNP = GDP + NFIA',
        trapNote: 'Depreciation converts Gross → Net, not Domestic → National.',
      },
    ],
  },
  {
    id: 'cs-gov',
    subject: 'Government',
    title: 'Constitutional Milestones',
    points: [
      {
        label: 'Timeline Anchor',
        formulaOrRule: '1922 Elective · 1946 Regional · 1951 Quasi-Fed · 1954 Federal',
        trapNote: 'Clifford (1922) introduced voting seats in Lagos & Calabar.',
      },
      {
        label: 'Thinkers',
        formulaOrRule: 'Montesquieu = Separation · A.V. Dicey = Rule of Law',
        trapNote: 'Do not swap these two high-frequency exam names.',
      },
    ],
  },
  {
    id: 'cs-lit',
    subject: 'Literature-in-English',
    title: 'Look-Alike Devices',
    points: [
      {
        label: 'Metonymy vs Synecdoche',
        formulaOrRule: 'Associated object vs Part-for-Whole',
        trapNote: '"The pen" = metonymy; "all hands on deck" = synecdoche.',
      },
      {
        label: 'Soliloquy vs Aside',
        formulaOrRule: 'Alone on stage vs Others present',
        trapNote: 'A monologue is usually spoken TO other characters on stage.',
      },
    ],
  },
];

export const CLEARANCE_ITEMS: ClearanceItem[] = [
  // UNIBEN
  {
    id: 'clr-u1',
    track: 'UNIBEN',
    title: 'JAMB Original Result Slip (Coloured)',
    detail: 'Print directly from e-Facility portal showing your passport photo and subject scores.',
    deadlineIso: '2027-08-20T23:59:00Z',
    feeHint: '₦1,500 portal fee',
  },
  {
    id: 'clr-u2',
    track: 'UNIBEN',
    title: 'Accept Admission on JAMB CAPS',
    detail: 'Verify your status turns to "Accepted" and print the JAMB Admission Letter.',
    deadlineIso: '2027-08-25T23:59:00Z',
  },
  {
    id: 'clr-u3',
    track: 'UNIBEN',
    title: 'UNIBEN KOFA Acceptance Fee Payment',
    detail: 'Pay via Remita inside the UNIBEN KOFA portal before clearance opens.',
    deadlineIso: '2027-09-05T23:59:00Z',
    feeHint: 'Confirm current session fee on portal',
  },
  {
    id: 'clr-u4',
    track: 'UNIBEN',
    title: 'O’Level Scratch Card / Verified Results Upload',
    detail: 'WAEC/NECO (max 2 sittings) uploaded cleanly to KOFA & JAMB CAPS.',
    deadlineIso: '2027-09-12T23:59:00Z',
  },
  {
    id: 'clr-u5',
    track: 'UNIBEN',
    title: 'Birth Cert / Affidavit & Local Gov Origin',
    detail: 'Scan both sides legibly below 200KB JPEG for physical + online screening.',
    deadlineIso: '2027-09-20T23:59:00Z',
  },
  // JUPEB
  {
    id: 'clr-j1',
    track: 'JUPEB',
    title: 'JUPEB Application Form & Receipt',
    detail: 'Keep both online printouts with your assigned centre number.',
    deadlineIso: '2027-07-30T23:59:00Z',
  },
  {
    id: 'clr-j2',
    track: 'JUPEB',
    title: 'Practical Lab Manual & Centre Verification',
    detail: 'Confirm your 3-subject lab dates and photo card endorsement.',
    deadlineIso: '2027-08-08T23:59:00Z',
  },
  {
    id: 'clr-j3',
    track: 'JUPEB',
    title: 'Official Transcript Forwarding to University',
    detail: 'Request signed JUPEB results transcript straight to your target registrar.',
    deadlineIso: '2027-09-28T23:59:00Z',
  },
  // Direct Entry
  {
    id: 'clr-d1',
    track: 'DIRECT_ENTRY',
    title: 'DE e-PIN & NIN Biometric Registration',
    detail: 'Complete thumbprint capture at an accredited JAMB CBT centre only.',
    deadlineIso: '2027-05-15T23:59:00Z',
  },
  {
    id: 'clr-d2',
    track: 'DIRECT_ENTRY',
    title: 'A-Level / ND / NCE Statement of Result Verification',
    detail: 'Upload certified copy AND ensure issuing institution confirms via JAMB portal.',
    deadlineIso: '2027-06-20T23:59:00Z',
  },
  {
    id: 'clr-d3',
    track: 'DIRECT_ENTRY',
    title: 'Target University DE Screening Portal Upload',
    detail: 'Submit both O’Level and A-Level points for departmental verification.',
    deadlineIso: '2027-07-25T23:59:00Z',
  },
];

export const SEED_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'lb-1', name: 'Chidinma Okafor', school: 'UNIBEN · Medicine', score: 360, completionSeconds: 112, streak: 19 },
  { id: 'lb-2', name: 'Ibrahim Musa', school: 'ABU · Engineering', score: 360, completionSeconds: 138, streak: 14 },
  { id: 'lb-3', name: 'Adewale Ogunleye', school: 'UI · Computer Sci.', score: 320, completionSeconds: 95, streak: 11 },
  { id: 'lb-4', name: 'Efe Osagie', school: 'UNIBEN · Law', score: 320, completionSeconds: 121, streak: 9 },
  { id: 'lb-5', name: 'Zainab Bello', school: 'UNILAG · Pharmacy', score: 280, completionSeconds: 108, streak: 7 },
  { id: 'lb-6', name: 'Tobiloba Adeyemi', school: 'OAU · Economics', score: 280, completionSeconds: 149, streak: 6 },
];
